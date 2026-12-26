import type { RngState } from '../rng/seededRng';
import { nextFloat, pickOne } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
  GachaFeedback,
  MythDefinition,
} from '../types';

export const PREPARATION_HEAL_RATIO = 0.25;
export const PREPARATION_GACHA_NOTHING_CHANCE = 0.1;

/**
 * Restores 25% of maxHp rounded up (Math.ceil), capped at maxHp.
 */
export function applyPreparationHeal(character: CharacterState): {
  character: CharacterState;
  healedAmount: number;
} {
  const healValue = Math.ceil(character.maxHp * PREPARATION_HEAL_RATIO);
  const nextHp = Math.min(character.maxHp, character.hp + healValue);
  return {
    character: { ...character, hp: nextHp },
    healedAmount: nextHp - character.hp,
  };
}

/**
 * Discards 1 chosen card from player deck permanently and rolls Gacha:
 * - 10% chance of winning nothing (`wonCard: undefined`).
 * - 90% chance of gaining 1 random card from the current myth's pool.
 * Blocked when `character.deck.length <= 1` to avoid zero-card soft-locks (#53).
 */
export function applyPreparationGacha(
  character: CharacterState,
  discardDeckIndex: number,
  myth: MythDefinition,
  catalogs: GameCatalogs,
  rng: RngState
): {
  character: CharacterState;
  feedback: GachaFeedback;
  nextRng: RngState;
} | null {
  if (
    character.deck.length <= 1 ||
    discardDeckIndex < 0 ||
    discardDeckIndex >= character.deck.length
  ) {
    return null;
  }

  const discardedCard = character.deck[discardDeckIndex];
  const remainingDeck = character.deck.filter((_, idx) => idx !== discardDeckIndex);

  const roll = nextFloat(rng);
  let nextRng = roll.nextRng;

  if (roll.value < PREPARATION_GACHA_NOTHING_CHANCE) {
    return {
      character: { ...character, deck: remainingDeck },
      feedback: {
        resolved: true,
        wonCard: undefined,
        discardedCardName: discardedCard.name,
      },
      nextRng,
    };
  }

  const mythCards: CardDefinition[] = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((card): card is CardDefinition => Boolean(card));

  const pool = mythCards.length > 0 ? mythCards : Object.values(catalogs.cards);
  const cardPick = pickOne(pool, nextRng);
  nextRng = cardPick.nextRng;

  return {
    character: {
      ...character,
      deck: [...remainingDeck, cardPick.item],
    },
    feedback: {
      resolved: true,
      wonCard: cardPick.item,
      discardedCardName: discardedCard.name,
    },
    nextRng,
  };
}

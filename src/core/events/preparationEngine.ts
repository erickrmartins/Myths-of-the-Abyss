import type { RngState } from '../rng/seededRng';
import { pickOne } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
  GachaFeedback,
  MythDefinition,
} from '../types';

export const PREPARATION_HEAL_RATIO = 0.25;
export const PREPARATION_GACHA_NOTHING_CHANCE = 0;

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
 * Sacrifices 1 chosen card from player deck permanently and transmutes it into 1 guaranteed
 * card from the current myth's pool (preferring a distinct card ID when >= 2 exist, #75).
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

  const mythCards: CardDefinition[] = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((card): card is CardDefinition => Boolean(card));

  const basePool = mythCards.length > 0 ? mythCards : Object.values(catalogs.cards);
  const distinctPool = basePool.filter((card) => card.id !== discardedCard.id);
  const pool = distinctPool.length > 0 ? distinctPool : basePool;

  const cardPick = pickOne(pool, rng);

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
    nextRng: cardPick.nextRng,
  };
}

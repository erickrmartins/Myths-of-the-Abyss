import {
  findDeckCardTarget,
  resolveDeckCard,
  transmuteCardInDeck,
  upgradeCardInDeck,
} from '../deck/deckService';
import type { RngState } from '../rng/seededRng';
import { pickOne } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
  GachaFeedback,
  MythDefinition,
  UpgradeFeedback,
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
  discardTarget: number | { uid?: string; deckIndex?: number },
  myth: MythDefinition,
  catalogs: GameCatalogs,
  rng: RngState,
  nextCardUid?: number
): {
  character: CharacterState;
  feedback: GachaFeedback;
  nextRng: RngState;
  nextCardUid: number;
} | null {
  const targetObj =
    typeof discardTarget === 'number'
      ? { deckIndex: discardTarget }
      : discardTarget;
  const discardIdx = findDeckCardTarget(character.deck, targetObj);
  if (character.deck.length <= 1 || discardIdx === -1) {
    return null;
  }

  const discardedEntry = character.deck[discardIdx];
  const discardedDef = resolveDeckCard(discardedEntry, catalogs.cards);
  const discardedId = discardedDef?.id ?? discardedEntry.cardId;
  const discardedName = discardedDef?.name ?? discardedEntry.cardId;

  const mythCards: CardDefinition[] = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((card): card is CardDefinition => Boolean(card));

  const basePool = mythCards.length > 0 ? mythCards : Object.values(catalogs.cards);
  const distinctPool = basePool.filter((card) => card.id !== discardedId);
  const pool = distinctPool.length > 0 ? distinctPool : basePool;

  const cardPick = pickOne(pool, rng);
  const transmuted = transmuteCardInDeck(
    character.deck,
    { uid: discardedEntry.uid, deckIndex: discardIdx },
    cardPick.item.id,
    nextCardUid
  );
  if (!transmuted) {
    return null;
  }

  return {
    character: {
      ...character,
      deck: transmuted.deck,
    },
    feedback: {
      resolved: true,
      wonCard: cardPick.item,
      discardedCardName: discardedName,
    },
    nextRng: cardPick.nextRng,
    nextCardUid: transmuted.nextCardUid,
  };
}

/**
 * Tempera permanentemente 1 carta elegível (não aprimorada) para sua variação `+` no Santuário (#105).
 */
export function applyPreparationUpgrade(
  character: CharacterState,
  cardTarget: number | { uid?: string; deckIndex?: number },
  catalogs: GameCatalogs
): {
  character: CharacterState;
  feedback: UpgradeFeedback;
} | null {
  const targetObj =
    typeof cardTarget === 'number' ? { deckIndex: cardTarget } : cardTarget;
  const idx = findDeckCardTarget(character.deck, targetObj);
  if (idx === -1 || character.deck[idx].upgraded) {
    return null;
  }
  const baseDef = resolveDeckCard(
    { ...character.deck[idx], upgraded: false },
    catalogs.cards
  );
  const upgradedRes = upgradeCardInDeck(character.deck, targetObj);
  if (!upgradedRes) {
    return null;
  }
  const nextEntry = upgradedRes.deck[upgradedRes.upgradedIndex];
  const upgradedDef = resolveDeckCard(nextEntry, catalogs.cards);
  if (!upgradedDef) {
    return null;
  }

  return {
    character: {
      ...character,
      deck: upgradedRes.deck,
    },
    feedback: {
      resolved: true,
      cardName: baseDef?.name ?? nextEntry.cardId,
      upgradedCard: upgradedDef,
    },
  };
}

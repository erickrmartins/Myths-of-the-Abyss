import {
  addCardToDeck,
  computeNextCardUid,
  findDeckCardTarget,
  removeCardFromDeck,
} from '../deck/deckService';
import type { RngState } from '../rng/seededRng';
import type {
  CharacterState,
  EventChoice,
  EventChoiceOutcome,
  EventCondition,
  GameCatalogs,
  ModifierDefinition,
  MythDefinition,
  StatKey,
  Stats,
} from '../types';
import { rollUniqueRelic } from './relicPool';

export const MAX_ACTIVE_MUTATIONS = 2;

/**
 * Pure prerequisite check shared by eventEngine, EventScreen, and headless simulator (#111, #113).
 */
export function meetsEventCondition(
  character: Pick<CharacterState, 'stats' | 'divineElementIds' | 'deck' | 'keyCharges'> & {
    mutationIds?: readonly string[];
  },
  condition?: EventCondition
): boolean {
  if (!condition) {
    return true;
  }
  if (condition.minStat) {
    const current = character.stats[condition.minStat.stat] ?? 0;
    if (current < condition.minStat.value) {
      return false;
    }
  }
  if (
    condition.minDivineElements !== undefined &&
    character.divineElementIds.length < condition.minDivineElements
  ) {
    return false;
  }
  if (
    condition.requiresCardId !== undefined &&
    !character.deck.some((c) => c.cardId === condition.requiresCardId)
  ) {
    return false;
  }
  if (condition.requiresKeyCharge && (character.keyCharges ?? 1) < 1) {
    return false;
  }
  if (
    condition.maxMutations !== undefined &&
    (character.mutationIds?.length ?? 0) > condition.maxMutations
  ) {
    return false;
  }
  return true;
}

const STAT_KEYS: readonly StatKey[] = [
  'strength',
  'agility',
  'intellect',
  'constitution',
];

function applyStatDelta(base: Stats, delta?: Partial<Stats>): Stats {
  if (!delta) {
    return base;
  }
  const next: Stats = { ...base };
  for (const key of STAT_KEYS) {
    const mod = delta[key];
    if (mod !== undefined) {
      next[key] = Math.max(0, next[key] + mod);
    }
  }
  return next;
}

export interface EventStatAndHpPreview {
  stats: Stats;
  maxHp: number;
  hp: number;
  addedModifierId?: string;
}

/**
 * Computes post-choice stats, maxHp, and hp for an event outcome, applying
 * Constitution gains (+10 maxHp/+10 hp) before explicit maxHpDelta/hpDelta.
 */
export function previewEventOutcomeHpAndStats(
  character: Pick<CharacterState, 'hp' | 'maxHp' | 'stats'>,
  outcome: EventChoiceOutcome,
  modifiers: Record<string, ModifierDefinition> = {}
): EventStatAndHpPreview {
  let stats = character.stats;
  let maxHp = character.maxHp;
  let hp = character.hp;
  let addedModifierId: string | undefined;

  if (outcome.statModifiers) {
    const prevCon = stats.constitution;
    stats = applyStatDelta(stats, outcome.statModifiers);
    const conDiff = stats.constitution - prevCon;
    maxHp = Math.max(1, maxHp + conDiff * 10);
    hp = Math.min(maxHp, Math.max(0, hp + conDiff * 10));
  }

  if (outcome.applyModifierId) {
    const modifier = modifiers[outcome.applyModifierId];
    if (modifier) {
      addedModifierId = modifier.id;
      const prevCon = stats.constitution;
      stats = applyStatDelta(stats, modifier.statModifiers);
      const conDiff = stats.constitution - prevCon;
      maxHp = Math.max(1, maxHp + conDiff * 10 + (modifier.maxHpDelta ?? 0));
      hp = Math.min(maxHp, Math.max(0, hp + conDiff * 10));
    }
  }

  if (outcome.maxHpDelta) {
    maxHp = Math.max(1, maxHp + outcome.maxHpDelta);
    hp = Math.min(maxHp, hp);
  }

  if (outcome.hpDelta) {
    hp = Math.min(maxHp, Math.max(0, hp + outcome.hpDelta));
  }

  return { stats, maxHp, hp, addedModifierId };
}

export interface AppliedEventResult {
  character: CharacterState;
  usedRelicEffectIds: string[];
  addedModifierId?: string;
  goldEarnedDelta: number;
  outcomeText: string;
  triggerCombatEnemyIds?: string[];
  nextRng: RngState;
  nextCardUid: number;
}

/**
 * Validates and applies an EventChoice outcome onto player state, preserving `maxHp = constitution * 10`
 * plus any explicit maxHpDelta modifiers.
 */
export function resolveEventChoice(
  character: CharacterState,
  choice: EventChoice,
  discardTarget: number | { uid?: string; deckIndex?: number } | undefined,
  myth: MythDefinition,
  usedRelicEffectIds: readonly string[],
  catalogs: GameCatalogs,
  rng: RngState,
  nextCardUid?: number
): AppliedEventResult | null {
  if (
    choice.requiresGold !== undefined &&
    character.gold < choice.requiresGold
  ) {
    return null;
  }
  if (choice.requiresDeckCard && character.deck.length <= 1) {
    return null;
  }
  if (!meetsEventCondition(character, choice.requiresCondition)) {
    return null;
  }
  const targetObj =
    discardTarget === undefined
      ? {}
      : typeof discardTarget === 'number'
      ? { deckIndex: discardTarget }
      : discardTarget;
  const resolvedDiscardIdx =
    discardTarget !== undefined
      ? findDeckCardTarget(character.deck, targetObj)
      : -1;
  if (
    choice.outcome.removeCard &&
    (character.deck.length <= 1 || resolvedDiscardIdx === -1)
  ) {
    return null;
  }

  let nextChar: CharacterState = { ...character };
  let nextUsedRelics = [...usedRelicEffectIds];
  let nextRng = rng;
  let updatedCardUid = computeNextCardUid(nextChar.deck, nextCardUid);
  let addedModifierId: string | undefined;
  let goldEarnedDelta = 0;

  const outcome = choice.outcome;

  if (outcome.removeCard && resolvedDiscardIdx !== -1) {
    const removedRes = removeCardFromDeck(nextChar.deck, {
      deckIndex: resolvedDiscardIdx,
    });
    if (removedRes) {
      nextChar = { ...nextChar, deck: removedRes.deck };
    }
  }

  if (outcome.addCardId) {
    const cardDef = catalogs.cards[outcome.addCardId];
    if (cardDef) {
      const addedRes = addCardToDeck(
        nextChar.deck,
        cardDef.id,
        updatedCardUid
      );
      nextChar = { ...nextChar, deck: addedRes.deck };
      updatedCardUid = addedRes.nextCardUid;
    }
  }

  if (outcome.addMutationId) {
    const mutCatalog = catalogs.mutations;
    const mutationDef =
      mutCatalog && Object.prototype.hasOwnProperty.call(mutCatalog, outcome.addMutationId)
        ? mutCatalog[outcome.addMutationId]
        : undefined;
    if (
      !mutationDef ||
      nextChar.mutationIds.includes(mutationDef.id) ||
      nextChar.mutationIds.length >= MAX_ACTIVE_MUTATIONS
    ) {
      return null;
    }
  }

  const preview = previewEventOutcomeHpAndStats(
    nextChar,
    outcome,
    catalogs.modifiers ?? {}
  );
  addedModifierId = preview.addedModifierId;
  nextChar = {
    ...nextChar,
    stats: preview.stats,
    maxHp: preview.maxHp,
    hp: preview.hp,
  };

  if (outcome.goldDelta) {
    const nextGold = Math.max(0, nextChar.gold + outcome.goldDelta);
    if (outcome.goldDelta > 0) {
      goldEarnedDelta = outcome.goldDelta;
    }
    nextChar = { ...nextChar, gold: nextGold };
  }

  let extraOutcome = '';
  if (outcome.addMutationId && catalogs.mutations?.[outcome.addMutationId]) {
    const mutationDef = catalogs.mutations[outcome.addMutationId];
    nextChar = {
      ...nextChar,
      mutationIds: [...nextChar.mutationIds, mutationDef.id],
    };
    extraOutcome += ` Mutação Abissal incorporada: ${mutationDef.name} (${mutationDef.description})`;
  }
  if (outcome.addRelic) {
    const rolled = rollUniqueRelic(
      myth,
      nextUsedRelics,
      nextChar.relics.map((r) => r.visualId),
      catalogs,
      nextRng
    );
    if (rolled) {
      nextRng = rolled.nextRng;
      nextChar = { ...nextChar, relics: [...nextChar.relics, rolled.relic] };
      nextUsedRelics = [...nextUsedRelics, rolled.relic.effectId];
      extraOutcome += ` Relíquia obtida: ${rolled.relic.name} (${rolled.relic.description})`;
    }
  }

  return {
    character: nextChar,
    usedRelicEffectIds: nextUsedRelics,
    addedModifierId,
    goldEarnedDelta,
    outcomeText: `${outcome.description}${extraOutcome}`,
    triggerCombatEnemyIds: outcome.triggerCombatEnemyIds,
    nextRng,
    nextCardUid: updatedCardUid,
  };
}

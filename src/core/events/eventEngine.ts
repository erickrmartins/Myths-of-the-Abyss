import type { RngState } from '../rng/seededRng';
import type {
  CharacterState,
  EventChoice,
  GameCatalogs,
  MythDefinition,
  StatKey,
  Stats,
} from '../types';
import { rollUniqueRelic } from './relicPool';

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

export interface AppliedEventResult {
  character: CharacterState;
  usedRelicEffectIds: string[];
  addedModifierId?: string;
  goldEarnedDelta: number;
  outcomeText: string;
  triggerCombatEnemyIds?: string[];
  nextRng: RngState;
}

/**
 * Validates and applies an EventChoice outcome onto player state, preserving `maxHp = constitution * 10`
 * plus any explicit maxHpDelta modifiers.
 */
export function resolveEventChoice(
  character: CharacterState,
  choice: EventChoice,
  discardDeckIndex: number | undefined,
  myth: MythDefinition,
  usedRelicEffectIds: readonly string[],
  catalogs: GameCatalogs,
  rng: RngState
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
  if (
    choice.outcome.removeCard &&
    (character.deck.length <= 1 ||
      discardDeckIndex === undefined ||
      discardDeckIndex < 0 ||
      discardDeckIndex >= character.deck.length)
  ) {
    return null;
  }

  let nextChar: CharacterState = { ...character };
  let nextUsedRelics = [...usedRelicEffectIds];
  let nextRng = rng;
  let addedModifierId: string | undefined;
  let goldEarnedDelta = 0;

  const outcome = choice.outcome;

  if (outcome.removeCard && discardDeckIndex !== undefined) {
    nextChar = {
      ...nextChar,
      deck: nextChar.deck.filter((_, idx) => idx !== discardDeckIndex),
    };
  }

  if (outcome.addCardId) {
    const cardDef = catalogs.cards[outcome.addCardId];
    if (cardDef) {
      nextChar = { ...nextChar, deck: [...nextChar.deck, cardDef] };
    }
  }

  if (outcome.statModifiers) {
    const prevCon = nextChar.stats.constitution;
    const nextStats = applyStatDelta(nextChar.stats, outcome.statModifiers);
    const conDiff = nextStats.constitution - prevCon;
    const nextMaxHp = Math.max(1, nextChar.maxHp + conDiff * 10);
    const nextHp = Math.min(nextMaxHp, Math.max(0, nextChar.hp + conDiff * 10));
    nextChar = {
      ...nextChar,
      stats: nextStats,
      maxHp: nextMaxHp,
      hp: nextHp,
    };
  }

  if (outcome.applyModifierId) {
    const modifier = catalogs.modifiers[outcome.applyModifierId];
    if (modifier) {
      addedModifierId = modifier.id;
      const prevCon = nextChar.stats.constitution;
      const nextStats = applyStatDelta(nextChar.stats, modifier.statModifiers);
      const conDiff = nextStats.constitution - prevCon;
      const nextMaxHp = Math.max(
        1,
        nextChar.maxHp + conDiff * 10 + (modifier.maxHpDelta ?? 0)
      );
      const nextHp = Math.min(nextMaxHp, Math.max(0, nextChar.hp + conDiff * 10));
      nextChar = {
        ...nextChar,
        stats: nextStats,
        maxHp: nextMaxHp,
        hp: nextHp,
      };
    }
  }

  if (outcome.maxHpDelta) {
    const nextMaxHp = Math.max(1, nextChar.maxHp + outcome.maxHpDelta);
    nextChar = {
      ...nextChar,
      maxHp: nextMaxHp,
      hp: Math.min(nextMaxHp, nextChar.hp),
    };
  }

  if (outcome.hpDelta) {
    const nextHp = Math.min(nextChar.maxHp, Math.max(0, nextChar.hp + outcome.hpDelta));
    nextChar = { ...nextChar, hp: nextHp };
  }

  if (outcome.goldDelta) {
    const nextGold = Math.max(0, nextChar.gold + outcome.goldDelta);
    if (outcome.goldDelta > 0) {
      goldEarnedDelta = outcome.goldDelta;
    }
    nextChar = { ...nextChar, gold: nextGold };
  }

  let extraOutcome = '';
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
      extraOutcome = ` Relíquia obtida: ${rolled.relic.name} (${rolled.relic.description})`;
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
  };
}

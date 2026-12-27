import type {
  ChallengePactId,
  RunPhase,
  RunState,
  RunSummary,
} from '../../core/types';

export const SAVE_STORAGE_KEY = 'shadow_myths_run_v1';
export const HISTORY_STORAGE_KEY = 'shadow_myths_history_v1';

export interface RunHistoryEntry {
  seed: number;
  victory: boolean;
  mythOrder: string[];
  clearedMythIds: string[];
  challengePactIds: ChallengePactId[];
  mythsCleared: number;
  battlesWon: number;
}

export interface RunHistoryState {
  victories: number;
  defeats: number;
  clearedMythIds: string[];
  wonMythIds: string[];
  recentRuns: RunHistoryEntry[];
}

export function createEmptyRunHistory(): RunHistoryState {
  return {
    victories: 0,
    defeats: 0,
    clearedMythIds: [],
    wonMythIds: [],
    recentRuns: [],
  };
}

const PERSISTABLE_PHASES: ReadonlySet<RunPhase> = new Set<RunPhase>([
  'MAP',
  'REWARD',
  'SHOP',
  'PREPARATION',
  'DIVINE_CHOICE',
  'EVENT',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNum(value: unknown, min = -Infinity): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isValidCardDef(card: unknown): boolean {
  return (
    isRecord(card) &&
    typeof card.id === 'string' &&
    typeof card.name === 'string' &&
    isFiniteNum(card.cost, 0) &&
    typeof card.type === 'string' &&
    Array.isArray(card.effects)
  );
}

function isValidRelic(relic: unknown): boolean {
  return (
    isRecord(relic) &&
    typeof relic.id === 'string' &&
    typeof relic.effectId === 'string' &&
    typeof relic.name === 'string'
  );
}

/**
 * Full structural validator for persisted RunState checkpoints (#17) including
 * nested character fields, RNG cursor, map nodes, and phase-specific non-null substates.
 */
export function isValidSavedRun(raw: unknown): raw is RunState {
  if (!isRecord(raw)) return false;
  if (typeof raw.phase !== 'string' || !PERSISTABLE_PHASES.has(raw.phase as RunPhase)) {
    return false;
  }
  if (
    !isFiniteNum(raw.seed) ||
    !isFiniteNum(raw.currentMythIndex, 0) ||
    !isFiniteNum(raw.battlesInCurrentMyth, 0) ||
    !isFiniteNum(raw.totalBattlesWon, 0) ||
    !isFiniteNum(raw.eliteWins, 0) ||
    !isFiniteNum(raw.bossWins, 0) ||
    !isFiniteNum(raw.goldEarned, 0)
  ) {
    return false;
  }
  if (!isRecord(raw.rng) || !isFiniteNum(raw.rng.state)) return false;
  if (!isStringArray(raw.mythOrder) || raw.mythOrder.length === 0) return false;
  if ((raw.currentMythIndex as number) >= raw.mythOrder.length) return false;
  if (!isStringArray(raw.usedRelicEffectIds) || !isStringArray(raw.modifierIds)) return false;
  if (!Array.isArray(raw.currentMapNodes)) return false;

  for (const node of raw.currentMapNodes) {
    if (
      !isRecord(node) ||
      typeof node.id !== 'string' ||
      typeof node.mythId !== 'string' ||
      typeof node.type !== 'string' ||
      typeof node.label !== 'string' ||
      !isFiniteNum(node.hexNumber, 1) ||
      typeof node.completed !== 'boolean' ||
      typeof node.unlocked !== 'boolean' ||
      !isStringArray(node.nextNodeIds)
    ) {
      return false;
    }
  }

  if (!isRecord(raw.character)) return false;
  const char = raw.character;
  if (
    typeof char.raceId !== 'string' ||
    !isFiniteNum(char.maxHp, 1) ||
    !isFiniteNum(char.hp, 1) ||
    (char.hp as number) > (char.maxHp as number) ||
    !isFiniteNum(char.gold, 0) ||
    !isStringArray(char.divineElementIds) ||
    !isStringArray(char.mutationIds) ||
    !Array.isArray(char.relics) ||
    !char.relics.every(isValidRelic) ||
    !Array.isArray(char.deck) ||
    char.deck.length === 0 ||
    !char.deck.every(isValidCardDef)
  ) {
    return false;
  }
  if (
    !isRecord(char.stats) ||
    !isFiniteNum(char.stats.strength, 0) ||
    !isFiniteNum(char.stats.agility, 0) ||
    !isFiniteNum(char.stats.intellect, 0) ||
    !isFiniteNum(char.stats.constitution, 0)
  ) {
    return false;
  }

  switch (raw.phase) {
    case 'REWARD':
      return (
        isRecord(raw.pendingReward) &&
        isFiniteNum(raw.pendingReward.gold, 0) &&
        Array.isArray(raw.pendingReward.cardChoices) &&
        raw.pendingReward.cardChoices.every(isValidCardDef)
      );
    case 'SHOP':
      return (
        isRecord(raw.shopState) &&
        typeof raw.shopState.cardRemoved === 'boolean' &&
        isFiniteNum(raw.shopState.cardRemovalPrice, 0) &&
        Array.isArray(raw.shopState.cardOffers) &&
        raw.shopState.cardOffers.every(
          (o) =>
            isRecord(o) &&
            typeof o.offerId === 'string' &&
            typeof o.sold === 'boolean' &&
            isFiniteNum(o.price, 0) &&
            isValidCardDef(o.card)
        ) &&
        Array.isArray(raw.shopState.relicOffers) &&
        raw.shopState.relicOffers.every(
          (o) =>
            isRecord(o) &&
            typeof o.offerId === 'string' &&
            typeof o.sold === 'boolean' &&
            isFiniteNum(o.price, 0) &&
            isValidRelic(o.relic)
        )
      );
    case 'PREPARATION':
      return (
        isRecord(raw.preparationState) &&
        typeof raw.preparationState.healUsed === 'boolean' &&
        typeof raw.preparationState.gachaUsed === 'boolean'
      );
    case 'EVENT':
      return (
        isRecord(raw.eventState) &&
        isRecord(raw.eventState.event) &&
        typeof raw.eventState.event.id === 'string' &&
        Array.isArray(raw.eventState.event.choices) &&
        raw.eventState.event.choices.every(
          (c) => isRecord(c) && typeof c.id === 'string' && isRecord(c.outcome)
        )
      );
    case 'DIVINE_CHOICE':
      return Array.isArray(raw.divineChoices) && raw.divineChoices.length > 0;
    case 'MAP':
      return true;
    default:
      return false;
  }
}

/**
 * Persists safe node/phase checkpoints to localStorage without saving mid-combat turn state
 * or terminal states. Clears storage automatically on VICTORY and DEFEAT (preserving saves on START).
 */
export function syncRunPersistence(state: RunState): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return false;
    }
    if (
      state.phase === 'VICTORY' ||
      state.phase === 'DEFEAT' ||
      (state.phase === 'COMBAT' && state.activeCombat?.outcome === 'DEFEAT')
    ) {
      storage.removeItem(SAVE_STORAGE_KEY);
      return true;
    }
    if (PERSISTABLE_PHASES.has(state.phase)) {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
      return true;
    }
    return true;
  } catch {
    // Ignore storage quota or sandboxed iframe SecurityError gracefully
    return false;
  }
}

/**
 * Loads an interrupted run snapshot from localStorage if valid and resumable.
 */
export function loadSavedRun(): RunState | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return null;
    }
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValidSavedRun(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Clears saved run explicitly (e.g., on abandoning an active checkpoint).
 */
export function clearSavedRun(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return;
    }
    storage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore cleanly
  }
}

/**
 * Loads persistent victory and cleared-myths chronicle safely (#36).
 */
export function loadRunHistory(): RunHistoryState {
  if (typeof window === 'undefined') {
    return createEmptyRunHistory();
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return createEmptyRunHistory();
    }
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return createEmptyRunHistory();
    }
    const parsed = JSON.parse(raw) as Partial<RunHistoryState>;
    if (
      !parsed ||
      typeof parsed.victories !== 'number' ||
      typeof parsed.defeats !== 'number' ||
      !Array.isArray(parsed.clearedMythIds) ||
      !Array.isArray(parsed.wonMythIds) ||
      !Array.isArray(parsed.recentRuns)
    ) {
      return createEmptyRunHistory();
    }
    return {
      victories: Math.max(0, parsed.victories),
      defeats: Math.max(0, parsed.defeats),
      clearedMythIds: parsed.clearedMythIds.filter((id): id is string => typeof id === 'string'),
      wonMythIds: parsed.wonMythIds.filter((id): id is string => typeof id === 'string'),
      recentRuns: parsed.recentRuns.slice(0, 8),
    };
  } catch {
    return createEmptyRunHistory();
  }
}

/**
 * Appends a completed run summary to persistent chronicle without storing any power progression.
 */
export function recordCompletedRun(summary: RunSummary): RunHistoryState {
  const current = loadRunHistory();
  const clearedSet = new Set(current.clearedMythIds);
  const wonSet = new Set(current.wonMythIds);

  for (const mythId of summary.clearedMythIds ?? []) {
    clearedSet.add(mythId);
    if (summary.victory) {
      wonSet.add(mythId);
    }
  }

  const nextEntry: RunHistoryEntry = {
    seed: summary.seed,
    victory: summary.victory,
    mythOrder: summary.mythOrder ?? [],
    clearedMythIds: summary.clearedMythIds ?? [],
    challengePactIds: summary.challengePactIds ?? [],
    mythsCleared: summary.mythsCleared,
    battlesWon: summary.battlesWon,
  };

  const nextHistory: RunHistoryState = {
    victories: current.victories + (summary.victory ? 1 : 0),
    defeats: current.defeats + (summary.victory ? 0 : 1),
    clearedMythIds: Array.from(clearedSet),
    wonMythIds: Array.from(wonSet),
    recentRuns: [nextEntry, ...current.recentRuns].slice(0, 8),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));
    } catch {
      // Ignore quota or sandbox errors cleanly
    }
  }

  return nextHistory;
}

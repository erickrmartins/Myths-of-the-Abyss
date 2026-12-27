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
    const parsed = JSON.parse(raw) as RunState;
    if (
      parsed &&
      typeof parsed.seed === 'number' &&
      parsed.character &&
      Array.isArray(parsed.mythOrder) &&
      PERSISTABLE_PHASES.has(parsed.phase)
    ) {
      return parsed;
    }
    return null;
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

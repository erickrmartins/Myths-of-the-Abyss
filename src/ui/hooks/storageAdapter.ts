import type { RunPhase, RunState } from '../../core/types';

export const SAVE_STORAGE_KEY = 'shadow_myths_run_v1';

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
 * or terminal states. Clears storage automatically on START, VICTORY, and DEFEAT.
 */
export function syncRunPersistence(state: RunState): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const storage = window.localStorage;
    if (!storage) {
      return;
    }
    if (
      state.phase === 'START' ||
      state.phase === 'VICTORY' ||
      state.phase === 'DEFEAT'
    ) {
      storage.removeItem(SAVE_STORAGE_KEY);
      return;
    }
    if (PERSISTABLE_PHASES.has(state.phase)) {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota or sandboxed iframe SecurityError gracefully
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
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore cleanly
  }
}

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { GAME_CATALOGS } from '../../src/data';
import {
  clearSavedRun,
  loadSavedRun,
  SAVE_STORAGE_KEY,
  syncRunPersistence,
} from '../../src/ui/hooks/storageAdapter';
import { resolveContinueStrategy } from '../../src/ui/screens/StartScreen';

function installMemoryStorageMock() {
  const store = new Map<string, string>();
  const storage = {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, val: string) => {
      store.set(key, val);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
  vi.stubGlobal('window', { localStorage: storage });
  return { store, storage };
}

describe('storageAdapter persistence (#3)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not erase active saved run when START phase syncs on reload/mount (#3)', () => {
    const { store } = installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    expect(mapState.phase).toBe('MAP');

    expect(syncRunPersistence(mapState)).toBe(true);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(true);

    const freshMountIdleState = createInitialRunState(GAME_CATALOGS, 'shadow', 1);
    expect(syncRunPersistence(freshMountIdleState)).toBe(true);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(true);
    expect(loadSavedRun()?.seed).toBe(77);

    const defeatState = { ...mapState, phase: 'DEFEAT' as const };
    syncRunPersistence(defeatState);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(false);

    syncRunPersistence(mapState);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(true);
    clearSavedRun();
    expect(store.has(SAVE_STORAGE_KEY)).toBe(false);
  });

  it('prioritizes in-memory paused combat session over saved disk checkpoint (#50)', () => {
    expect(resolveContinueStrategy(true, 'COMBAT', true)).toBe('RESUME_MEMORY');
    expect(resolveContinueStrategy(true, 'COMBAT', false)).toBe('RESUME_MEMORY');
    expect(resolveContinueStrategy(false, 'START', true)).toBe('LOAD_SAVED');
    expect(resolveContinueStrategy(true, 'VICTORY', true)).toBe('LOAD_SAVED');
    expect(resolveContinueStrategy(false, 'START', false)).toBe('NONE');
  });
});

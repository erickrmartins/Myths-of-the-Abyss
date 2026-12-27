import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { GAME_CATALOGS } from '../../src/data';
import {
  clearSavedRun,
  isValidSavedRun,
  loadSavedRun,
  SAVE_STORAGE_KEY,
  syncRunPersistence,
} from '../../src/ui/hooks/storageAdapter';
import {
  safeGetStorageItem,
  safeRemoveStorageItem,
  safeSetStorageItem,
} from '../../src/ui/hooks/safeStorage';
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

  it('validates saved run schema strictly and preserves memory resume if storage fails (#17)', () => {
    const { store } = installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 42),
      { type: 'START_RUN', raceId: 'shadow', seed: 42 },
      GAME_CATALOGS
    );
    expect(isValidSavedRun(mapState)).toBe(true);
    store.set(SAVE_STORAGE_KEY, JSON.stringify(mapState));
    expect(loadSavedRun()?.seed).toBe(42);

    expect(isValidSavedRun(null)).toBe(false);
    expect(isValidSavedRun({ ...mapState, phase: 'COMBAT' })).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        character: { ...mapState.character, hp: 0 },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        character: { ...mapState.character, hp: mapState.character.maxHp + 5 },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        character: { ...mapState.character, deck: [] },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        character: { ...mapState.character, deck: [{ id: 'broken' }] },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        character: { ...mapState.character, stats: { strength: 1 } },
      })
    ).toBe(false);
    expect(isValidSavedRun({ ...mapState, phase: 'SHOP', shopState: null })).toBe(false);
    expect(
      isValidSavedRun({
        ...mapState,
        phase: 'SHOP',
        shopState: { cardOffers: [{ broken: true }], relicOffers: [], cardRemovalPrice: 40, cardRemoved: false },
      })
    ).toBe(false);
    expect(isValidSavedRun({ ...mapState, phase: 'EVENT', eventState: null })).toBe(false);
    expect(isValidSavedRun({ ...mapState, phase: 'PREPARATION', preparationState: null })).toBe(false);
    expect(isValidSavedRun({ ...mapState, phase: 'DIVINE_CHOICE', divineChoices: [] })).toBe(false);

    store.set(SAVE_STORAGE_KEY, '{"seed":1,"phase":"SHOP"}');
    expect(loadSavedRun()).toBeNull();

    // If localStorage fails when saveAndReturnToMenu runs, in-memory continuation still remains reachable
    const win = {};
    Object.defineProperty(win, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
    vi.stubGlobal('window', win);
    expect(syncRunPersistence(mapState)).toBe(false);
    expect(resolveContinueStrategy(true, mapState.phase, Boolean(loadSavedRun()))).toBe(
      'RESUME_MEMORY'
    );
  });

  it('handles sandboxed SecurityError storage getter safely in safeStorage wrapper (#54)', () => {
    const win = {};
    Object.defineProperty(win, 'localStorage', {
      get() {
        throw new DOMException('Blocked by sandboxed iframe', 'SecurityError');
      },
    });
    vi.stubGlobal('window', win);

    expect(safeGetStorageItem(SAVE_STORAGE_KEY)).toBeNull();
    expect(safeSetStorageItem(SAVE_STORAGE_KEY, 'x')).toBe(false);
    expect(safeRemoveStorageItem(SAVE_STORAGE_KEY)).toBe(false);
  });
});

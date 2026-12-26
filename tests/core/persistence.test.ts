import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { GAME_CATALOGS } from '../../src/data';
import {
  isSoundMuted,
  playCombatSfx,
  resetAudioMuteCacheForTests,
  setSoundMuted,
} from '../../src/ui/audio/soundEngine';
import {
  clearSavedRun,
  isValidSavedRun,
  loadRunHistory,
  loadSavedRun,
  recordCompletedRun,
  SAVE_STORAGE_KEY,
  syncRunPersistence,
} from '../../src/ui/hooks/storageAdapter';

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

function installThrowingStorageMock() {
  const win = {};
  Object.defineProperty(win, 'localStorage', {
    get() {
      throw new DOMException('Blocked in sandboxed iframe', 'SecurityError');
    },
  });
  vi.stubGlobal('window', win);
}

describe('storageAdapter, safeStorage & soundEngine safety (#3, #17, #54)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetAudioMuteCacheForTests();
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

    // Simulates GameProvider mount initializing idle START state: save MUST survive (#3)
    const freshMountIdleState = createInitialRunState(GAME_CATALOGS, 'shadow', 1);
    expect(syncRunPersistence(freshMountIdleState)).toBe(true);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(true);
    expect(loadSavedRun()?.seed).toBe(77);

    // Terminal phase VICTORY / DEFEAT / explicit clearSavedRun DOES clear save
    const defeatState = { ...mapState, phase: 'DEFEAT' as const };
    syncRunPersistence(defeatState);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(false);

    syncRunPersistence(mapState);
    expect(store.has(SAVE_STORAGE_KEY)).toBe(true);
    clearSavedRun();
    expect(store.has(SAVE_STORAGE_KEY)).toBe(false);
  });

  it('validates saved run schema strictly and rejects corrupted/incomplete payloads (#17)', () => {
    const { store } = installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 42),
      { type: 'START_RUN', raceId: 'shadow', seed: 42 },
      GAME_CATALOGS
    );
    expect(isValidSavedRun(mapState)).toBe(true);
    store.set(SAVE_STORAGE_KEY, JSON.stringify(mapState));
    expect(loadSavedRun()?.seed).toBe(42);

    // Reject dead/overhealed hp, missing stats, empty deck, non-persistable phase, malformed cards, and missing substate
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
    expect(
      isValidSavedRun({ ...mapState, phase: 'PREPARATION', preparationState: null })
    ).toBe(false);
    expect(
      isValidSavedRun({ ...mapState, phase: 'DIVINE_CHOICE', divineChoices: [] })
    ).toBe(false);

    store.set(SAVE_STORAGE_KEY, '{"seed":1,"phase":"SHOP"}');
    expect(loadSavedRun()).toBeNull();
  });

  it('survives SecurityError on window.localStorage in soundEngine and storageAdapter (#54)', () => {
    installThrowingStorageMock();

    expect(() => isSoundMuted()).not.toThrow();
    expect(isSoundMuted()).toBe(false);
    expect(() => setSoundMuted(true)).not.toThrow();
    expect(isSoundMuted()).toBe(true); // Cached in memory even when storage blocked!
    expect(() => playCombatSfx('ATTACK')).not.toThrow();

    // Also verify cached memory read avoids hitting localStorage on subsequent checks
    vi.unstubAllGlobals();
    resetAudioMuteCacheForTests();
    const { storage } = installMemoryStorageMock();
    expect(isSoundMuted()).toBe(false);
    expect(isSoundMuted()).toBe(false);
    expect(isSoundMuted()).toBe(false);
    expect(storage.getItem).toHaveBeenCalledTimes(1);

    installThrowingStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 99),
      { type: 'START_RUN', raceId: 'shadow', seed: 99 },
      GAME_CATALOGS
    );
    expect(() => syncRunPersistence(mapState)).not.toThrow();
    expect(syncRunPersistence(mapState)).toBe(false);
    expect(() => loadSavedRun()).not.toThrow();
    expect(loadSavedRun()).toBeNull();
    expect(() => clearSavedRun()).not.toThrow();
    expect(() => loadRunHistory()).not.toThrow();
    expect(() =>
      recordCompletedRun({
        seed: 99,
        mythsCleared: 0,
        totalMyths: 3,
        finalHp: 0,
        maxHp: 10,
        goldEarned: 0,
        battlesWon: 0,
        eliteWins: 0,
        bossWins: 0,
        divineElementsChosen: [],
        deckSize: 8,
        victory: false,
      })
    ).not.toThrow();
  });
});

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
  HISTORY_STORAGE_KEY,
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

  it('tracks victories/defeats, deduplicates wonMythIds, caps chronicle length, and tolerates corrupt JSON (#19/#36)', () => {
    const { store } = installMemoryStorageMock();

    // Corrupt chronicle payload falls back safely
    store.set(HISTORY_STORAGE_KEY, '{broken-json');
    expect(loadRunHistory()).toEqual({
      victories: 0,
      defeats: 0,
      clearedMythIds: [],
      wonMythIds: [],
      recentRuns: [],
    });

    // Record 9 runs cleanly: keeps 8 recentEntries while accumulating totals & unique wonMythIds
    for (let i = 1; i <= 9; i++) {
      const victory = i % 2 === 1;
      recordCompletedRun({
        seed: 100 + i,
        mythsCleared: victory ? 3 : 1,
        totalMyths: 3,
        finalHp: victory ? 12 : 0,
        maxHp: 16,
        goldEarned: 80,
        battlesWon: 12,
        eliteWins: 2,
        bossWins: victory ? 3 : 0,
        divineElementsChosen: ['deity_hephaestus'],
        deckSize: 12,
        victory,
        mythOrder: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
        clearedMythIds: victory
          ? ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok']
          : ['myth_daedalus'],
        challengePactIds: victory ? ['PACT_HASTE'] : [],
      });
    }

    const history = loadRunHistory();
    expect(history.victories).toBe(5);
    expect(history.defeats).toBe(4);
    expect(history.wonMythIds).toEqual(['myth_daedalus', 'myth_odyssey', 'myth_ragnarok']);
    expect(history.recentRuns.length).toBe(8);
    expect(history.recentRuns[0].seed).toBe(109);
  });

  it('round-trips MAP, REWARD, SHOP, PREPARATION, EVENT, and DIVINE_CHOICE checkpoints while ignoring COMBAT (#3/#50)', () => {
    installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    expect(syncRunPersistence(mapState)).toBe(true);
    expect(loadSavedRun()?.phase).toBe('MAP');

    // COMBAT does not overwrite prior MAP checkpoint in storage
    const firstNode = mapState.currentMapNodes.find((n) => n.unlocked)!;
    const combatState = runReducer(
      mapState,
      { type: 'SELECT_MAP_NODE', nodeId: firstNode.id },
      GAME_CATALOGS
    );
    expect(combatState.phase).toBe('COMBAT');
    expect(syncRunPersistence(combatState)).toBe(true);
    expect(loadSavedRun()?.phase).toBe('MAP');

    // Non-combat phases round-trip cleanly through syncRunPersistence -> loadSavedRun
    const rewardState = {
      ...mapState,
      phase: 'REWARD' as const,
      pendingReward: {
        gold: 15,
        goldClaimed: false,
        cardChoices: [GAME_CATALOGS.cards.starter_strike],
        cardClaimed: false,
        relicClaimed: false,
        isElite: false,
        isBoss: false,
        grantsDivineChoice: false,
      },
    };
    const shopState = {
      ...mapState,
      phase: 'SHOP' as const,
      shopState: {
        cardOffers: [
          { offerId: 'c1', card: GAME_CATALOGS.cards.starter_strike, price: 30, sold: false },
        ],
        relicOffers: [],
        cardRemovalPrice: 40,
        cardRemoved: false,
      },
    };
    const prepState = {
      ...mapState,
      phase: 'PREPARATION' as const,
      preparationState: { healUsed: false, gachaUsed: false },
    };
    const eventState = {
      ...mapState,
      phase: 'EVENT' as const,
      eventState: { event: Object.values(GAME_CATALOGS.events)[0] },
    };
    const divineState = {
      ...mapState,
      phase: 'DIVINE_CHOICE' as const,
      divineChoices: Object.values(GAME_CATALOGS.divineElements).slice(0, 4),
    };

    for (const checkpoint of [rewardState, shopState, prepState, eventState, divineState]) {
      expect(syncRunPersistence(checkpoint)).toBe(true);
      expect(loadSavedRun()?.phase).toBe(checkpoint.phase);
    }
  });
});

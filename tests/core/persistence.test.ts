import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  migrateRunHistory,
  migrateSavedRun,
} from '../../src/core/persistence/migrations';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { GAME_CATALOGS } from '../../src/data';
import {
  clearSavedRun,
  createEmptyRunHistory,
  HISTORY_SCHEMA_VERSION,
  HISTORY_STORAGE_KEY,
  isValidSavedRun,
  loadRunHistory,
  loadSavedRun,
  mergeCodexDiscovery,
  recordCodexDiscovery,
  recordCompletedRun,
  SAVE_SCHEMA_VERSION,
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

  it('tracks victories/defeats, deduplicates wonMythIds, caps chronicle length, and tolerates corrupt JSON (#19/#36)', () => {
    const { store } = installMemoryStorageMock();

    store.set(HISTORY_STORAGE_KEY, '{broken-json');
    expect(loadRunHistory()).toEqual(createEmptyRunHistory());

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

  it('round-trips MAP, REWARD, SHOP, PREPARATION, EVENT, and DIVINE_CHOICE checkpoints while ignoring COMBAT (#19/#50)', () => {
    installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    expect(syncRunPersistence(mapState)).toBe(true);
    expect(loadSavedRun()?.phase).toBe('MAP');

    const firstNode = mapState.currentMapNodes.find((n) => n.unlocked)!;
    const combatState = runReducer(
      mapState,
      { type: 'SELECT_MAP_NODE', nodeId: firstNode.id },
      GAME_CATALOGS
    );
    expect(combatState.phase).toBe('COMBAT');
    expect(syncRunPersistence(combatState)).toBe(true);
    expect(loadSavedRun()?.phase).toBe('MAP');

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

  it('migrates legacy v1 payloads (without schemaVersion) across all 6 persistable phases and hydrates catalogs (#115)', () => {
    const { store } = installMemoryStorageMock();

    expect(SAVE_SCHEMA_VERSION).toBe(3);
    expect(HISTORY_SCHEMA_VERSION).toBe(2);

    const baseState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );

    const firstEvent = Object.values(GAME_CATALOGS.events)[0];
    const firstDivine = Object.values(GAME_CATALOGS.divineElements)[0];

    // Legacy v1 base without schemaVersion and optional collection fields added in newer versions
    const makeLegacyV1Base = (phase: 'MAP' | 'REWARD' | 'SHOP' | 'PREPARATION' | 'EVENT' | 'DIVINE_CHOICE') => {
      const {
        usedRelicEffectIds: _u,
        modifierIds: _m,
        challengePactIds: _c,
        divineChoices: _d,
        ...restRun
      } = baseState;
      const {
        divineElementIds: _de,
        relics: _r,
        mutationIds: _mu,
        ...restChar
      } = baseState.character;

      return {
        ...restRun,
        phase,
        character: {
          ...restChar,
          // Minimal card stub hydrated from catalogs
          deck: [{ id: 'starter_strike' }],
        },
      };
    };

    const legacyMap = makeLegacyV1Base('MAP');
    const legacyMapWithRelic = {
      ...legacyMap,
      character: {
        ...legacyMap.character,
        relics: [
          {
            id: 'relic-visual_thread_ariadne-relic_effect_map_bypass',
            effectId: 'relic_effect_map_bypass',
            name: 'Fio de Ariadne',
          },
        ],
      },
    };

    const legacyReward = {
      ...makeLegacyV1Base('REWARD'),
      pendingReward: {
        gold: 25,
        cardChoices: [{ id: 'starter_defend' }],
      },
    };

    const legacyShop = {
      ...makeLegacyV1Base('SHOP'),
      shopState: {
        cardOffers: [{ offerId: 'c1', card: { id: 'starter_strike' }, price: 30, sold: false }],
        relicOffers: [
          {
            offerId: 'r1',
            relic: {
              id: 'relic-visual_daedalus_gear-relic_effect_start_block',
              effectId: 'relic_effect_start_block',
              name: 'Engrenagem de Dédalo',
            },
            price: 75,
            sold: false,
          },
        ],
        cardRemovalPrice: 40,
        cardRemoved: false,
      },
    };

    const legacyPrep = {
      ...makeLegacyV1Base('PREPARATION'),
      preparationState: {
        healUsed: false,
        gachaUsed: true,
        gachaFeedback: {
          resolved: true,
          discardedCardName: 'Golpe Sombrio',
          wonCard: { id: 'starter_arcane_bolt' },
        },
      },
    };

    const legacyEvent = {
      ...makeLegacyV1Base('EVENT'),
      eventState: {
        event: { id: firstEvent.id },
      },
    };

    const legacyDivine = {
      ...makeLegacyV1Base('DIVINE_CHOICE'),
      divineChoices: [{ id: firstDivine.id }],
    };

    for (const legacyPayload of [
      legacyMapWithRelic,
      legacyReward,
      legacyShop,
      legacyPrep,
      legacyEvent,
      legacyDivine,
    ]) {
      store.set(SAVE_STORAGE_KEY, JSON.stringify(legacyPayload));
      const loaded = loadSavedRun(GAME_CATALOGS);
      expect(loaded).not.toBeNull();
      expect(loaded!.phase).toBe(legacyPayload.phase);
      expect('schemaVersion' in loaded!).toBe(false);
      expect(loaded!.usedRelicEffectIds).toEqual([]);
      expect(loaded!.modifierIds).toEqual([]);
      expect(loaded!.challengePactIds).toEqual([]);
      expect(loaded!.character.divineElementIds).toEqual([]);
      expect(loaded!.character.mutationIds).toEqual([]);
      expect(loaded!.character.deck[0]).toEqual({
        uid: 'c-1-starter_strike',
        cardId: 'starter_strike',
      });
    }

    // Verify specific catalog hydrations
    store.set(SAVE_STORAGE_KEY, JSON.stringify(legacyMapWithRelic));
    const loadedMap = loadSavedRun(GAME_CATALOGS)!;
    expect(loadedMap.character.relics[0].hookType).toBe('MAP_BYPASS');
    expect(loadedMap.character.relics[0].remainingUses).toBe(3);
    expect(loadedMap.character.relics[0].visualId).toBe('visual_thread_ariadne');

    store.set(SAVE_STORAGE_KEY, JSON.stringify(legacyEvent));
    const loadedEvent = loadSavedRun(GAME_CATALOGS)!;
    expect(loadedEvent.eventState?.event.title).toBe(firstEvent.title);
    expect(loadedEvent.eventState?.event.choices.length).toBe(firstEvent.choices.length);

    store.set(SAVE_STORAGE_KEY, JSON.stringify(legacyDivine));
    const loadedDivine = loadSavedRun(GAME_CATALOGS)!;
    expect(loadedDivine.divineChoices[0]).toEqual(firstDivine);

    // Non-record input returns null in pure migrateSavedRun
    expect(migrateSavedRun(null, GAME_CATALOGS)).toBeNull();
    expect(migrateSavedRun(['array'], GAME_CATALOGS)).toBeNull();
  });

  it('migrates v1 RunHistoryState, sanitizes entries, discards malformed recentRuns, and strips schemaVersion (#115)', () => {
    const { store } = installMemoryStorageMock();

    const v1Entries = Array.from({ length: 10 }, (_, idx) => ({
      seed: 200 + idx,
      victory: idx % 2 === 0,
      mythOrder: idx === 0 ? undefined : ['myth_daedalus', 999],
      clearedMythIds: ['myth_daedalus', null],
      challengePactIds: ['PACT_HASTE', 'LEGACY_INVALID_PACT'],
      mythsCleared: idx % 2 === 0 ? 3 : 1,
      battlesWon: 10 + idx,
    }));

    const v1HistoryPayload = {
      victories: 5,
      defeats: 5,
      clearedMythIds: ['myth_daedalus', 123, 'myth_daedalus'],
      wonMythIds: ['myth_odyssey', false],
      recentRuns: [
        null,
        'invalid-string-entry',
        { seed: 'not-a-number', victory: true, mythsCleared: 1, battlesWon: 1 },
        { seed: 99, victory: 'yes', mythsCleared: 1, battlesWon: 1 },
        { seed: 99, victory: true, mythsCleared: -1, battlesWon: 1 },
        { seed: 99, victory: true, mythsCleared: 1 }, // missing battlesWon
        ...v1Entries,
      ],
    };

    store.set(HISTORY_STORAGE_KEY, JSON.stringify(v1HistoryPayload));
    const migrated = loadRunHistory();

    expect('schemaVersion' in migrated).toBe(false);
    expect(migrated.victories).toBe(5);
    expect(migrated.defeats).toBe(5);
    expect(migrated.clearedMythIds).toEqual(['myth_daedalus']);
    expect(migrated.wonMythIds).toEqual(['myth_odyssey']);
    expect(migrated.recentRuns).toHaveLength(8);
    expect(migrated.recentRuns[0]).toEqual({
      seed: 200,
      victory: true,
      mythOrder: [],
      clearedMythIds: ['myth_daedalus'],
      challengePactIds: ['PACT_HASTE'],
      mythsCleared: 3,
      battlesWon: 10,
    });
    expect(migrated.recentRuns[1].mythOrder).toEqual(['myth_daedalus']);
  });

  it('persists explicit schemaVersion in SAVE_STORAGE_KEY and HISTORY_STORAGE_KEY with clean round-trip (#115)', () => {
    const { store } = installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 88),
      { type: 'START_RUN', raceId: 'shadow', seed: 88, challengePactIds: ['PACT_HASTE'] },
      GAME_CATALOGS
    );

    expect(syncRunPersistence(mapState)).toBe(true);
    const rawSaved = JSON.parse(store.get(SAVE_STORAGE_KEY)!) as Record<string, unknown>;
    expect(rawSaved.schemaVersion).toBe(SAVE_SCHEMA_VERSION);

    const loadedRun = loadSavedRun(GAME_CATALOGS);
    expect(loadedRun).not.toBeNull();
    expect('schemaVersion' in loadedRun!).toBe(false);
    expect(loadedRun).toEqual(mapState);

    const recorded = recordCompletedRun({
      seed: 88,
      mythsCleared: 3,
      totalMyths: 3,
      finalHp: 20,
      maxHp: 30,
      goldEarned: 120,
      battlesWon: 15,
      eliteWins: 3,
      bossWins: 3,
      divineElementsChosen: ['deity_hephaestus'],
      deckSize: 12,
      victory: true,
      mythOrder: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
      clearedMythIds: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
      challengePactIds: ['PACT_HASTE'],
    });

    const rawHistory = JSON.parse(store.get(HISTORY_STORAGE_KEY)!) as Record<string, unknown>;
    expect(rawHistory.schemaVersion).toBe(HISTORY_SCHEMA_VERSION);

    const loadedHistory = loadRunHistory();
    expect('schemaVersion' in loadedHistory).toBe(false);
    expect(loadedHistory).toEqual(recorded);
  });

  it('rejects future, negative, non-integer, or non-numeric schemaVersion and corrupt JSON gracefully (#115)', () => {
    const { store } = installMemoryStorageMock();

    const mapState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 55),
      { type: 'START_RUN', raceId: 'shadow', seed: 55 },
      GAME_CATALOGS
    );

    const invalidVersions: unknown[] = [999, SAVE_SCHEMA_VERSION + 1, 0, -1, 1.5, '2', null];
    for (const badVersion of invalidVersions) {
      const payload = { ...mapState, schemaVersion: badVersion };
      expect(migrateSavedRun(payload, GAME_CATALOGS)).toBeNull();
      expect(isValidSavedRun(payload)).toBe(false);
      store.set(SAVE_STORAGE_KEY, JSON.stringify(payload));
      expect(loadSavedRun(GAME_CATALOGS)).toBeNull();

      const historyPayload = {
        victories: 2,
        defeats: 1,
        clearedMythIds: ['myth_daedalus'],
        wonMythIds: ['myth_daedalus'],
        recentRuns: [],
        schemaVersion: badVersion,
      };
      expect(migrateRunHistory(historyPayload)).toEqual(createEmptyRunHistory());
      store.set(HISTORY_STORAGE_KEY, JSON.stringify(historyPayload));
      expect(loadRunHistory()).toEqual(createEmptyRunHistory());
    }

    store.set(SAVE_STORAGE_KEY, '{corrupt-json');
    expect(loadSavedRun(GAME_CATALOGS)).toBeNull();

    store.set(HISTORY_STORAGE_KEY, '{corrupt-json');
    expect(loadRunHistory()).toEqual(createEmptyRunHistory());
  });

  it('round-trips saved runs started with Opening Echoes (echo_fractured_oath and echo_berserk_spark) (#108)', () => {
    installMemoryStorageMock();

    const oathState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 314),
      {
        type: 'START_RUN',
        raceId: 'shadow',
        seed: 314,
        openingEchoId: 'echo_fractured_oath',
      },
      GAME_CATALOGS
    );
    expect(oathState.character.hp).toBe(5);
    expect(oathState.character.maxHp).toBe(8);
    expect(oathState.character.relics).toHaveLength(1);
    expect(oathState.usedRelicEffectIds).toEqual([
      oathState.character.relics[0].effectId,
    ]);

    expect(syncRunPersistence(oathState)).toBe(true);
    const loadedOath = loadSavedRun(GAME_CATALOGS);
    expect(loadedOath).not.toBeNull();
    expect(loadedOath).toEqual(oathState);

    const sparkState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 315),
      {
        type: 'START_RUN',
        raceId: 'shadow',
        seed: 315,
        openingEchoId: 'echo_berserk_spark',
      },
      GAME_CATALOGS
    );
    expect(sparkState.character.maxHp).toBe(8);
    expect(sparkState.character.hp).toBe(8);
    expect(sparkState.character.gold).toBe(25);
    expect(sparkState.character.stats.strength).toBe(2);

    expect(syncRunPersistence(sparkState)).toBe(true);
    const loadedSpark = loadSavedRun(GAME_CATALOGS);
    expect(loadedSpark).not.toBeNull();
    expect(loadedSpark).toEqual(sparkState);
  });

  it('blocks prototype-key catalog lookups, strips dangerous JSON keys, and validates hardened substate fields (#115)', () => {
    const { store } = installMemoryStorageMock();
    const baseState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 88),
      { type: 'START_RUN', raceId: 'shadow', seed: 88 },
      GAME_CATALOGS
    );

    const protoEventRaw = JSON.stringify({
      ...baseState,
      phase: 'EVENT',
      eventState: {
        event: {
          id: 'toString',
          choices: [{ id: 'c1', outcome: {} }],
        },
      },
    });
    const migratedProtoEvent = migrateSavedRun(JSON.parse(protoEventRaw), GAME_CATALOGS) as Record<
      string,
      unknown
    >;
    expect(migratedProtoEvent).not.toBeNull();
    const migratedEvtObj = migratedProtoEvent.eventState as { event: Record<string, unknown> };
    expect(migratedEvtObj.event.title).toBeUndefined();
    expect(isValidSavedRun(migratedProtoEvent)).toBe(false);

    const protoRelicPayload = {
      ...baseState,
      character: {
        ...baseState.character,
        relics: [{ id: 'r1', effectId: 'constructor', name: 'x' }],
      },
    };
    const migratedProtoRelic = migrateSavedRun(protoRelicPayload, GAME_CATALOGS);
    expect(isValidSavedRun(migratedProtoRelic)).toBe(false);

    const pollutedJson =
      '{"__proto__":{"polluted":true},"seed":88,"phase":"MAP","rng":{"state":12},"mythOrder":["myth_daedalus"],"currentMythIndex":0,"currentMapNodes":[],"currentNodeId":null,"battlesInCurrentMyth":0,"totalBattlesWon":0,"eliteWins":0,"bossWins":0,"goldEarned":0,"usedRelicEffectIds":[],"modifierIds":[],"character":' +
      JSON.stringify(baseState.character) +
      '}';
    store.set(SAVE_STORAGE_KEY, pollutedJson);
    const loadedClean = loadSavedRun(GAME_CATALOGS) as unknown as Record<string, unknown>;
    expect(loadedClean).not.toBeNull();
    expect(Object.prototype.hasOwnProperty.call(loadedClean, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    expect(isValidSavedRun({ ...baseState, currentNodeId: 123 })).toBe(false);
    expect(
      isValidSavedRun({
        ...baseState,
        currentMapNodes: baseState.currentMapNodes.map((node, i) =>
          i === 0 ? { ...node, type: 'UNKNOWN_NODE' } : node
        ),
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...baseState,
        phase: 'REWARD',
        pendingReward: {
          gold: 15,
          goldClaimed: 'false',
          cardChoices: [GAME_CATALOGS.cards.starter_strike],
          cardClaimed: false,
          relicClaimed: false,
          isElite: false,
          isBoss: false,
          grantsDivineChoice: false,
        },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...baseState,
        phase: 'SHOP',
        shopState: {
          cardOffers: [],
          relicOffers: [],
          cardRemovalPrice: 40,
          cardRemoved: false,
          rerollPrice: 'abc',
        },
      })
    ).toBe(false);
    expect(
      isValidSavedRun({
        ...baseState,
        phase: 'DIVINE_CHOICE',
        divineChoices: [{ id: 'd1', mythId: 'myth_daedalus', deityName: 'Zeus', elementName: 'Raio' }],
      })
    ).toBe(false);

    // Legacy v1 saves carrying deprecated modifierIds strings remain valid and loadable (#116)
    const legacyWithModifiers = {
      ...baseState,
      modifierIds: ['mod_thread_focus', 'mod_jormungandr_pact'],
    };
    const migratedModRun = migrateSavedRun(legacyWithModifiers, GAME_CATALOGS) as
      | { modifierIds: string[] }
      | null;
    expect(migratedModRun).not.toBeNull();
    expect(migratedModRun!.modifierIds).toEqual(['mod_thread_focus', 'mod_jormungandr_pact']);
  });

  it('persists Códice Abissal discoveries retrocompatibly across legacy histories and preserves them on run completion (#109)', () => {
    const { store } = installMemoryStorageMock();

    // Legacy v1 history without Codex fields normalizes cleanly with empty arrays
    store.set(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        victories: 1,
        defeats: 2,
        clearedMythIds: ['myth_daedalus'],
        wonMythIds: ['myth_daedalus'],
        recentRuns: [],
      })
    );
    const loadedV1 = loadRunHistory();
    expect(loadedV1.encounteredEnemyIds).toEqual([]);
    expect(loadedV1.defeatedEnemyIds).toEqual([]);
    expect(loadedV1.seenCardIds).toEqual([]);
    expect(loadedV1.seenRelicVisualIds).toEqual([]);
    expect(loadedV1.seenDivineElementIds).toEqual([]);

    // Incremental discovery merges without duplicates and preserves existing reference on no-op
    const firstMerge = mergeCodexDiscovery(loadedV1, {
      encounteredEnemyIds: ['minotauro', 'tributo_perdido', '__proto__'],
      seenCardIds: ['starter_strike'],
    });
    expect(firstMerge.encounteredEnemyIds).toEqual(['minotauro', 'tributo_perdido']);
    expect(mergeCodexDiscovery(firstMerge, { encounteredEnemyIds: ['minotauro'] })).toBe(
      firstMerge
    );

    const persisted = recordCodexDiscovery({
      encounteredEnemyIds: ['minotauro'],
      defeatedEnemyIds: ['tributo_perdido'],
      seenCardIds: ['starter_strike', 'daedalus_bronze_slash'],
      seenRelicVisualIds: ['visual_daedalus_gear'],
      seenDivineElementIds: ['deity_hephaestus'],
    });
    expect(persisted.encounteredEnemyIds).toEqual(['minotauro']);
    expect(persisted.defeatedEnemyIds).toEqual(['tributo_perdido']);
    expect(persisted.seenCardIds).toEqual(['starter_strike', 'daedalus_bronze_slash']);

    // Completing a run preserves all Codex discoveries
    const afterRun = recordCompletedRun({
      seed: 901,
      mythsCleared: 1,
      totalMyths: 3,
      finalHp: 0,
      maxHp: 20,
      goldEarned: 35,
      battlesWon: 5,
      eliteWins: 1,
      bossWins: 0,
      divineElementsChosen: ['deity_hephaestus'],
      deckSize: 10,
      victory: false,
    });
    expect(afterRun.encounteredEnemyIds).toEqual(['minotauro']);
    expect(afterRun.defeatedEnemyIds).toEqual(['tributo_perdido']);
    expect(afterRun.seenDivineElementIds).toEqual(['deity_hephaestus']);
  });

  it('persists Wave 2 state cleanly across save/load round-trips: keyCharges (#104), upgraded cards (#105), and preparedOfferingId (#112)', () => {
    installMemoryStorageMock();

    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    state = {
      ...state,
      preparedOfferingId: 'offering_icarus_oil',
      character: {
        ...state.character,
        keyCharges: 0,
        deck: state.character.deck.map((entry, idx) =>
          idx === 0 ? { ...entry, upgraded: true } : entry
        ),
      },
    };

    expect(isValidSavedRun(state)).toBe(true);
    expect(syncRunPersistence(state)).toBe(true);
    const loaded = loadSavedRun(GAME_CATALOGS);
    expect(loaded).not.toBeNull();
    expect(loaded!.character.keyCharges).toBe(0);
    expect(loaded!.character.deck[0].upgraded).toBe(true);
    expect(loaded!.preparedOfferingId).toBe('offering_icarus_oil');

    // Legacy v1/v2 saves missing keyCharges safely default keyCharges -> 1
    const v1Like = { ...state, character: { ...state.character } };
    delete (v1Like.character as Partial<typeof v1Like.character>).keyCharges;
    const migrated = migrateSavedRun(v1Like, GAME_CATALOGS) as typeof state | null;
    expect(migrated).not.toBeNull();
    expect(migrated!.character.keyCharges).toBe(1);
  });

  it('tracks hasClearedMythWithMutation & Option B filtering across chronicle and save round-trips (#113)', () => {
    installMemoryStorageMock();

    // START_RUN filters out Option A EVENT-only mutations and enforces max 2 Option B mutations
    const run = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      {
        type: 'START_RUN',
        raceId: 'shadow',
        seed: 77,
        mutationIds: ['mut_ash_essence', 'mut_glass_stigma', 'mut_hollow_rift', 'mut_key_weight'],
        enableMutationEvents: true,
      },
      GAME_CATALOGS
    );
    expect(run.character.mutationIds).toEqual(['mut_ash_essence', 'mut_hollow_rift']);
    expect(run.allowMutationEvents).toBe(true);
    expect(isValidSavedRun(run)).toBe(true);

    // Defeating 0 myths carrying a mutation does NOT unlock Option A
    const historyZero = recordCompletedRun({
      seed: 10,
      mythsCleared: 0,
      totalMyths: 3,
      finalHp: 0,
      maxHp: 20,
      goldEarned: 15,
      battlesWon: 2,
      eliteWins: 0,
      bossWins: 0,
      divineElementsChosen: [],
      deckSize: 8,
      victory: false,
      clearedMythIds: [],
      mutationIds: ['mut_ash_essence'],
    });
    expect(historyZero.hasClearedMythWithMutation).toBe(false);

    // Clearing >=1 Myth carrying a Mutation permanently persists hasClearedMythWithMutation
    const historyUnlocked = recordCompletedRun({
      seed: 11,
      mythsCleared: 1,
      totalMyths: 3,
      finalHp: 0,
      maxHp: 20,
      goldEarned: 45,
      battlesWon: 6,
      eliteWins: 1,
      bossWins: 1,
      divineElementsChosen: ['deity_hephaestus'],
      deckSize: 11,
      victory: false,
      clearedMythIds: ['myth_daedalus'],
      mutationIds: ['mut_ash_essence'],
    });
    expect(historyUnlocked.hasClearedMythWithMutation).toBe(true);
    expect(historyUnlocked.recentRuns[0].mutationIds).toEqual(['mut_ash_essence']);
    expect(loadRunHistory().hasClearedMythWithMutation).toBe(true);
  });

  it('skips localStorage re-reads and preserves identity when recordCodexDiscovery receives baseHistory with no new IDs', () => {
    const { storage } = installMemoryStorageMock();
    const initial = recordCodexDiscovery({ seenCardIds: ['starter_strike'] });
    storage.getItem.mockClear();
    storage.setItem.mockClear();

    const unchanged = recordCodexDiscovery({ seenCardIds: ['starter_strike'] }, initial);
    expect(unchanged).toBe(initial);
    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});

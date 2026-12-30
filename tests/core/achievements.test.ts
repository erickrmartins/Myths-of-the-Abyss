import { afterEach, describe, expect, it, vi } from 'vitest';
import { collectTransitionDomainEvents } from '../../src/core/meta/eventTracker';
import {
  applyDomainEventsToMeta,
  createEmptyMetaProgressionState,
} from '../../src/core/meta/metaEngine';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type { GameDomainEvent } from '../../src/core/types';
import { ACHIEVEMENTS, ACHIEVEMENTS_BY_ID, GAME_CATALOGS } from '../../src/data';
import {
  applyEventsToPersistedMeta,
  HISTORY_STORAGE_KEY,
  loadRunHistory,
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

describe('Achievements catalog and tracking engine', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defines exactly 50 unique, non-empty achievements spanning all 7 categories and valid difficulties', () => {
    expect(ACHIEVEMENTS).toHaveLength(50);

    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    expect(ids.size).toBe(50);

    const categories = new Set(ACHIEVEMENTS.map((a) => a.category));
    expect(categories.size).toBe(7);

    const difficulties = new Set(ACHIEVEMENTS.map((a) => a.difficulty));
    expect(difficulties).toEqual(new Set(['EASY', 'MEDIUM', 'HARD', 'MYTHIC']));

    const secretAchievements = ACHIEVEMENTS.filter((a) => a.secret);
    expect(secretAchievements.length).toBeGreaterThanOrEqual(4);

    const totalAchievementCoins = ACHIEVEMENTS.reduce((sum, def) => sum + def.rewardCoins, 0);
    expect(totalAchievementCoins).toBe(6400);

    for (const def of ACHIEVEMENTS) {
      expect(def.title.trim().length).toBeGreaterThan(0);
      expect(def.description.trim().length).toBeGreaterThan(0);
      expect(def.rewardCoins).toBeGreaterThan(0);
      expect(def.target).toBeGreaterThanOrEqual(1);
      expect(def.description).not.toMatch(/\b(Grimório|grimório|Bloqueio|bloqueio|Bloqueado)\b/);
    }
  });

  it('tracks instant, cumulative partial progress, and single-grant idempotency across reloads', () => {
    const { store } = installMemoryStorageMock();

    const evStart: GameDomainEvent = {
      type: 'RUN_STARTED',
      runToken: 'run_t1',
      actionKey: 'run_t1:0:START_RUN',
      seed: 101,
      customOrModified: true,
    };
    const res1 = applyEventsToPersistedMeta([evStart]);
    expect(res1.newlyUnlockedIds).toContain('ach_first_step');
    expect(res1.newlyUnlockedIds).toContain('ach_custom_seed');
    expect(res1.coinsGranted).toBe(
      ACHIEVEMENTS_BY_ID.ach_first_step.rewardCoins +
        ACHIEVEMENTS_BY_ID.ach_custom_seed.rewardCoins
    );
    expect(res1.history.meta.abyssalCoins).toBe(75);

    // Re-emitting exact same actionKey never duplicates reward or progress
    const resDup = applyEventsToPersistedMeta([evStart]);
    expect(resDup.newlyUnlockedIds).toEqual([]);
    expect(resDup.coinsGranted).toBe(0);
    expect(loadRunHistory().meta.abyssalCoins).toBe(75);

    // Even a brand new runToken cannot re-award an already unlocked achievement
    const evStart2: GameDomainEvent = {
      type: 'RUN_STARTED',
      runToken: 'run_t2',
      actionKey: 'run_t2:0:START_RUN',
      seed: 202,
      customOrModified: false,
    };
    const res2 = applyEventsToPersistedMeta([evStart2]);
    expect(res2.newlyUnlockedIds).toEqual([]);
    expect(res2.coinsGranted).toBe(0);
    expect(res2.history.meta.abyssalCoins).toBe(75);

    // Partial cumulative progress builds incrementally across combat events and persists
    const statusPartial: GameDomainEvent = {
      type: 'COMBAT_MILESTONES',
      runToken: 'run_t1',
      actionKey: 'run_t1:1:PLAY_CARD:MILESTONE',
      damageDealtDelta: 400,
      maxSingleCardDamage: 12,
      maxBlockReached: 8,
      maxStrengthReached: 2,
      maxXCostSpent: 0,
      maxPowersActive: 1,
      statusesAppliedDelta: { WEAK: 15, POISON: 40, BURN: 20 },
      statusesUsedThisRun: ['WEAK', 'POISON', 'BURN'],
      healedDelta: 30,
      keyModesUsed: ['SEAL'],
      fafnirShieldBroken: false,
    };
    applyEventsToPersistedMeta([statusPartial]);
    const reloaded = loadRunHistory();
    expect(reloaded.meta.counters.weakApplied).toBe(15);
    expect(reloaded.meta.achievements.ach_weak_25?.progress).toBe(15);
    expect(reloaded.meta.achievements.ach_weak_25?.unlocked).toBe(false);
    expect(reloaded.meta.achievements.ach_total_damage_1000?.progress).toBe(400);

    // Crosses threshold cleanly once
    const statusFinish: GameDomainEvent = {
      ...statusPartial,
      actionKey: 'run_t1:2:PLAY_CARD:MILESTONE',
      damageDealtDelta: 650,
      statusesAppliedDelta: { WEAK: 12, POISON: 65, BURN: 85 },
      statusesUsedThisRun: ['WEAK', 'POISON', 'BURN', 'STRENGTH'],
      keyModesUsed: ['SEAL', 'RIFT'],
      maxSingleCardDamage: 27,
      maxBlockReached: 26,
      maxStrengthReached: 11,
      maxXCostSpent: 4,
      maxPowersActive: 3,
      healedDelta: 125,
    };
    const resCross = applyEventsToPersistedMeta([statusFinish]);
    expect(resCross.newlyUnlockedIds).toEqual(
      expect.arrayContaining([
        'ach_weak_25',
        'ach_poison_100',
        'ach_burn_100',
        'ach_four_statuses_run',
        'ach_ancestral_key_seal_and_rift',
        'ach_overkill_hit',
        'ach_heavy_block',
        'ach_strength_10',
        'ach_x_cost_master',
        'ach_power_collector',
        'ach_healer_150',
        'ach_total_damage_1000',
      ])
    );

    expect(store.get(HISTORY_STORAGE_KEY)).toBeTruthy();
  });

  it('unlocks all boss, challenge, exploration, and secret achievements through deterministic domain events', () => {
    let meta = createEmptyMetaProgressionState();
    const events: GameDomainEvent[] = [
      {
        type: 'COMBAT_OPENING_AMBUSH',
        runToken: 'r1',
        actionKey: 'r1:1:AMBUSH',
        blockedCleanly: true,
      },
      {
        type: 'COMBAT_MILESTONES',
        runToken: 'r1',
        actionKey: 'r1:2:FAFNIR',
        damageDealtDelta: 100,
        maxSingleCardDamage: 20,
        maxBlockReached: 10,
        maxStrengthReached: 3,
        maxXCostSpent: 0,
        maxPowersActive: 0,
        statusesAppliedDelta: {},
        statusesUsedThisRun: [],
        healedDelta: 0,
        keyModesUsed: [],
        fafnirShieldBroken: true,
      },
      ...[
        ['minotauro', 'myth_daedalus', 'MINOR'],
        ['yamata_no_orochi', 'myth_orochi', 'MINOR'],
        ['cila', 'myth_odyssey', 'EPIC'],
        ['fafnir', 'myth_volsung', 'EPIC'],
        ['loki', 'myth_ragnarok', 'APOCALYPTIC'],
        ['tifon', 'myth_typhon', 'APOCALYPTIC'],
      ].map(
        ([bossId, mythId, cat], idx) =>
          ({
            type: 'COMBAT_ENDED_VICTORY',
            runToken: 'r1',
            actionKey: `r1:boss_${idx}`,
            isElite: idx === 0,
            isBoss: true,
            isQuickVictory: false,
            enemyCountDefeated: idx === 1 ? 3 : 1,
            defeatedEnemyIds: [bossId],
            bossEnemyId: bossId,
            mythId,
            mythCategory: cat as 'MINOR' | 'EPIC' | 'APOCALYPTIC',
            combatHpLost: idx === 0 ? 0 : 4,
            playerHpRemaining: idx === 3 ? 1 : 18,
            hadEscort: idx === 2,
            hasMutation: idx === 4,
            healedDelta: 0,
          }) satisfies GameDomainEvent
      ),
      {
        type: 'PREPARATION_USED',
        runToken: 'r1',
        actionKey: 'r1:prep',
        mode: 'UPGRADE',
        healedDelta: 0,
        upgradedCount: 5,
      },
      {
        type: 'SHOP_ACTION_USED',
        runToken: 'r1',
        actionKey: 'r1:shop',
        shopVisitPurchases: 3,
        relicCount: 4,
        upgradedCount: 5,
      },
      {
        type: 'MYTH_ENTERED',
        runToken: 'r1',
        actionKey: 'r1:myth2',
        mythIndex: 1,
        mythId: 'myth_odyssey',
        divineCount: 2,
      },
      {
        type: 'MAP_BYPASS_USED',
        runToken: 'r1',
        actionKey: 'r1:bypass',
      },
      {
        type: 'RUN_COMPLETED',
        runToken: 'r1',
        actionKey: 'r1:win',
        victory: true,
        deckSize: 9,
        relicCount: 0,
        pactCount: 2,
        mutationCount: 1,
        wonMythIdsCount: 6,
        defeatedByEvent: false,
      },
      {
        type: 'RUN_COMPLETED',
        runToken: 'r2',
        actionKey: 'r2:loss_event',
        victory: false,
        deckSize: 10,
        relicCount: 1,
        pactCount: 0,
        mutationCount: 0,
        wonMythIdsCount: 6,
        defeatedByEvent: true,
      },
    ];

    const res = applyDomainEventsToMeta(meta, events, ACHIEVEMENTS_BY_ID);
    meta = res.meta;

    for (const id of [
      'ach_first_blood',
      'ach_first_elite',
      'ach_first_boss',
      'ach_act2_arrival',
      'ach_first_victory',
      'ach_first_death',
      'ach_survive_ambush',
      'ach_secret_fafnir_shield',
      'ach_secret_close_call',
      'ach_secret_bypass_node',
      'ach_secret_event_martyr',
      'ach_boss_minotauro',
      'ach_boss_orochi',
      'ach_boss_cila',
      'ach_boss_fafnir',
      'ach_boss_loki',
      'ach_boss_tifon',
      'ach_all_6_myths',
      'ach_flawless_boss',
      'ach_escort_conqueror',
      'ach_minimalist_win',
      'ach_no_relic_win',
      'ach_pact_victory',
      'ach_mutation_conqueror',
      'ach_sanctuary_altar',
      'ach_deck_artisan',
      'ach_shop_spender',
      'ach_relic_hoarder',
      'ach_divine_pact',
    ]) {
      expect(meta.achievements[id]?.unlocked, `Expected ${id} unlocked`).toBe(
        true
      );
      expect(meta.achievements[id]?.rewardClaimed).toBe(true);
    }
  });

  it('extracts domain events directly from real runReducer + combatEngine transitions', () => {
    const idle = createInitialRunState(GAME_CATALOGS, 'shadow', 77);
    const startAction = {
      type: 'START_RUN' as const,
      raceId: 'shadow',
      seed: 77,
      openingBonus: 'GOLD' as const,
      runToken: 'run_real_77',
    };
    const started = runReducer(idle, startAction, GAME_CATALOGS);
    const startEvents = collectTransitionDomainEvents(
      idle,
      startAction,
      started,
      GAME_CATALOGS
    );
    expect(startEvents).toHaveLength(1);
    expect(startEvents[0].type).toBe('RUN_STARTED');

    const firstNode = started.currentMapNodes.find((n) => n.unlocked)!;
    const combatEnterAction = {
      type: 'SELECT_MAP_NODE' as const,
      nodeId: firstNode.id,
    };
    const inCombat = runReducer(started, combatEnterAction, GAME_CATALOGS);
    expect(inCombat.phase).toBe('COMBAT');

    const cardToPlay = inCombat.activeCombat!.hand.find(
      (c) => c.definition.cost <= inCombat.activeCombat!.energy
    )!;
    const targetId = inCombat.activeCombat!.enemies[0].instanceId;
    const playAction = {
      type: 'PLAY_CARD' as const,
      cardInstanceId: cardToPlay.instanceId,
      targetEnemyInstanceId: targetId,
    };
    const afterCard = runReducer(inCombat, playAction, GAME_CATALOGS);
    const combatEvents = collectTransitionDomainEvents(
      inCombat,
      playAction,
      afterCard,
      GAME_CATALOGS
    );
    expect(combatEvents.length).toBeGreaterThanOrEqual(1);
    expect(combatEvents[0].type).toBe('COMBAT_MILESTONES');
  });

  it('triggers Fafnir gold-shield break secret achievement cleanly via real combatEngine hooks', () => {
    const idle = createInitialRunState(GAME_CATALOGS, 'shadow', 88);
    let state = runReducer(
      idle,
      { type: 'START_RUN', raceId: 'shadow', seed: 88, runToken: 'run_fafnir_secret' },
      GAME_CATALOGS
    );
    state = {
      ...state,
      character: {
        ...state.character,
        gold: 120,
        stats: { strength: 150, agility: 5, intellect: 1, constitution: 5 },
        hp: 50,
        maxHp: 50,
      },
      mythOrder: ['myth_volsung'],
      currentMythIndex: 0,
    };
    const prevFafnirState = {
      ...state,
      phase: 'COMBAT' as const,
      activeCombat: {
        turn: 1,
        activeTurnOrder: 'PLAYER_FIRST' as const,
        energy: 3,
        maxEnergy: 3,
        baseMaxEnergy: 3,
        playerBlock: 0,
        playerStatuses: { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 },
        drawPile: [],
        hand: [
          {
            instanceId: 'c-big-hit',
            definition: GAME_CATALOGS.cards.volsung_gram_cleave,
          },
        ],
        discardPile: [],
        exhaustPile: [],
        enemies: [
          {
            instanceId: 'enemy-0-fafnir',
            definitionId: 'fafnir',
            name: 'Fafnir',
            category: 'BOSS' as const,
            hp: 152,
            maxHp: 152,
            agility: 3,
            block: 120,
            retainBlockUntilBroken: true,
            spritePath: './assets/enemies/fafnir.png',
            statuses: { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 },
            intents: GAME_CATALOGS.enemies.fafnir.intents,
            currentIntentIndex: 0,
          },
        ],
        isBossCombat: true,
        isEliteCombat: false,
        outcome: 'ONGOING' as const,
        combatStats: {
          totalDamageDealt: 0,
          maxSingleCardDamage: 0,
          maxBlockReached: 0,
          maxStrengthReached: 150,
          maxXCostSpent: 0,
          maxPowersActive: 0,
          statusesAppliedToEnemies: { POISON: 0, BURN: 0, STRENGTH: 0, WEAK: 0 },
          statusesUsedInCombat: [],
          playerHpLost: 0,
          ambushBlockedCleanly: false,
          fafnirHadRichShield: true,
          fafnirShieldBroken: false,
          totalHealingDone: 0,
        },
        log: [],
      },
    };
    const playAction = {
      type: 'PLAY_CARD' as const,
      cardInstanceId: 'c-big-hit',
      targetEnemyInstanceId: 'enemy-0-fafnir',
    };
    const fafnirCombatState = runReducer(prevFafnirState, playAction, GAME_CATALOGS);

    const events = collectTransitionDomainEvents(
      prevFafnirState,
      playAction,
      fafnirCombatState,
      GAME_CATALOGS
    );
    const evaluated = applyDomainEventsToMeta(
      createEmptyMetaProgressionState(),
      events,
      ACHIEVEMENTS_BY_ID
    );
    expect(evaluated.meta.achievements.ach_secret_fafnir_shield?.unlocked).toBe(true);
    expect(evaluated.meta.achievements.ach_overkill_hit?.unlocked).toBe(true);
  });

  it('unlocks ach_custom_seed immediately when starting a run with customSeed: true', () => {
    const startAction = {
      type: 'START_RUN' as const,
      raceId: 'shadow',
      seed: 123456,
      customSeed: true,
    };
    const initial = createInitialRunState(GAME_CATALOGS, 'shadow', 1);
    const started = runReducer(initial, startAction, GAME_CATALOGS);
    expect(started.metaTracker?.customSeedOrModifier).toBe(true);

    const events = collectTransitionDomainEvents(
      initial,
      startAction,
      started,
      GAME_CATALOGS
    );
    const evaluated = applyDomainEventsToMeta(
      createEmptyMetaProgressionState(),
      events,
      ACHIEVEMENTS_BY_ID
    );
    expect(evaluated.meta.achievements.ach_first_step?.unlocked).toBe(true);
    expect(evaluated.meta.achievements.ach_custom_seed?.unlocked).toBe(true);
  });
});

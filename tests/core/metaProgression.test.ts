import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  calculateRunCoinBreakdown,
  createEmptyMetaProgressionState,
  DEFAULT_META_UPGRADE_TIERS,
  evaluateMetaTierPurchase,
  finalizeRunMetaRewards,
  purchaseMetaStatUpgrade,
  refundAllMetaUpgrades,
  resolveActiveMetaStatBonuses,
  toggleMetaStatDisabled,
} from '../../src/core/meta/metaEngine';
import {
  migrateRunHistory,
  parseAndMigrateSaveArchive,
  serializeSaveArchive,
} from '../../src/core/persistence/migrations';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type { RunSummary } from '../../src/core/types';
import { ACHIEVEMENTS, ACHIEVEMENTS_BY_ID, GAME_CATALOGS, META_STAT_UPGRADES, RACES } from '../../src/data';
import {
  exportSaveArchiveJson,
  finalizePersistedRunMetaRewards,
  HISTORY_STORAGE_KEY,
  importSaveArchiveJson,
  loadRunHistory,
  purchasePersistedMetaUpgrade,
  refundPersistedMetaUpgrades,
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

describe('Meta-progression coins, permanent upgrades, and integration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('computes balanced Abyssal Coin rewards for defeat and victory with Pact/Mutation scaling', () => {
    const defeatSummary: RunSummary = {
      seed: 101,
      mythsCleared: 1,
      totalMyths: 3,
      finalHp: 0,
      maxHp: 20,
      goldEarned: 110,
      battlesWon: 7,
      eliteWins: 1,
      bossWins: 1,
      divineElementsChosen: ['deity_hephaestus'],
      deckSize: 12,
      victory: false,
      clearedMythIds: ['myth_daedalus'],
      challengePactIds: [],
      mutationIds: [],
    };
    const defeatCoins = calculateRunCoinBreakdown(defeatSummary, {
      runToken: 'run_defeat',
      eventsResolved: 2,
      mythsCatalog: GAME_CATALOGS.myths,
      coinsBefore: 40,
    });
    // 5 basics*4 (20) + 1 elite*10 (10) + 1 MINOR boss*20 (20) + 2 events*2 (4) = 54
    expect(defeatCoins.basicWins).toBe(5);
    expect(defeatCoins.runCoins).toBe(54);
    expect(defeatCoins.coinsAfter).toBe(94);

    const victorySummary: RunSummary = {
      seed: 202,
      mythsCleared: 3,
      totalMyths: 3,
      finalHp: 25,
      maxHp: 30,
      goldEarned: 340,
      battlesWon: 18,
      eliteWins: 3,
      bossWins: 3,
      divineElementsChosen: ['deity_hephaestus', 'deity_poseidon'],
      deckSize: 14,
      victory: true,
      mythOrder: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
      clearedMythIds: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
      challengePactIds: ['PACT_HASTE', 'PACT_TAX'],
      mutationIds: ['mut_ash_essence'],
    };
    const victoryCoins = calculateRunCoinBreakdown(victorySummary, {
      runToken: 'run_victory',
      eventsResolved: 3,
      mythsCatalog: GAME_CATALOGS.myths,
      coinsBefore: 0,
    });
    // 12*4 (48) + 3*10 (30) + (20+35+60=115) + 3*2 (6) + victory 40 = 239
    // Risk multiplier: 1 + 0.30 + 0.10 = 1.40 => round(239 * 1.4) = 335
    expect(victoryCoins.riskMultiplier).toBe(1.4);
    expect(victoryCoins.runCoins).toBe(335);
  });

  it('prevents duplicate run coin grants, preserves coins across defeats, and handles invalid storage data', () => {
    const { store } = installMemoryStorageMock();

    const summary: RunSummary = {
      seed: 303,
      mythsCleared: 0,
      totalMyths: 3,
      finalHp: 0,
      maxHp: 10,
      goldEarned: 40,
      battlesWon: 3,
      eliteWins: 0,
      bossWins: 0,
      divineElementsChosen: [],
      deckSize: 9,
      victory: false,
      clearedMythIds: [],
      challengePactIds: [],
      mutationIds: [],
    };
    const fakeState = {
      ...createInitialRunState(GAME_CATALOGS, 'shadow', 303),
      runToken: 'unique_run_303',
    };

    const first = finalizePersistedRunMetaRewards(summary, {
      runState: fakeState,
      catalogs: GAME_CATALOGS,
    });
    expect(first.breakdown?.runCoins).toBe(12);
    expect(loadRunHistory().meta.abyssalCoins).toBe(12);

    // Repeating same runToken on reload or double render does NOT grant coins twice
    const second = finalizePersistedRunMetaRewards(summary, {
      runState: fakeState,
      catalogs: GAME_CATALOGS,
    });
    expect(second.breakdown).toBeNull();
    expect(loadRunHistory().meta.abyssalCoins).toBe(12);

    // Corrupt / negative saved coins & out-of-range attribute levels sanitize cleanly
    store.set(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 3,
        victories: 1,
        defeats: 1,
        clearedMythIds: [],
        wonMythIds: [],
        recentRuns: [],
        meta: {
          abyssalCoins: -500,
          lifetimeCoinsEarned: -10,
          attributeLevels: {
            strength: 99,
            agility: -2,
            intellect: 2,
            constitution: 'bad',
          },
          achievements: {
            __proto__: { unlocked: true },
            ach_first_step: { progress: -5, unlocked: true },
          },
        },
      })
    );
    const sanitized = loadRunHistory();
    expect(sanitized.meta.abyssalCoins).toBe(0);
    expect(sanitized.meta.attributeLevels).toEqual({
      strength: 3,
      agility: 0,
      intellect: 2,
      constitution: 0,
    });
    expect(Object.prototype.hasOwnProperty.call(sanitized.meta.achievements, '__proto__')).toBe(false);
    expect(sanitized.meta.achievements.ach_first_step?.rewardClaimed).toBe(true);
  });

  it('enforces tier costs (100/500/1000 = 6400 total), victory gates (0/1/5), achievement parity, refunding, and ON/OFF toggling', () => {
    const totalAchievementCoins = ACHIEVEMENTS.reduce((sum, def) => sum + def.rewardCoins, 0);
    const totalStoreCoins = Object.values(META_STAT_UPGRADES).reduce(
      (sum, statDef) => sum + statDef.tiers.reduce((tierSum, tier) => tierSum + tier.cost, 0),
      0
    );
    expect(totalStoreCoins).toBe(6400);
    expect(totalAchievementCoins).toBe(totalStoreCoins);

    for (const statDef of Object.values(META_STAT_UPGRADES)) {
      expect(statDef.tiers.map((t) => t.cost)).toEqual([100, 500, 1000]);
      expect(statDef.tiers.map((t) => t.requiredVictories)).toEqual([0, 1, 5]);
    }
    expect(DEFAULT_META_UPGRADE_TIERS.constitution.tiers.map((t) => t.cost)).toEqual([
      100, 500, 1000,
    ]);

    let meta = {
      ...createEmptyMetaProgressionState(),
      abyssalCoins: 1700,
    };

    // Tier 1 requires 0 victories -> succeeds at 0 victories
    const buy1 = purchaseMetaStatUpgrade(meta, 'agility', META_STAT_UPGRADES, 0)!;
    expect(buy1.level).toBe(1);
    expect(buy1.meta.abyssalCoins).toBe(1600);

    // Tier 2 requires >= 1 victory -> denied at 0 victories
    expect(evaluateMetaTierPurchase(buy1.meta, 'agility', META_STAT_UPGRADES, 0)).toMatchObject({
      allowed: false,
      reason: 'REQUIRES_VICTORIES',
      requiredVictories: 1,
    });
    expect(purchaseMetaStatUpgrade(buy1.meta, 'agility', META_STAT_UPGRADES, 0)).toBeNull();

    const buy2 = purchaseMetaStatUpgrade(buy1.meta, 'agility', META_STAT_UPGRADES, 1)!;
    expect(buy2.level).toBe(2);
    expect(buy2.meta.abyssalCoins).toBe(1100);

    // Tier 3 requires >= 5 victories -> denied with 4 victories
    expect(evaluateMetaTierPurchase(buy2.meta, 'agility', META_STAT_UPGRADES, 4)).toMatchObject({
      allowed: false,
      reason: 'REQUIRES_VICTORIES',
      requiredVictories: 5,
    });
    expect(purchaseMetaStatUpgrade(buy2.meta, 'agility', META_STAT_UPGRADES, 4)).toBeNull();

    const buy3 = purchaseMetaStatUpgrade(buy2.meta, 'agility', META_STAT_UPGRADES, 5)!;
    expect(buy3.level).toBe(3);
    expect(buy3.meta.abyssalCoins).toBe(100);
    meta = buy3.meta;

    // 4th purchase blocked at level 3 cap
    expect(purchaseMetaStatUpgrade(meta, 'agility', META_STAT_UPGRADES, 10)).toBeNull();

    // Buy Constitution I for exact 100 coins -> 0 left; next blocked by insufficient coins
    const buyConst = purchaseMetaStatUpgrade(meta, 'constitution', META_STAT_UPGRADES, 10)!;
    expect(buyConst.meta.abyssalCoins).toBe(0);
    expect(purchaseMetaStatUpgrade(buyConst.meta, 'strength', META_STAT_UPGRADES, 10)).toBeNull();
    expect(resolveActiveMetaStatBonuses(buyConst.meta, META_STAT_UPGRADES).agility).toBe(3);

    // Toggle agility OFF without losing purchased level
    const toggledOff = toggleMetaStatDisabled(buyConst.meta, 'agility');
    expect(toggledOff.attributeLevels.agility).toBe(3);
    expect(resolveActiveMetaStatBonuses(toggledOff, META_STAT_UPGRADES).agility).toBe(0);

    // Full 100% refund restores all 1700 coins (1600 agility + 100 constitution)
    const refunded = refundAllMetaUpgrades(toggledOff, META_STAT_UPGRADES);
    expect(refunded.refundedCoins).toBe(1700);
    expect(refunded.meta.abyssalCoins).toBe(1700);
    expect(refunded.meta.attributeLevels.agility).toBe(0);

    // Exact full-shop purchase test using the 6400 total from all 50 achievements and 5 victories
    let allMeta = {
      ...createEmptyMetaProgressionState(),
      abyssalCoins: totalAchievementCoins,
    };
    for (const stat of ['agility', 'strength', 'intellect', 'constitution'] as const) {
      for (let tier = 0; tier < 3; tier++) {
        allMeta = purchaseMetaStatUpgrade(allMeta, stat, META_STAT_UPGRADES, 5)!.meta;
      }
    }
    expect(allMeta.abyssalCoins).toBe(0);
    expect(resolveActiveMetaStatBonuses(allMeta, META_STAT_UPGRADES)).toEqual({
      strength: 3,
      agility: 3,
      intellect: 3,
      constitution: 3,
    });
  });

  it('enforces persisted victory unlock gates in storageAdapter purchasePersistedMetaUpgrade', () => {
    const { store } = installMemoryStorageMock();
    store.set(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 3,
        victories: 0,
        defeats: 2,
        clearedMythIds: [],
        wonMythIds: [],
        recentRuns: [],
        meta: {
          abyssalCoins: 2000,
          attributeLevels: { strength: 0, agility: 0, intellect: 0, constitution: 0 },
        },
      })
    );

    // Level 1 succeeds with 0 victories
    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(true);
    // Level 2 denied with 0 victories despite 1900 coins remaining
    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(false);
    expect(loadRunHistory().meta.attributeLevels.strength).toBe(1);

    // Raising persisted victories to 1 unlocks Level 2, while Level 3 remains gated until 5 victories
    const h1 = loadRunHistory();
    store.set(HISTORY_STORAGE_KEY, JSON.stringify({ ...h1, victories: 1 }));
    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(true);
    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(false);
    expect(loadRunHistory().meta.attributeLevels.strength).toBe(2);

    const h5 = loadRunHistory();
    store.set(HISTORY_STORAGE_KEY, JSON.stringify({ ...h5, victories: 5 }));
    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(true);
    expect(loadRunHistory().meta.attributeLevels.strength).toBe(3);
  });

  it('applies permanent attribute bonuses cleanly on future runs without mutating base hero stats', () => {
    installMemoryStorageMock();

    // Grant coins via run completion + purchase Strength I & Constitution I
    const baseState = {
      ...createInitialRunState(GAME_CATALOGS, 'shadow', 42),
      runToken: 'integration_42',
    };
    finalizePersistedRunMetaRewards(
      {
        seed: 42,
        mythsCleared: 3,
        totalMyths: 3,
        finalHp: 20,
        maxHp: 30,
        goldEarned: 180,
        battlesWon: 14,
        eliteWins: 2,
        bossWins: 3,
        divineElementsChosen: ['deity_hephaestus', 'deity_poseidon'],
        deckSize: 12,
        victory: true,
        mythOrder: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
        clearedMythIds: ['myth_daedalus', 'myth_odyssey', 'myth_ragnarok'],
      },
      { runState: baseState, catalogs: GAME_CATALOGS }
    );

    expect(purchasePersistedMetaUpgrade('strength', GAME_CATALOGS).purchased).toBe(true);
    expect(purchasePersistedMetaUpgrade('constitution', GAME_CATALOGS).purchased).toBe(true);

    // Verify RACES base hero definition remains 1/1/1/1 untouched
    expect(RACES.shadow.initialStats).toEqual({
      strength: 1,
      agility: 1,
      intellect: 1,
      constitution: 1,
    });

    const bonuses = resolveActiveMetaStatBonuses(
      loadRunHistory().meta,
      GAME_CATALOGS.metaUpgrades
    );
    expect(bonuses).toEqual({
      strength: 1,
      agility: 0,
      intellect: 0,
      constitution: 1,
    });

    const nextRun = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 99),
      {
        type: 'START_RUN',
        raceId: 'shadow',
        seed: 99,
        metaStatBonuses: bonuses,
      },
      GAME_CATALOGS
    );
    expect(nextRun.character.stats).toEqual({
      strength: 2,
      agility: 1,
      intellect: 1,
      constitution: 2,
    });
    expect(nextRun.character.maxHp).toBe(20);
    expect(nextRun.character.hp).toBe(20);
    expect(nextRun.metaStatBonuses).toEqual(bonuses);

    // Refund flow through storageAdapter persists across reload (100 strength + 100 constitution = 200)
    const refunded = refundPersistedMetaUpgrades(GAME_CATALOGS);
    expect(refunded.refundedCoins).toBe(200);
    expect(loadRunHistory().meta.attributeLevels.strength).toBe(0);
    expect(loadRunHistory().meta.attributeLevels.constitution).toBe(0);
  });

  it('migrates legacy v1/v2 history saves preserving old chronicle data and supports JSON backup round-trip', () => {
    installMemoryStorageMock();

    const legacyV2 = {
      schemaVersion: 2,
      victories: 2,
      defeats: 3,
      clearedMythIds: ['myth_daedalus', 'myth_odyssey'],
      wonMythIds: ['myth_daedalus', 'myth_odyssey'],
      recentRuns: [],
      defeatedEnemyIds: ['minotauro', 'cila'],
    };
    const migrated = migrateRunHistory(legacyV2);
    expect(migrated.victories).toBe(2);
    expect(migrated.wonMythIds).toEqual(['myth_daedalus', 'myth_odyssey']);
    expect(migrated.meta.abyssalCoins).toBe(0);
    expect(migrated.meta.achievements.ach_first_victory?.unlocked).toBe(true);
    expect(migrated.meta.achievements.ach_boss_minotauro?.unlocked).toBe(true);
    expect(migrated.meta.achievements.ach_boss_cila?.unlocked).toBe(true);

    // Round-trip save archive export & import
    let meta = createEmptyMetaProgressionState();
    const res = finalizeRunMetaRewards(
      meta,
      {
        seed: 55,
        mythsCleared: 1,
        totalMyths: 3,
        finalHp: 0,
        maxHp: 10,
        goldEarned: 50,
        battlesWon: 5,
        eliteWins: 1,
        bossWins: 1,
        divineElementsChosen: [],
        deckSize: 10,
        victory: false,
        clearedMythIds: ['myth_daedalus'],
      },
      {
        runToken: 'backup_55',
        eventsResolved: 1,
        mythsCatalog: GAME_CATALOGS.myths,
        achievementsCatalog: ACHIEVEMENTS_BY_ID,
        wonMythIdsCount: 0,
      }
    );
    meta = res.meta;
    const json = serializeSaveArchive({ ...migrated, meta }, null, '2026-12-30T15:00:00Z');
    const restored = parseAndMigrateSaveArchive(json, GAME_CATALOGS);
    expect(restored).not.toBeNull();
    expect(restored!.history.meta.abyssalCoins).toBe(res.meta.abyssalCoins);

    expect(importSaveArchiveJson('{bad-json', GAME_CATALOGS)).toBeNull();
    const okImport = importSaveArchiveJson(json, GAME_CATALOGS);
    expect(okImport?.history.meta.abyssalCoins).toBe(res.meta.abyssalCoins);
    expect(exportSaveArchiveJson(GAME_CATALOGS)).toContain('"archiveVersion": 1');
  });
});

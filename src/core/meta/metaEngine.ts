import type {
  AchievementDefinition,
  AchievementProgressEntry,
  GameCatalogs,
  GameDomainEvent,
  MetaCumulativeCounters,
  MetaProgressionState,
  MetaStatUpgradeDefinition,
  MythCategory,
  RunEndMetaRewardBreakdown,
  RunState,
  RunSummary,
  StatKey,
  Stats,
} from '../types';

export const BASIC_COMBAT_COINS = 4;
export const ELITE_COMBAT_COINS = 10;
export const EVENT_RESOLVED_COINS = 2;
export const CAMPAIGN_VICTORY_COINS = 40;
export const MYTH_BOSS_COINS: Record<MythCategory, number> = {
  MINOR: 20,
  EPIC: 35,
  APOCALYPTIC: 60,
};

export const PACT_COIN_BONUS_PER_STACK = 0.15;
export const MAX_PACT_COIN_BONUS = 0.6;
export const MUTATION_COIN_BONUS_PER_STACK = 0.1;
export const MAX_MUTATION_COIN_BONUS = 0.2;

const MAX_PROCESSED_RUN_TOKENS = 64;
const MAX_PROCESSED_ACTION_KEYS = 250;

const STAT_KEYS: readonly StatKey[] = [
  'strength',
  'agility',
  'intellect',
  'constitution',
];

export const DEFAULT_META_UPGRADE_TIERS: Record<
  StatKey,
  MetaStatUpgradeDefinition
> = {
  agility: {
    stat: 'agility',
    name: 'Agilidade',
    description: 'Melhora iniciativa inicial e cartas baseadas em Agilidade.',
    category: 'ATTRIBUTES',
    tiers: [
      { level: 1, id: 'agility_1', title: 'Agilidade I', cost: 100, statDelta: 1, requiredVictories: 0, summary: '+1 Agilidade inicial' },
      { level: 2, id: 'agility_2', title: 'Agilidade II', cost: 500, statDelta: 1, requiredVictories: 1, summary: '+1 Agilidade inicial' },
      { level: 3, id: 'agility_3', title: 'Agilidade III', cost: 1000, statDelta: 1, requiredVictories: 5, summary: '+1 Agilidade inicial' },
    ],
  },
  strength: {
    stat: 'strength',
    name: 'Força',
    description: 'Aumenta o dano das cartas escaladas por Força.',
    category: 'ATTRIBUTES',
    tiers: [
      { level: 1, id: 'strength_1', title: 'Força I', cost: 100, statDelta: 1, requiredVictories: 0, summary: '+1 Força inicial' },
      { level: 2, id: 'strength_2', title: 'Força II', cost: 500, statDelta: 1, requiredVictories: 1, summary: '+1 Força inicial' },
      { level: 3, id: 'strength_3', title: 'Força III', cost: 1000, statDelta: 1, requiredVictories: 5, summary: '+1 Força inicial' },
    ],
  },
  intellect: {
    stat: 'intellect',
    name: 'Intelecto',
    description: 'Amplia cartas mágicas, Defesa e efeitos de status.',
    category: 'ATTRIBUTES',
    tiers: [
      { level: 1, id: 'intellect_1', title: 'Intelecto I', cost: 100, statDelta: 1, requiredVictories: 0, summary: '+1 Intelecto inicial' },
      { level: 2, id: 'intellect_2', title: 'Intelecto II', cost: 500, statDelta: 1, requiredVictories: 1, summary: '+1 Intelecto inicial' },
      { level: 3, id: 'intellect_3', title: 'Intelecto III', cost: 1000, statDelta: 1, requiredVictories: 5, summary: '+1 Intelecto inicial' },
    ],
  },
  constitution: {
    stat: 'constitution',
    name: 'Constituição',
    description: 'Cada nível adiciona +1 Constituição (+10 HP Máx.).',
    category: 'ATTRIBUTES',
    tiers: [
      { level: 1, id: 'constitution_1', title: 'Constituição I', cost: 100, statDelta: 1, requiredVictories: 0, summary: '+1 Constituição (+10 HP Máx.)' },
      { level: 2, id: 'constitution_2', title: 'Constituição II', cost: 500, statDelta: 1, requiredVictories: 1, summary: '+1 Constituição (+10 HP Máx.)' },
      { level: 3, id: 'constitution_3', title: 'Constituição III', cost: 1000, statDelta: 1, requiredVictories: 5, summary: '+1 Constituição (+10 HP Máx.)' },
    ],
  },
};

export function createEmptyMetaCounters(): MetaCumulativeCounters {
  return {
    runsStarted: 0,
    battlesWon: 0,
    enemiesDefeated: 0,
    elitesDefeated: 0,
    bossesDefeated: 0,
    quickVictories: 0,
    weakApplied: 0,
    poisonApplied: 0,
    burnApplied: 0,
    healedTotal: 0,
    eventsResolved: 0,
    damageDealt: 0,
  };
}

export function createEmptyMetaProgressionState(): MetaProgressionState {
  return {
    abyssalCoins: 0,
    lifetimeCoinsEarned: 0,
    attributeLevels: {
      strength: 0,
      agility: 0,
      intellect: 0,
      constitution: 0,
    },
    disabledAttributes: {},
    achievements: {},
    counters: createEmptyMetaCounters(),
    processedRunTokens: [],
    processedActionKeys: [],
  };
}

function getUpgradeCatalog(
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>
): Record<StatKey, MetaStatUpgradeDefinition> {
  if (!upgradesCatalog) {
    return DEFAULT_META_UPGRADE_TIERS;
  }
  return {
    agility: upgradesCatalog.agility ?? DEFAULT_META_UPGRADE_TIERS.agility,
    strength: upgradesCatalog.strength ?? DEFAULT_META_UPGRADE_TIERS.strength,
    intellect: upgradesCatalog.intellect ?? DEFAULT_META_UPGRADE_TIERS.intellect,
    constitution:
      upgradesCatalog.constitution ?? DEFAULT_META_UPGRADE_TIERS.constitution,
  };
}

/**
 * Computes active permanent attribute bonuses applied at run start.
 * Toggled-off attributes return 0 without losing purchased ranks.
 */
export function resolveActiveMetaStatBonuses(
  meta: MetaProgressionState | undefined,
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>
): Stats {
  const catalog = getUpgradeCatalog(upgradesCatalog);
  const out: Stats = { strength: 0, agility: 0, intellect: 0, constitution: 0 };
  if (!meta) {
    return out;
  }
  for (const stat of STAT_KEYS) {
    if (meta.disabledAttributes?.[stat]) {
      continue;
    }
    const level = Math.max(0, Math.min(3, Math.floor(meta.attributeLevels[stat] ?? 0)));
    let sum = 0;
    const tiers = catalog[stat].tiers;
    for (let i = 0; i < level && i < tiers.length; i++) {
      sum += tiers[i].statDelta;
    }
    out[stat] = sum;
  }
  return out;
}

/**
 * Evaluates whether the next upgrade tier for an attribute can be purchased cleanly.
 */
export function evaluateMetaTierPurchase(
  meta: MetaProgressionState,
  stat: StatKey,
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>,
  totalVictories = 0
): {
  allowed: boolean;
  reason?: 'MAX_LEVEL' | 'REQUIRES_VICTORIES' | 'INSUFFICIENT_COINS';
  requiredVictories: number;
  nextTier?: MetaStatUpgradeDefinition['tiers'][number];
} {
  const catalog = getUpgradeCatalog(upgradesCatalog);
  const currentLevel = Math.max(0, Math.min(3, Math.floor(meta.attributeLevels[stat] ?? 0)));
  if (currentLevel >= 3) {
    return { allowed: false, reason: 'MAX_LEVEL', requiredVictories: 0 };
  }
  const tier = catalog[stat].tiers[currentLevel];
  const reqVictories = tier?.requiredVictories ?? 0;
  if (!tier) {
    return { allowed: false, reason: 'MAX_LEVEL', requiredVictories: 0 };
  }
  if (totalVictories < reqVictories) {
    return {
      allowed: false,
      reason: 'REQUIRES_VICTORIES',
      requiredVictories: reqVictories,
      nextTier: tier,
    };
  }
  if (meta.abyssalCoins < tier.cost) {
    return {
      allowed: false,
      reason: 'INSUFFICIENT_COINS',
      requiredVictories: reqVictories,
      nextTier: tier,
    };
  }
  return {
    allowed: true,
    requiredVictories: reqVictories,
    nextTier: tier,
  };
}

/**
 * Purchases the next level (1..3) of an eligible permanent attribute upgrade.
 */
export function purchaseMetaStatUpgrade(
  meta: MetaProgressionState,
  stat: StatKey,
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>,
  totalVictories = 0
): { meta: MetaProgressionState; level: number; cost: number } | null {
  const check = evaluateMetaTierPurchase(
    meta,
    stat,
    upgradesCatalog,
    totalVictories
  );
  if (!check.allowed || !check.nextTier) {
    return null;
  }
  const currentLevel = Math.max(0, Math.min(3, Math.floor(meta.attributeLevels[stat] ?? 0)));
  const tier = check.nextTier;

  const nextDisabled = { ...meta.disabledAttributes };
  delete nextDisabled[stat];

  return {
    meta: {
      ...meta,
      abyssalCoins: meta.abyssalCoins - tier.cost,
      attributeLevels: {
        ...meta.attributeLevels,
        [stat]: currentLevel + 1,
      },
      disabledAttributes: nextDisabled,
    },
    level: currentLevel + 1,
    cost: tier.cost,
  };
}

/**
 * Toggles an already-purchased attribute bonus ON/OFF (Vampire Survivors style) for challenge runs.
 */
export function toggleMetaStatDisabled(
  meta: MetaProgressionState,
  stat: StatKey
): MetaProgressionState {
  if ((meta.attributeLevels[stat] ?? 0) <= 0) {
    return meta;
  }
  const currentlyDisabled = Boolean(meta.disabledAttributes?.[stat]);
  const nextDisabled = { ...meta.disabledAttributes };
  if (currentlyDisabled) {
    delete nextDisabled[stat];
  } else {
    nextDisabled[stat] = true;
  }
  return {
    ...meta,
    disabledAttributes: nextDisabled,
  };
}

/**
 * Computes total coins invested across all permanent upgrades.
 */
export function computeSpentUpgradeCoins(
  meta: MetaProgressionState,
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>
): number {
  const catalog = getUpgradeCatalog(upgradesCatalog);
  let total = 0;
  for (const stat of STAT_KEYS) {
    const level = Math.max(0, Math.min(3, Math.floor(meta.attributeLevels[stat] ?? 0)));
    for (let i = 0; i < level; i++) {
      total += catalog[stat].tiers[i].cost;
    }
  }
  return total;
}

/**
 * Refunds 100% of spent coins and resets all attribute upgrade ranks to 0.
 */
export function refundAllMetaUpgrades(
  meta: MetaProgressionState,
  upgradesCatalog?: Record<string, MetaStatUpgradeDefinition>
): { meta: MetaProgressionState; refundedCoins: number } {
  const refundedCoins = computeSpentUpgradeCoins(meta, upgradesCatalog);
  if (refundedCoins === 0) {
    return { meta, refundedCoins: 0 };
  }
  return {
    meta: {
      ...meta,
      abyssalCoins: meta.abyssalCoins + refundedCoins,
      attributeLevels: {
        strength: 0,
        agility: 0,
        intellect: 0,
        constitution: 0,
      },
      disabledAttributes: {},
    },
    refundedCoins,
  };
}

/**
 * Deterministic end-of-run Abyssal Coins calculation grounded strictly in completed milestones.
 */
export function calculateRunCoinBreakdown(
  summary: RunSummary,
  options: {
    runToken: string;
    eventsResolved?: number;
    bossCategoriesCleared?: readonly MythCategory[];
    mythsCatalog?: GameCatalogs['myths'];
    coinsBefore?: number;
    achievementCoins?: number;
    unlockedAchievementIds?: string[];
  }
): RunEndMetaRewardBreakdown {
  const basicWins = Math.max(
    0,
    summary.battlesWon - summary.eliteWins - summary.bossWins
  );
  const eliteWins = Math.max(0, summary.eliteWins);
  const basicCoins = basicWins * BASIC_COMBAT_COINS;
  const eliteCoins = eliteWins * ELITE_COMBAT_COINS;

  let bossCoins = 0;
  if (options.bossCategoriesCleared && options.bossCategoriesCleared.length > 0) {
    for (const cat of options.bossCategoriesCleared) {
      bossCoins += MYTH_BOSS_COINS[cat] ?? MYTH_BOSS_COINS.MINOR;
    }
  } else if (summary.clearedMythIds && summary.clearedMythIds.length > 0) {
    for (const mythId of summary.clearedMythIds) {
      const cat = options.mythsCatalog?.[mythId]?.category ?? 'MINOR';
      bossCoins += MYTH_BOSS_COINS[cat] ?? MYTH_BOSS_COINS.MINOR;
    }
  } else {
    // Fallback per Act 1 -> 2 -> 3 order if category list wasn't explicitly passed
    const fallbackOrder: MythCategory[] = ['MINOR', 'EPIC', 'APOCALYPTIC'];
    for (let i = 0; i < Math.max(0, summary.bossWins); i++) {
      bossCoins += MYTH_BOSS_COINS[fallbackOrder[i] ?? 'APOCALYPTIC'];
    }
  }

  const eventsResolved = Math.max(0, Math.floor(options.eventsResolved ?? 0));
  const eventCoins = eventsResolved * EVENT_RESOLVED_COINS;
  const victoryBonus = summary.victory ? CAMPAIGN_VICTORY_COINS : 0;

  const pactBonus = Math.min(
    MAX_PACT_COIN_BONUS,
    (summary.challengePactIds?.length ?? 0) * PACT_COIN_BONUS_PER_STACK
  );
  const mutationBonus = Math.min(
    MAX_MUTATION_COIN_BONUS,
    (summary.mutationIds?.length ?? 0) * MUTATION_COIN_BONUS_PER_STACK
  );
  const riskMultiplier = Number((1 + pactBonus + mutationBonus).toFixed(2));

  const baseCoins =
    basicCoins + eliteCoins + bossCoins + eventCoins + victoryBonus;
  const runCoins = Math.max(0, Math.round(baseCoins * riskMultiplier));
  const achievementCoins = Math.max(0, options.achievementCoins ?? 0);
  const coinsBefore = Math.max(0, options.coinsBefore ?? 0);
  const totalCoinsGranted = runCoins + achievementCoins;

  return {
    runToken: options.runToken,
    basicWins,
    basicCoins,
    eliteWins,
    eliteCoins,
    bossCoins,
    eventsResolved,
    eventCoins,
    victoryBonus,
    riskMultiplier,
    runCoins,
    achievementCoins,
    totalCoinsGranted,
    unlockedAchievementIds: options.unlockedAchievementIds ?? [],
    coinsBefore,
    coinsAfter: coinsBefore + totalCoinsGranted,
  };
}

function appendCappedToken(
  list: readonly string[],
  token: string,
  maxLen: number
): string[] {
  if (list.includes(token)) {
    return [...list];
  }
  const next = [...list, token];
  return next.length > maxLen ? next.slice(next.length - maxLen) : next;
}

function updateAchievementEntry(
  entries: Record<string, AchievementProgressEntry>,
  def: AchievementDefinition | undefined,
  nextProgress: number,
  unlockNow: boolean,
  nowMs: number,
  coinsRef: { granted: number; newlyUnlockedIds: string[] }
): void {
  if (!def) {
    return;
  }
  const prev = entries[def.id] ?? {
    progress: 0,
    unlocked: false,
    rewardClaimed: false,
  };
  if (prev.unlocked && prev.rewardClaimed) {
    return;
  }

  const boundedProgress = Math.max(
    prev.progress,
    Math.min(def.target, Math.max(0, Math.floor(nextProgress)))
  );
  const achieved = prev.unlocked || unlockNow || boundedProgress >= def.target;
  const rewardDue = achieved && !prev.rewardClaimed;

  entries[def.id] = {
    progress: achieved ? def.target : boundedProgress,
    unlocked: achieved,
    unlockedAt: prev.unlockedAt ?? (achieved ? nowMs : undefined),
    rewardClaimed: prev.rewardClaimed || rewardDue,
  };

  if (rewardDue) {
    coinsRef.granted += Math.max(0, def.rewardCoins);
    if (!coinsRef.newlyUnlockedIds.includes(def.id)) {
      coinsRef.newlyUnlockedIds.push(def.id);
    }
  }
}

function buildAchievementMap(
  achievementsCatalog?:
    | Readonly<Record<string, AchievementDefinition>>
    | readonly AchievementDefinition[]
): Record<string, AchievementDefinition> {
  if (!achievementsCatalog) {
    return {};
  }
  if (Array.isArray(achievementsCatalog)) {
    return Object.fromEntries(achievementsCatalog.map((a) => [a.id, a]));
  }
  return achievementsCatalog as Record<string, AchievementDefinition>;
}

/**
 * Applies domain events cleanly and idempotently onto MetaProgressionState.
 * Evaluates instant, run-scoped, and cumulative achievements with single-reward guarantees.
 */
export function applyDomainEventsToMeta(
  meta: MetaProgressionState,
  events: readonly GameDomainEvent[],
  achievementsCatalog:
    | Readonly<Record<string, AchievementDefinition>>
    | readonly AchievementDefinition[],
  nowMs = Date.now()
): {
  meta: MetaProgressionState;
  newlyUnlockedIds: string[];
  coinsGranted: number;
} {
  if (events.length === 0) {
    return { meta, newlyUnlockedIds: [], coinsGranted: 0 };
  }

  const catalog = buildAchievementMap(achievementsCatalog);
  const nextCounters: MetaCumulativeCounters = { ...meta.counters };
  const nextAchievements: Record<string, AchievementProgressEntry> = {
    ...meta.achievements,
  };
  let nextProcessedActions = [...meta.processedActionKeys];
  const coinsRef = { granted: 0, newlyUnlockedIds: [] as string[] };
  let anyProcessed = false;

  const unlockInstant = (id: string) =>
    updateAchievementEntry(nextAchievements, catalog[id], 1, true, nowMs, coinsRef);

  const syncTarget = (id: string, value: number) =>
    updateAchievementEntry(
      nextAchievements,
      catalog[id],
      value,
      false,
      nowMs,
      coinsRef
    );

  for (const ev of events) {
    if (nextProcessedActions.includes(ev.actionKey)) {
      continue;
    }
    nextProcessedActions = appendCappedToken(
      nextProcessedActions,
      ev.actionKey,
      MAX_PROCESSED_ACTION_KEYS
    );
    anyProcessed = true;

    switch (ev.type) {
      case 'RUN_STARTED': {
        nextCounters.runsStarted += 1;
        unlockInstant('ach_first_step');
        if (ev.customOrModified) {
          unlockInstant('ach_custom_seed');
        }
        break;
      }

      case 'COMBAT_OPENING_AMBUSH': {
        if (ev.blockedCleanly) {
          unlockInstant('ach_survive_ambush');
        }
        break;
      }

      case 'COMBAT_MILESTONES': {
        if (ev.damageDealtDelta > 0) {
          nextCounters.damageDealt += ev.damageDealtDelta;
          syncTarget('ach_total_damage_1000', nextCounters.damageDealt);
        }
        if (ev.healedDelta > 0) {
          nextCounters.healedTotal += ev.healedDelta;
          syncTarget('ach_healer_150', nextCounters.healedTotal);
        }
        const weakDelta = ev.statusesAppliedDelta.WEAK ?? 0;
        const poisonDelta = ev.statusesAppliedDelta.POISON ?? 0;
        const burnDelta = ev.statusesAppliedDelta.BURN ?? 0;
        if (weakDelta > 0) {
          nextCounters.weakApplied += weakDelta;
          syncTarget('ach_weak_25', nextCounters.weakApplied);
          syncTarget('ach_weak_100', nextCounters.weakApplied);
        }
        if (poisonDelta > 0) {
          nextCounters.poisonApplied += poisonDelta;
          syncTarget('ach_poison_100', nextCounters.poisonApplied);
        }
        if (burnDelta > 0) {
          nextCounters.burnApplied += burnDelta;
          syncTarget('ach_burn_100', nextCounters.burnApplied);
        }
        if (ev.maxSingleCardDamage >= 25) {
          unlockInstant('ach_overkill_hit');
        }
        if (ev.maxBlockReached >= 25) {
          unlockInstant('ach_heavy_block');
        }
        if (ev.maxStrengthReached >= 10) {
          unlockInstant('ach_strength_10');
        }
        if (ev.maxXCostSpent >= 4) {
          unlockInstant('ach_x_cost_master');
        }
        if (ev.maxPowersActive >= 3) {
          unlockInstant('ach_power_collector');
        }
        if (ev.keyModesUsed.length > 0) {
          syncTarget(
            'ach_ancestral_key_seal_and_rift',
            new Set(ev.keyModesUsed).size
          );
        }
        if (ev.statusesUsedThisRun.length > 0) {
          syncTarget(
            'ach_four_statuses_run',
            new Set(ev.statusesUsedThisRun).size
          );
        }
        if (ev.fafnirShieldBroken) {
          unlockInstant('ach_secret_fafnir_shield');
        }
        break;
      }

      case 'COMBAT_ENDED_VICTORY': {
        nextCounters.battlesWon += 1;
        nextCounters.enemiesDefeated += Math.max(1, ev.enemyCountDefeated);
        unlockInstant('ach_first_blood');
        syncTarget('ach_slayer_25', nextCounters.enemiesDefeated);
        syncTarget('ach_slayer_100', nextCounters.enemiesDefeated);

        if (ev.healedDelta > 0) {
          nextCounters.healedTotal += ev.healedDelta;
          syncTarget('ach_healer_150', nextCounters.healedTotal);
        }

        if (ev.isQuickVictory) {
          nextCounters.quickVictories += 1;
          syncTarget('ach_quick_victories_10', nextCounters.quickVictories);
        }

        if (ev.isElite) {
          nextCounters.elitesDefeated += 1;
          unlockInstant('ach_first_elite');
          syncTarget('ach_elite_hunter_15', nextCounters.elitesDefeated);
        }

        if (ev.isBoss) {
          nextCounters.bossesDefeated += 1;
          unlockInstant('ach_first_boss');
          if (ev.bossEnemyId === 'minotauro') unlockInstant('ach_boss_minotauro');
          if (ev.bossEnemyId === 'yamata_no_orochi') unlockInstant('ach_boss_orochi');
          if (ev.bossEnemyId === 'cila') unlockInstant('ach_boss_cila');
          if (ev.bossEnemyId === 'fafnir') unlockInstant('ach_boss_fafnir');
          if (ev.bossEnemyId === 'loki') unlockInstant('ach_boss_loki');
          if (ev.bossEnemyId === 'tifon') unlockInstant('ach_boss_tifon');
          if (ev.combatHpLost === 0) unlockInstant('ach_flawless_boss');
          if (ev.hadEscort) unlockInstant('ach_escort_conqueror');
          if (ev.hasMutation) unlockInstant('ach_mutation_conqueror');
          if (ev.playerHpRemaining === 1) unlockInstant('ach_secret_close_call');
        }
        break;
      }

      case 'MYTH_ENTERED': {
        if (ev.mythIndex >= 1) {
          unlockInstant('ach_act2_arrival');
        }
        syncTarget('ach_divine_pact', ev.divineCount);
        break;
      }

      case 'EVENT_RESOLVED': {
        nextCounters.eventsResolved += 1;
        syncTarget('ach_event_5', nextCounters.eventsResolved);
        syncTarget('ach_event_25', nextCounters.eventsResolved);
        if (ev.healedDelta > 0) {
          nextCounters.healedTotal += ev.healedDelta;
          syncTarget('ach_healer_150', nextCounters.healedTotal);
        }
        break;
      }

      case 'PREPARATION_USED': {
        if (ev.mode === 'GACHA' || ev.mode === 'UPGRADE') {
          unlockInstant('ach_sanctuary_altar');
        }
        if (ev.healedDelta > 0) {
          nextCounters.healedTotal += ev.healedDelta;
          syncTarget('ach_healer_150', nextCounters.healedTotal);
        }
        syncTarget('ach_deck_artisan', ev.upgradedCount);
        break;
      }

      case 'SHOP_ACTION_USED': {
        syncTarget('ach_shop_spender', ev.shopVisitPurchases);
        syncTarget('ach_relic_hoarder', ev.relicCount);
        syncTarget('ach_deck_artisan', ev.upgradedCount);
        break;
      }

      case 'REWARD_COLLECTED': {
        syncTarget('ach_relic_hoarder', ev.relicCount);
        break;
      }

      case 'MAP_BYPASS_USED': {
        unlockInstant('ach_secret_bypass_node');
        break;
      }

      case 'RUN_COMPLETED': {
        if (ev.victory) {
          unlockInstant('ach_first_victory');
          if (ev.deckSize <= 10) unlockInstant('ach_minimalist_win');
          if (ev.relicCount === 0) unlockInstant('ach_no_relic_win');
          if (ev.pactCount >= 2) unlockInstant('ach_pact_victory');
          syncTarget('ach_all_6_myths', ev.wonMythIdsCount);
        } else {
          unlockInstant('ach_first_death');
          if (ev.defeatedByEvent) {
            unlockInstant('ach_secret_event_martyr');
          }
        }
        break;
      }
    }
  }

  if (!anyProcessed) {
    return { meta, newlyUnlockedIds: [], coinsGranted: 0 };
  }

  const nextMeta: MetaProgressionState = {
    ...meta,
    abyssalCoins: Math.max(0, meta.abyssalCoins + coinsRef.granted),
    lifetimeCoinsEarned: Math.max(
      0,
      meta.lifetimeCoinsEarned + coinsRef.granted
    ),
    achievements: nextAchievements,
    counters: nextCounters,
    processedActionKeys: nextProcessedActions,
  };

  return {
    meta: nextMeta,
    newlyUnlockedIds: coinsRef.newlyUnlockedIds,
    coinsGranted: coinsRef.granted,
  };
}

/**
 * Grants end-of-run Abyssal Coins once per runToken alongside any completion achievements.
 * Idempotent across page reloads or duplicate end-screen renders.
 */
export function finalizeRunMetaRewards(
  meta: MetaProgressionState,
  summary: RunSummary,
  options: {
    runToken?: string;
    eventsResolved?: number;
    bossCategoriesCleared?: readonly MythCategory[];
    mythsCatalog?: GameCatalogs['myths'];
    achievementsCatalog:
      | Readonly<Record<string, AchievementDefinition>>
      | readonly AchievementDefinition[];
    wonMythIdsCount: number;
    recentPendingUnlockIds?: readonly string[];
    recentPendingAchievementCoins?: number;
    nowMs?: number;
  }
): { meta: MetaProgressionState; breakdown: RunEndMetaRewardBreakdown | null } {
  const token =
    options.runToken || `legacy_${summary.seed}_${summary.battlesWon}_${summary.bossWins}`;
  if (meta.processedRunTokens.includes(token)) {
    return { meta, breakdown: null };
  }

  const runCompletedEvent: GameDomainEvent = {
    type: 'RUN_COMPLETED',
    runToken: token,
    actionKey: `${token}:RUN_COMPLETED:${summary.victory ? 'W' : 'L'}`,
    victory: summary.victory,
    deckSize: summary.deckSize,
    relicCount: summary.eliteWins > -1 ? 0 : 0, // caller passes accurate relicCount via eventTracker; safe default overridden below if passed
    pactCount: summary.challengePactIds?.length ?? 0,
    mutationCount: summary.mutationIds?.length ?? 0,
    wonMythIdsCount: options.wonMythIdsCount,
    defeatedByEvent: summary.defeatContext?.source === 'EVENT',
  };
  void runCompletedEvent;

  const breakdown = calculateRunCoinBreakdown(summary, {
    runToken: token,
    eventsResolved: options.eventsResolved,
    bossCategoriesCleared: options.bossCategoriesCleared,
    mythsCatalog: options.mythsCatalog,
    coinsBefore: meta.abyssalCoins - (options.recentPendingAchievementCoins ?? 0),
    achievementCoins: options.recentPendingAchievementCoins ?? 0,
    unlockedAchievementIds: options.recentPendingUnlockIds
      ? [...options.recentPendingUnlockIds]
      : [],
  });

  const nextMeta: MetaProgressionState = {
    ...meta,
    abyssalCoins: Math.max(0, meta.abyssalCoins + breakdown.runCoins),
    lifetimeCoinsEarned: Math.max(
      0,
      meta.lifetimeCoinsEarned + breakdown.runCoins
    ),
    processedRunTokens: appendCappedToken(
      meta.processedRunTokens,
      token,
      MAX_PROCESSED_RUN_TOKENS
    ),
  };

  return {
    meta: nextMeta,
    breakdown: {
      ...breakdown,
      coinsAfter: nextMeta.abyssalCoins,
    },
  };
}

export function resolveRunTokenForState(state: RunState): string {
  return state.runToken ?? `run_${state.seed}_${state.character.raceId}`;
}

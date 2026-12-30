import type { MythCategory } from './map';
import type { StatusId } from './cards';
import type { StatKey, Stats } from './stats';

/**
 * Achievement, Abyssal Coins, and Vampire-Survivors-inspired permanent stat upgrade contracts.
 * Kept strictly pure in src/core/ (zero React / DOM / storage dependencies).
 */
export type AchievementCategory =
  | 'FIRST_STEPS'
  | 'COMBAT'
  | 'STATUS_MASTERY'
  | 'EXPLORATION'
  | 'MYTHS_BOSSES'
  | 'SPECIAL_CHALLENGES'
  | 'CUMULATIVE';

export type AchievementDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'MYTHIC';

export type AchievementKind = 'INSTANT' | 'CUMULATIVE' | 'RUN_SCOPED';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  difficulty: AchievementDifficulty;
  kind: AchievementKind;
  target: number;
  rewardCoins: number;
  secret?: boolean;
}

export interface AchievementProgressEntry {
  progress: number;
  unlocked: boolean;
  unlockedAt?: number;
  rewardClaimed: boolean;
}

export type MetaUpgradeCategory =
  | 'ATTRIBUTES'
  | 'COSMETICS'
  | 'ECONOMY'
  | 'CATALOG_UNLOCKS';

export interface MetaUpgradeCategoryDefinition {
  id: MetaUpgradeCategory;
  title: string;
  description: string;
  enabled: boolean;
}

export interface MetaStatUpgradeTier {
  level: 1 | 2 | 3;
  id: string;
  title: string;
  cost: number;
  statDelta: number;
  requiredVictories: number;
  summary: string;
}

export interface MetaStatUpgradeDefinition {
  stat: StatKey;
  name: string;
  description: string;
  category: MetaUpgradeCategory;
  tiers: readonly [
    MetaStatUpgradeTier,
    MetaStatUpgradeTier,
    MetaStatUpgradeTier,
  ];
}

export interface MetaCumulativeCounters {
  runsStarted: number;
  battlesWon: number;
  enemiesDefeated: number;
  elitesDefeated: number;
  bossesDefeated: number;
  quickVictories: number;
  weakApplied: number;
  poisonApplied: number;
  burnApplied: number;
  healedTotal: number;
  eventsResolved: number;
  damageDealt: number;
}

export interface MetaProgressionState {
  abyssalCoins: number;
  lifetimeCoinsEarned: number;
  attributeLevels: Stats;
  disabledAttributes: Partial<Record<StatKey, boolean>>;
  achievements: Record<string, AchievementProgressEntry>;
  counters: MetaCumulativeCounters;
  processedRunTokens: string[];
  processedActionKeys: string[];
}

export interface RunEndMetaRewardBreakdown {
  runToken: string;
  basicWins: number;
  basicCoins: number;
  eliteWins: number;
  eliteCoins: number;
  bossCoins: number;
  eventsResolved: number;
  eventCoins: number;
  victoryBonus: number;
  riskMultiplier: number;
  runCoins: number;
  achievementCoins: number;
  totalCoinsGranted: number;
  unlockedAchievementIds: string[];
  coinsBefore: number;
  coinsAfter: number;
}

export interface CombatMetaStats {
  totalDamageDealt: number;
  maxSingleCardDamage: number;
  maxBlockReached: number;
  maxStrengthReached: number;
  maxXCostSpent: number;
  maxPowersActive: number;
  statusesAppliedToEnemies: Record<StatusId, number>;
  statusesUsedInCombat: StatusId[];
  playerHpLost: number;
  ambushBlockedCleanly: boolean;
  fafnirHadRichShield: boolean;
  fafnirShieldBroken: boolean;
  totalHealingDone: number;
}

export interface RunMetaTracker {
  runToken: string;
  customSeedOrModifier: boolean;
  actionSeq: number;
  eventsResolved: number;
  keysUsedModes: ('SEAL' | 'RIFT')[];
  statusesUsedThisRun: StatusId[];
  shopVisitPurchases: number;
  usedPreparationAltarOrUpgrade: boolean;
  usedMapBypass: boolean;
  currentBossHadEscort: boolean;
  bossCategoriesCleared: MythCategory[];
  lastCombatStats?: CombatMetaStats;
}

export type GameDomainEvent =
  | {
      type: 'RUN_STARTED';
      runToken: string;
      actionKey: string;
      seed: number;
      customOrModified: boolean;
    }
  | {
      type: 'COMBAT_OPENING_AMBUSH';
      runToken: string;
      actionKey: string;
      blockedCleanly: boolean;
    }
  | {
      type: 'COMBAT_MILESTONES';
      runToken: string;
      actionKey: string;
      damageDealtDelta: number;
      maxSingleCardDamage: number;
      maxBlockReached: number;
      maxStrengthReached: number;
      maxXCostSpent: number;
      maxPowersActive: number;
      statusesAppliedDelta: Partial<Record<StatusId, number>>;
      statusesUsedThisRun: StatusId[];
      healedDelta: number;
      keyModesUsed: ('SEAL' | 'RIFT')[];
      fafnirShieldBroken: boolean;
    }
  | {
      type: 'COMBAT_ENDED_VICTORY';
      runToken: string;
      actionKey: string;
      isElite: boolean;
      isBoss: boolean;
      isQuickVictory: boolean;
      enemyCountDefeated: number;
      defeatedEnemyIds: string[];
      bossEnemyId?: string;
      mythId?: string;
      mythCategory?: MythCategory;
      combatHpLost: number;
      playerHpRemaining: number;
      hadEscort: boolean;
      hasMutation: boolean;
      healedDelta: number;
    }
  | {
      type: 'MYTH_ENTERED';
      runToken: string;
      actionKey: string;
      mythIndex: number;
      mythId: string;
      divineCount: number;
    }
  | {
      type: 'EVENT_RESOLVED';
      runToken: string;
      actionKey: string;
      healedDelta: number;
    }
  | {
      type: 'PREPARATION_USED';
      runToken: string;
      actionKey: string;
      mode: 'HEAL' | 'GACHA' | 'UPGRADE';
      healedDelta: number;
      upgradedCount: number;
    }
  | {
      type: 'SHOP_ACTION_USED';
      runToken: string;
      actionKey: string;
      shopVisitPurchases: number;
      relicCount: number;
      upgradedCount: number;
    }
  | {
      type: 'REWARD_COLLECTED';
      runToken: string;
      actionKey: string;
      relicCount: number;
    }
  | {
      type: 'MAP_BYPASS_USED';
      runToken: string;
      actionKey: string;
    }
  | {
      type: 'RUN_COMPLETED';
      runToken: string;
      actionKey: string;
      victory: boolean;
      deckSize: number;
      relicCount: number;
      pactCount: number;
      mutationCount: number;
      wonMythIdsCount: number;
      defeatedByEvent: boolean;
    };

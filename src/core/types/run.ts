import type { RngState } from '../rng/seededRng';
import type { CardDefinition } from './cards';
import type { CharacterState, CombatState, EnemyDefinition } from './combat';
import type {
  EventDefinition,
  EventState,
  PendingReward,
  PreparationState,
  PreparedOfferingDefinition,
  ShopState,
} from './events';
import type { DictionaryCatalog } from './dictionary';
import type { MapNode, MythDefinition } from './map';
import type {
  AchievementDefinition,
  MetaStatUpgradeDefinition,
  RunMetaTracker,
} from './meta';
import type {
  DivineElementDefinition,
  PassiveHookDescriptor,
  RelicEffectDefinition,
  RelicVisualTemplate,
} from './relics';
import type { ModifierDefinition, RaceDefinition, Stats } from './stats';

/**
 * Top-level Run state machine, catalogs bundle, and discriminated RunActions.
 */
export type RunPhase =
  | 'START'
  | 'MAP'
  | 'COMBAT'
  | 'REWARD'
  | 'SHOP'
  | 'PREPARATION'
  | 'DIVINE_CHOICE'
  | 'EVENT'
  | 'VICTORY'
  | 'DEFEAT';

export type ChallengePactId = string;

export type AbyssalMutationSource = 'POST_VICTORY' | 'EVENT';

export interface AbyssalMutationDefinition {
  id: string;
  name: string;
  source: AbyssalMutationSource;
  bonusSummary: string;
  penaltySummary: string;
  description: string;
  combatAgilityDelta?: number;
  healMultiplier?: number;
  shopPriceMultiplier?: number;
  combatHooks?: PassiveHookDescriptor[];
}

export interface ChallengePactDefinition {
  id: ChallengePactId;
  name: string;
  description: string;
  bossMaxHpMultiplier?: number;
  bossStrengthBonus?: number;
  enemyAgilityBonus?: number;
  shopPriceMultiplier?: number;
  preparationHealRatio?: number;
  eliteStartBlock?: number;
  minBattlesForPureBoss?: number;
  combatHooks?: PassiveHookDescriptor[];
}

export interface RunDefeatContext {
  mythId?: string;
  enemyId?: string;
  enemyName?: string;
  eventId?: string;
  eventTitle?: string;
  source?: 'BOSS' | 'ENEMY' | 'EVENT';
}

export interface RunSummary {
  seed: number;
  mythsCleared: number;
  totalMyths: number;
  finalHp: number;
  maxHp: number;
  goldEarned: number;
  battlesWon: number;
  eliteWins: number;
  bossWins: number;
  divineElementsChosen: string[];
  deckSize: number;
  victory: boolean;
  mythOrder?: string[];
  clearedMythIds?: string[];
  challengePactIds?: ChallengePactId[];
  mutationIds?: string[];
  defeatContext?: RunDefeatContext;
}

export interface RunState {
  seed: number;
  rng: RngState;
  phase: RunPhase;
  character: CharacterState;
  mythOrder: string[];
  currentMythIndex: number;
  currentMapNodes: MapNode[];
  currentNodeId: string | null;
  battlesInCurrentMyth: number;
  totalBattlesWon: number;
  eliteWins: number;
  bossWins: number;
  goldEarned: number;
  usedRelicEffectIds: string[];
  activeCombat: CombatState | null;
  pendingReward: PendingReward | null;
  shopState: ShopState | null;
  preparationState: PreparationState | null;
  eventState: EventState | null;
  divineChoices: DivineElementDefinition[];
  modifierIds: string[];
  nextCardUid?: number;
  preparedOfferingId?: string;
  challengePactIds?: ChallengePactId[];
  allowMutationEvents?: boolean;
  metaStatBonuses?: Partial<Stats>;
  runToken?: string;
  metaTracker?: RunMetaTracker;
  runSummary: RunSummary | null;
}

export interface OpeningEchoDefinition {
  id: string;
  name: string;
  description: string;
  goldDelta?: number;
  hpDelta?: number;
  maxHpDelta?: number;
  statModifiers?: Partial<Stats>;
  removeCardIds?: string[];
  addCardIds?: string[];
  addRandomMythPoolCards?: number;
  grantRandomRelic?: boolean;
}

export interface GameCatalogs {
  races: Record<string, RaceDefinition>;
  cards: Record<string, CardDefinition>;
  tempCards?: Record<string, CardDefinition>;
  enemies: Record<string, EnemyDefinition>;
  myths: Record<string, MythDefinition>;
  divineElements: Record<string, DivineElementDefinition>;
  relicEffects: Record<string, RelicEffectDefinition>;
  relicVisuals: Record<string, RelicVisualTemplate>;
  events: Record<string, EventDefinition>;
  challengePacts?: Record<ChallengePactId, ChallengePactDefinition>;
  preparedOfferings?: Record<string, PreparedOfferingDefinition>;
  mutations?: Record<string, AbyssalMutationDefinition>;
  modifiers?: Record<string, ModifierDefinition>;
  openingEchoes?: Record<string, OpeningEchoDefinition>;
  achievements?: Record<string, AchievementDefinition>;
  metaUpgrades?: Record<string, MetaStatUpgradeDefinition>;
  dictionary?: DictionaryCatalog;
}

export type RunAction =
  | {
      type: 'START_RUN';
      raceId?: string;
      seed?: number;
      customSeed?: boolean;
      openingBonus?: 'NONE' | 'GOLD' | 'AGILITY';
      openingEchoId?: string;
      challengePactIds?: ChallengePactId[];
      mutationIds?: string[];
      enableMutationEvents?: boolean;
      metaStatBonuses?: Partial<Stats>;
      runToken?: string;
    }
  | { type: 'LOAD_SAVED_RUN'; savedState: RunState }
  | { type: 'SELECT_MAP_NODE'; nodeId: string; useBypass?: boolean }
  | { type: 'PLAY_CARD'; cardInstanceId: string; targetEnemyInstanceId?: string }
  | { type: 'USE_ANCESTRAL_KEY'; mode: 'SEAL' | 'RIFT' }
  | { type: 'END_PLAYER_TURN'; expectedTurn?: number }
  | { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }
  | { type: 'CLAIM_REWARD_GOLD' }
  | { type: 'CLAIM_REWARD_CARD'; cardId: string }
  | { type: 'CLAIM_REWARD_RELIC' }
  | { type: 'FINISH_REWARD' }
  | { type: 'BUY_SHOP_CARD'; offerId: string }
  | { type: 'BUY_SHOP_RELIC'; offerId: string }
  | { type: 'BUY_SHOP_OFFERING'; offerId: string }
  | { type: 'REMOVE_SHOP_CARD'; deckIndex?: number; cardUid?: string }
  | { type: 'UPGRADE_SHOP_CARD'; deckIndex?: number; cardUid?: string }
  | { type: 'REROLL_SHOP' }
  | { type: 'LEAVE_SHOP' }
  | { type: 'CHOOSE_PREPARATION_HEAL' }
  | {
      type: 'CHOOSE_PREPARATION_GACHA';
      discardDeckIndex?: number;
      discardCardUid?: string;
    }
  | {
      type: 'CHOOSE_PREPARATION_UPGRADE';
      deckIndex?: number;
      cardUid?: string;
    }
  | { type: 'DISMISS_PREPARATION_FEEDBACK' }
  | {
      type: 'CHOOSE_EVENT_OPTION';
      choiceId: string;
      discardDeckIndex?: number;
      discardCardUid?: string;
    }
  | { type: 'ACKNOWLEDGE_EVENT_OUTCOME' }
  | { type: 'CHOOSE_DIVINE_ELEMENT'; elementId: string }
  | { type: 'EXIT_END_RUN' };

import type { CardDefinition, DeckCardInstance, StatusId } from './cards';
import type { CombatMetaStats } from './meta';
import type { PassiveHookDescriptor, RelicInstance } from './relics';
import type { Stats } from './stats';

/**
 * Persistent player character state inside a run, plus active combat structures.
 */
export interface CharacterState {
  raceId: string;
  hp: number;
  maxHp: number;
  gold: number;
  stats: Stats;
  deck: DeckCardInstance[];
  divineElementIds: string[];
  relics: RelicInstance[];
  mutationIds: string[];
  keyCharges?: number;
}

export type EnemyCategory = 'BASIC' | 'ELITE' | 'BOSS';

export type EnemyIntentType = 'ATTACK' | 'DEFEND' | 'BUFF' | 'DEBUFF';

export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  hits?: number;
  statusId?: StatusId;
  blockValue?: number;
  description?: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  mythId: string;
  category: EnemyCategory;
  maxHp: number;
  agility: number;
  spritePath: string;
  loreText: string;
  traitTitle?: string;
  traitSummary?: string;
  retainBlockUntilBroken?: boolean;
  intents: EnemyIntent[];
  bossHooks?: PassiveHookDescriptor[];
}

export interface CombatCardInstance {
  instanceId: string;
  deckCardUid?: string;
  upgraded?: boolean;
  definition: CardDefinition;
}

export interface CombatEnemyState {
  instanceId: string;
  definitionId: string;
  name: string;
  category: EnemyCategory;
  hp: number;
  maxHp: number;
  agility: number;
  block: number;
  spritePath: string;
  traitTitle?: string;
  traitSummary?: string;
  retainBlockUntilBroken?: boolean;
  permanentBlockBonus?: number;
  triggeredHpThresholds?: number[];
  statuses: Record<StatusId, number>;
  intents: EnemyIntent[];
  currentIntentIndex: number;
}

export type TurnOrder = 'PLAYER_FIRST' | 'ENEMY_FIRST';

export type CombatOutcome = 'ONGOING' | 'VICTORY' | 'DEFEAT';

export interface OpeningAmbushInfo {
  attackers: string[];
  totalHpLost: number;
  playerAgility: number;
  highestEnemyAgility: number;
}

export interface OpeningPlayerStrikeInfo {
  totalDamage: number;
  enemyDamages: Record<string, number>;
  sources: string[];
}

export interface CombatState {
  turn: number;
  activeTurnOrder: TurnOrder;
  energy: number;
  maxEnergy: number;
  baseMaxEnergy?: number;
  playerBlock: number;
  retainedBlock?: number;
  playerStatuses: Record<StatusId, number>;
  drawPile: CombatCardInstance[];
  hand: CombatCardInstance[];
  discardPile: CombatCardInstance[];
  exhaustPile: CombatCardInstance[];
  activePowers?: CombatCardInstance[];
  activeOfferingIds?: string[];
  firedHookKeysThisTurn?: string[];
  activeChallengePactIds?: string[];
  playerDirectEnemyDamageThisTurn?: number;
  forceNextTurnPlayerFirst?: boolean;
  enemies: CombatEnemyState[];
  isBossCombat: boolean;
  isEliteCombat: boolean;
  outcome: CombatOutcome;
  defeatedByEnemyInstanceId?: string;
  openingAmbush?: OpeningAmbushInfo;
  openingPlayerStrike?: OpeningPlayerStrikeInfo;
  ambushActedEnemyIds?: string[];
  combatStats?: CombatMetaStats;
  log: string[];
}

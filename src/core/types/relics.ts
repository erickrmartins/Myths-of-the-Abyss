import type { StatusId } from './cards';
import type { StatKey } from './stats';

/**
 * Divine Elements (post-Boss Myth 1 and Myth 2) and Hybrid Relics (Elites and Shops).
 */
export interface DivineElementDefinition {
  id: string;
  mythId: string;
  deityName: string;
  elementName: string;
  description: string;
  primaryStat: StatKey;
  layerOrder: 'BACK' | 'FRONT';
  itemSpriteLayerPath: string;
  iconPath: string;
  /** Narrative/UI summary of passive divine blessing (#107). */
  passiveSummary?: string;
  /** Optional combat-only agility bonus for initiative (e.g. Tsukuyomi #107). */
  combatAgilityBonus?: number;
  passiveHooks?: PassiveHookDescriptor[];
}

export type RelicAffinityTag = 'FIRE' | 'POISON' | 'DEFENSE' | 'OFFENSE' | 'UTILITY';

export interface RelicVisualTemplate {
  id: string;
  mythId: string;
  name: string;
  loreText: string;
  iconPath: string;
  affinityTags?: readonly RelicAffinityTag[];
}

export type RelicHookType = 'COMBAT_HOOK' | 'MAP_BYPASS';

/**
 * Unified synchronous combat hook triggers shared across Relics, Divine Passives,
 * Active Powers, Boss Traits, Challenge Pacts, Abyssal Mutations, and Shop Offerings.
 */
export type CombatHookTrigger =
  | 'ON_COMBAT_START'
  | 'ON_TURN_START'
  | 'ON_ENEMY_TURN_START'
  | 'ON_ATTACK_PLAYED'
  | 'ON_BOSS_ATTACKED'
  | 'ON_SKILL_PLAYED'
  | 'ON_STATUS_APPLIED'
  | 'ON_DAMAGE_TAKEN'
  | 'ON_BLOCK_BROKEN'
  | 'ON_ENEMY_KILLED'
  | 'ON_HEAL'
  | 'ON_TURN_END'
  | 'ON_COMBAT_END';

export type RelicTrigger = CombatHookTrigger;

export type PassiveHookSource =
  | 'CHALLENGE_PACTS'
  | 'BOSS_TRAITS'
  | 'MUTATIONS'
  | 'DIVINE_PASSIVES'
  | 'RELICS'
  | 'ACTIVE_POWERS'
  | 'PREPARED_OFFERING';

export type PassiveHookEffectKind =
  | 'GAIN_BLOCK'
  | 'HEAL'
  | 'GAIN_ENERGY'
  | 'LOW_HP_ENERGY'
  | 'DRAW_CARDS'
  | 'RETAIN_BLOCK'
  | 'APPLY_SELF_STATUS'
  | 'APPLY_ALL_ENEMIES_STATUS'
  | 'APPLY_FASTEST_ENEMY_STATUS'
  | 'RETALIATE_STATUS'
  | 'DAMAGE_ALL_ENEMIES'
  | 'DAMAGE_WEAKEST_ENEMY'
  | 'DAMAGE_WEAKENED_ENEMIES'
  | 'CLEANSE_PLAYER_STATUS'
  | 'BYPASS_MAP'
  | 'ADD_MAX_ENERGY_THIS_COMBAT'
  | 'DAMAGE_SELF'
  | 'ENEMY_GAIN_BLOCK'
  | 'ENEMY_APPLY_SELF_STATUS'
  | 'APPLY_PLAYER_STATUS'
  | 'ADD_TEMP_CARD_TO_DRAW'
  | 'ENEMY_GOLD_SHIELD'
  | 'BOSS_PERMANENT_BLOCK_STEP';

export type RelicEffectKind = PassiveHookEffectKind;

export interface PassiveHookDescriptor {
  id: string;
  name: string;
  trigger: CombatHookTrigger;
  effectKind: PassiveHookEffectKind;
  value?: number;
  scaleStat?: StatKey;
  scaleRatio?: number;
  statusId?: StatusId;
  secondaryStatusId?: StatusId;
  secondaryValue?: number;
  filterStatusIds?: StatusId[];
  cardId?: string;
  oncePerTurn?: boolean;
  onlyOnTurnOne?: boolean;
  turnParity?: 'ODD' | 'EVEN';
  requiresMinBlock?: number;
  requiresPlayerFirst?: boolean;
  onlyIfMultiHit?: boolean;
  requiresZeroPlayerDirectDamage?: boolean;
  hpThresholdStepRatio?: number;
  maxTriggersPerCombat?: number;
}

export interface RelicEffectDefinition {
  id: string;
  name: string;
  description: string;
  hookType: RelicHookType;
  trigger?: RelicTrigger;
  effectKind: RelicEffectKind;
  value?: number;
  statusId?: StatusId;
  secondaryStatusId?: StatusId;
  secondaryValue?: number;
  maxUses?: number;
  affinityTags?: readonly RelicAffinityTag[];
}

export interface RelicInstance {
  id: string;
  effectId: string;
  visualId: string;
  name: string;
  description: string;
  loreText: string;
  iconPath: string;
  hookType: RelicHookType;
  remainingUses?: number;
}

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

export type RelicTrigger =
  | 'ON_COMBAT_START'
  | 'ON_TURN_START'
  | 'ON_TURN_END'
  | 'ON_ATTACK_PLAYED'
  | 'ON_SKILL_PLAYED'
  | 'ON_DAMAGE_TAKEN'
  | 'ON_ENEMY_KILLED'
  | 'ON_HEAL';

export type RelicEffectKind =
  | 'GAIN_BLOCK'
  | 'HEAL'
  | 'GAIN_ENERGY'
  | 'LOW_HP_ENERGY'
  | 'DRAW_CARDS'
  | 'RETAIN_BLOCK'
  | 'APPLY_SELF_STATUS'
  | 'APPLY_ALL_ENEMIES_STATUS'
  | 'RETALIATE_STATUS'
  | 'DAMAGE_ALL_ENEMIES'
  | 'BYPASS_MAP';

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

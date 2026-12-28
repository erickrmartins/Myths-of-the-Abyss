import type { PassiveHookDescriptor } from './relics';
import type { StatKey } from './stats';

/**
 * Status identifiers matching locked combat rules.
 */
export type StatusId = 'POISON' | 'BURN' | 'STRENGTH' | 'WEAK';

export type EffectType =
  | 'DAMAGE'
  | 'BLOCK'
  | 'HEAL'
  | 'APPLY_STATUS'
  | 'DRAW'
  | 'GAIN_ENERGY';

export type CardTarget = 'ENEMY' | 'ALL_ENEMIES' | 'SELF';

export interface CardEffect {
  type: EffectType;
  baseValue: number;
  scaleStat?: StatKey;
  scaleRatio?: number;
  statusId?: StatusId;
  target?: CardTarget;
  hits?: number;
}

export type CardKind = 'ATTACK' | 'SKILL' | 'POWER';

export interface CardUpgradeDefinition {
  name?: string;
  cost?: number;
  description?: string;
  exhaust?: boolean;
  effects?: CardEffect[];
  powerHooks?: PassiveHookDescriptor[];
}

export interface CardDefinition {
  id: string;
  name: string;
  cost: number;
  type: CardKind;
  description: string;
  mythPoolId?: string;
  artworkPath?: string;
  price?: number;
  exhaust?: boolean;
  effects: CardEffect[];
  powerHooks?: PassiveHookDescriptor[];
  upgrade?: CardUpgradeDefinition;
}

export interface DeckCardInstance {
  uid: string;
  cardId: string;
  upgraded?: boolean;
}

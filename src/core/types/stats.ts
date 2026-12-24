/**
 * Core attribute keys and base race/character stat models.
 */
export type StatKey = 'strength' | 'agility' | 'intellect' | 'constitution';

export interface Stats {
  strength: number;
  agility: number;
  intellect: number;
  constitution: number;
}

export interface RaceDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  initialStats: Stats;
  initialGold: number;
  starterDeckIds: string[];
  baseSpritePath: string;
  shadowWispFrames?: string[];
}

export interface ModifierDefinition {
  id: string;
  name: string;
  description: string;
  statModifiers?: Partial<Stats>;
  maxHpDelta?: number;
}

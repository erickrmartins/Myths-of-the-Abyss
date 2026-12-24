/**
 * Myth progression categories and 10-hex linear-with-branching-ready map graph types.
 */
export type MythCategory = 'MINOR' | 'EPIC' | 'APOCALYPTIC';

export type NodeType =
  | 'COMBAT'
  | 'ELITE'
  | 'EVENT'
  | 'SHOP'
  | 'PREPARATION'
  | 'BOSS';

export interface FixedMythHex {
  id?: string;
  hexNumber: number;
  lane?: number; // 0 = esquerda, 1 = centro, 2 = direita
  type: NodeType;
  label: string;
  nextIds?: string[];
  enemyIds?: string[];
  eventId?: string;
  narrativeText?: string;
}

export interface MythDefinition {
  id: string;
  name: string;
  category: MythCategory;
  culture: string;
  description: string;
  paletteAccent: string;
  backdropPath: string;
  hexes: FixedMythHex[];
  basicEnemyIds: string[];
  eliteEnemyIds: string[];
  bossEnemyId: string;
  eventIds: string[];
  divineElementIds: string[];
  relicVisualIds: string[];
  cardPoolIds: string[];
}

export interface MapNode {
  id: string;
  mythId: string;
  hexNumber: number;
  lane?: number;
  type: NodeType;
  label: string;
  completed: boolean;
  unlocked: boolean;
  nextNodeIds: string[];
  enemyIds?: string[];
  eventId?: string;
  narrativeText?: string;
  bypassed?: boolean;
}

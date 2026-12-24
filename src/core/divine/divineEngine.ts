import type {
  CharacterState,
  DivineElementDefinition,
  StatKey,
  Stats,
} from '../types';

const ALL_STAT_KEYS: readonly StatKey[] = [
  'strength',
  'agility',
  'intellect',
  'constitution',
];

/**
 * Applies +2 to primaryStat and +1 to the other 3 attributes, recalculates maxHp = constitution * 10,
 * heals character to 100% of new maxHp on myth transition, and records chosen divineElementId.
 */
export function applyDivineElementChoice(
  character: CharacterState,
  element: DivineElementDefinition
): CharacterState {
  const nextStats: Stats = { ...character.stats };

  for (const key of ALL_STAT_KEYS) {
    nextStats[key] += key === element.primaryStat ? 2 : 1;
  }

  const nextMaxHp = nextStats.constitution * 10;

  return {
    ...character,
    stats: nextStats,
    maxHp: nextMaxHp,
    hp: nextMaxHp,
    divineElementIds: [...character.divineElementIds, element.id],
  };
}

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
 * Applies +2 to primaryStat and +1 to the other 3 attributes, preserves permanent maxHpDelta
 * modifiers via incremental `+10 * deltaConstitution`, heals character to 100% of new maxHp
 * on myth transition, and records chosen divineElementId (#52).
 */
export function applyDivineElementChoice(
  character: CharacterState,
  element: DivineElementDefinition
): CharacterState {
  const prevConstitution = character.stats.constitution;
  const nextStats: Stats = { ...character.stats };

  for (const key of ALL_STAT_KEYS) {
    nextStats[key] += key === element.primaryStat ? 2 : 1;
  }

  const conDiff = nextStats.constitution - prevConstitution;
  const nextMaxHp = Math.max(1, character.maxHp + conDiff * 10);

  return {
    ...character,
    stats: nextStats,
    maxHp: nextMaxHp,
    hp: nextMaxHp,
    divineElementIds: [...character.divineElementIds, element.id],
  };
}

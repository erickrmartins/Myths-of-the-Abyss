import type { StatusId } from '../types';

/**
 * Creates a clean zeroed status map for player or enemy combatants.
 */
export function createEmptyStatuses(): Record<StatusId, number> {
  return {
    POISON: 0,
    BURN: 0,
    STRENGTH: 0,
    WEAK: 0,
  };
}

/**
 * Returns a new status map with delta added (clamped >= 0).
 */
export function applyStatus(
  statuses: Record<StatusId, number>,
  statusId: StatusId,
  delta: number
): Record<StatusId, number> {
  return {
    ...statuses,
    [statusId]: Math.max(0, (statuses[statusId] ?? 0) + delta),
  };
}

export interface StatusTickResult {
  hp: number;
  statuses: Record<StatusId, number>;
  logs: string[];
}

/**
 * Applies start-of-turn status damage per locked rules:
 * - POISON deals X HP damage directly and persists for the entire combat.
 * - BURN deals X HP damage once and immediately expires to 0.
 * - STRENGTH and WEAK persist for the entire combat.
 */
export function tickTurnStatuses(
  currentHp: number,
  statuses: Record<StatusId, number>,
  entityName: string
): StatusTickResult {
  let hp = currentHp;
  const nextStatuses: Record<StatusId, number> = { ...statuses };
  const logs: string[] = [];

  if (nextStatuses.POISON > 0) {
    const dmg = nextStatuses.POISON;
    hp = Math.max(0, hp - dmg);
    logs.push(`${entityName} sofreu ${dmg} de Veneno.`);
  }

  if (nextStatuses.BURN > 0) {
    const dmg = nextStatuses.BURN;
    hp = Math.max(0, hp - dmg);
    nextStatuses.BURN = 0;
    logs.push(`${entityName} sofreu ${dmg} de Queimadura (dissipada).`);
  }

  if (nextStatuses.WEAK > 0) {
    nextStatuses.WEAK = Math.max(0, nextStatuses.WEAK - 1);
  }

  return { hp, statuses: nextStatuses, logs };
}

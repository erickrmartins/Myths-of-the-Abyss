import type { CardEffect, EnemyIntent, Stats, StatusId } from '../types';

/**
 * Computes raw card scaling value using locked formula:
 * Math.ceil(baseValue + stats[scaleStat] * (scaleRatio ?? 1)).
 */
export function resolveCardBaseValue(effect: CardEffect, stats: Stats): number {
  if (!effect.scaleStat) {
    return Math.ceil(effect.baseValue);
  }
  const ratio = effect.scaleRatio ?? 1;
  return Math.ceil(effect.baseValue + stats[effect.scaleStat] * ratio);
}

/**
 * Applies STRENGTH (+X) and WEAK (-X) modifiers to damage per hit, clamped at >= 0.
 */
export function applyDamageModifiers(
  baseDamage: number,
  attackerStatuses: Record<StatusId, number>
): number {
  const bonus = attackerStatuses.STRENGTH ?? 0;
  const penalty = attackerStatuses.WEAK ?? 0;
  return Math.max(0, baseDamage + bonus - penalty);
}

/**
 * Computes final per-hit damage for a player card effect.
 */
export function resolveCardAttackDamage(
  effect: CardEffect,
  stats: Stats,
  playerStatuses: Record<StatusId, number>
): number {
  const scaled = resolveCardBaseValue(effect, stats);
  return applyDamageModifiers(scaled, playerStatuses);
}

/**
 * Computes final per-hit damage for an enemy intent.
 */
export function resolveEnemyAttackDamage(
  intent: EnemyIntent,
  enemyStatuses: Record<StatusId, number>
): number {
  return applyDamageModifiers(intent.value, enemyStatuses);
}

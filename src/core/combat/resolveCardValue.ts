import type {
  CardDefinition,
  CardEffect,
  CombatEnemyState,
  EnemyIntent,
  Stats,
  StatusId,
} from '../types';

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
 * Applies STRENGTH (+X) and proportional WEAK (-20% per stack, capped at -50%, min 1 dmg) (#71).
 */
export function applyDamageModifiers(
  baseDamage: number,
  attackerStatuses: Record<StatusId, number>
): number {
  const bonus = attackerStatuses.STRENGTH ?? 0;
  const gross = Math.max(0, baseDamage + bonus);
  if (gross === 0) {
    return 0;
  }
  const weakStacks = Math.max(0, attackerStatuses.WEAK ?? 0);
  if (weakStacks === 0) {
    return gross;
  }
  const reduction = Math.min(0.5, weakStacks * 0.2);
  return Math.max(1, Math.floor(gross * (1 - reduction)));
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

export interface CardDamagePreview {
  totalHpDamage: number;
  totalBlocked: number;
  totalRawDamage: number;
}

/**
 * Simulates post-block damage dealt to a specific enemy when playing `card`
 * (matching sequential multi-hit block absorption in `combatEngine.ts`).
 */
export function previewCardDamageOnEnemy(
  card: CardDefinition,
  enemy: Pick<CombatEnemyState, 'hp' | 'block'>,
  isSelectedTarget: boolean,
  stats: Stats,
  playerStatuses: Record<StatusId, number>
): CardDamagePreview {
  if (enemy.hp <= 0) {
    return { totalHpDamage: 0, totalBlocked: 0, totalRawDamage: 0 };
  }

  let remBlock = Math.max(0, enemy.block);
  let totalHpDamage = 0;
  let totalBlocked = 0;
  let totalRawDamage = 0;

  for (const ef of card.effects) {
    if (ef.type !== 'DAMAGE') continue;
    const hitsEnemy = ef.target === 'ALL_ENEMIES' || (ef.target === 'ENEMY' && isSelectedTarget);
    if (!hitsEnemy) continue;

    const perHit = resolveCardAttackDamage(ef, stats, playerStatuses);
    const hits = ef.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      totalRawDamage += perHit;
      const absorbed = Math.min(remBlock, perHit);
      remBlock -= absorbed;
      totalBlocked += absorbed;
      totalHpDamage += Math.max(0, perHit - absorbed);
    }
  }

  return { totalHpDamage, totalBlocked, totalRawDamage };
}

/**
 * Sums total incoming attack damage from all living enemies and net HP loss after playerBlock.
 */
export function computeTotalEnemyThreat(
  enemies: readonly Pick<CombatEnemyState, 'hp' | 'intents' | 'currentIntentIndex' | 'statuses'>[],
  playerBlock: number
): { totalThreat: number; netHpLoss: number } {
  let totalThreat = 0;
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.intents.length === 0) continue;
    const intent = enemy.intents[enemy.currentIntentIndex % enemy.intents.length];
    if (intent?.type === 'ATTACK') {
      const perHit = resolveEnemyAttackDamage(intent, enemy.statuses);
      totalThreat += perHit * (intent.hits ?? 1);
    }
  }
  return {
    totalThreat,
    netHpLoss: Math.max(0, totalThreat - Math.max(0, playerBlock)),
  };
}

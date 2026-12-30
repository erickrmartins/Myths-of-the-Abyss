import type {
  CardDefinition,
  CardEffect,
  CombatEnemyState,
  EnemyIntent,
  Stats,
  StatusId,
} from '../types';

/**
 * Checks whether the player can pay a card's energy cost (`X`-cost cards consume all remaining energy, >= 0).
 */
export function canPlayCardWithEnergy(card: CardDefinition, energy: number): boolean {
  if (card.costType === 'X') {
    return energy >= 0;
  }
  return card.cost <= energy;
}

/**
 * Resolves how much energy playing a card spends (`X`-cost drains all available energy).
 */
export function resolveCardEnergySpent(card: CardDefinition, energy: number): number {
  if (card.costType === 'X') {
    return Math.max(0, energy);
  }
  return Math.max(0, card.cost);
}

/**
 * Resolves energy scaling (`HITS` or `MULTIPLY`) for X-cost effects (#x-cost).
 */
export function resolveCardEffectWithEnergy(
  effect: CardEffect,
  energySpent?: number
): { effect: CardEffect; valueMultiplier: number; active: boolean } {
  if (!effect.scaleByEnergy || energySpent === undefined) {
    return { effect, valueMultiplier: 1, active: true };
  }
  if (energySpent <= 0) {
    return { effect, valueMultiplier: 0, active: false };
  }
  if (effect.scaleByEnergy === 'HITS') {
    return {
      effect: {
        ...effect,
        hits: (effect.hits ?? 1) * energySpent,
      },
      valueMultiplier: 1,
      active: true,
    };
  }
  return {
    effect,
    valueMultiplier: energySpent,
    active: true,
  };
}

/**
 * Computes raw card scaling value using locked formula:
 * Math.ceil(baseValue + stats[scaleStat] * (scaleRatio ?? 1)).
 */
export function resolveCardBaseValue(
  effect: CardEffect,
  stats: Stats,
  energySpent?: number
): number {
  const scaled = resolveCardEffectWithEnergy(effect, energySpent);
  if (!scaled.active) {
    return 0;
  }
  const single = !scaled.effect.scaleStat
    ? Math.ceil(scaled.effect.baseValue)
    : Math.ceil(
        scaled.effect.baseValue + stats[scaled.effect.scaleStat] * (scaled.effect.scaleRatio ?? 1)
      );
  return single * scaled.valueMultiplier;
}

/**
 * Applies STRENGTH (+X) and proportional WEAK (-10% per stack, capped at -40%, min 1 dmg) (#71).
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
  const reduction = Math.min(0.4, weakStacks * 0.1);
  return Math.max(1, Math.floor(gross * (1 - reduction)));
}

/**
 * Computes final per-hit damage for a player card effect.
 */
export function resolveCardAttackDamage(
  effect: CardEffect,
  stats: Stats,
  playerStatuses: Record<StatusId, number>,
  energySpent?: number
): number {
  const scaled = resolveCardBaseValue(effect, stats, energySpent);
  if (scaled <= 0) {
    return 0;
  }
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
  playerStatuses: Record<StatusId, number>,
  availableEnergy?: number
): CardDamagePreview {
  if (enemy.hp <= 0) {
    return { totalHpDamage: 0, totalBlocked: 0, totalRawDamage: 0 };
  }

  let remBlock = Math.max(0, enemy.block);
  let totalHpDamage = 0;
  let totalBlocked = 0;
  let totalRawDamage = 0;
  const energySpent = card.costType === 'X' ? availableEnergy : undefined;

  for (const rawEf of card.effects) {
    if (rawEf.type !== 'DAMAGE') continue;
    const hitsEnemy = rawEf.target === 'ALL_ENEMIES' || (rawEf.target === 'ENEMY' && isSelectedTarget);
    if (!hitsEnemy) continue;

    const scaled = resolveCardEffectWithEnergy(rawEf, energySpent);
    if (!scaled.active) continue;

    const perHit = resolveCardAttackDamage(scaled.effect, stats, playerStatuses, energySpent);
    const hits = scaled.effect.hits ?? 1;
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

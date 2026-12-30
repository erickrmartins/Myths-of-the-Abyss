import type {
  ChallengePactDefinition,
  ChallengePactId,
  GameCatalogs,
} from '../types';

export const MIN_BATTLES_FOR_PURE_BOSS = 5;
export const BASE_PREPARATION_HEAL_RATIO = 0.25;

type ChallengePactNumericModifiers = Pick<
  ChallengePactDefinition,
  | 'bossMaxHpMultiplier'
  | 'bossStrengthBonus'
  | 'enemyAgilityBonus'
  | 'shopPriceMultiplier'
  | 'preparationHealRatio'
  | 'eliteStartBlock'
  | 'minBattlesForPureBoss'
>;

const FALLBACK_PACT_MODIFIERS: Readonly<Record<string, ChallengePactNumericModifiers>> = {
  PACT_ESCORT: { bossMaxHpMultiplier: 1.25, bossStrengthBonus: 1 },
  PACT_HASTE: { enemyAgilityBonus: 1 },
  PACT_TAX: { shopPriceMultiplier: 1.25 },
  PACT_FRUGAL_SHRINE: { preparationHealRatio: 0.15 },
  PACT_ARMORED_ELITES: { eliteStartBlock: 8 },
  PACT_LONG_MARCH: { minBattlesForPureBoss: 6 },
  PACT_ABYSSAL_FURY: { bossMaxHpMultiplier: 1.1, bossStrengthBonus: 1 },
};

function getPactModifiers(
  pactId: ChallengePactId,
  pactsCatalog?: Readonly<Record<string, ChallengePactDefinition>>
): ChallengePactNumericModifiers | undefined {
  if (pactsCatalog) {
    return Object.prototype.hasOwnProperty.call(pactsCatalog, pactId)
      ? pactsCatalog[pactId]
      : undefined;
  }
  return Object.prototype.hasOwnProperty.call(FALLBACK_PACT_MODIFIERS, pactId)
    ? FALLBACK_PACT_MODIFIERS[pactId]
    : undefined;
}

function uniquePactList(challengePactIds?: readonly ChallengePactId[]): ChallengePactId[] {
  if (!challengePactIds || challengePactIds.length === 0) {
    return [];
  }
  if (challengePactIds.length === 1) {
    return [challengePactIds[0]];
  }
  return [...new Set(challengePactIds)];
}

/**
 * Resolves the required battles per Myth to face a pure Boss without Escort (#45, #121).
 */
export function resolveMinBattlesForPureBoss(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: Pick<GameCatalogs, 'challengePacts'>
): number {
  let required = MIN_BATTLES_FOR_PURE_BOSS;
  if (!challengePactIds || challengePactIds.length === 0) {
    return required;
  }
  const pactsCatalog = catalogs?.challengePacts;
  for (const pactId of challengePactIds) {
    const pact = getPactModifiers(pactId, pactsCatalog);
    if (pact?.minBattlesForPureBoss !== undefined) {
      required = Math.max(required, pact.minBattlesForPureBoss);
    }
  }
  return required;
}

/**
 * Resolves enemy agility bonus granted by active Challenge Pacts (#121 PACT_HASTE).
 */
export function resolveEnemyAgilityBonus(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: Pick<GameCatalogs, 'challengePacts'>
): number {
  if (!challengePactIds || challengePactIds.length === 0) {
    return 0;
  }
  const pactsCatalog = catalogs?.challengePacts;
  let bonus = 0;
  for (const pactId of uniquePactList(challengePactIds)) {
    const pact = getPactModifiers(pactId, pactsCatalog);
    if (pact?.enemyAgilityBonus) {
      bonus += pact.enemyAgilityBonus;
    }
  }
  return bonus;
}

/**
 * Resolves effective Shop price multiplier from active Challenge Pacts (#121 PACT_TAX)
 * and Abyssal Mutations (#113 Eco da Avareza).
 */
export function resolveShopPriceMultiplier(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: Pick<GameCatalogs, 'challengePacts' | 'mutations'>,
  mutationIds?: readonly string[]
): number {
  let multiplier = 1;
  if (challengePactIds && challengePactIds.length > 0) {
    const pactsCatalog = catalogs?.challengePacts;
    for (const id of uniquePactList(challengePactIds)) {
      const pact = getPactModifiers(id, pactsCatalog);
      if (pact?.shopPriceMultiplier !== undefined) {
        multiplier *= pact.shopPriceMultiplier;
      }
    }
  }
  const mutCatalog = catalogs?.mutations;
  if (mutCatalog && mutationIds && mutationIds.length > 0) {
    for (const mutId of mutationIds) {
      const mut = Object.prototype.hasOwnProperty.call(mutCatalog, mutId)
        ? mutCatalog[mutId]
        : undefined;
      if (mut?.shopPriceMultiplier !== undefined) {
        multiplier *= mut.shopPriceMultiplier;
      }
    }
  }
  return multiplier;
}

/**
 * Resolves effective Hex 9 rest heal ratio factoring active Challenge Pacts (#121 PACT_FRUGAL_SHRINE).
 */
export function resolvePreparationHealRatio(
  challengePactIds?: readonly ChallengePactId[],
  catalogs?: Pick<GameCatalogs, 'challengePacts'>
): number {
  let ratio = BASE_PREPARATION_HEAL_RATIO;
  if (!challengePactIds || challengePactIds.length === 0) {
    return ratio;
  }
  const pactsCatalog = catalogs?.challengePacts;
  for (const id of challengePactIds) {
    const pact = getPactModifiers(id, pactsCatalog);
    if (pact?.preparationHealRatio !== undefined) {
      ratio = Math.min(ratio, pact.preparationHealRatio);
    }
  }
  return ratio;
}

export interface CombatChallengePactModifiers {
  pactList: ChallengePactId[];
  bossHpMultiplier: number;
  bossStrengthBonus: number;
  enemyAgilityBonus: number;
  eliteStartBlock: number;
}

/**
 * Resolves cumulative combat-init Challenge Pact modifiers, accumulating consistently
 * across both catalog-backed and fallback modes (#121).
 */
export function resolveCombatChallengePactModifiers(
  challengePactIds?: readonly ChallengePactId[],
  pactsCatalog?: Readonly<Record<string, ChallengePactDefinition>>,
  flags?: { isBossCombat?: boolean; isEliteCombat?: boolean }
): CombatChallengePactModifiers {
  const pactList = uniquePactList(challengePactIds);
  let bossHpMultiplier = 1;
  let bossStrengthBonus = 0;
  let enemyAgilityBonus = 0;
  let eliteStartBlock = 0;

  for (const pactId of pactList) {
    const pact = getPactModifiers(pactId, pactsCatalog);
    if (!pact) continue;
    if (flags?.isBossCombat) {
      if (pact.bossMaxHpMultiplier) bossHpMultiplier *= pact.bossMaxHpMultiplier;
      if (pact.bossStrengthBonus) bossStrengthBonus += pact.bossStrengthBonus;
    }
    if (flags?.isEliteCombat && pact.eliteStartBlock) {
      eliteStartBlock += pact.eliteStartBlock;
    }
    if (pact.enemyAgilityBonus) {
      enemyAgilityBonus += pact.enemyAgilityBonus;
    }
  }

  return {
    pactList,
    bossHpMultiplier,
    bossStrengthBonus,
    enemyAgilityBonus,
    eliteStartBlock,
  };
}

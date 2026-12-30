import type { RngState } from '../rng/seededRng';
import { nextInt, pickOne } from '../rng/seededRng';
import type {
  GameCatalogs,
  MythDefinition,
  RelicEffectDefinition,
  RelicInstance,
  RelicVisualTemplate,
} from '../types';

const AFFINITY_MATCH_WEIGHT = 3;

/**
 * Checks whether a relic visual template and effect share at least one thematic affinity tag (#73).
 */
export function hasRelicAffinityMatch(
  visual: Pick<RelicVisualTemplate, 'affinityTags'>,
  effect: Pick<RelicEffectDefinition, 'affinityTags'>
): boolean {
  if (!visual.affinityTags?.length || !effect.affinityTags?.length) {
    return false;
  }
  return visual.affinityTags.some((tag) => effect.affinityTags!.includes(tag));
}

function pickWeightedRelicEffect(
  availableEffects: readonly RelicEffectDefinition[],
  visual: RelicVisualTemplate,
  rng: RngState
): { effect: RelicEffectDefinition; nextRng: RngState } {
  const weights = availableEffects.map((effect) =>
    hasRelicAffinityMatch(visual, effect) ? AFFINITY_MATCH_WEIGHT : 1
  );
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const roll = nextInt(rng, 0, totalWeight - 1);
  let cursor = roll.value;

  for (let i = 0; i < availableEffects.length; i++) {
    cursor -= weights[i];
    if (cursor < 0) {
      return { effect: availableEffects[i], nextRng: roll.nextRng };
    }
  }

  return {
    effect: availableEffects[availableEffects.length - 1],
    nextRng: roll.nextRng,
  };
}

/**
 * Generates a Hybrid Relic combining a myth-specific visual/name template
 * with an unused global passive ability from the 18-ability pool, using weighted
 * thematic affinity preference without ever locking out global abilities (#73).
 */
export function rollUniqueRelic(
  myth: MythDefinition,
  excludedEffectIds: readonly string[],
  ownedVisualIds: readonly string[],
  catalogs: GameCatalogs,
  rng: RngState
): { relic: RelicInstance; nextRng: RngState } | null {
  const excludedSet = new Set(excludedEffectIds);
  const availableEffects = Object.values(catalogs.relicEffects).filter(
    (effect) => !excludedSet.has(effect.id)
  );

  if (availableEffects.length === 0) {
    return null;
  }

  const mythVisuals = myth.relicVisualIds
    .map((id) => catalogs.relicVisuals[id])
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const ownedVisualSet =
    ownedVisualIds.length > 0 ? new Set(ownedVisualIds) : null;
  const unusedVisuals = ownedVisualSet
    ? mythVisuals.filter((v) => !ownedVisualSet.has(v.id))
    : mythVisuals;
  const visualPool = unusedVisuals.length > 0 ? unusedVisuals : mythVisuals;

  if (visualPool.length === 0) {
    return null;
  }

  const visualPick = pickOne(visualPool, rng);
  const visual = visualPick.item;
  const effectPick = pickWeightedRelicEffect(
    availableEffects,
    visual,
    visualPick.nextRng
  );
  const effect = effectPick.effect;

  const relic: RelicInstance = {
    id: `relic-${visual.id}-${effect.id}`,
    effectId: effect.id,
    visualId: visual.id,
    name: visual.name,
    description: effect.description,
    loreText: visual.loreText,
    iconPath: visual.iconPath,
    hookType: effect.hookType,
    remainingUses: effect.maxUses,
  };

  return { relic, nextRng: effectPick.nextRng };
}

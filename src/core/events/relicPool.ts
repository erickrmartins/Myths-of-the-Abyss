import type { RngState } from '../rng/seededRng';
import { pickOne } from '../rng/seededRng';
import type {
  GameCatalogs,
  MythDefinition,
  RelicInstance,
} from '../types';

/**
 * Generates a Hybrid Relic combining a myth-specific visual/name template
 * with an unused global passive ability from the 10-ability pool.
 * Returns null if all global abilities have already been used in this run.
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

  const effectPick = pickOne(availableEffects, rng);
  let nextRng = effectPick.nextRng;
  const effect = effectPick.item;

  const mythVisuals = myth.relicVisualIds
    .map((id) => catalogs.relicVisuals[id])
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const unusedVisuals = mythVisuals.filter(
    (v) => !ownedVisualIds.includes(v.id)
  );
  const visualPool = unusedVisuals.length > 0 ? unusedVisuals : mythVisuals;

  if (visualPool.length === 0) {
    return null;
  }

  const visualPick = pickOne(visualPool, nextRng);
  nextRng = visualPick.nextRng;
  const visual = visualPick.item;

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

  return { relic, nextRng };
}

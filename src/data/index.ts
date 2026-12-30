import type { GameCatalogs } from '../core/types';
import { ACHIEVEMENTS_BY_ID } from './achievements';
import { ABYSSAL_DICTIONARY_CATALOG } from './abyssalDictionary';
import { CARDS, TEMP_COMBAT_CARDS } from './cards';
import { DIVINE_ELEMENTS } from './divineElements';
import { ENEMIES } from './enemies';
import { CHALLENGE_PACTS, EVENTS } from './events';
import { META_STAT_UPGRADES } from './metaUpgrades';
import { MYTHS } from './myths';
import { ABYSSAL_MUTATIONS } from './mutations';
import { PREPARED_OFFERINGS } from './offerings';
import { OPENING_ECHOES } from './openingEchoes';
import { RACES } from './races';
import { RELIC_EFFECTS, RELIC_VISUALS } from './relics';

export * from './achievements';
export * from './abyssalDictionary';
export * from './metaUpgrades';
export * from './races';
export * from './cards';
export * from './divineElements';
export * from './relics';
export * from './enemies';
export * from './events';
export * from './myths';
export * from './mutations';
export * from './offerings';
export * from './openingEchoes';

/**
 * Bundled read-only GameCatalogs injected into pure src/core/ reducers and UI contexts.
 */
export const GAME_CATALOGS: GameCatalogs = {
  races: RACES,
  cards: CARDS,
  tempCards: TEMP_COMBAT_CARDS,
  enemies: ENEMIES,
  myths: MYTHS,
  divineElements: DIVINE_ELEMENTS,
  relicEffects: RELIC_EFFECTS,
  relicVisuals: RELIC_VISUALS,
  events: EVENTS,
  challengePacts: CHALLENGE_PACTS,
  preparedOfferings: PREPARED_OFFERINGS,
  mutations: ABYSSAL_MUTATIONS,
  openingEchoes: OPENING_ECHOES,
  achievements: ACHIEVEMENTS_BY_ID,
  metaUpgrades: META_STAT_UPGRADES,
  dictionary: ABYSSAL_DICTIONARY_CATALOG,
};

import type { RaceDefinition } from '../core/types';

/**
 * Playable protagonist races. Extensible for future updates.
 */
export const RACES: Record<string, RaceDefinition> = {
  shadow: {
    id: 'shadow',
    name: 'A Sombra',
    subtitle: 'Portadora da Chave Antiga',
    description:
      'Matéria escura quase sólida com proporções imperfeitas. Sua única marca física constante é a chave dourada pendurada ao pescoço — o selo que abre os portais dos mitos.',
    initialStats: {
      strength: 1,
      agility: 1,
      intellect: 1,
      constitution: 1,
    },
    initialGold: 0,
    starterDeckIds: [
      'starter_strike',
      'starter_strike',
      'starter_strike',
      'starter_defend',
      'starter_defend',
      'starter_defend',
      'starter_potion',
      'starter_arcane_bolt',
    ],
    baseSpritePath: './assets/characters/shadow.png',
    shadowWispFrames: [
      './assets/characters/shadow_wisps_01.png',
      './assets/characters/shadow_wisps_02.png',
      './assets/characters/shadow_wisps_03.png',
      './assets/characters/shadow_wisps_04.png',
    ],
  },
};

import type { OpeningEchoDefinition } from '../core/types';

/**
 * Optional Opening Echoes (#108): 8 immediate, seed-rolled opening variants
 * operating purely via CharacterState mutations on START_RUN.
 */
export const OPENING_ECHOES: Record<string, OpeningEchoDefinition> = {
  echo_domain_fragment: {
    id: 'echo_domain_fragment',
    name: 'Fragmento do Domínio',
    description:
      'Remove 1 Golpe Sombrio e 1 Manto de Bruma; adiciona 1 carta aleatória do 1º Mito.',
    removeCardIds: ['starter_strike', 'starter_defend'],
    addRandomMythPoolCards: 1,
  },
  echo_fractured_oath: {
    id: 'echo_fractured_oath',
    name: 'Juramento Fraturado',
    description:
      'Inicia com 1 Relíquia aleatória única do 1º Mito e -2 HP máx. / -5 HP (5/8).',
    grantRandomRelic: true,
    maxHpDelta: -2,
    hpDelta: -3,
  },
  echo_ancient_eye: {
    id: 'echo_ancient_eye',
    name: 'Olho Antigo',
    description:
      'Remove 1 Golpe Sombrio do baralho (7 cartas) e inicia com -1 HP (9/10).',
    removeCardIds: ['starter_strike'],
    hpDelta: -1,
  },
  echo_berserk_spark: {
    id: 'echo_berserk_spark',
    name: 'Centelha de Brasa',
    description: '+1 Força e +25 Ouro; inicia com -2 HP máx. (8/8).',
    statModifiers: { strength: 1 },
    goldDelta: 25,
    maxHpDelta: -2,
  },
  echo_mist_scholar: {
    id: 'echo_mist_scholar',
    name: 'Voz da Névoa',
    description: '+1 Intelecto e +25 Ouro; inicia com -2 HP (8/10).',
    statModifiers: { intellect: 1 },
    goldDelta: 25,
    hpDelta: -2,
  },
  echo_ferryman_toll: {
    id: 'echo_ferryman_toll',
    name: 'Tributo do Barqueiro',
    description: '+110 Ouro iniciais; inicia com -4 HP (6/10).',
    goldDelta: 110,
    hpDelta: -4,
  },
  echo_vital_anchor: {
    id: 'echo_vital_anchor',
    name: 'Âncora Vital',
    description:
      '+4 HP máx. e +4 HP (14/14); adiciona 1 Golpe Sombrio extra ao baralho.',
    maxHpDelta: 4,
    hpDelta: 4,
    addCardIds: ['starter_strike'],
  },
  echo_whispering_blade: {
    id: 'echo_whispering_blade',
    name: 'Lâmina Sussurrante',
    description:
      '+1 carta aleatória do 1º Mito e +30 Ouro; inicia com -2 HP (8/10).',
    addRandomMythPoolCards: 1,
    goldDelta: 30,
    hpDelta: -2,
  },
};

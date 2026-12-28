import type { CardDefinition } from '../core/types';

/**
 * 4 starter cards (forming the 8-card starting deck) + 60 myth pool cards (10 per myth across 6 myths).
 */
export const CARDS: Record<string, CardDefinition> = {
  // ===== STARTER DECK (8 cards) =====
  starter_strike: {
    id: 'starter_strike',
    name: 'Golpe Sombrio',
    cost: 1,
    type: 'ATTACK',
    description: 'Causa 4 + 1.5×Força de dano.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 4,
        scaleStat: 'strength',
        scaleRatio: 1.5,
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Golpe Sombrio+',
      description: 'Causa 7 + 2×Força de dano.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 7,
          scaleStat: 'strength',
          scaleRatio: 2,
          target: 'ENEMY',
        },
      ],
    },
  },
  starter_defend: {
    id: 'starter_defend',
    name: 'Manto de Bruma',
    cost: 1,
    type: 'SKILL',
    description: 'Concede 2 + 0.5×Constituição de Defesa.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 2,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Manto de Bruma+',
      description: 'Concede 4 + 0.5×Constituição de Defesa.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 4,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
      ],
    },
  },
  starter_potion: {
    id: 'starter_potion',
    name: 'Poção de Vida',
    cost: 1,
    type: 'SKILL',
    exhaust: true,
    description: 'Recupera 3 + 0.5×Constituição de HP. Exaure.',
    effects: [
      {
        type: 'HEAL',
        baseValue: 3,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Poção de Vida+',
      description: 'Recupera 5 + 0.5×Constituição de HP. Exaure.',
      effects: [
        {
          type: 'HEAL',
          baseValue: 5,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
      ],
    },
  },
  starter_arcane_bolt: {
    id: 'starter_arcane_bolt',
    name: 'Golpe Mágico',
    cost: 1,
    type: 'ATTACK',
    description: 'Causa 3 + 1.5×Intelecto de dano e aplica 3 de Queimadura.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 3,
        scaleStat: 'intellect',
        scaleRatio: 1.5,
        target: 'ENEMY',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 3,
        statusId: 'BURN',
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Golpe Mágico+',
      description: 'Causa 5 + 2×Intelecto de dano e aplica 4 de Queimadura.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 5,
          scaleStat: 'intellect',
          scaleRatio: 2,
          target: 'ENEMY',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 4,
          statusId: 'BURN',
          target: 'ENEMY',
        },
      ],
    },
  },

  // ===== MITO 1: O LABIRINTO DE DÉDALO (10 cartas) =====
  daedalus_bronze_slash: {
    id: 'daedalus_bronze_slash',
    name: 'Lâmina de Bronze',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 30,
    description: 'Causa 6 + 1.5×Força de dano e ganha 1.5×Força de Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 6,
        scaleStat: 'strength',
        scaleRatio: 1.5,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'strength',
        scaleRatio: 1.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Lâmina de Bronze+',
      description: 'Causa 8 + 2×Força de dano e ganha 2×Força de Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 8,
          scaleStat: 'strength',
          scaleRatio: 2,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'strength',
          scaleRatio: 2,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_stone_shield: {
    id: 'daedalus_stone_shield',
    name: 'Égide do Corredor',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 30,
    description: 'Concede 3 + 0.5×Constituição de Defesa.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 3,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Égide do Corredor+',
      description: 'Concede 5 + 0.5×Constituição de Defesa.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 5,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_thread_pull: {
    id: 'daedalus_thread_pull',
    name: 'Fio Guia',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 38,
    description: 'Concede 1 + Agilidade de Defesa e compra 1 carta.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 1,
        scaleStat: 'agility',
        scaleRatio: 1,
        target: 'SELF',
      },
      {
        type: 'DRAW',
        baseValue: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Fio Guia+',
      description: 'Concede 3 + Agilidade de Defesa e compra 2 cartas.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 3,
          scaleStat: 'agility',
          scaleRatio: 1,
          target: 'SELF',
        },
        {
          type: 'DRAW',
          baseValue: 2,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_automaton_spark: {
    id: 'daedalus_automaton_spark',
    name: 'Centelha de Autômato',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 36,
    exhaust: true,
    description: 'Causa 3 + Intelecto de dano, 3 Queimadura em todos e cura 2 + Intelecto HP. Exaure.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 3,
        scaleStat: 'intellect',
        scaleRatio: 1,
        target: 'ALL_ENEMIES',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 3,
        statusId: 'BURN',
        target: 'ALL_ENEMIES',
      },
      {
        type: 'HEAL',
        baseValue: 2,
        scaleStat: 'intellect',
        scaleRatio: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Centelha de Autômato+',
      description: 'Causa 5 + 1.5×Intelecto de dano, 4 Queimadura em todos e cura 3 + Intelecto HP. Exaure.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 5,
          scaleStat: 'intellect',
          scaleRatio: 1.5,
          target: 'ALL_ENEMIES',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 4,
          statusId: 'BURN',
          target: 'ALL_ENEMIES',
        },
        {
          type: 'HEAL',
          baseValue: 3,
          scaleStat: 'intellect',
          scaleRatio: 1,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_minotaur_roar: {
    id: 'daedalus_minotaur_roar',
    name: 'Brado do Touro',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 42,
    description: 'Concede +2 Força no combate e 3 de Defesa.',
    effects: [
      {
        type: 'APPLY_STATUS',
        baseValue: 2,
        statusId: 'STRENGTH',
        target: 'SELF',
      },
      {
        type: 'BLOCK',
        baseValue: 3,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Brado do Touro+',
      description: 'Concede +3 Força no combate e 5 de Defesa.',
      effects: [
        {
          type: 'APPLY_STATUS',
          baseValue: 3,
          statusId: 'STRENGTH',
          target: 'SELF',
        },
        {
          type: 'BLOCK',
          baseValue: 5,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_serpent_bite: {
    id: 'daedalus_serpent_bite',
    name: 'Picada de Estátua',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 34,
    exhaust: true,
    description: 'Causa 3 + Agilidade de dano, 2 Veneno e cura 1 + Força HP. Exaure.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 3,
        scaleStat: 'agility',
        scaleRatio: 1,
        target: 'ENEMY',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 2,
        statusId: 'POISON',
        target: 'ENEMY',
      },
      {
        type: 'HEAL',
        baseValue: 1,
        scaleStat: 'strength',
        scaleRatio: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Picada de Estátua+',
      description: 'Causa 5 + 1.5×Agilidade de dano, 3 Veneno e cura 2 + Força HP. Exaure.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 5,
          scaleStat: 'agility',
          scaleRatio: 1.5,
          target: 'ENEMY',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 3,
          statusId: 'POISON',
          target: 'ENEMY',
        },
        {
          type: 'HEAL',
          baseValue: 2,
          scaleStat: 'strength',
          scaleRatio: 1,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_labyrinth_vault: {
    id: 'daedalus_labyrinth_vault',
    name: 'Salto de Engrenagem',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 28,
    description: 'Concede 4 + Agilidade de Defesa e compra 1 carta.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 4,
        scaleStat: 'agility',
        scaleRatio: 1,
        target: 'SELF',
      },
      {
        type: 'DRAW',
        baseValue: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Salto de Engrenagem+',
      description: 'Concede 6 + 1.5×Agilidade de Defesa e compra 1 carta.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 6,
          scaleStat: 'agility',
          scaleRatio: 1.5,
          target: 'SELF',
        },
        {
          type: 'DRAW',
          baseValue: 1,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_heavy_halberd: {
    id: 'daedalus_heavy_halberd',
    name: 'Alabarda Cretense',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 44,
    description: 'Causa 13 + 2.5×Força de dano e ganha 2×Força de Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 13,
        scaleStat: 'strength',
        scaleRatio: 2.5,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'strength',
        scaleRatio: 2,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Alabarda Cretense+',
      description: 'Causa 17 + 3×Força de dano e ganha 2.5×Força de Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 17,
          scaleStat: 'strength',
          scaleRatio: 3,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'strength',
          scaleRatio: 2.5,
          target: 'SELF',
        },
      ],
    },
  },
  daedalus_oil_flask: {
    id: 'daedalus_oil_flask',
    name: 'Ânfora Inflamável',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 32,
    description: 'Aplica 5 + 1.5×Intelecto de Queimadura e 1 Fraqueza em todos os inimigos.',
    effects: [
      {
        type: 'APPLY_STATUS',
        baseValue: 5,
        scaleStat: 'intellect',
        scaleRatio: 1.5,
        statusId: 'BURN',
        target: 'ALL_ENEMIES',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 1,
        statusId: 'WEAK',
        target: 'ALL_ENEMIES',
      },
    ],
    upgrade: {
      name: 'Ânfora Inflamável+',
      description: 'Aplica 7 + 2×Intelecto de Queimadura e 2 Fraqueza em todos os inimigos.',
      effects: [
        {
          type: 'APPLY_STATUS',
          baseValue: 7,
          scaleStat: 'intellect',
          scaleRatio: 2,
          statusId: 'BURN',
          target: 'ALL_ENEMIES',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 2,
          statusId: 'WEAK',
          target: 'ALL_ENEMIES',
        },
      ],
    },
  },
  daedalus_echoing_focus: {
    id: 'daedalus_echoing_focus',
    name: 'Foco do Artesão',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_daedalus',
    price: 48,
    description:
      'Concede 3 + Intelecto de Defesa. Fim do turno com 5+ Defesa: causa 3 + Intelecto de dano ao menor HP inimigo.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 3,
        scaleStat: 'intellect',
        scaleRatio: 1,
        target: 'SELF',
      },
    ],
    powerHooks: [
      {
        id: 'power_daedalus_echoing_focus',
        name: 'Foco do Artesão',
        trigger: 'ON_TURN_END',
        effectKind: 'DAMAGE_WEAKEST_ENEMY',
        value: 3,
        scaleStat: 'intellect',
        scaleRatio: 1,
        requiresMinBlock: 5,
      },
    ],
    upgrade: {
      name: 'Foco do Artesão+',
      cost: 0,
      description:
        'Concede 4 + Intelecto de Defesa. Fim do turno com 5+ Defesa: causa 4 + Intelecto de dano ao menor HP inimigo.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 4,
          scaleStat: 'intellect',
          scaleRatio: 1,
          target: 'SELF',
        },
      ],
      powerHooks: [
        {
          id: 'power_daedalus_echoing_focus_plus',
          name: 'Foco do Artesão+',
          trigger: 'ON_TURN_END',
          effectKind: 'DAMAGE_WEAKEST_ENEMY',
          value: 4,
          scaleStat: 'intellect',
          scaleRatio: 1,
          requiresMinBlock: 5,
        },
      ],
    },
  },

  // ===== MITO 2: A ODISSEIA DE ODISSEU (10 cartas) =====
  odyssey_trident_thrust: {
    id: 'odyssey_trident_thrust',
    name: 'Estocada Marítima',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 36,
    description: 'Causa 6 + 2×Força de dano e ganha 2×Força de Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 6,
        scaleStat: 'strength',
        scaleRatio: 2,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'strength',
        scaleRatio: 2,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Estocada Marítima+',
      description: 'Causa 9 + 2.5×Força de dano e ganha 2.5×Força de Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 9,
          scaleStat: 'strength',
          scaleRatio: 2.5,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'strength',
          scaleRatio: 2.5,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_tempest_surge: {
    id: 'odyssey_tempest_surge',
    name: 'Fúria da Borrasca',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 48,
    description: 'Causa 7 + 2×Intelecto de dano, 1 Fraqueza em todos e 1.5×Intelecto Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 7,
        scaleStat: 'intellect',
        scaleRatio: 2,
        target: 'ALL_ENEMIES',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 1,
        statusId: 'WEAK',
        target: 'ALL_ENEMIES',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'intellect',
        scaleRatio: 1.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Fúria da Borrasca+',
      description: 'Causa 10 + 2.5×Intelecto de dano, 2 Fraqueza em todos e 2×Intelecto Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 10,
          scaleStat: 'intellect',
          scaleRatio: 2.5,
          target: 'ALL_ENEMIES',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 2,
          statusId: 'WEAK',
          target: 'ALL_ENEMIES',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'intellect',
          scaleRatio: 2,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_moly_infusion: {
    id: 'odyssey_moly_infusion',
    name: 'Essência de Moly',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 45,
    exhaust: true,
    description: 'Recupera 2 + 0.5×Constituição HP e ganha 2 + 0.5×Constituição de Defesa. Exaure.',
    effects: [
      {
        type: 'HEAL',
        baseValue: 2,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
      {
        type: 'BLOCK',
        baseValue: 2,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Essência de Moly+',
      description: 'Recupera 4 + 0.5×Constituição HP e ganha 4 + 0.5×Constituição de Defesa. Exaure.',
      effects: [
        {
          type: 'HEAL',
          baseValue: 4,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
        {
          type: 'BLOCK',
          baseValue: 4,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_siren_cadence: {
    id: 'odyssey_siren_cadence',
    name: 'Eco das Sereias',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 40,
    exhaust: true,
    description: 'Aplica 1 de Fraqueza em todos os inimigos e compra 2 cartas. Exaure.',
    effects: [
      {
        type: 'APPLY_STATUS',
        baseValue: 1,
        statusId: 'WEAK',
        target: 'ALL_ENEMIES',
      },
      {
        type: 'DRAW',
        baseValue: 2,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Eco das Sereias+',
      cost: 0,
      description: 'Aplica 2 de Fraqueza em todos os inimigos e compra 2 cartas. Exaure.',
      effects: [
        {
          type: 'APPLY_STATUS',
          baseValue: 2,
          statusId: 'WEAK',
          target: 'ALL_ENEMIES',
        },
        {
          type: 'DRAW',
          baseValue: 2,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_thunder_lance: {
    id: 'odyssey_thunder_lance',
    name: 'Lança de Relâmpago',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 44,
    description: 'Causa 5 + 2×Agilidade de dano.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 5,
        scaleStat: 'agility',
        scaleRatio: 2,
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Lança de Relâmpago+',
      description: 'Causa 8 + 2.5×Agilidade de dano.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 8,
          scaleStat: 'agility',
          scaleRatio: 2.5,
          target: 'ENEMY',
        },
      ],
    },
  },
  odyssey_cyclops_slam: {
    id: 'odyssey_cyclops_slam',
    name: 'Impacto do Ciclope',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 52,
    description: 'Causa 16 + 3×Força de dano e ganha 3×Força de Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 16,
        scaleStat: 'strength',
        scaleRatio: 3,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'strength',
        scaleRatio: 3,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Impacto do Ciclope+',
      description: 'Causa 21 + 3.5×Força de dano e ganha 3.5×Força de Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 21,
          scaleStat: 'strength',
          scaleRatio: 3.5,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'strength',
          scaleRatio: 3.5,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_sea_mist: {
    id: 'odyssey_sea_mist',
    name: 'Névoa do Egeu',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 38,
    description: 'Concede 3 + 0.5×Agilidade de Defesa e compra 1 carta.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 3,
        scaleStat: 'agility',
        scaleRatio: 0.5,
        target: 'SELF',
      },
      {
        type: 'DRAW',
        baseValue: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Névoa do Egeu+',
      description: 'Concede 5 + Agilidade de Defesa e compra 1 carta.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 5,
          scaleStat: 'agility',
          scaleRatio: 1,
          target: 'SELF',
        },
        {
          type: 'DRAW',
          baseValue: 1,
          target: 'SELF',
        },
      ],
    },
  },
  odyssey_circe_venom: {
    id: 'odyssey_circe_venom',
    name: 'Filtro de Eéia',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 42,
    description: 'Aplica 3 + Intelecto de Veneno.',
    effects: [
      {
        type: 'APPLY_STATUS',
        baseValue: 3,
        scaleStat: 'intellect',
        scaleRatio: 1,
        statusId: 'POISON',
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Filtro de Eéia+',
      description: 'Aplica 5 + 1.5×Intelecto de Veneno.',
      effects: [
        {
          type: 'APPLY_STATUS',
          baseValue: 5,
          scaleStat: 'intellect',
          scaleRatio: 1.5,
          statusId: 'POISON',
          target: 'ENEMY',
        },
      ],
    },
  },
  odyssey_nectar_draft: {
    id: 'odyssey_nectar_draft',
    name: 'Gole de Néctar',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_odyssey',
    price: 55,
    description: 'Compra 1 carta. Poder: 1ª Habilidade de cada turno concede +3 de Defesa.',
    effects: [
      {
        type: 'DRAW',
        baseValue: 1,
        target: 'SELF',
      },
    ],
    powerHooks: [
      {
        id: 'power_odyssey_nectar_draft',
        name: 'Astúcia da Maré',
        trigger: 'ON_SKILL_PLAYED',
        effectKind: 'GAIN_BLOCK',
        value: 3,
        oncePerTurn: true,
      },
    ],
    upgrade: {
      name: 'Gole de Néctar+',
      cost: 0,
      description: 'Compra 1 carta. Poder: 1ª Habilidade de cada turno concede +4 de Defesa.',
      effects: [
        {
          type: 'DRAW',
          baseValue: 1,
          target: 'SELF',
        },
      ],
      powerHooks: [
        {
          id: 'power_odyssey_nectar_draft_plus',
          name: 'Astúcia da Maré+',
          trigger: 'ON_SKILL_PLAYED',
          effectKind: 'GAIN_BLOCK',
          value: 4,
          oncePerTurn: true,
        },
      ],
    },
  },
  odyssey_shadow_strangle: {
    id: 'odyssey_shadow_strangle',
    name: 'Aperto de Cila',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 46,
    exhaust: true,
    description: 'Causa 3 + 1.5×Força de dano 3 vezes e cura 2 + Força HP. Exaure.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 3,
        scaleStat: 'strength',
        scaleRatio: 1.5,
        target: 'ENEMY',
        hits: 3,
      },
      {
        type: 'HEAL',
        baseValue: 2,
        scaleStat: 'strength',
        scaleRatio: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Aperto de Cila+',
      description: 'Causa 4 + 2×Força de dano 3 vezes e cura 3 + Força HP. Exaure.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 4,
          scaleStat: 'strength',
          scaleRatio: 2,
          target: 'ENEMY',
          hits: 3,
        },
        {
          type: 'HEAL',
          baseValue: 3,
          scaleStat: 'strength',
          scaleRatio: 1,
          target: 'SELF',
        },
      ],
    },
  },

  // ===== MITO 3: RAGNARÖK (10 cartas) =====
  ragnarok_surtr_cleave: {
    id: 'ragnarok_surtr_cleave',
    name: 'Corte de Muspelheim',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 52,
    exhaust: true,
    description: 'Causa 16 + 3.5×Força de dano, 6 Queimadura e cura 5 + 1.5×Força HP. Exaure.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 16,
        scaleStat: 'strength',
        scaleRatio: 3.5,
        target: 'ENEMY',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 6,
        statusId: 'BURN',
        target: 'ENEMY',
      },
      {
        type: 'HEAL',
        baseValue: 5,
        scaleStat: 'strength',
        scaleRatio: 1.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Corte de Muspelheim+',
      description: 'Causa 20 + 4×Força de dano, 8 Queimadura e cura 6 + 1.5×Força HP. Exaure.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 20,
          scaleStat: 'strength',
          scaleRatio: 4,
          target: 'ENEMY',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 8,
          statusId: 'BURN',
          target: 'ENEMY',
        },
        {
          type: 'HEAL',
          baseValue: 6,
          scaleStat: 'strength',
          scaleRatio: 1.5,
          target: 'SELF',
        },
      ],
    },
  },
  ragnarok_fimbulvetr_wall: {
    id: 'ragnarok_fimbulvetr_wall',
    name: 'Muralha de Fimbulvetr',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 46,
    description: 'Concede 3 + 0.5×Constituição de Defesa e aplica 1 Fraqueza em todos.',
    effects: [
      {
        type: 'BLOCK',
        baseValue: 3,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 1,
        statusId: 'WEAK',
        target: 'ALL_ENEMIES',
      },
    ],
    upgrade: {
      name: 'Muralha de Fimbulvetr+',
      description: 'Concede 5 + 0.5×Constituição de Defesa e aplica 2 Fraqueza em todos.',
      effects: [
        {
          type: 'BLOCK',
          baseValue: 5,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 2,
          statusId: 'WEAK',
          target: 'ALL_ENEMIES',
        },
      ],
    },
  },
  ragnarok_jormungandr_fang: {
    id: 'ragnarok_jormungandr_fang',
    name: 'Presa da Serpente',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 48,
    description: 'Causa 6 + 1.5×Agilidade de dano e aplica 5 de Veneno.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 6,
        scaleStat: 'agility',
        scaleRatio: 1.5,
        target: 'ENEMY',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 5,
        statusId: 'POISON',
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Presa da Serpente+',
      description: 'Causa 8 + 2×Agilidade de dano e aplica 7 de Veneno.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 8,
          scaleStat: 'agility',
          scaleRatio: 2,
          target: 'ENEMY',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 7,
          statusId: 'POISON',
          target: 'ENEMY',
        },
      ],
    },
  },
  ragnarok_fenrir_rush: {
    id: 'ragnarok_fenrir_rush',
    name: 'Salto de Fenrir',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 50,
    description: 'Causa 4 + 1.5×Agilidade de dano 2 vezes.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 4,
        scaleStat: 'agility',
        scaleRatio: 1.5,
        target: 'ENEMY',
        hits: 2,
      },
    ],
    upgrade: {
      name: 'Salto de Fenrir+',
      description: 'Causa 6 + 2×Agilidade de dano 2 vezes.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 6,
          scaleStat: 'agility',
          scaleRatio: 2,
          target: 'ENEMY',
          hits: 2,
        },
      ],
    },
  },
  ragnarok_runic_storm: {
    id: 'ragnarok_runic_storm',
    name: 'Tempestade Rúnica',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 55,
    description: 'Causa 11 + 3×Intelecto de dano, 5 Queimadura em todos e 2.5×Intelecto Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 11,
        scaleStat: 'intellect',
        scaleRatio: 3,
        target: 'ALL_ENEMIES',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 5,
        statusId: 'BURN',
        target: 'ALL_ENEMIES',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'intellect',
        scaleRatio: 2.5,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Tempestade Rúnica+',
      description: 'Causa 14 + 3.5×Intelecto de dano, 7 Queimadura em todos e 3×Intelecto Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 14,
          scaleStat: 'intellect',
          scaleRatio: 3.5,
          target: 'ALL_ENEMIES',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 7,
          statusId: 'BURN',
          target: 'ALL_ENEMIES',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'intellect',
          scaleRatio: 3,
          target: 'SELF',
        },
      ],
    },
  },
  ragnarok_yggdrasil_sap: {
    id: 'ragnarok_yggdrasil_sap',
    name: 'Seiva de Yggdrasil',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 50,
    exhaust: true,
    description: 'Recupera 2 + 0.5×Constituição HP e ganha +1 Força no combate. Exaure.',
    effects: [
      {
        type: 'HEAL',
        baseValue: 2,
        scaleStat: 'constitution',
        scaleRatio: 0.5,
        target: 'SELF',
      },
      {
        type: 'APPLY_STATUS',
        baseValue: 1,
        statusId: 'STRENGTH',
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Seiva de Yggdrasil+',
      description: 'Recupera 4 + 0.5×Constituição HP e ganha +2 Força no combate. Exaure.',
      effects: [
        {
          type: 'HEAL',
          baseValue: 4,
          scaleStat: 'constitution',
          scaleRatio: 0.5,
          target: 'SELF',
        },
        {
          type: 'APPLY_STATUS',
          baseValue: 2,
          statusId: 'STRENGTH',
          target: 'SELF',
        },
      ],
    },
  },
  ragnarok_draugr_oath: {
    id: 'ragnarok_draugr_oath',
    name: 'Juramento do Draugr',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 54,
    exhaust: true,
    description: 'Ganha +1 Energia e compra 2 cartas. Exaure.',
    effects: [
      {
        type: 'GAIN_ENERGY',
        baseValue: 1,
        target: 'SELF',
      },
      {
        type: 'DRAW',
        baseValue: 2,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Juramento do Draugr+',
      description: 'Ganha +2 Energia e compra 2 cartas. Exaure.',
      effects: [
        {
          type: 'GAIN_ENERGY',
          baseValue: 2,
          target: 'SELF',
        },
        {
          type: 'DRAW',
          baseValue: 2,
          target: 'SELF',
        },
      ],
    },
  },
  ragnarok_bifrost_flash: {
    id: 'ragnarok_bifrost_flash',
    name: 'Fenda da Bifrost',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 49,
    description: 'Causa 9 + 2.5×Intelecto de dano, 1.5×Intelecto Defesa e compra 1 carta.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 9,
        scaleStat: 'intellect',
        scaleRatio: 2.5,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'intellect',
        scaleRatio: 1.5,
        target: 'SELF',
      },
      {
        type: 'DRAW',
        baseValue: 1,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Fenda da Bifrost+',
      description: 'Causa 12 + 3×Intelecto de dano, 2×Intelecto Defesa e compra 1 carta.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 12,
          scaleStat: 'intellect',
          scaleRatio: 3,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'intellect',
          scaleRatio: 2,
          target: 'SELF',
        },
        {
          type: 'DRAW',
          baseValue: 1,
          target: 'SELF',
        },
      ],
    },
  },
  ragnarok_helheim_shroud: {
    id: 'ragnarok_helheim_shroud',
    name: 'Mortalha de Helheim',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_ragnarok',
    price: 45,
    description:
      'Aplica 2 Fraqueza em todos. Poder: fim do turno causa 4 de dano em inimigos com Fraqueza.',
    effects: [
      {
        type: 'APPLY_STATUS',
        baseValue: 2,
        statusId: 'WEAK',
        target: 'ALL_ENEMIES',
      },
    ],
    powerHooks: [
      {
        id: 'power_ragnarok_helheim_shroud',
        name: 'Mortalha de Helheim',
        trigger: 'ON_TURN_END',
        effectKind: 'DAMAGE_WEAKENED_ENEMIES',
        value: 4,
      },
    ],
    upgrade: {
      name: 'Mortalha de Helheim+',
      description:
        'Aplica 3 Fraqueza em todos. Poder: fim do turno causa 6 de dano em inimigos com Fraqueza.',
      effects: [
        {
          type: 'APPLY_STATUS',
          baseValue: 3,
          statusId: 'WEAK',
          target: 'ALL_ENEMIES',
        },
      ],
      powerHooks: [
        {
          id: 'power_ragnarok_helheim_shroud_plus',
          name: 'Mortalha de Helheim+',
          trigger: 'ON_TURN_END',
          effectKind: 'DAMAGE_WEAKENED_ENEMIES',
          value: 6,
        },
      ],
    },
  },
  ragnarok_twilight_blow: {
    id: 'ragnarok_twilight_blow',
    name: 'Golpe do Crepúsculo',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 55,
    description: 'Causa 19 + 3.5×Força de dano e ganha 3×Força de Defesa.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 19,
        scaleStat: 'strength',
        scaleRatio: 3.5,
        target: 'ENEMY',
      },
      {
        type: 'BLOCK',
        baseValue: 0,
        scaleStat: 'strength',
        scaleRatio: 3,
        target: 'SELF',
      },
    ],
    upgrade: {
      name: 'Golpe do Crepúsculo+',
      description: 'Causa 24 + 4×Força de dano e ganha 3.5×Força de Defesa.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 24,
          scaleStat: 'strength',
          scaleRatio: 4,
          target: 'ENEMY',
        },
        {
          type: 'BLOCK',
          baseValue: 0,
          scaleStat: 'strength',
          scaleRatio: 3.5,
          target: 'SELF',
        },
      ],
    },
  },

  // ===== MITO 4 (MENOR): SUSANOO E YAMATA NO OROCHI (10 cartas) =====
  orochi_tempest_slash: {
    id: 'orochi_tempest_slash',
    name: 'Corte Tempestuoso',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 34,
    description: 'Causa 5 + 1.5×Força de dano e ganha 1.5×Força de Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Corte Tempestuoso+',
      description: 'Causa 7 + 2×Força de dano e ganha 2×Força de Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  orochi_eight_gates_guard: {
    id: 'orochi_eight_gates_guard',
    name: 'Cerca dos Oito Portões',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 32,
    description: 'Concede 3 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 3, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Cerca dos Oito Portões+',
      description: 'Concede 5 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 5, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  orochi_mist_fang: {
    id: 'orochi_mist_fang',
    name: 'Presa da Névoa',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 36,
    exhaust: true,
    description: 'Causa 4 + Agilidade de dano, 3 Veneno e cura 1 + Força HP. Exaure.',
    effects: [
      { type: 'DAMAGE', baseValue: 4, scaleStat: 'agility', scaleRatio: 1, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'POISON', target: 'ENEMY' },
      { type: 'HEAL', baseValue: 1, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Presa da Névoa+',
      description: 'Causa 6 + 1.5×Agilidade de dano, 4 Veneno e cura 2 + Força HP. Exaure.',
      effects: [
        { type: 'DAMAGE', baseValue: 6, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'POISON', target: 'ENEMY' },
        { type: 'HEAL', baseValue: 2, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  orochi_sake_daze: {
    id: 'orochi_sake_daze',
    name: 'Entorpecer dos Barris',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 38,
    description: 'Aplica 2 Fraqueza em todos os inimigos e compra 1 carta.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      { type: 'DRAW', baseValue: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Entorpecer dos Barris+',
      description: 'Aplica 3 Fraqueza em todos os inimigos e compra 1 carta.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ALL_ENEMIES' },
        { type: 'DRAW', baseValue: 1, target: 'SELF' },
      ],
    },
  },
  orochi_kushinada_ward: {
    id: 'orochi_kushinada_ward',
    name: 'Amuleto do Pente',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 38,
    exhaust: true,
    description: 'Cura 2 + 0.5×Constituição de HP e concede 2 de Defesa. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 2, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      { type: 'BLOCK', baseValue: 2, target: 'SELF' },
    ],
    upgrade: {
      name: 'Amuleto do Pente+',
      description: 'Cura 4 + 0.5×Constituição de HP e concede 4 de Defesa. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 4, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
        { type: 'BLOCK', baseValue: 4, target: 'SELF' },
      ],
    },
  },
  orochi_tengu_gust: {
    id: 'orochi_tengu_gust',
    name: 'Rajada de Tengu',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 36,
    description: 'Causa 3 + Agilidade de dano 2 vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 3, scaleStat: 'agility', scaleRatio: 1, hits: 2, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Rajada de Tengu+',
      description: 'Causa 5 + 1.5×Agilidade de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 5, scaleStat: 'agility', scaleRatio: 1.5, hits: 2, target: 'ENEMY' },
      ],
    },
  },
  orochi_izumo_thunder: {
    id: 'orochi_izumo_thunder',
    name: 'Trovão de Izumo',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 48,
    description: 'Causa 8 + 2×Intelecto de dano em todos e ganha 1.5×Intelecto Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 8, scaleStat: 'intellect', scaleRatio: 2, target: 'ALL_ENEMIES' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Trovão de Izumo+',
      description: 'Causa 11 + 2.5×Intelecto de dano em todos e ganha 2×Intelecto Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 11, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ALL_ENEMIES' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  orochi_river_drag: {
    id: 'orochi_river_drag',
    name: 'Corrente do Rio Hi',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 36,
    exhaust: true,
    description: 'Compra 1 + 0.5×Intelecto cartas. Exaure.',
    effects: [
      { type: 'DRAW', baseValue: 1, scaleStat: 'intellect', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Corrente do Rio Hi+',
      description: 'Compra 2 + 0.5×Intelecto cartas. Exaure.',
      effects: [
        { type: 'DRAW', baseValue: 2, scaleStat: 'intellect', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  orochi_kusanagi_draw: {
    id: 'orochi_kusanagi_draw',
    name: 'Desembainhar Celeste',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 44,
    exhaust: true,
    description: 'Causa 11 + 2.5×Força de dano, 1.5×Força Defesa e cura 2 + Força HP. Exaure.',
    effects: [
      { type: 'DAMAGE', baseValue: 11, scaleStat: 'strength', scaleRatio: 2.5, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 1.5, target: 'SELF' },
      { type: 'HEAL', baseValue: 2, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Desembainhar Celeste+',
      description: 'Causa 14 + 3×Força de dano, 2×Força Defesa e cura 3 + Força HP. Exaure.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'strength', scaleRatio: 3, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 2, target: 'SELF' },
        { type: 'HEAL', baseValue: 3, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  orochi_oni_stance: {
    id: 'orochi_oni_stance',
    name: 'Postura do Oni',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_orochi',
    price: 38,
    description:
      'Concede +1 Força e 2 Defesa. Poder: ao aplicar Veneno, aplica +1 Veneno em todos.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'STRENGTH', target: 'SELF' },
      { type: 'BLOCK', baseValue: 2, target: 'SELF' },
    ],
    powerHooks: [
      {
        id: 'power_orochi_oni_stance',
        name: 'Postura do Oni',
        trigger: 'ON_STATUS_APPLIED',
        filterStatusIds: ['POISON'],
        effectKind: 'APPLY_ALL_ENEMIES_STATUS',
        statusId: 'POISON',
        value: 1,
      },
    ],
    upgrade: {
      name: 'Postura do Oni+',
      description:
        'Concede +2 Força e 4 Defesa. Poder: ao aplicar Veneno, aplica +2 Veneno em todos.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
        { type: 'BLOCK', baseValue: 4, target: 'SELF' },
      ],
      powerHooks: [
        {
          id: 'power_orochi_oni_stance_plus',
          name: 'Postura do Oni+',
          trigger: 'ON_STATUS_APPLIED',
          filterStatusIds: ['POISON'],
          effectKind: 'APPLY_ALL_ENEMIES_STATUS',
          statusId: 'POISON',
          value: 2,
        },
      ],
    },
  },

  // ===== MITO 5 (ÉPICO): SIGURD E O DRAGÃO FAFNIR (10 cartas) =====
  volsung_gram_cleave: {
    id: 'volsung_gram_cleave',
    name: 'Fender a Bigorna',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 52,
    description: 'Causa 17 + 3×Força de dano e ganha 3×Força de Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 17, scaleStat: 'strength', scaleRatio: 3, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 3, target: 'SELF' },
    ],
    upgrade: {
      name: 'Fender a Bigorna+',
      description: 'Causa 22 + 3.5×Força de dano e ganha 3.5×Força de Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 22, scaleStat: 'strength', scaleRatio: 3.5, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 3.5, target: 'SELF' },
      ],
    },
  },
  volsung_trench_ambush: {
    id: 'volsung_trench_ambush',
    name: 'Emboscada da Vala',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 46,
    description: 'Causa 7 + 1.5×Agilidade de dano e concede 5 de Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 7, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Emboscada da Vala+',
      description: 'Causa 10 + 2×Agilidade de dano e concede 7 de Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 10, scaleStat: 'agility', scaleRatio: 2, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 7, target: 'SELF' },
      ],
    },
  },
  volsung_dragon_blood: {
    id: 'volsung_dragon_blood',
    name: 'Sangue do Dragão',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_volsung',
    price: 48,
    description:
      'Compra 2 cartas e concede +2 de Força. Poder: início dos turnos pares concede +1 Força.',
    effects: [
      { type: 'DRAW', baseValue: 2, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
    ],
    powerHooks: [
      {
        id: 'power_volsung_dragon_blood',
        name: 'Sangue do Dragão',
        trigger: 'ON_TURN_START',
        turnParity: 'EVEN',
        effectKind: 'APPLY_SELF_STATUS',
        statusId: 'STRENGTH',
        value: 1,
      },
    ],
    upgrade: {
      name: 'Sangue do Dragão+',
      description:
        'Compra 2 cartas e concede +3 de Força. Poder: início de todo turno concede +1 Força.',
      effects: [
        { type: 'DRAW', baseValue: 2, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'STRENGTH', target: 'SELF' },
      ],
      powerHooks: [
        {
          id: 'power_volsung_dragon_blood_plus',
          name: 'Sangue do Dragão+',
          trigger: 'ON_TURN_START',
          effectKind: 'APPLY_SELF_STATUS',
          statusId: 'STRENGTH',
          value: 1,
        },
      ],
    },
  },
  volsung_hindarfjall_wall: {
    id: 'volsung_hindarfjall_wall',
    name: 'Muro de Hindarfjall',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 46,
    description: 'Concede 3 + 0.5×Constituição de Defesa e aplica 3 de Queimadura.',
    effects: [
      { type: 'BLOCK', baseValue: 3, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'BURN', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Muro de Hindarfjall+',
      description: 'Concede 5 + 0.5×Constituição de Defesa e aplica 5 de Queimadura.',
      effects: [
        { type: 'BLOCK', baseValue: 5, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 5, statusId: 'BURN', target: 'ENEMY' },
      ],
    },
  },
  volsung_andvari_venom: {
    id: 'volsung_andvari_venom',
    name: 'Peçonha de Gnitaheiðr',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 44,
    description: 'Causa 5 + 2×Intelecto de dano, 5 Veneno e 1.5×Intelecto Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'intellect', scaleRatio: 2, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 5, statusId: 'POISON', target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Peçonha de Gnitaheiðr+',
      description: 'Causa 7 + 2.5×Intelecto de dano, 7 Veneno e 2×Intelecto Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 7, statusId: 'POISON', target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  volsung_wolf_pelt: {
    id: 'volsung_wolf_pelt',
    name: 'Pele de Úlfhéðinn',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 46,
    exhaust: true,
    description: 'Causa 5 + 2×Força de dano 2 vezes e cura 2 + Força HP. Exaure.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'strength', scaleRatio: 2, hits: 2, target: 'ENEMY' },
      { type: 'HEAL', baseValue: 2, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Pele de Úlfhéðinn+',
      description: 'Causa 7 + 2.5×Força de dano 2 vezes e cura 3 + Força HP. Exaure.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'strength', scaleRatio: 2.5, hits: 2, target: 'ENEMY' },
        { type: 'HEAL', baseValue: 3, scaleStat: 'strength', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  volsung_odin_counsel: {
    id: 'volsung_odin_counsel',
    name: 'Conselho do Andarilho',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 42,
    exhaust: true,
    description: 'Concede +1 Energia e compra 1 carta. Exaure.',
    effects: [
      { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
      { type: 'DRAW', baseValue: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Conselho do Andarilho+',
      description: 'Concede +1 Energia e compra 2 cartas. Exaure.',
      effects: [
        { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
        { type: 'DRAW', baseValue: 2, target: 'SELF' },
      ],
    },
  },
  volsung_valkyrie_feint: {
    id: 'volsung_valkyrie_feint',
    name: 'Passo de Brynhild',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 44,
    description: 'Concede 5 + Agilidade de Defesa e aplica 2 Fraqueza.',
    effects: [
      { type: 'BLOCK', baseValue: 5, scaleStat: 'agility', scaleRatio: 1, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Passo de Brynhild+',
      description: 'Concede 7 + 1.5×Agilidade de Defesa e aplica 3 Fraqueza.',
      effects: [
        { type: 'BLOCK', baseValue: 7, scaleStat: 'agility', scaleRatio: 1.5, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ENEMY' },
      ],
    },
  },
  volsung_sigmund_toast: {
    id: 'volsung_sigmund_toast',
    name: 'Brinde Imune',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 46,
    exhaust: true,
    description: 'Cura 2 + 0.5×Constituição de HP. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 2, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Brinde Imune+',
      description: 'Cura 5 + 0.5×Constituição de HP. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 5, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  volsung_hoard_sweep: {
    id: 'volsung_hoard_sweep',
    name: 'Chuva de Ouro',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 50,
    description: 'Causa 10 + 1.5×Intelecto de dano em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 10, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Chuva de Ouro+',
      description: 'Causa 14 + 2×Intelecto de dano em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'intellect', scaleRatio: 2, target: 'ALL_ENEMIES' },
      ],
    },
  },

  // ===== MITO 6 (APOCALÍPTICO): TIFONOMAQUIA — A IRA DE TÍFON (10 cartas) =====
  typhon_etna_bolt: {
    id: 'typhon_etna_bolt',
    name: 'Raio do Etna',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 50,
    description: 'Causa 8 + 1.5×Agilidade de dano e aplica 4 de Queimadura.',
    effects: [
      { type: 'DAMAGE', baseValue: 8, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 4, statusId: 'BURN', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Raio do Etna+',
      description: 'Causa 11 + 2×Agilidade de dano e aplica 6 de Queimadura.',
      effects: [
        { type: 'DAMAGE', baseValue: 11, scaleStat: 'agility', scaleRatio: 2, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 6, statusId: 'BURN', target: 'ENEMY' },
      ],
    },
  },
  typhon_volcanic_crust: {
    id: 'typhon_volcanic_crust',
    name: 'Crosta Vulcânica',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 48,
    description: 'Concede 3 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 3, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Crosta Vulcânica+',
      description: 'Concede 6 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  typhon_hydra_venom: {
    id: 'typhon_hydra_venom',
    name: 'Sangue da Hidra',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 48,
    exhaust: true,
    description: 'Causa 9 + 2.5×Intelecto de dano, 6 Veneno e cura 5 + 1.5×Intelecto HP. Exaure.',
    effects: [
      { type: 'DAMAGE', baseValue: 9, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 6, statusId: 'POISON', target: 'ENEMY' },
      { type: 'HEAL', baseValue: 5, scaleStat: 'intellect', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Sangue da Hidra+',
      description: 'Causa 12 + 3×Intelecto de dano, 8 Veneno e cura 6 + 1.5×Intelecto HP. Exaure.',
      effects: [
        { type: 'DAMAGE', baseValue: 12, scaleStat: 'intellect', scaleRatio: 3, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 8, statusId: 'POISON', target: 'ENEMY' },
        { type: 'HEAL', baseValue: 6, scaleStat: 'intellect', scaleRatio: 1.5, target: 'SELF' },
      ],
    },
  },
  typhon_storm_gale: {
    id: 'typhon_storm_gale',
    name: 'Vendaval de Tífon',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 54,
    description: 'Causa 12 + 3×Intelecto de dano, 1 Fraqueza em todos e 2.5×Intelecto Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 12, scaleStat: 'intellect', scaleRatio: 3, target: 'ALL_ENEMIES' },
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 2.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Vendaval de Tífon+',
      description: 'Causa 16 + 3.5×Intelecto de dano, 2 Fraqueza em todos e 3×Intelecto Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 16, scaleStat: 'intellect', scaleRatio: 3.5, target: 'ALL_ENEMIES' },
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'intellect', scaleRatio: 3, target: 'SELF' },
      ],
    },
  },
  typhon_orthrus_bite: {
    id: 'typhon_orthrus_bite',
    name: 'Mordida Bicéfala',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 50,
    description: 'Causa 5 + 1.5×Força de dano 2 vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'strength', scaleRatio: 1.5, hits: 2, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Mordida Bicéfala+',
      description: 'Causa 7 + 2×Força de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'strength', scaleRatio: 2, hits: 2, target: 'ENEMY' },
      ],
    },
  },
  typhon_olympus_fall: {
    id: 'typhon_olympus_fall',
    name: 'Queda do Olimpo',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 55,
    description: 'Causa 20 + 3.5×Força de dano e ganha 3×Força de Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 20, scaleStat: 'strength', scaleRatio: 3.5, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 3, target: 'SELF' },
    ],
    upgrade: {
      name: 'Queda do Olimpo+',
      description: 'Causa 25 + 4×Força de dano e ganha 3.5×Força de Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 25, scaleStat: 'strength', scaleRatio: 4, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 0, scaleStat: 'strength', scaleRatio: 3.5, target: 'SELF' },
      ],
    },
  },
  typhon_cilician_mist: {
    id: 'typhon_cilician_mist',
    name: 'Névoa da Cilícia',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 46,
    description: 'Concede 3 + 0.5×Constituição de Defesa e compra 1 carta.',
    effects: [
      { type: 'BLOCK', baseValue: 3, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      { type: 'DRAW', baseValue: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Névoa da Cilícia+',
      description: 'Concede 6 + 0.5×Constituição de Defesa e compra 1 carta.',
      effects: [
        { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
        { type: 'DRAW', baseValue: 1, target: 'SELF' },
      ],
    },
  },
  typhon_ash_surge: {
    id: 'typhon_ash_surge',
    name: 'Sopro das Cinzas',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 44,
    exhaust: true,
    description: 'Concede +1 Energia e aplica 3 de Queimadura em todos. Exaure.',
    effects: [
      { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'BURN', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Sopro das Cinzas+',
      description: 'Concede +1 Energia e aplica 5 de Queimadura em todos. Exaure.',
      effects: [
        { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 5, statusId: 'BURN', target: 'ALL_ENEMIES' },
      ],
    },
  },
  typhon_echidna_coil: {
    id: 'typhon_echidna_coil',
    name: 'Abraço de Equidna',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_typhon',
    price: 48,
    description:
      'Aplica 3 Veneno em todos e +1 Força. Poder: ao aplicar Queimadura ou Veneno, ganha +2 Defesa.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'POISON', target: 'ALL_ENEMIES' },
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'STRENGTH', target: 'SELF' },
    ],
    powerHooks: [
      {
        id: 'power_typhon_echidna_coil',
        name: 'Abraço de Equidna',
        trigger: 'ON_STATUS_APPLIED',
        filterStatusIds: ['BURN', 'POISON'],
        effectKind: 'GAIN_BLOCK',
        value: 2,
      },
    ],
    upgrade: {
      name: 'Abraço de Equidna+',
      description:
        'Aplica 4 Veneno em todos e +2 Força. Poder: ao aplicar Queimadura ou Veneno, ganha +3 Defesa.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'POISON', target: 'ALL_ENEMIES' },
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
      ],
      powerHooks: [
        {
          id: 'power_typhon_echidna_coil_plus',
          name: 'Abraço de Equidna+',
          trigger: 'ON_STATUS_APPLIED',
          filterStatusIds: ['BURN', 'POISON'],
          effectKind: 'GAIN_BLOCK',
          value: 3,
        },
      ],
    },
  },
  typhon_phoenix_ember: {
    id: 'typhon_phoenix_ember',
    name: 'Brasa Profunda',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 48,
    exhaust: true,
    description: 'Cura 2 + 0.5×Constituição de HP. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 2, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Brasa Profunda+',
      description: 'Cura 5 + 0.5×Constituição de HP. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 5, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
};

/**
 * Temporary combat-only status/curse token cards (excluded from collectible 64-card pool and Códice Abissal, #110).
 */
export const TEMP_COMBAT_CARDS: Record<string, CardDefinition> = {
  temp_loki_illusion: {
    id: 'temp_loki_illusion',
    name: 'Ilusão',
    cost: 1,
    type: 'SKILL',
    exhaust: true,
    description: 'Miragem de Naglfar. Sem efeito. Exaure.',
    effects: [],
  },
};

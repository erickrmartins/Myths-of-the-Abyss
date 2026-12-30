import type { CardDefinition } from '../core/types';

/**
 * 4 starter cards (forming the 8-card starting deck) + 66 myth pool cards
 * (11 per myth across 6 myths, including 6 X-cost scaling cards = 70 cards total).
 *
 * Power curve:
 * - Cost 1 Mito 1: 1 efeito fraco
 * - Cost 2 Mito 1: 2 efeitos fracos
 * - Cost 3 Mito 1: 3 efeitos fracos
 * - Mito 2: Efeitos médios
 * - Mito 3: Efeitos fortes
 * - AoE (ALL_ENEMIES): 1 nível abaixo do mito atual
 * - HEAL restrito a cartas dedicadas com Exaurir (4 no catálogo completo).
 *
 * TODO(ART — pendências em public/assets/cards/):
 * - As 6 cartas de Custo X utilizam silhuetas SVG procedurais (`CardArtwork.tsx`) até receberem .jpg dedicado.
 * - `TEMP_COMBAT_CARDS.temp_loki_illusion` ("Ilusão de Loki") segue sem arte .jpg dedicada (`./assets/cards/temp_loki_illusion.jpg`).
 */
export const CARDS: Record<string, CardDefinition> = {
  // ===== STARTER DECK (8 cards) =====
  starter_strike: {
    id: 'starter_strike',
    artworkPath: './assets/cards/starter_strike.jpg',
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
    artworkPath: './assets/cards/starter_defend.jpg',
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
    artworkPath: './assets/cards/starter_potion.jpg',
    name: 'Poção de Vida',
    cost: 1,
    type: 'SKILL',
    exhaust: true,
    description: 'Cura 3 + 0.5×Constituição de HP. Exaure.',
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
      description: 'Cura 5 + 0.5×Constituição de HP. Exaure.',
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
    artworkPath: './assets/cards/starter_arcane_bolt.jpg',
    name: 'Golpe Mágico',
    cost: 1,
    type: 'ATTACK',
    description: 'Causa 5 + 1.5×Intelecto de dano.',
    effects: [
      {
        type: 'DAMAGE',
        baseValue: 5,
        scaleStat: 'intellect',
        scaleRatio: 1.5,
        target: 'ENEMY',
      },
    ],
    upgrade: {
      name: 'Golpe Mágico+',
      description: 'Causa 7 + 2×Intelecto de dano.',
      effects: [
        {
          type: 'DAMAGE',
          baseValue: 7,
          scaleStat: 'intellect',
          scaleRatio: 2,
          target: 'ENEMY',
        },
      ],
    },
  },

  // ===== MITO 1A: O LABIRINTO DE DÉDALO (Minor — C1: 1 fraco, C2: 2 fracos, C3: 3 fracos, AoE: sub-fraco) =====
  daedalus_bronze_slash: {
    id: 'daedalus_bronze_slash',
    artworkPath: './assets/cards/daedalus_bronze_slash.jpg',
    name: 'Lâmina de Bronze',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 30,
    description: 'Causa 6 + 1.5×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 6, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Lâmina de Bronze+',
      description: 'Causa 9 + 2×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 9, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY' },
      ],
    },
  },
  daedalus_stone_shield: {
    id: 'daedalus_stone_shield',
    artworkPath: './assets/cards/daedalus_stone_shield.jpg',
    name: 'Égide do Corredor',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 30,
    description: 'Concede 6 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Égide do Corredor+',
      description: 'Concede 8 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 8, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  daedalus_thread_pull: {
    id: 'daedalus_thread_pull',
    artworkPath: './assets/cards/daedalus_thread_pull.jpg',
    name: 'Fio Guia',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 34,
    description: 'Compra 1 carta.',
    effects: [{ type: 'DRAW', baseValue: 1, target: 'SELF' }],
    upgrade: {
      name: 'Fio Guia+',
      description: 'Compra 2 cartas.',
      effects: [{ type: 'DRAW', baseValue: 2, target: 'SELF' }],
    },
  },
  daedalus_automaton_spark: {
    id: 'daedalus_automaton_spark',
    artworkPath: './assets/cards/daedalus_automaton_spark.jpg',
    name: 'Centelha de Autômato',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 34,
    description: 'Causa 3 + Intelecto de dano em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 3, scaleStat: 'intellect', scaleRatio: 1, target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Centelha de Autômato+',
      description: 'Causa 5 + 1.5×Intelecto de dano em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 5, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES' },
      ],
    },
  },
  daedalus_minotaur_roar: {
    id: 'daedalus_minotaur_roar',
    artworkPath: './assets/cards/daedalus_minotaur_roar.jpg',
    name: 'Brado do Touro',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 38,
    description: 'Concede +2 Força neste combate.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
    ],
    upgrade: {
      name: 'Brado do Touro+',
      description: 'Concede +3 Força neste combate.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'STRENGTH', target: 'SELF' },
      ],
    },
  },
  daedalus_serpent_bite: {
    id: 'daedalus_serpent_bite',
    artworkPath: './assets/cards/daedalus_serpent_bite.jpg',
    name: 'Picada de Estátua',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 36,
    description: 'Causa 5 + Agilidade de dano e aplica 3 Veneno.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'agility', scaleRatio: 1, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Picada de Estátua+',
      description: 'Causa 7 + 1.5×Agilidade de dano e aplica 4 Veneno.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  daedalus_labyrinth_vault: {
    id: 'daedalus_labyrinth_vault',
    artworkPath: './assets/cards/daedalus_labyrinth_vault.jpg',
    name: 'Salto de Engrenagem',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 28,
    description: 'Concede 5 + Agilidade de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 5, scaleStat: 'agility', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Salto de Engrenagem+',
      description: 'Concede 7 + 1.5×Agilidade de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 7, scaleStat: 'agility', scaleRatio: 1.5, target: 'SELF' },
      ],
    },
  },
  daedalus_heavy_halberd: {
    id: 'daedalus_heavy_halberd',
    artworkPath: './assets/cards/daedalus_heavy_halberd.jpg',
    name: 'Alabarda Cretense',
    cost: 3,
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 44,
    description: 'Causa 11 + 2×Força de dano, ganha 7 + 0.5×Constituição de Defesa e aplica 2 Fraqueza.',
    effects: [
      { type: 'DAMAGE', baseValue: 11, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 7, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Alabarda Cretense+',
      description: 'Causa 14 + 2.5×Força de dano, ganha 9 + 0.5×Constituição de Defesa e aplica 3 Fraqueza.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'strength', scaleRatio: 2.5, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 9, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ENEMY' },
      ],
    },
  },
  daedalus_oil_flask: {
    id: 'daedalus_oil_flask',
    artworkPath: './assets/cards/daedalus_oil_flask.jpg',
    name: 'Ânfora Inflamável',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_daedalus',
    price: 32,
    description: 'Aplica 4 + Intelecto Queimadura em todos os inimigos.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 4, scaleStat: 'intellect', scaleRatio: 1, statusId: 'BURN', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Ânfora Inflamável+',
      description: 'Aplica 6 + 1.5×Intelecto Queimadura em todos os inimigos.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 6, scaleStat: 'intellect', scaleRatio: 1.5, statusId: 'BURN', target: 'ALL_ENEMIES' },
      ],
    },
  },
  daedalus_echoing_focus: {
    id: 'daedalus_echoing_focus',
    artworkPath: './assets/cards/daedalus_echoing_focus.jpg',
    name: 'Foco do Artesão',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_daedalus',
    price: 48,
    description: 'Concede 4 + Intelecto de Defesa. Fim do turno com 5+ Defesa: causa 3 + Intelecto de dano ao menor HP inimigo.',
    effects: [
      { type: 'BLOCK', baseValue: 4, scaleStat: 'intellect', scaleRatio: 1, target: 'SELF' },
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
      description: 'Concede 5 + Intelecto de Defesa. Fim do turno com 5+ Defesa: causa 4 + Intelecto de dano ao menor HP inimigo.',
      effects: [
        { type: 'BLOCK', baseValue: 5, scaleStat: 'intellect', scaleRatio: 1, target: 'SELF' },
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
  daedalus_gear_surge: {
    id: 'daedalus_gear_surge',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Sobrecarga de Bronze',
    cost: 0,
    costType: 'X',
    type: 'ATTACK',
    mythPoolId: 'myth_daedalus',
    price: 40,
    description: 'Gasta toda Energia (X). Causa 4 + 1.5×Força de dano X vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 4, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
    ],
    upgrade: {
      name: 'Sobrecarga de Bronze+',
      description: 'Gasta toda Energia (X). Causa 6 + 1.5×Força de dano X vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 6, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
      ],
    },
  },

  // ===== MITO 2A: A ODISSEIA (Epic — efeitos médios, AoE nível Fraco) =====
  odyssey_trident_thrust: {
    id: 'odyssey_trident_thrust',
    artworkPath: './assets/cards/odyssey_trident_thrust.jpg',
    name: 'Estocada Marítima',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 36,
    description: 'Causa 16 + 3×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 16, scaleStat: 'strength', scaleRatio: 3, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Estocada Marítima+',
      description: 'Causa 21 + 3.5×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 21, scaleStat: 'strength', scaleRatio: 3.5, target: 'ENEMY' },
      ],
    },
  },
  odyssey_tempest_surge: {
    id: 'odyssey_tempest_surge',
    artworkPath: './assets/cards/odyssey_tempest_surge.jpg',
    name: 'Fúria da Borrasca',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 48,
    description: 'Causa 8 + 1.5×Intelecto de dano e aplica 2 Fraqueza em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 8, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Fúria da Borrasca+',
      description: 'Causa 11 + 2×Intelecto de dano e aplica 3 Fraqueza em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 11, scaleStat: 'intellect', scaleRatio: 2, target: 'ALL_ENEMIES' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      ],
    },
  },
  odyssey_moly_infusion: {
    id: 'odyssey_moly_infusion',
    artworkPath: './assets/cards/odyssey_moly_infusion.jpg',
    name: 'Essência de Moly',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 45,
    exhaust: true,
    description: 'Cura 11 + Constituição de HP. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 11, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Essência de Moly+',
      description: 'Cura 15 + Constituição de HP. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 15, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  odyssey_siren_cadence: {
    id: 'odyssey_siren_cadence',
    artworkPath: './assets/cards/odyssey_siren_cadence.jpg',
    name: 'Eco das Sereias',
    cost: 2,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 40,
    description: 'Aplica 2 Fraqueza em todos os inimigos e compra 2 cartas.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      { type: 'DRAW', baseValue: 2, target: 'SELF' },
    ],
    upgrade: {
      name: 'Eco das Sereias+',
      description: 'Aplica 3 Fraqueza em todos os inimigos e compra 3 cartas.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ALL_ENEMIES' },
        { type: 'DRAW', baseValue: 3, target: 'SELF' },
      ],
    },
  },
  odyssey_thunder_lance: {
    id: 'odyssey_thunder_lance',
    artworkPath: './assets/cards/odyssey_thunder_lance.jpg',
    name: 'Lança de Relâmpago',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 44,
    description: 'Causa 16 + 3×Agilidade de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 16, scaleStat: 'agility', scaleRatio: 3, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Lança de Relâmpago+',
      description: 'Causa 21 + 3.5×Agilidade de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 21, scaleStat: 'agility', scaleRatio: 3.5, target: 'ENEMY' },
      ],
    },
  },
  odyssey_cyclops_slam: {
    id: 'odyssey_cyclops_slam',
    artworkPath: './assets/cards/odyssey_cyclops_slam.jpg',
    name: 'Impacto do Ciclope',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 52,
    description: 'Causa 24 + 4×Força de dano e ganha 12 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'DAMAGE', baseValue: 24, scaleStat: 'strength', scaleRatio: 4, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 12, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Impacto do Ciclope+',
      description: 'Causa 30 + 4.5×Força de dano e ganha 16 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'DAMAGE', baseValue: 30, scaleStat: 'strength', scaleRatio: 4.5, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 16, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  odyssey_sea_mist: {
    id: 'odyssey_sea_mist',
    artworkPath: './assets/cards/odyssey_sea_mist.jpg',
    name: 'Névoa do Egeu',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 38,
    description: 'Concede 16 + 1.5×Agilidade de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 16, scaleStat: 'agility', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Névoa do Egeu+',
      description: 'Concede 21 + 2×Agilidade de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 21, scaleStat: 'agility', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  odyssey_circe_venom: {
    id: 'odyssey_circe_venom',
    artworkPath: './assets/cards/odyssey_circe_venom.jpg',
    name: 'Filtro de Eéia',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 42,
    description: 'Aplica 6 + 1.5×Intelecto de Veneno no alvo.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 6, scaleStat: 'intellect', scaleRatio: 1.5, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Filtro de Eéia+',
      description: 'Aplica 8 + 2×Intelecto de Veneno no alvo.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 8, scaleStat: 'intellect', scaleRatio: 2, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  odyssey_nectar_draft: {
    id: 'odyssey_nectar_draft',
    artworkPath: './assets/cards/odyssey_nectar_draft.jpg',
    name: 'Gole de Néctar',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_odyssey',
    price: 55,
    description: 'Compra 1 carta. Poder: 1ª Habilidade de cada turno concede +3 de Defesa.',
    effects: [{ type: 'DRAW', baseValue: 1, target: 'SELF' }],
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
      effects: [{ type: 'DRAW', baseValue: 1, target: 'SELF' }],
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
    artworkPath: './assets/cards/odyssey_shadow_strangle.jpg',
    name: 'Aperto de Cila',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_odyssey',
    price: 46,
    description: 'Causa 5 + 1.5×Força de dano 3 vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY', hits: 3 },
    ],
    upgrade: {
      name: 'Aperto de Cila+',
      description: 'Causa 6 + 2×Força de dano 3 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 6, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY', hits: 3 },
      ],
    },
  },
  odyssey_scylla_vortex: {
    id: 'odyssey_scylla_vortex',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Turbilhão de Caríbdis',
    cost: 0,
    costType: 'X',
    type: 'SKILL',
    mythPoolId: 'myth_odyssey',
    price: 46,
    description: 'Gasta toda Energia (X). Ganha (5 + 0.5×Constituição)×X Defesa e aplica X Fraqueza.',
    effects: [
      { type: 'BLOCK', baseValue: 5, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF', scaleByEnergy: 'MULTIPLY' },
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'WEAK', target: 'ENEMY', scaleByEnergy: 'MULTIPLY' },
    ],
    upgrade: {
      name: 'Turbilhão de Caríbdis+',
      description: 'Gasta toda Energia (X). Ganha (6 + 0.5×Constituição)×X Defesa e aplica 2×X Fraqueza.',
      effects: [
        { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF', scaleByEnergy: 'MULTIPLY' },
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ENEMY', scaleByEnergy: 'MULTIPLY' },
      ],
    },
  },

  // ===== MITO 3A: O RAGNARÖK (Apocalyptic — efeitos fortes, AoE nível Médio) =====
  ragnarok_surtr_cleave: {
    id: 'ragnarok_surtr_cleave',
    artworkPath: './assets/cards/ragnarok_surtr_cleave.jpg',
    name: 'Corte de Muspelheim',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 52,
    description: 'Causa 28 + 4×Força de dano e aplica 14 Queimadura.',
    effects: [
      { type: 'DAMAGE', baseValue: 28, scaleStat: 'strength', scaleRatio: 4, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 14, statusId: 'BURN', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Corte de Muspelheim+',
      description: 'Causa 36 + 4.5×Força de dano e aplica 18 Queimadura.',
      effects: [
        { type: 'DAMAGE', baseValue: 36, scaleStat: 'strength', scaleRatio: 4.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 18, statusId: 'BURN', target: 'ENEMY' },
      ],
    },
  },
  ragnarok_fimbulvetr_wall: {
    id: 'ragnarok_fimbulvetr_wall',
    artworkPath: './assets/cards/ragnarok_fimbulvetr_wall.jpg',
    name: 'Muralha de Fimbulvetr',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 46,
    description: 'Concede 22 + 1.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 22, scaleStat: 'constitution', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Muralha de Fimbulvetr+',
      description: 'Concede 28 + 2×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 28, scaleStat: 'constitution', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  ragnarok_jormungandr_fang: {
    id: 'ragnarok_jormungandr_fang',
    artworkPath: './assets/cards/ragnarok_jormungandr_fang.jpg',
    name: 'Presa da Serpente',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 48,
    description: 'Causa 12 + 2×Agilidade de dano e aplica 9 de Veneno.',
    effects: [
      { type: 'DAMAGE', baseValue: 12, scaleStat: 'agility', scaleRatio: 2, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 9, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Presa da Serpente+',
      description: 'Causa 15 + 2.5×Agilidade de dano e aplica 12 de Veneno.',
      effects: [
        { type: 'DAMAGE', baseValue: 15, scaleStat: 'agility', scaleRatio: 2.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 12, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  ragnarok_fenrir_rush: {
    id: 'ragnarok_fenrir_rush',
    artworkPath: './assets/cards/ragnarok_fenrir_rush.jpg',
    name: 'Salto de Fenrir',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 50,
    description: 'Causa 7 + 2×Agilidade de dano 2 vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 7, scaleStat: 'agility', scaleRatio: 2, target: 'ENEMY', hits: 2 },
    ],
    upgrade: {
      name: 'Salto de Fenrir+',
      description: 'Causa 9 + 2.5×Agilidade de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 9, scaleStat: 'agility', scaleRatio: 2.5, target: 'ENEMY', hits: 2 },
      ],
    },
  },
  ragnarok_runic_storm: {
    id: 'ragnarok_runic_storm',
    artworkPath: './assets/cards/ragnarok_runic_storm.jpg',
    name: 'Tempestade Rúnica',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 55,
    description: 'Causa 11 + 2.5×Intelecto de dano e aplica 6 Queimadura em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 11, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ALL_ENEMIES' },
      { type: 'APPLY_STATUS', baseValue: 6, statusId: 'BURN', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Tempestade Rúnica+',
      description: 'Causa 14 + 3×Intelecto de dano e aplica 9 Queimadura em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'intellect', scaleRatio: 3, target: 'ALL_ENEMIES' },
        { type: 'APPLY_STATUS', baseValue: 9, statusId: 'BURN', target: 'ALL_ENEMIES' },
      ],
    },
  },
  ragnarok_yggdrasil_sap: {
    id: 'ragnarok_yggdrasil_sap',
    artworkPath: './assets/cards/ragnarok_yggdrasil_sap.jpg',
    name: 'Seiva de Yggdrasil',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 50,
    exhaust: true,
    description: 'Concede +3 Força neste combate. Exaure.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'STRENGTH', target: 'SELF' },
    ],
    upgrade: {
      name: 'Seiva de Yggdrasil+',
      description: 'Concede +4 Força neste combate. Exaure.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'STRENGTH', target: 'SELF' },
      ],
    },
  },
  ragnarok_draugr_oath: {
    id: 'ragnarok_draugr_oath',
    artworkPath: './assets/cards/ragnarok_draugr_oath.jpg',
    name: 'Juramento do Draugr',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_ragnarok',
    price: 54,
    exhaust: true,
    description: 'Ganha +1 Energia e compra 1 carta. Exaure.',
    effects: [
      { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
      { type: 'DRAW', baseValue: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Juramento do Draugr+',
      description: 'Ganha +2 Energia e compra 1 carta. Exaure.',
      effects: [
        { type: 'GAIN_ENERGY', baseValue: 2, target: 'SELF' },
        { type: 'DRAW', baseValue: 1, target: 'SELF' },
      ],
    },
  },
  ragnarok_bifrost_flash: {
    id: 'ragnarok_bifrost_flash',
    artworkPath: './assets/cards/ragnarok_bifrost_flash.jpg',
    name: 'Fenda da Bifrost',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 49,
    description: 'Causa 21 + 3.5×Intelecto de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 21, scaleStat: 'intellect', scaleRatio: 3.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Fenda da Bifrost+',
      description: 'Causa 27 + 4×Intelecto de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 27, scaleStat: 'intellect', scaleRatio: 4, target: 'ENEMY' },
      ],
    },
  },
  ragnarok_helheim_shroud: {
    id: 'ragnarok_helheim_shroud',
    artworkPath: './assets/cards/ragnarok_helheim_shroud.jpg',
    name: 'Mortalha de Helheim',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_ragnarok',
    price: 45,
    description: 'Aplica 1 Fraqueza em todos. Poder: fim do turno causa 4 de dano em inimigos com Fraqueza.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'WEAK', target: 'ALL_ENEMIES' },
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
      description: 'Aplica 2 Fraqueza em todos. Poder: fim do turno causa 6 de dano em inimigos com Fraqueza.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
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
    artworkPath: './assets/cards/ragnarok_twilight_blow.jpg',
    name: 'Golpe do Crepúsculo',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 55,
    description: 'Causa 36 + 4.5×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 36, scaleStat: 'strength', scaleRatio: 4.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Golpe do Crepúsculo+',
      description: 'Causa 45 + 5×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 45, scaleStat: 'strength', scaleRatio: 5, target: 'ENEMY' },
      ],
    },
  },
  ragnarok_fates_unleashed: {
    id: 'ragnarok_fates_unleashed',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Chama do Crepúsculo',
    cost: 0,
    costType: 'X',
    type: 'ATTACK',
    mythPoolId: 'myth_ragnarok',
    price: 52,
    description: 'Gasta toda Energia (X). Causa 5 + 1.5×Intelecto de dano em todos X vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES', scaleByEnergy: 'HITS' },
    ],
    upgrade: {
      name: 'Chama do Crepúsculo+',
      description: 'Gasta toda Energia (X). Causa 7 + 2×Intelecto de dano em todos X vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'intellect', scaleRatio: 2, target: 'ALL_ENEMIES', scaleByEnergy: 'HITS' },
      ],
    },
  },

  // ===== MITO 1B: SUSANOO E YAMATA NO OROCHI (Minor — C1: 1 fraco, C2: 2 fracos, C3: 3 fracos, AoE: sub-fraco) =====
  orochi_tempest_slash: {
    id: 'orochi_tempest_slash',
    artworkPath: './assets/cards/orochi_tempest_slash.jpg',
    name: 'Corte Tempestuoso',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 34,
    description: 'Causa 6 + 1.5×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 6, scaleStat: 'strength', scaleRatio: 1.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Corte Tempestuoso+',
      description: 'Causa 8 + 2×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 8, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY' },
      ],
    },
  },
  orochi_eight_gates_guard: {
    id: 'orochi_eight_gates_guard',
    artworkPath: './assets/cards/orochi_eight_gates_guard.jpg',
    name: 'Cerca dos Oito Portões',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 32,
    description: 'Concede 6 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Cerca dos Oito Portões+',
      description: 'Concede 8 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 8, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  orochi_mist_fang: {
    id: 'orochi_mist_fang',
    artworkPath: './assets/cards/orochi_mist_fang.jpg',
    name: 'Presa da Névoa',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 36,
    description: 'Causa 5 + Agilidade de dano e aplica 3 Veneno.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'agility', scaleRatio: 1, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Presa da Névoa+',
      description: 'Causa 7 + 1.5×Agilidade de dano e aplica 4 Veneno.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  orochi_sake_daze: {
    id: 'orochi_sake_daze',
    artworkPath: './assets/cards/orochi_sake_daze.jpg',
    name: 'Entorpecer dos Barris',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 36,
    description: 'Aplica 1 Fraqueza em todos os inimigos.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'WEAK', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Entorpecer dos Barris+',
      description: 'Aplica 2 Fraqueza em todos os inimigos.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      ],
    },
  },
  orochi_kushinada_ward: {
    id: 'orochi_kushinada_ward',
    artworkPath: './assets/cards/orochi_kushinada_ward.jpg',
    name: 'Amuleto do Pente',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_orochi',
    price: 34,
    description: 'Concede 6 + 0.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 6, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Amuleto do Pente+',
      description: 'Concede 8 + 0.5×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 8, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      ],
    },
  },
  orochi_tengu_gust: {
    id: 'orochi_tengu_gust',
    artworkPath: './assets/cards/orochi_tengu_gust.jpg',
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
      description: 'Causa 4 + 1.5×Agilidade de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 4, scaleStat: 'agility', scaleRatio: 1.5, hits: 2, target: 'ENEMY' },
      ],
    },
  },
  orochi_izumo_thunder: {
    id: 'orochi_izumo_thunder',
    artworkPath: './assets/cards/orochi_izumo_thunder.jpg',
    name: 'Trovão de Izumo',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 38,
    description: 'Causa 3 + Intelecto de dano em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 3, scaleStat: 'intellect', scaleRatio: 1, target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Trovão de Izumo+',
      description: 'Causa 5 + 1.5×Intelecto de dano em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 5, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES' },
      ],
    },
  },
  orochi_river_drag: {
    id: 'orochi_river_drag',
    artworkPath: './assets/cards/orochi_river_drag.jpg',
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
    artworkPath: './assets/cards/orochi_kusanagi_draw.jpg',
    name: 'Desembainhar Celeste',
    cost: 3,
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 44,
    description: 'Causa 11 + 2×Força de dano, ganha 7 + 0.5×Constituição de Defesa e +2 Força.',
    effects: [
      { type: 'DAMAGE', baseValue: 11, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY' },
      { type: 'BLOCK', baseValue: 7, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
    ],
    upgrade: {
      name: 'Desembainhar Celeste+',
      description: 'Causa 14 + 2.5×Força de dano, ganha 9 + 0.5×Constituição de Defesa e +3 Força.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'strength', scaleRatio: 2.5, target: 'ENEMY' },
        { type: 'BLOCK', baseValue: 9, scaleStat: 'constitution', scaleRatio: 0.5, target: 'SELF' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'STRENGTH', target: 'SELF' },
      ],
    },
  },
  orochi_oni_stance: {
    id: 'orochi_oni_stance',
    artworkPath: './assets/cards/orochi_oni_stance.jpg',
    name: 'Postura do Oni',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_orochi',
    price: 38,
    description: 'Concede +1 Força. Poder: ao aplicar Veneno, aplica +1 Veneno em todos.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 1, statusId: 'STRENGTH', target: 'SELF' },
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
      description: 'Concede +2 Força. Poder: ao aplicar Veneno, aplica +2 Veneno em todos.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 2, statusId: 'STRENGTH', target: 'SELF' },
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
  orochi_eightfold_lash: {
    id: 'orochi_eightfold_lash',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Corte das Oito Marés',
    cost: 0,
    costType: 'X',
    type: 'ATTACK',
    mythPoolId: 'myth_orochi',
    price: 40,
    description: 'Gasta toda Energia (X). Causa 4 + 1.5×Agilidade de dano X vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 4, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
    ],
    upgrade: {
      name: 'Corte das Oito Marés+',
      description: 'Gasta toda Energia (X). Causa 6 + 1.5×Agilidade de dano X vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 6, scaleStat: 'agility', scaleRatio: 1.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
      ],
    },
  },

  // ===== MITO 2B: A SAGA DOS VOLSUNGS (Epic — efeitos médios, AoE nível Fraco) =====
  volsung_gram_cleave: {
    id: 'volsung_gram_cleave',
    artworkPath: './assets/cards/volsung_gram_cleave.jpg',
    name: 'Fender a Bigorna',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 52,
    description: 'Causa 30 + 4×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 30, scaleStat: 'strength', scaleRatio: 4, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Fender a Bigorna+',
      description: 'Causa 38 + 4.5×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 38, scaleStat: 'strength', scaleRatio: 4.5, target: 'ENEMY' },
      ],
    },
  },
  volsung_trench_ambush: {
    id: 'volsung_trench_ambush',
    artworkPath: './assets/cards/volsung_trench_ambush.jpg',
    name: 'Emboscada da Vala',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 46,
    description: 'Causa 16 + 2.5×Agilidade de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 16, scaleStat: 'agility', scaleRatio: 2.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Emboscada da Vala+',
      description: 'Causa 21 + 3×Agilidade de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 21, scaleStat: 'agility', scaleRatio: 3, target: 'ENEMY' },
      ],
    },
  },
  volsung_dragon_blood: {
    id: 'volsung_dragon_blood',
    artworkPath: './assets/cards/volsung_dragon_blood.jpg',
    name: 'Sangue do Dragão',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_volsung',
    price: 48,
    description: 'Concede +2 de Força. Poder: início dos turnos pares concede +1 Força.',
    effects: [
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
      description: 'Concede +3 de Força. Poder: início de todo turno concede +1 Força.',
      effects: [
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
    artworkPath: './assets/cards/volsung_hindarfjall_wall.jpg',
    name: 'Muro de Hindarfjall',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 46,
    description: 'Concede 16 + 1.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 16, scaleStat: 'constitution', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Muro de Hindarfjall+',
      description: 'Concede 21 + 2×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 21, scaleStat: 'constitution', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  volsung_andvari_venom: {
    id: 'volsung_andvari_venom',
    artworkPath: './assets/cards/volsung_andvari_venom.jpg',
    name: 'Peçonha de Gnitaheiðr',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 44,
    description: 'Causa 10 + 2×Intelecto de dano e aplica 6 de Veneno.',
    effects: [
      { type: 'DAMAGE', baseValue: 10, scaleStat: 'intellect', scaleRatio: 2, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 6, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Peçonha de Gnitaheiðr+',
      description: 'Causa 13 + 2.5×Intelecto de dano e aplica 8 de Veneno.',
      effects: [
        { type: 'DAMAGE', baseValue: 13, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 8, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  volsung_wolf_pelt: {
    id: 'volsung_wolf_pelt',
    artworkPath: './assets/cards/volsung_wolf_pelt.jpg',
    name: 'Pele de Úlfhéðinn',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 46,
    description: 'Causa 5 + 1.5×Força de dano 2 vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 5, scaleStat: 'strength', scaleRatio: 1.5, hits: 2, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Pele de Úlfhéðinn+',
      description: 'Causa 7 + 2×Força de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 7, scaleStat: 'strength', scaleRatio: 2, hits: 2, target: 'ENEMY' },
      ],
    },
  },
  volsung_odin_counsel: {
    id: 'volsung_odin_counsel',
    artworkPath: './assets/cards/volsung_odin_counsel.jpg',
    name: 'Conselho do Andarilho',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 42,
    exhaust: true,
    description: 'Ganha +1 Energia. Exaure.',
    effects: [{ type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' }],
    upgrade: {
      name: 'Conselho do Andarilho+',
      description: 'Ganha +1 Energia e compra 1 carta. Exaure.',
      effects: [
        { type: 'GAIN_ENERGY', baseValue: 1, target: 'SELF' },
        { type: 'DRAW', baseValue: 1, target: 'SELF' },
      ],
    },
  },
  volsung_valkyrie_feint: {
    id: 'volsung_valkyrie_feint',
    artworkPath: './assets/cards/volsung_valkyrie_feint.jpg',
    name: 'Passo de Brynhild',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 44,
    description: 'Aplica 3 Fraqueza no alvo.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Passo de Brynhild+',
      description: 'Aplica 4 Fraqueza no alvo.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 4, statusId: 'WEAK', target: 'ENEMY' },
      ],
    },
  },
  volsung_sigmund_toast: {
    id: 'volsung_sigmund_toast',
    artworkPath: './assets/cards/volsung_sigmund_toast.jpg',
    name: 'Brinde Imune',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_volsung',
    price: 46,
    exhaust: true,
    description: 'Cura 11 + Constituição de HP. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 11, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Brinde Imune+',
      description: 'Cura 15 + Constituição de HP. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 15, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  volsung_hoard_sweep: {
    id: 'volsung_hoard_sweep',
    artworkPath: './assets/cards/volsung_hoard_sweep.jpg',
    name: 'Chuva de Ouro',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 50,
    description: 'Causa 8 + 1.5×Intelecto de dano em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 8, scaleStat: 'intellect', scaleRatio: 1.5, target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Chuva de Ouro+',
      description: 'Causa 11 + 2×Intelecto de dano em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 11, scaleStat: 'intellect', scaleRatio: 2, target: 'ALL_ENEMIES' },
      ],
    },
  },
  volsung_hoard_tempest: {
    id: 'volsung_hoard_tempest',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Fúria de Gram',
    cost: 0,
    costType: 'X',
    type: 'ATTACK',
    mythPoolId: 'myth_volsung',
    price: 48,
    description: 'Gasta toda Energia (X). Causa 8 + 2×Força de dano X vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 8, scaleStat: 'strength', scaleRatio: 2, target: 'ENEMY', scaleByEnergy: 'HITS' },
    ],
    upgrade: {
      name: 'Fúria de Gram+',
      description: 'Gasta toda Energia (X). Causa 10 + 2.5×Força de dano X vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 10, scaleStat: 'strength', scaleRatio: 2.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
      ],
    },
  },

  // ===== MITO 3B: A TIFONOMAQUIA (Apocalyptic — efeitos fortes, AoE nível Médio) =====
  typhon_etna_bolt: {
    id: 'typhon_etna_bolt',
    artworkPath: './assets/cards/typhon_etna_bolt.jpg',
    name: 'Raio do Etna',
    cost: 1,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 50,
    description: 'Causa 21 + 3.5×Agilidade de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 21, scaleStat: 'agility', scaleRatio: 3.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Raio do Etna+',
      description: 'Causa 27 + 4×Agilidade de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 27, scaleStat: 'agility', scaleRatio: 4, target: 'ENEMY' },
      ],
    },
  },
  typhon_volcanic_crust: {
    id: 'typhon_volcanic_crust',
    artworkPath: './assets/cards/typhon_volcanic_crust.jpg',
    name: 'Crosta Vulcânica',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 48,
    description: 'Concede 22 + 1.5×Constituição de Defesa.',
    effects: [
      { type: 'BLOCK', baseValue: 22, scaleStat: 'constitution', scaleRatio: 1.5, target: 'SELF' },
    ],
    upgrade: {
      name: 'Crosta Vulcânica+',
      description: 'Concede 28 + 2×Constituição de Defesa.',
      effects: [
        { type: 'BLOCK', baseValue: 28, scaleStat: 'constitution', scaleRatio: 2, target: 'SELF' },
      ],
    },
  },
  typhon_hydra_venom: {
    id: 'typhon_hydra_venom',
    artworkPath: './assets/cards/typhon_hydra_venom.jpg',
    name: 'Sangue da Hidra',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 48,
    description: 'Causa 14 + 2.5×Intelecto de dano e aplica 11 Veneno.',
    effects: [
      { type: 'DAMAGE', baseValue: 14, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ENEMY' },
      { type: 'APPLY_STATUS', baseValue: 11, statusId: 'POISON', target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Sangue da Hidra+',
      description: 'Causa 18 + 3×Intelecto de dano e aplica 14 Veneno.',
      effects: [
        { type: 'DAMAGE', baseValue: 18, scaleStat: 'intellect', scaleRatio: 3, target: 'ENEMY' },
        { type: 'APPLY_STATUS', baseValue: 14, statusId: 'POISON', target: 'ENEMY' },
      ],
    },
  },
  typhon_storm_gale: {
    id: 'typhon_storm_gale',
    artworkPath: './assets/cards/typhon_storm_gale.jpg',
    name: 'Vendaval de Tífon',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 54,
    description: 'Causa 12 + 2.5×Intelecto de dano e aplica 2 Fraqueza em todos os inimigos.',
    effects: [
      { type: 'DAMAGE', baseValue: 12, scaleStat: 'intellect', scaleRatio: 2.5, target: 'ALL_ENEMIES' },
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'WEAK', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Vendaval de Tífon+',
      description: 'Causa 15 + 3×Intelecto de dano e aplica 3 Fraqueza em todos os inimigos.',
      effects: [
        { type: 'DAMAGE', baseValue: 15, scaleStat: 'intellect', scaleRatio: 3, target: 'ALL_ENEMIES' },
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'WEAK', target: 'ALL_ENEMIES' },
      ],
    },
  },
  typhon_orthrus_bite: {
    id: 'typhon_orthrus_bite',
    artworkPath: './assets/cards/typhon_orthrus_bite.jpg',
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
      description: 'Causa 8 + 2×Força de dano 2 vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 8, scaleStat: 'strength', scaleRatio: 2, hits: 2, target: 'ENEMY' },
      ],
    },
  },
  typhon_olympus_fall: {
    id: 'typhon_olympus_fall',
    artworkPath: './assets/cards/typhon_olympus_fall.jpg',
    name: 'Queda do Olimpo',
    cost: 2,
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 55,
    description: 'Causa 38 + 4.5×Força de dano.',
    effects: [
      { type: 'DAMAGE', baseValue: 38, scaleStat: 'strength', scaleRatio: 4.5, target: 'ENEMY' },
    ],
    upgrade: {
      name: 'Queda do Olimpo+',
      description: 'Causa 48 + 5×Força de dano.',
      effects: [
        { type: 'DAMAGE', baseValue: 48, scaleStat: 'strength', scaleRatio: 5, target: 'ENEMY' },
      ],
    },
  },
  typhon_cilician_mist: {
    id: 'typhon_cilician_mist',
    artworkPath: './assets/cards/typhon_cilician_mist.jpg',
    name: 'Névoa da Cilícia',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 46,
    description: 'Compra 3 cartas.',
    effects: [{ type: 'DRAW', baseValue: 3, target: 'SELF' }],
    upgrade: {
      name: 'Névoa da Cilícia+',
      description: 'Compra 4 cartas.',
      effects: [{ type: 'DRAW', baseValue: 4, target: 'SELF' }],
    },
  },
  typhon_ash_surge: {
    id: 'typhon_ash_surge',
    artworkPath: './assets/cards/typhon_ash_surge.jpg',
    name: 'Sopro das Cinzas',
    cost: 0,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 44,
    exhaust: true,
    description: 'Aplica 6 Queimadura em todos os inimigos. Exaure.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 6, statusId: 'BURN', target: 'ALL_ENEMIES' },
    ],
    upgrade: {
      name: 'Sopro das Cinzas+',
      description: 'Aplica 9 Queimadura em todos os inimigos. Exaure.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 9, statusId: 'BURN', target: 'ALL_ENEMIES' },
      ],
    },
  },
  typhon_echidna_coil: {
    id: 'typhon_echidna_coil',
    artworkPath: './assets/cards/typhon_echidna_coil.jpg',
    name: 'Abraço de Equidna',
    cost: 1,
    type: 'POWER',
    mythPoolId: 'myth_typhon',
    price: 48,
    description: 'Aplica 2 Veneno em todos. Poder: ao aplicar Queimadura ou Veneno, ganha +2 Defesa.',
    effects: [
      { type: 'APPLY_STATUS', baseValue: 2, statusId: 'POISON', target: 'ALL_ENEMIES' },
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
      description: 'Aplica 3 Veneno em todos. Poder: ao aplicar Queimadura ou Veneno, ganha +3 Defesa.',
      effects: [
        { type: 'APPLY_STATUS', baseValue: 3, statusId: 'POISON', target: 'ALL_ENEMIES' },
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
    artworkPath: './assets/cards/typhon_phoenix_ember.jpg',
    name: 'Brasa Profunda',
    cost: 1,
    type: 'SKILL',
    mythPoolId: 'myth_typhon',
    price: 48,
    exhaust: true,
    description: 'Cura 14 + Constituição de HP. Exaure.',
    effects: [
      { type: 'HEAL', baseValue: 14, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
    ],
    upgrade: {
      name: 'Brasa Profunda+',
      description: 'Cura 18 + Constituição de HP. Exaure.',
      effects: [
        { type: 'HEAL', baseValue: 18, scaleStat: 'constitution', scaleRatio: 1, target: 'SELF' },
      ],
    },
  },
  typhon_abyssal_cataclysm: {
    id: 'typhon_abyssal_cataclysm',
    // TODO(ART): Aguarda ilustração .jpg dedicada (usa SVG procedural em CardArtwork).
    name: 'Erupção Titânica',
    cost: 0,
    costType: 'X',
    type: 'ATTACK',
    mythPoolId: 'myth_typhon',
    price: 54,
    description: 'Gasta toda Energia (X). Causa 11 + 2.5×Força de dano X vezes.',
    effects: [
      { type: 'DAMAGE', baseValue: 11, scaleStat: 'strength', scaleRatio: 2.5, target: 'ENEMY', scaleByEnergy: 'HITS' },
    ],
    upgrade: {
      name: 'Erupção Titânica+',
      description: 'Gasta toda Energia (X). Causa 14 + 3×Força de dano X vezes.',
      effects: [
        { type: 'DAMAGE', baseValue: 14, scaleStat: 'strength', scaleRatio: 3, target: 'ENEMY', scaleByEnergy: 'HITS' },
      ],
    },
  },
};

/**
 * Temporary combat-only status/curse token cards (excluded from collectible pool and Códice Abissal, #110).
 * TODO(ART): Carta `temp_loki_illusion` ("Ilusão") segue sem arte .jpg dedicada (`./assets/cards/temp_loki_illusion.jpg`), ver `docs/art-pending-reminder.md`.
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

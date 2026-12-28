import type { AbyssalMutationDefinition } from '../core/types';

/**
 * Dual Abyssal Mutations (#113):
 * Strict pool separation approved by Product Owner:
 * - `POST_VICTORY` (Option B): opt-in starter mutations selectable after >=1 victory; never in in-run events.
 * - `EVENT` (Option A): exclusive Act 2–3 event mutations unlocked only in post-victory runs
 *   after A Sombra has cleared >=1 Myth carrying a Mutation; never in StartScreen menu.
 */
export const ABYSSAL_MUTATIONS: Record<string, AbyssalMutationDefinition> = {
  // ===== POOL OPÇÃO B (MENU PÓS-VITÓRIA — NUNCA NOS EVENTOS) =====
  mut_ash_essence: {
    id: 'mut_ash_essence',
    name: 'Essência de Cinza',
    source: 'POST_VICTORY',
    bonusSummary: 'Todos os Ataques aplicam 2 Queimadura em todos os inimigos.',
    penaltySummary: 'Turno 1: A Sombra recebe 2 Queimadura.',
    description:
      'Bônus: Ataques aplicam 2 Queimadura em todos os inimigos. Penalidade: A Sombra sofre 2 Queimadura no Turno 1 de cada combate.',
    combatHooks: [
      {
        id: 'mut_ash_essence_burn_enemies',
        name: 'Essência de Cinza',
        trigger: 'ON_ATTACK_PLAYED',
        effectKind: 'APPLY_ALL_ENEMIES_STATUS',
        statusId: 'BURN',
        value: 2,
      },
      {
        id: 'mut_ash_essence_self_burn',
        name: 'Brasa Interna',
        trigger: 'ON_TURN_START',
        onlyOnTurnOne: true,
        oncePerTurn: true,
        effectKind: 'APPLY_PLAYER_STATUS',
        statusId: 'BURN',
        value: 2,
      },
    ],
  },

  mut_hollow_rift: {
    id: 'mut_hollow_rift',
    name: 'Fenda Vazada',
    source: 'POST_VICTORY',
    bonusSummary: 'Energia base máxima sobe para 4/4 em todos os turnos.',
    penaltySummary: 'Cura em combate reduzida em 25% (mín. 1 HP).',
    description:
      'Bônus: Energia base máxima permanente de 4/4 durante os combates. Penalidade: toda cura em combate restaura -25% (mínimo 1 HP).',
    healMultiplier: 0.75,
    combatHooks: [
      {
        id: 'mut_hollow_rift_energy',
        name: 'Fenda Vazada',
        trigger: 'ON_COMBAT_START',
        effectKind: 'ADD_MAX_ENERGY_THIS_COMBAT',
        value: 1,
      },
    ],
  },

  mut_key_weight: {
    id: 'mut_key_weight',
    name: 'Peso da Chave',
    source: 'POST_VICTORY',
    bonusSummary: 'Turno 1: compra +2 cartas e inicia o combate com +1 Força.',
    penaltySummary: '-1 Agilidade efetiva para iniciativa de combate.',
    description:
      'Bônus: +2 cartas compradas no Turno 1 e +1 Força inicial em combate. Penalidade: Agilidade de iniciativa reduzida em -1.',
    combatAgilityDelta: -1,
    combatHooks: [
      {
        id: 'mut_key_weight_draw',
        name: 'Peso da Chave',
        trigger: 'ON_COMBAT_START',
        effectKind: 'DRAW_CARDS',
        value: 2,
      },
      {
        id: 'mut_key_weight_str',
        name: 'Âncora Férrea',
        trigger: 'ON_COMBAT_START',
        effectKind: 'APPLY_SELF_STATUS',
        statusId: 'STRENGTH',
        value: 1,
      },
    ],
  },

  // ===== POOL OPÇÃO A (EXCLUSIVO DE EVENTOS ATOS 2–3 PÓS-DESBLOQUEIO) =====
  mut_glass_stigma: {
    id: 'mut_glass_stigma',
    name: 'Estigma de Vidro',
    source: 'EVENT',
    bonusSummary: 'Cada Ataque jogado concede +3 de Defesa.',
    penaltySummary: 'Turnos ímpares iniciam com 1 Fraqueza na Sombra.',
    description:
      'Bônus: +3 Defesa ao jogar qualquer Ataque. Penalidade: A Sombra recebe 1 Fraqueza no início de todo turno ímpar.',
    combatHooks: [
      {
        id: 'mut_glass_stigma_block',
        name: 'Estigma de Vidro',
        trigger: 'ON_ATTACK_PLAYED',
        effectKind: 'GAIN_BLOCK',
        value: 3,
      },
      {
        id: 'mut_glass_stigma_weak',
        name: 'Fio Frágil',
        trigger: 'ON_TURN_START',
        turnParity: 'ODD',
        oncePerTurn: true,
        effectKind: 'APPLY_PLAYER_STATUS',
        statusId: 'WEAK',
        value: 1,
      },
    ],
  },

  mut_abyssal_vein: {
    id: 'mut_abyssal_vein',
    name: 'Veia Abissal',
    source: 'EVENT',
    bonusSummary: 'Cada Habilidade jogada causa 3 de dano a todos os inimigos.',
    penaltySummary: 'Ao fim de todo turno, recebe 1 Veneno (respeita teto).',
    description:
      'Bônus: Habilidades causam 3 de dano em área. Penalidade: A Sombra sofre +1 Veneno ao encerrar cada turno.',
    combatHooks: [
      {
        id: 'mut_abyssal_vein_dmg',
        name: 'Veia Abissal',
        trigger: 'ON_SKILL_PLAYED',
        effectKind: 'DAMAGE_ALL_ENEMIES',
        value: 3,
      },
      {
        id: 'mut_abyssal_vein_poison',
        name: 'Pulso Tóxico',
        trigger: 'ON_TURN_END',
        oncePerTurn: true,
        effectKind: 'APPLY_PLAYER_STATUS',
        statusId: 'POISON',
        value: 1,
      },
    ],
  },

  mut_avarice_echo: {
    id: 'mut_avarice_echo',
    name: 'Eco da Avareza',
    source: 'EVENT',
    bonusSummary: 'Inicia cada combate com +8 Defesa e +1 carta comprada.',
    penaltySummary: 'Preços das Lojas aumentam em +30%.',
    description:
      'Bônus: +8 Defesa inicial e +1 carta extra no Turno 1. Penalidade: todos os serviços do Mercador custam +30%.',
    shopPriceMultiplier: 1.3,
    combatHooks: [
      {
        id: 'mut_avarice_echo_block',
        name: 'Eco da Avareza',
        trigger: 'ON_COMBAT_START',
        effectKind: 'GAIN_BLOCK',
        value: 8,
      },
      {
        id: 'mut_avarice_echo_draw',
        name: 'Saque Dourado',
        trigger: 'ON_COMBAT_START',
        effectKind: 'DRAW_CARDS',
        value: 1,
      },
    ],
  },
};

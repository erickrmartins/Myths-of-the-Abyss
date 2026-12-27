import type { ChallengePactId, EventDefinition, ModifierDefinition } from '../core/types';

export interface ChallengePactDefinition {
  id: ChallengePactId;
  name: string;
  description: string;
}

/**
 * Optional post-victory challenge pacts adding intensity without permanent power creep (#36).
 */
export const CHALLENGE_PACTS: Record<ChallengePactId, ChallengePactDefinition> = {
  PACT_ESCORT: {
    id: 'PACT_ESCORT',
    name: 'Pacto da Vigília',
    description: 'Chefes iniciam com +25% HP máximo e +1 Força.',
  },
  PACT_HASTE: {
    id: 'PACT_HASTE',
    name: 'Névoa Cega',
    description: 'Todos os inimigos ganham +1 de Agilidade inicial.',
  },
};

/**
 * Passive run modifiers applied via Events.
 */
export const MODIFIERS: Record<string, ModifierDefinition> = {
  mod_thread_focus: {
    id: 'mod_thread_focus',
    name: 'Lucidez do Fio',
    description: 'Seus passos seguem a trama dourada (+1 Agilidade).',
    statModifiers: { agility: 1 },
  },
  mod_jormungandr_pact: {
    id: 'mod_jormungandr_pact',
    name: 'Escama do Abismo',
    description: 'Suportou o peso da Serpente do Mundo (+1 Constituição).',
    statModifiers: { constitution: 1 },
  },
  mod_andvaranaut_curse: {
    id: 'mod_andvaranaut_curse',
    name: 'Cobiça de Andvari',
    description: 'O ouro amaldiçoado aguça a lâmina (+1 Força).',
    statModifiers: { strength: 1 },
  },
  mod_tendoes_zeus: {
    id: 'mod_tendoes_zeus',
    name: 'Tendões Recuperados',
    description: 'Força divina restaurada entre rochas vulcânicas (+1 Agilidade).',
    statModifiers: { agility: 1 },
  },
};

/**
 * Signature thematic events integrated into each Myth map.
 */
export const EVENTS: Record<string, EventDefinition> = {
  event_fio_ariadne: {
    id: 'event_fio_ariadne',
    mythId: 'myth_daedalus',
    title: 'O Fio de Ariadne',
    narrative:
      'Entre colunas quebradas, um fio dourado ainda brilha suavemente contra a poeira de pedra, apontando duas encruzilhadas silenciosas.',
    choices: [
      {
        id: 'choice_follow_thread',
        label: 'Seguir o brilho dourado (+Fio Guia no deck)',
        description:
          'Adiciona a carta Fio Guia ao baralho e concede +10 de Ouro encontrado nos escombros.',
        outcome: {
          id: 'out_follow_thread',
          description:
            'Você enrola um fragmento do fio junto à sua chave e recolhe moedas antigas.',
          addCardId: 'daedalus_thread_pull',
          goldDelta: 10,
        },
      },
      {
        id: 'choice_study_maze',
        label: 'Decifrar a planta do labirinto (+1 Agilidade, -2 HP)',
        description: 'Ganha +1 Agilidade permanente ao custo de 2 HP.',
        outcome: {
          id: 'out_study_maze',
          description:
            'As linhas gravadas na pedra revelam atalhos e apuram seus reflexos.',
          applyModifierId: 'mod_thread_focus',
          hpDelta: -2,
        },
      },
      {
        id: 'choice_torch_rest',
        label: 'Descansar junto à tocha fria (+4 HP)',
        description: 'Recupera 4 HP com segurança antes dos corredores mais fundos.',
        outcome: {
          id: 'out_torch_rest',
          description:
            'A chama pálida estabiliza sua forma sombria por alguns instantes.',
          hpDelta: 4,
        },
      },
    ],
  },

  event_circe_moly: {
    id: 'event_circe_moly',
    mythId: 'myth_odyssey',
    title: 'O Filtro de Circe e a Erva Moly',
    narrative:
      'Sob o pórtico de Eéia, uma taça de bronze exala perfume adocicado enquanto raízes negras de Moly brotam da pedra úmida.',
    choices: [
      {
        id: 'choice_chew_moly',
        label: 'Colher a Erva Moly (+1 Intelecto, +6 HP)',
        description: 'Concede +1 Intelecto permanente e recupera 6 HP.',
        outcome: {
          id: 'out_chew_moly',
          description:
            'A raiz amarga dissipa ilusões e aguça sua percepção arcana.',
          statModifiers: { intellect: 1 },
          hpDelta: 6,
        },
      },
      {
        id: 'choice_drink_cup',
        label: 'Aceitar o filtro de Circe (+1 Relíquia, -4 HP máx.)',
        description:
          'Recebe uma relíquia aleatória ao sacrificar 4 de HP máximo.',
        outcome: {
          id: 'out_drink_cup',
          description:
            'Sua sombra condensa em torno de um artefato antigo enquanto parte da vitalidade se esvai.',
          addRelic: true,
          maxHpDelta: -4,
        },
      },
      {
        id: 'choice_purify_deck',
        label: 'Purificar a mente (Remover 1 carta)',
        description: 'Descarta permanentemente 1 carta do seu baralho.',
        requiresDeckCard: true,
        outcome: {
          id: 'out_purify_deck',
          description: 'Um peso antigo se dissolve na névoa de Eéia.',
          removeCard: true,
        },
      },
    ],
  },

  event_jormungandr: {
    id: 'event_jormungandr',
    mythId: 'myth_ragnarok',
    title: 'O Despertar de Jörmungandr',
    narrative:
      'As águas negras racham ao meio e anéis colossais erguem-se no horizonte. A Serpente do Mundo observa a pequena chave brilhando em seu pescoço.',
    choices: [
      {
        id: 'choice_serpent_pact',
        label: 'Trocar veneno por sangue (+Presa da Serpente, +30 Ouro, -6 HP)',
        description:
          'Recebe Presa da Serpente e +30 Ouro, sofrendo 6 de dano pelo miasma.',
        outcome: {
          id: 'out_serpent_pact',
          description:
            'Uma gota do veneno primordial cristaliza-se em forma de carta.',
          addCardId: 'ragnarok_jormungandr_fang',
          goldDelta: 30,
          hpDelta: -6,
        },
      },
      {
        id: 'choice_endure_coil',
        label: 'Resistir à maré esmagadora (+1 Constituição)',
        description: 'Ganha +1 Constituição (+10 HP máximo) imediatamente.',
        outcome: {
          id: 'out_endure_coil',
          description:
            'Sua matéria escura endurece sob a pressão do abismo.',
          applyModifierId: 'mod_jormungandr_pact',
        },
      },
      {
        id: 'choice_defy_spawn',
        label: 'Enfrentar a escolta da maré (+20 Ouro, +4 HP máx., Combate)',
        description:
          'Saqueia +20 Ouro, ganha +4 HP máx. e enfrenta um Vargr de Járnviðr por recompensas de combate.',
        outcome: {
          id: 'out_defy_spawn',
          description:
            'Você recolhe despojos rúnicos antes que um lobo de ferro salte das ondas negras!',
          goldDelta: 20,
          maxHpDelta: 4,
          triggerCombatEnemyIds: ['vargr_jarnvidr'],
        },
      },
    ],
  },

  event_oito_barris: {
    id: 'event_oito_barris',
    mythId: 'myth_orochi',
    title: 'Os Oito Barris de Saquê',
    narrative:
      'Atrás de uma cerca de madeira enegrecida com oito portões, oito barris exalam um aroma forte capaz de entorpecer até uma serpente colossal.',
    choices: [
      {
        id: 'choice_drink_sake',
        label: 'Beber um gole ritual (+Corte Tempestuoso, +12 Ouro)',
        description: 'Adiciona a carta Corte Tempestuoso ao baralho e concede +12 Ouro.',
        outcome: {
          id: 'out_drink_sake',
          description: 'O calor do saquê desperta um golpe preciso nas sombras.',
          addCardId: 'orochi_tempest_slash',
          goldDelta: 12,
        },
      },
      {
        id: 'choice_seal_gate',
        label: 'Selar os oito portões (+1 Constituição, -2 HP)',
        description:
          'Ganha +1 Constituição permanente (+10 HP máx. e +8 HP líquidos após o custo).',
        outcome: {
          id: 'out_seal_gate',
          description: 'A madeira antiga reforça sua silhueta escura.',
          statModifiers: { constitution: 1 },
          hpDelta: -2,
        },
      },
      {
        id: 'choice_purify_comb',
        label: 'Purificar com o pente de Kushinadahime (Remover 1 carta, +6 HP)',
        description:
          'Remove permanentemente 1 carta do baralho e recupera 6 HP.',
        requiresDeckCard: true,
        outcome: {
          id: 'out_purify_comb',
          description:
            'A névoa fria dissolve uma mácula antiga e restaura sua forma.',
          removeCard: true,
          hpDelta: 6,
        },
      },
    ],
  },

  event_andvaranaut: {
    id: 'event_andvaranaut',
    mythId: 'myth_volsung',
    title: 'A Maldição de Andvaranaut',
    narrative:
      'Entre moedas manchadas de cinza na cachoeira de Andvari, um anel dourado pulsa silenciosamente. Todo aquele que o toma atrai ruína e poder.',
    choices: [
      {
        id: 'choice_take_ring',
        label: 'Tomar o anel amaldiçoado (+1 Força, +35 Ouro, -5 HP máx.)',
        description: 'Concede +1 Força e +35 Ouro, mas reduz 5 de HP máximo.',
        outcome: {
          id: 'out_take_ring',
          description: 'O ouro frio pesa em seus dedos sombrios.',
          applyModifierId: 'mod_andvaranaut_curse',
          goldDelta: 35,
          maxHpDelta: -5,
        },
      },
      {
        id: 'choice_leave_gold',
        label: 'Recolher apenas o metal partido (+1 Relíquia, -4 HP)',
        description: 'Recebe uma relíquia aleatória sofrendo 4 de dano.',
        outcome: {
          id: 'out_leave_gold',
          description: 'Você arranca um artefato esquecido da pilha de tesouros.',
          addRelic: true,
          hpDelta: -4,
        },
      },
      {
        id: 'choice_forge_purge',
        label: 'Fundir uma lembrança (Remover 1 carta)',
        description: 'Remove permanentemente 1 carta do seu baralho.',
        requiresDeckCard: true,
        outcome: {
          id: 'out_forge_purge',
          description: 'A carta se desfaz em brasas silenciosas.',
          removeCard: true,
        },
      },
    ],
  },

  event_tendoes_zeus: {
    id: 'event_tendoes_zeus',
    mythId: 'myth_typhon',
    title: 'Os Tendões Ocultos',
    narrative:
      'Numa fenda vulcânica escondida sob o Monte Etna, fios prateados de energia divina ainda vibram dentro de uma pele de serpente.',
    choices: [
      {
        id: 'choice_claim_sinews',
        label: 'Absorver a centelha oculta (+1 Agilidade, +Raio do Etna, -6 HP)',
        description:
          'Concede +1 Agilidade permanente e a carta Raio do Etna, sofrendo 6 de dano térmico.',
        outcome: {
          id: 'out_claim_sinews',
          description:
            'Sua forma sombria estala com velocidade renovada enquanto as brasas queimam.',
          applyModifierId: 'mod_tendoes_zeus',
          addCardId: 'typhon_etna_bolt',
          hpDelta: -6,
        },
      },
      {
        id: 'choice_ember_shelter',
        label: 'Descansar na fenda fria (+10 HP)',
        description: 'Recupera 10 HP antes de subir o vulcão.',
        outcome: {
          id: 'out_ember_shelter',
          description: 'As cinzas silenciosas estabilizam sua essência.',
          hpDelta: 10,
        },
      },
      {
        id: 'choice_challenge_spawn',
        label: 'Desafiar um Cão de Ortro (+1 Relíquia, Combate imediato)',
        description:
          'Apodera-se de 1 relíquia e enfrenta um Cão de Ortro por recompensas de combate.',
        outcome: {
          id: 'out_challenge_spawn',
          description:
            'Você arranca um artefato da fenda antes que duas cabeças ferozes emerjam da fumaça!',
          addRelic: true,
          triggerCombatEnemyIds: ['cao_ortro'],
        },
      },
    ],
  },
};

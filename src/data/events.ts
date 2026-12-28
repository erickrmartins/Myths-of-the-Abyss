import type {
  ChallengePactDefinition,
  ChallengePactId,
  EventDefinition,
} from '../core/types';

/**
 * Optional post-victory challenge pacts adding intensity without permanent power creep (#36).
 */
export const CHALLENGE_PACTS: Record<ChallengePactId, ChallengePactDefinition> = {
  PACT_ESCORT: {
    id: 'PACT_ESCORT',
    name: 'Pacto da Vigília',
    description: 'Chefes iniciam com +25% HP máximo e +1 Força.',
    bossMaxHpMultiplier: 1.25,
    bossStrengthBonus: 1,
  },
  PACT_HASTE: {
    id: 'PACT_HASTE',
    name: 'Névoa Cega',
    description: 'Todos os inimigos ganham +1 de Agilidade inicial.',
    enemyAgilityBonus: 1,
  },
  PACT_TAX: {
    id: 'PACT_TAX',
    name: 'Pressão Econômica',
    description: 'Todos os preços nas Lojas aumentam em +25%.',
    shopPriceMultiplier: 1.25,
  },
  PACT_FRUGAL_SHRINE: {
    id: 'PACT_FRUGAL_SHRINE',
    name: 'Santuário Restrito',
    description: 'Descansar no Hex 9 recupera 15% do HP máx. (em vez de 25%).',
    preparationHealRatio: 0.15,
  },
  PACT_ARMORED_ELITES: {
    id: 'PACT_ARMORED_ELITES',
    name: 'Elites Blindados',
    description: 'Inimigos Elite iniciam o Turno 1 com +8 de Defesa.',
    eliteStartBlock: 8,
  },
  PACT_LONG_MARCH: {
    id: 'PACT_LONG_MARCH',
    name: 'Emboscada Longa',
    description: 'Exige 6 batalhas no Mito para evitar a escolta do Chefe.',
    minBattlesForPureBoss: 6,
  },
  PACT_ABYSSAL_FURY: {
    id: 'PACT_ABYSSAL_FURY',
    name: 'Fúria do Abismo',
    description: 'Chefes iniciam o combate com +1 Força adicional e +10% HP máximo.',
    bossStrengthBonus: 1,
    bossMaxHpMultiplier: 1.1,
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
          statModifiers: { agility: 1 },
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
          statModifiers: { constitution: 1 },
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
          statModifiers: { strength: 1 },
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
          statModifiers: { agility: 1 },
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

  // ===== NOVOS EVENTOS MITOLÓGICOS & TRANSVERSAIS (#111) =====
  event_asas_cera: {
    id: 'event_asas_cera',
    mythId: 'myth_daedalus',
    title: 'Asas de Cera e Piche',
    narrative:
      'Penduradas sobre uma forja apagada de Dédalo, armações de penas unidas por cera fria ainda guardam a esperança de fuga sobre os muros.',
    choices: [
      {
        id: 'choice_craft_wings',
        label: 'Reajustar as articulações (+1 Agilidade, +12 Ouro)',
        description:
          '[Intelecto >= 2] Aperfeiçoa o equilíbrio da armação sem riscos.',
        requiresCondition: {
          minStat: { stat: 'intellect', value: 2 },
          label: 'Requer Intelecto >= 2',
        },
        outcome: {
          id: 'out_craft_wings',
          description:
            'Seu domínio técnico ajusta o encaixe preciso e revela moedas escondidas na bancada.',
          statModifiers: { agility: 1 },
          goldDelta: 12,
        },
      },
      {
        id: 'choice_harvest_wax',
        label: 'Derreter a cera no escudo (+Salto de Engrenagem, -3 HP)',
        description:
          'Adiciona Salto de Engrenagem ao baralho sofrendo 3 de dano térmico.',
        outcome: {
          id: 'out_harvest_wax',
          description: 'A cera quente molda uma placa ágil em seu manto.',
          addCardId: 'daedalus_labyrinth_vault',
          hpDelta: -3,
        },
      },
      {
        id: 'choice_rest_bench',
        label: 'Descansar sob a vigília silenciosa (+4 HP)',
        description: 'Recupera 4 HP sem perturbar as armadilhas da oficina.',
        outcome: {
          id: 'out_rest_bench',
          description: 'A sombra se recomporá antes de seguir pelos corredores.',
          hpDelta: 4,
        },
      },
    ],
  },

  event_mastro_sereias: {
    id: 'event_mastro_sereias',
    mythId: 'myth_odyssey',
    title: 'O Mastro e as Sereias',
    narrative:
      'Cabos rompidos ainda pendem de um mastro rachado à beira do penhasco. O eco de um cântico hipnótico sobe das ondas negras abaixo.',
    choices: [
      {
        id: 'choice_listen_bound',
        label: 'Ouvir atado ao mastro (+Eco das Sereias, +18 Ouro, -4 HP)',
        description:
          'Suporta o chamado e recebe Eco das Sereias + 18 Ouro ao custo de 4 HP.',
        outcome: {
          id: 'out_listen_bound',
          description: 'A melodia grava-se em forma rúnica antes que os nós cedam.',
          addCardId: 'odyssey_siren_cadence',
          goldDelta: 18,
          hpDelta: -4,
        },
      },
      {
        id: 'choice_plug_ears',
        label: 'Vedar os ouvidos com cera (+8 HP)',
        description: 'Ignora a tentação e recupera 8 HP no convés frio.',
        outcome: {
          id: 'out_plug_ears',
          description: 'Sem ceder ao canto, sua forma recupera estabilidade.',
          hpDelta: 8,
        },
      },
      {
        id: 'choice_command_wind',
        label: 'Silenciar o eco (+1 Força, +1 Relíquia, -15 Ouro)',
        description:
          '[Força >= 3] Quebra o recife onde ecoa o canto por uma relíquia e +1 Força.',
        requiresGold: 15,
        requiresCondition: {
          minStat: { stat: 'strength', value: 3 },
          label: 'Requer Força >= 3 e 15 Ouro',
        },
        outcome: {
          id: 'out_command_wind',
          description: 'O impacto estilhaça a rocha e revela um relicário submerso.',
          statModifiers: { strength: 1 },
          addRelic: true,
          goldDelta: -15,
        },
      },
    ],
  },

  event_gado_helios: {
    id: 'event_gado_helios',
    mythId: 'myth_odyssey',
    title: 'O Gado Sagrado de Hélios',
    narrative:
      'Em uma pastagem silenciosa iluminada por um crepúsculo parado, sombras douradas pastam intactas. Tocar nelas desperta a fúria solar.',
    choices: [
      {
        id: 'choice_respect_herd',
        label: 'Contornar o campo sagrado (+1 Agilidade)',
        description:
          '[Dádiva >= 1] Sua reverência às divindades garante passagem veloz (+1 Agilidade).',
        requiresCondition: {
          minDivineElements: 1,
          label: 'Requer ao menos 1 Dádiva Divina',
        },
        outcome: {
          id: 'out_respect_herd',
          description: 'A luz pálida acompanha seus passos sem queimar.',
          statModifiers: { agility: 1 },
        },
      },
      {
        id: 'choice_offer_gold_helios',
        label: 'Depositar oferenda no altar (-25 Ouro, Remover 1 carta)',
        description: 'Entrega 25 Ouro para purificar 1 carta do baralho.',
        requiresGold: 25,
        requiresDeckCard: true,
        outcome: {
          id: 'out_offer_gold_helios',
          description: 'As moedas somem na claridade e levam uma lembrança inútil.',
          goldDelta: -25,
          removeCard: true,
        },
      },
      {
        id: 'choice_feast_taboo',
        label: 'Quebrar o tabu (+25 Ouro, +6 HP, Combate)',
        description: 'Saqueia o pasto e enfrenta uma Fera de Eéia enfurecida.',
        outcome: {
          id: 'out_feast_taboo',
          description: 'Você arranca provisões solares antes que a guarda do vale ataque!',
          goldDelta: 25,
          hpDelta: 6,
          triggerCombatEnemyIds: ['fera_enfeiticada'],
        },
      },
    ],
  },

  event_fonte_mimir: {
    id: 'event_fonte_mimir',
    mythId: 'myth_ragnarok',
    title: 'A Fonte de Mímir',
    narrative:
      'Sob uma raiz petrificada de Yggdrasil, águas cinzentas refletem memórias perdidas. O preço do conhecimento nunca foi leve.',
    choices: [
      {
        id: 'choice_drink_mimir',
        label: 'Sacrificar um reflexo (+2 Intelecto, -6 HP máx.)',
        description:
          'Entrega parte da vitalidade máxima em troca de +2 Intelecto permanente.',
        outcome: {
          id: 'out_drink_mimir',
          description: 'A visão abissal alarga sua mente além do inverno.',
          statModifiers: { intellect: 2 },
          maxHpDelta: -6,
        },
      },
      {
        id: 'choice_read_roots',
        label: 'Decifrar as runas submersas (+Seiva de Yggdrasil)',
        description:
          '[Intelecto >= 3] Colhe Seiva de Yggdrasil sem pagar o tributo de sangue.',
        requiresCondition: {
          minStat: { stat: 'intellect', value: 3 },
          label: 'Requer Intelecto >= 3',
        },
        outcome: {
          id: 'out_read_roots',
          description: 'As runas se desdobram e destilam uma dádiva da árvore.',
          addCardId: 'ragnarok_yggdrasil_sap',
        },
      },
      {
        id: 'choice_wash_ash',
        label: 'Lavar as feridas na margem (+10 HP)',
        description: 'Recupera 10 HP sem beber das águas profundas.',
        outcome: {
          id: 'out_wash_ash',
          description: 'A água gelada fecha cortes antigos.',
          hpDelta: 10,
        },
      },
    ],
  },

  event_espelho_aguas: {
    id: 'event_espelho_aguas',
    mythId: 'myth_orochi',
    title: 'Espelho nas Águas de Izumo',
    narrative:
      'Um lago parado ao pé do santuário devolve não o seu rosto sombrio, mas oito silhuetas serpenteantes em torno da sua chave.',
    choices: [
      {
        id: 'choice_attune_reflection',
        label: 'Sintonizar o reflexo (+Postura do Oni, -4 HP)',
        description: 'Adiciona o Poder Postura do Oni ao baralho ao custo de 4 HP.',
        outcome: {
          id: 'out_attune_reflection',
          description: 'As águas escuras endurecem sua postura de combate.',
          addCardId: 'orochi_oni_stance',
          hpDelta: -4,
        },
      },
      {
        id: 'choice_skim_stone',
        label: 'Cortar a superfície antes que feche (+1 Agilidade)',
        description:
          '[Agilidade >= 2] Sua velocidade intercepta o brilho (+1 Agilidade permanente).',
        requiresCondition: {
          minStat: { stat: 'agility', value: 2 },
          label: 'Requer Agilidade >= 2',
        },
        outcome: {
          id: 'out_skim_stone',
          description: 'O corte limpa a neblina e afia seus reflexos.',
          statModifiers: { agility: 1 },
        },
      },
      {
        id: 'choice_meditate_bank',
        label: 'Meditar diante do lago (+5 HP)',
        description: 'Recupera 5 HP com segurança.',
        outcome: {
          id: 'out_meditate_bank',
          description: 'O silêncio do vale renova suas forças.',
          hpDelta: 5,
        },
      },
    ],
  },

  event_fogueira_brynhild: {
    id: 'event_fogueira_brynhild',
    mythId: 'myth_volsung',
    title: 'O Círculo de Chamas',
    narrative:
      'Um muro baixo de fogo pálido cerca um escudo partido sobre Hindarfjall. As chamas não apagam sob a chuva da charneca.',
    choices: [
      {
        id: 'choice_walk_fire',
        label: 'Atravessar o anel de fogo (+Passo de Brynhild, +12 Ouro, -5 HP)',
        description:
          'Suporta as chamas por Passo de Brynhild e +12 Ouro sofrendo 5 de dano.',
        outcome: {
          id: 'out_walk_fire',
          description: 'Você sai do fogo carregando uma técnica das valquírias.',
          addCardId: 'volsung_valkyrie_feint',
          goldDelta: 12,
          hpDelta: -5,
        },
      },
      {
        id: 'choice_spark_ward',
        label: 'Usar a Manto de Bruma para cruzar ileso (+1 Força)',
        description:
          '[Carta: Manto de Bruma] A bruma contém as labaredas e forja +1 Força.',
        requiresCondition: {
          requiresCardId: 'starter_defend',
          label: 'Requer possuir Manto de Bruma',
        },
        outcome: {
          id: 'out_spark_ward',
          description: 'Seu manto atravessa o calor mantendo sua estrutura intacta.',
          statModifiers: { strength: 1 },
        },
      },
      {
        id: 'choice_ember_rest_volsung',
        label: 'Aquecer-se à margem do círculo (+8 HP)',
        description: 'Recupera 8 HP sem cruzar as chamas.',
        outcome: {
          id: 'out_ember_rest_volsung',
          description: 'O calor moderado restaura sua vitalidade.',
          hpDelta: 8,
        },
      },
    ],
  },

  event_monte_cassio: {
    id: 'event_monte_cassio',
    mythId: 'myth_typhon',
    title: 'As Cavernas do Monte Cássio',
    narrative:
      'Fumarolas sulfurosas riscam o cume despedaçado onde deuses recuaram diante de Tífon. Fragmentos de relâmpago brilham no basalto.',
    choices: [
      {
        id: 'choice_tempered_ash',
        label: 'Forjar uma carta nas brasas (+Sopro das Cinzas, +15 Ouro, -7 HP)',
        description: 'Ganha Sopro das Cinzas e 15 Ouro sofrendo 7 de dano.',
        outcome: {
          id: 'out_tempered_ash',
          description: 'Você retira a carta ainda incandescente da fenda.',
          addCardId: 'typhon_ash_surge',
          goldDelta: 15,
          hpDelta: -7,
        },
      },
      {
        id: 'choice_anchor_stone',
        label: 'Firmar os pés contra o tremor (+1 Constituição, -20 Ouro)',
        description:
          '[Constituição >= 3] Ofertando 20 Ouro ao basalto, ganha +1 Constituição.',
        requiresGold: 20,
        requiresCondition: {
          minStat: { stat: 'constitution', value: 3 },
          label: 'Requer Constituição >= 3 e 20 Ouro',
        },
        outcome: {
          id: 'out_anchor_stone',
          description: 'A crosta vulcânica reforça seu corpo sombrio.',
          statModifiers: { constitution: 1 },
          goldDelta: -20,
        },
      },
      {
        id: 'choice_catch_breath_cassio',
        label: 'Abrigar-se na gruta (+9 HP)',
        description: 'Recupera 9 HP protegido da cinza.',
        outcome: {
          id: 'out_catch_breath_cassio',
          description: 'Um breve repouso antes do pico apocalíptico.',
          hpDelta: 9,
        },
      },
    ],
  },

  // ===== EVENTOS TRANSVERSAIS DA CHAVE E DA SOMBRA (ATOS 2-3, #111) =====
  event_key_threshold: {
    id: 'event_key_threshold',
    mythId: 'shared_key',
    title: 'O Portal Sem Fechadura',
    narrative:
      'Entre dois atos, uma moldura de pedra flutua vazia no nevoeiro. A chave dourada em seu pescoço vibra como se reconhecesse uma fenda irmã.',
    choices: [
      {
        id: 'choice_key_unlock_relic',
        label: 'Inserir a Chave carregada (+1 Relíquia, +15 Ouro)',
        description:
          '[Chave 1/1 carregada] Gira o selo oculto sem perder carga permanente.',
        requiresCondition: {
          requiresKeyCharge: true,
          label: 'Requer Chave Ancestral carregada (1/1)',
        },
        outcome: {
          id: 'out_key_unlock_relic',
          description:
            'A fechadura se abre por um instante, revelando um artefato antigo e moedas.',
          addRelic: true,
          goldDelta: 15,
        },
      },
      {
        id: 'choice_scrape_frame',
        label: 'Raspar poeira abissal da moldura (+22 Ouro)',
        description: 'Recolhe 22 Ouro com cautela.',
        outcome: {
          id: 'out_scrape_frame',
          description: 'Pó metálico condensa em moedas úteis.',
          goldDelta: 22,
        },
      },
      {
        id: 'choice_threshold_purge',
        label: 'Deixar um peso através da fenda (Remover 1 carta)',
        description: 'Remove permanentemente 1 carta do baralho.',
        requiresDeckCard: true,
        outcome: {
          id: 'out_threshold_purge',
          description: 'A moldura fecha-se levando uma peça dispensável.',
          removeCard: true,
        },
      },
    ],
  },

  event_key_archive: {
    id: 'event_key_archive',
    mythId: 'shared_key',
    title: 'O Escriba das Cinzas',
    narrative:
      'Um vulto sem rosto dobra pergaminhos cinzentos sob um lampião apagado. Suas anotações registram cada mito que a Sombra atravessou.',
    choices: [
      {
        id: 'choice_read_ledger',
        label: 'Consultar os registros divinos (+1 Força, +1 Intelecto, -20 Ouro)',
        description:
          '[Intelecto >= 3 e Dádiva >= 1] Decifra as notas secretas pagando 20 Ouro.',
        requiresGold: 20,
        requiresCondition: {
          minStat: { stat: 'intellect', value: 3 },
          minDivineElements: 1,
          label: 'Requer Intelecto >= 3, >= 1 Dádiva e 20 Ouro',
        },
        outcome: {
          id: 'out_read_ledger',
          description:
            'O conhecimento acumulado expande sua precisão física e arcana.',
          statModifiers: { strength: 1, intellect: 1 },
          goldDelta: -20,
        },
      },
      {
        id: 'choice_trade_ink',
        label: 'Trocar lembranças por descanso (+10 HP, Remover 1 carta)',
        description: 'Remove 1 carta do baralho e recupera 10 HP.',
        requiresDeckCard: true,
        outcome: {
          id: 'out_trade_ink',
          description: 'O escriba apaga um registro antigo e restaura seu contorno.',
          removeCard: true,
          hpDelta: 10,
        },
      },
      {
        id: 'choice_take_coin_archive',
        label: 'Aceitar o salvo-conduto (+18 Ouro)',
        description: 'Recebe +18 Ouro e segue adiante.',
        outcome: {
          id: 'out_take_coin_archive',
          description: 'O escriba desliza algumas moedas antigas sobre a mesa.',
          goldDelta: 18,
        },
      },
    ],
  },

  event_key_mirror: {
    id: 'event_key_mirror',
    mythId: 'shared_key',
    title: 'A Sombra Espelhada',
    narrative:
      'Em um obelisco de obsidiana polida, seu próprio reflexo ergue uma chave idêntica — pronta para disputar qual versão permanece no abismo.',
    choices: [
      {
        id: 'choice_outspeed_mirror',
        label: 'Antecipar o reflexo (+1 Agilidade, +10 HP, -15 Ouro)',
        description:
          '[Agilidade >= 3] Supera o espelho por velocidade pagando 15 Ouro de tributo.',
        requiresGold: 15,
        requiresCondition: {
          minStat: { stat: 'agility', value: 3 },
          label: 'Requer Agilidade >= 3 e 15 Ouro',
        },
        outcome: {
          id: 'out_outspeed_mirror',
          description: 'Você atravessa antes do vidro responder.',
          statModifiers: { agility: 1 },
          hpDelta: 10,
          goldDelta: -15,
        },
      },
      {
        id: 'choice_shatter_mirror',
        label: 'Estilhaçar a obsidiana (+1 Força, -6 HP)',
        description: 'Ganha +1 Força sofrendo 6 de dano dos estilhaços.',
        outcome: {
          id: 'out_shatter_mirror',
          description: 'Os fragmentos fortalecem seu golpe sombrio.',
          statModifiers: { strength: 1 },
          hpDelta: -6,
        },
      },
      {
        id: 'choice_pass_quietly',
        label: 'Contornar o obelisco em silêncio (+7 HP)',
        description: 'Recupera 7 HP evitando confrontar o reflexo.',
        outcome: {
          id: 'out_pass_quietly',
          description: 'Você recua para a névoa mantendo sua forma intacta.',
          hpDelta: 7,
        },
      },
    ],
  },

  // ===== EVENTOS EXCLUSIVOS DE MUTAÇÃO DUAL — ATOS 2 E 3 (OPÇÃO A #113) =====
  event_mutation_glass: {
    id: 'event_mutation_glass',
    mythId: 'shared_mutation',
    isMutationEvent: true,
    title: 'Altar da Lâmina Translúcida',
    narrative:
      'Estilhaços de obsidiana vítrea orbitam um pedestal vazio. Tocar o núcleo funde escamas cortantes à sua sombra — ao custo de vulnerabilidade cíclica.',
    choices: [
      {
        id: 'choice_accept_glass_stigma',
        label: 'Incorporar Mutação: Estigma de Vidro (+3 Def por Ataque / Fraqueza 1 em turnos ímpares)',
        description:
          '[Mutação Dual] Bônus: +3 Defesa por Ataque. Penalidade: recebe 1 Fraqueza nos turnos ímpares.',
        requiresCondition: {
          maxMutations: 1,
          label: 'Limite de 2 Mutações Abissais atingido',
        },
        outcome: {
          id: 'out_accept_glass_stigma',
          description: 'O vidro líquido se fixa aos seus braços, formando um escudo a cada investida.',
          addMutationId: 'mut_glass_stigma',
        },
      },
      {
        id: 'choice_refuse_glass_stigma',
        label: 'Purificar os estilhaços (+8 HP)',
        description: 'Rejeita a mutação e absorve a energia residual para restaurar 8 HP.',
        outcome: {
          id: 'out_refuse_glass_stigma',
          description: 'Você estilhaça o pedestal sem alterar sua matéria sombria.',
          hpDelta: 8,
        },
      },
    ],
  },

  event_mutation_vein: {
    id: 'event_mutation_vein',
    mythId: 'shared_mutation',
    isMutationEvent: true,
    title: 'Nascente da Veia Abissal',
    narrative:
      'Um filete de seiva negra pulsa entre rochas rachadas, reverberando com cada feitiço ou defesa lançada ao redor.',
    choices: [
      {
        id: 'choice_accept_abyssal_vein',
        label: 'Incorporar Mutação: Veia Abissal (Habilidades causam 3 dano AoE / +1 Veneno por turno)',
        description:
          '[Mutação Dual] Bônus: Habilidades causam 3 dano em todos os inimigos. Penalidade: +1 Veneno ao fim de todo turno.',
        requiresCondition: {
          maxMutations: 1,
          label: 'Limite de 2 Mutações Abissais atingido',
        },
        outcome: {
          id: 'out_accept_abyssal_vein',
          description: 'A seiva negra pulsa com sua magia, liberando ondas tóxicas ao redor.',
          addMutationId: 'mut_abyssal_vein',
        },
      },
      {
        id: 'choice_refuse_abyssal_vein',
        label: 'Drenar somente o resíduo sólido (+20 Ouro)',
        description: 'Ignora a seiva mutagênica e recolhe fragmentos mineralizados (+20 Ouro).',
        outcome: {
          id: 'out_refuse_abyssal_vein',
          description: 'Você sela a nascente e guarda os cristais intactos.',
          goldDelta: 20,
        },
      },
    ],
  },

  event_mutation_avarice: {
    id: 'event_mutation_avarice',
    mythId: 'shared_mutation',
    isMutationEvent: true,
    title: 'Câmara do Selo Dourado',
    narrative:
      'Um cofre abissal oferece armadura espectral imediata para quem jurar carregar o peso de sua cobiça diante de todo mercador.',
    choices: [
      {
        id: 'choice_accept_avarice_echo',
        label: 'Incorporar Mutação: Eco da Avareza (+8 Def & +1 Carta no T1 / Lojas +30%)',
        description:
          '[Mutação Dual] Bônus: +8 Defesa e +1 carta no Turno 1. Penalidade: preços das Lojas sobem +30%.',
        requiresCondition: {
          maxMutations: 1,
          label: 'Limite de 2 Mutações Abissais atingido',
        },
        outcome: {
          id: 'out_accept_avarice_echo',
          description: 'A luz dourada recobre sua silhueta, mas exige tributo em cada balcão.',
          addMutationId: 'mut_avarice_echo',
        },
      },
      {
        id: 'choice_refuse_avarice_echo',
        label: 'Recolher apenas as moedas caídas (+18 Ouro)',
        description: 'Recusa o selo permanente e leva 18 Ouro.',
        outcome: {
          id: 'out_refuse_avarice_echo',
          description: 'Você deixa o selo intacto no pedestal e segue sua marcha.',
          goldDelta: 18,
        },
      },
    ],
  },
};

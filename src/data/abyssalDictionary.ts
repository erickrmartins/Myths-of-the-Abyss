import type {
  BossGuideEntry,
  DictionaryArticle,
  DictionaryCatalog,
  GlossaryEntry,
} from '../core/types';

export const DICTIONARY_ARTICLES: readonly DictionaryArticle[] = [
  // ===== COMO JOGAR =====
  {
    id: 'howto-objetivo',
    section: 'HOW_TO_PLAY',
    subtitle: 'Visão Geral',
    title: 'Objetivo da Travessia e Estrutura dos Mitos',
    summary:
      'Conduza A Sombra através de 3 Mitos consecutivos — Menor, Épico e Apocalíptico — gerenciando cartas, relíquias, atributos e a Chave Ancestral.',
    tags: ['início', 'objetivo', 'jornada', 'mitos', 'vitória', 'derrota'],
    blocks: [
      {
        heading: 'Ciclo de uma Jornada',
        bullets: [
          'Ao iniciar uma partida, 3 Mitos são sorteados em sequência crescente de perigo: Ato 1 (Mito Menor), Ato 2 (Mito Épico) e Ato 3 (Mito Apocalíptico), escolhidos dentre os 6 Mitos do catálogo.',
          'Cada Mito forma um mapa de 10 hexágonos distribuídos em 3 trilhas horizontais, culminando sempre no Hex 9 (Santuário de Preparação) e no Hex 10 (Chefe do Mito).',
          'Vencer o Chefe do Mito 1 e do Mito 2 concede uma Dádiva Divina (+2 no atributo principal, +1 nos demais e restauração total de HP) antes de abrir o portal seguinte. Derrotar o Chefe do Mito 3 consagra a Vitória.',
        ],
      },
      {
        heading: 'Condições de Vitória e Derrota',
        body: 'Se o HP de A Sombra chegar a 0 em combate ou durante um evento fatal, a jornada é encerrada. Ainda assim, Moedas Abissais ganhas por encontros resolvidos e Conquistas desbloqueadas permanecem salvas permanentemente.',
      },
    ],
    relatedLinks: [
      { label: 'Explorar Mitos no Códice', section: 'CODEX', codexTab: 'MYTHS' },
      { label: 'Ver Progressão & Economia', section: 'PROGRESSION', entryId: 'prog-intrajornada' },
    ],
  },
  {
    id: 'howto-mapa',
    section: 'HOW_TO_PLAY',
    subtitle: 'Mapa & Exploração',
    title: 'Hexágonos, Rotas, Encontros e Escolta do Chefe',
    summary:
      'Cada hexágono representa um encontro tático ou oportunidade de fortalecimento; escolher sua trilha define recursos e preparo para o Chefe.',
    tags: ['mapa', 'hexágono', 'escolta', 'elite', 'loja', 'evento', 'santuário', 'atalho'],
    blocks: [
      {
        heading: 'Tipos de Hexágono no Mapa',
        table: {
          headers: ['Hexágono', 'Função Principal'],
          rows: [
            ['Combate', 'Encontro padrão contra criaturas do Mito atual; rende Ouro e 1 escolha entre 3 cartas.'],
            ['Guardião Elite', 'Combate mais intenso; concede Ouro extra e uma Relíquia exclusiva garantida.'],
            ['Evento (?)', 'Cena narrativa com múltiplas escolhas, trocas, riscos e recompensas temáticas.'],
            ['Mercador', 'Permite comprar cartas, 1 Relíquia, 1 Oferenda Preparada, expurgar cartas, renovar ofertas (1×) e, a partir do Mito 2, Temperar cartas (+).'],
            ['Santuário (Hex 9)', 'Escolha exclusiva antes do Chefe: Descansar (+25% HP máx.), Altar de Transmutação ou Temperar na Névoa (+).'],
            ['Chefe (Hex 10)', 'Duelo decisivo do Mito; concede Ouro, cartas e acesso à Dádiva Divina (Atos 1 e 2) ou Vitória (Ato 3).'],
          ],
        },
      },
      {
        heading: 'Regra das 5 Batalhas (Escolta do Chefe)',
        highlight:
          'Cada Mito espera que você complete pelo menos 5 combates antes de entrar no Hex 10 (ou 6 combates caso ative o Pacto Emboscada Longa). Ao avançar com menos batalhas, o Chefe aparece escoltado por 1 Guardião Elite e 1 criatura Básica!',
      },
      {
        body: 'Inspecione sempre a insígnia AGI exibida sobre os nós do mapa: ela mostra a maior Agilidade daquele encontro e alerta quando um inimigo agirá primeiro no combate.',
      },
    ],
    relatedLinks: [
      { label: 'Regra da Loja e Santuário', section: 'PROGRESSION', entryId: 'prog-economia-ouro' },
      { label: 'Relíquias de Atalho no Códice', section: 'CODEX', codexTab: 'ARCHIVE' },
    ],
  },
  {
    id: 'howto-combate-basico',
    section: 'HOW_TO_PLAY',
    subtitle: 'Combate & Controles',
    title: 'Energia, Turnos, Atalhos e Chave Ancestral',
    summary:
      'Entenda como usar sua Energia em cada turno, interpretar as intenções inimigas e acionar a Chave Ancestral sem custo de Energia.',
    tags: ['combate', 'energia', 'atalhos', 'chave', 'teclado', 'toque', 'turno'],
    blocks: [
      {
        heading: 'Fluxo Essencial do Turno',
        bullets: [
          'Você inicia cada turno com Energia cheia (3/3 por padrão) e 5 cartas compradas (até o limite de 10 cartas na mão).',
          'As intenções sobre cada inimigo revelam sua próxima ação: ataque (dano × golpes), Defesa (+escudo), fortalecimento ou maldição.',
          'Ao passar o cursor ou tocar uma carta de ataque no alvo selecionado, o jogo calcula e exibe a prévia de dano após a Defesa inimiga (incluindo indicação Letal).',
          'A Defesa acumulada absorve dano direto antes do HP e retorna a 0 no início do seu turno seguinte, salvo passivas ou relíquias de conservação.',
        ],
      },
      {
        heading: 'Chave Ancestral em Combate (1/1 por Mito)',
        bullets: [
          'Acionável sem gastar Energia (0 de custo), recarregando automaticamente ao derrotar o Chefe de cada Mito:',
          'Selo de Limiar: purifica até 2 pilhas de debuffs (Fraqueza, Veneno e Queimadura nessa ordem), concede +6 Defesa e compra 2 cartas.',
          'Fenda do Portal: concede +2 Força pelo combate inteiro e garante que A Sombra agirá primeiro no próximo turno.',
        ],
      },
      {
        heading: 'Atalhos Rápidos (Computador & Celular)',
        bullets: [
          'Computador: teclas [1]–[0] jogam a carta correspondente na mão; [←]/[→] alternam o alvo; [E] encerra o turno; [Esc] abre ou fecha overlays.',
          'Celular (paisagem): toque 1× na carta para ver a prévia e mira no alvo; toque 2× para jogar.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Regras Profundas de Combate', section: 'COMBAT_SYSTEM', entryId: 'combat-turn-order' },
      { label: 'Consultar Termo no Glossário', section: 'GLOSSARY', entryId: 'gl-chave-ancestral' },
    ],
  },
  {
    id: 'howto-atributos-status',
    section: 'HOW_TO_PLAY',
    subtitle: 'Atributos & Condições',
    title: 'Os 4 Atributos (F/A/I/C) e Condições de Status',
    summary:
      'Como Força, Agilidade, Intelecto e Constituição moldam suas cartas e iniciativa, e como cada condição de status atua em combate.',
    tags: ['atributos', 'força', 'agilidade', 'intelecto', 'constituição', 'veneno', 'queimadura', 'fraqueza'],
    blocks: [
      {
        heading: 'Atributos Principais (F · A · I · C)',
        table: {
          headers: ['Atributo', 'Efeito Principal em Jogo'],
          rows: [
            ['Força (F)', 'Escala cartas físicas de ataque e golpes pesados conforme o fator indicado na carta.'],
            ['Agilidade (A)', 'Define quem age primeiro no início do combate e escala cartas ágeis. Empates favorecem A Sombra.'],
            ['Intelecto (I)', 'Escala cartas arcanas, Defesa mágica e efeitos de status (Veneno / Queimadura / Fraqueza).'],
            ['Constituição (C)', 'Define seu HP máximo (C × 10), fortalece cartas defensivas e garante guarda reflexa em emboscadas iniciais.'],
          ],
        },
      },
      {
        heading: 'Condições de Status',
        bullets: [
          'Veneno: causa dano direto ao HP no início do turno da entidade afetada e persiste até o fim do combate. Na Sombra, possui teto de 20% do HP máx. (mínimo 3).',
          'Queimadura: causa dano direto ao HP uma única vez no turno da entidade e dissipa em seguida.',
          'Força (Status de Combate): adiciona +1 de dano por pilha em cada golpe de ataque durante todo o combate.',
          'Fraqueza: reduz o dano por golpe em 10% por pilha (teto máximo de -40% em 4 pilhas, garantindo ao menos 1 de dano quando bruto > 0).',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Cálculo Exato de Dano', section: 'COMBAT_SYSTEM', entryId: 'combat-damage-math' },
      { label: 'Melhorar Atributos no Altar', section: 'ALTAR' },
    ],
  },
  {
    id: 'howto-progresso-meta',
    section: 'HOW_TO_PLAY',
    subtitle: 'Evolução & Dicas',
    title: 'Recompensas, Altar das Cinzas, Conquistas e Dicas Iniciais',
    summary:
      'Como evoluir entre partidas com Moedas Abissais, controlar modificadores opcionais e evitar armadilhas comuns nas primeiras travessias.',
    tags: ['moedas abissais', 'altar das cinzas', 'conquistas', 'pactos', 'mutações', 'ecos', 'dicas'],
    blocks: [
      {
        heading: 'Entre Partidas (Meta-Progressão)',
        bullets: [
          'Vitórias em combates, chefes, eventos e qualquer uma das 50 Conquistas concedem Moedas Abissais permanentes.',
          'No Altar das Cinzas, invista essas moedas nos 4 atributos (3 patamares por atributo: 100 / 500 / 1.000). Você pode alternar bônus comprados ON/OFF ou reembolsar 100% a qualquer momento.',
          'Completar todas as 50 Conquistas soma exatamente 6.400 Moedas Abissais — o valor total necessário para maximizar toda a loja.',
        ],
      },
      {
        heading: 'Dicas Táticas Fundamentais',
        bullets: [
          'Mantenha o baralho enxuto: expurgar cartas redundantes na Loja ou eventos melhora a frequência de suas melhores respostas.',
          'Acelere combates normais: encerrar batalhas não-chefe em até 3 turnos recupera até +8 HP.',
          'Gerencie sua Agilidade: contra inimigos rápidos (AGI >= 2 no Ato 1, >= 4 no Ato 3), elevar Agilidade evita emboscadas antes mesmo do Turno 1.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Ver 50 Conquistas', section: 'ACHIEVEMENTS' },
      { label: 'Abrir Altar das Cinzas', section: 'ALTAR' },
    ],
  },

  // ===== SISTEMA DE COMBATE =====
  {
    id: 'combat-turn-order',
    section: 'COMBAT_SYSTEM',
    subtitle: 'Ordem de Ações',
    title: 'Iniciativa, Emboscada Inicial (Turno 0) e Sequência do Turno',
    summary:
      'Regras exatas que determinam quem age primeiro, como funciona o Turno 0 e em qual momento veneno, queimadura e defesas são resolvidos.',
    tags: ['iniciativa', 'turno 0', 'emboscada', 'agilidade', 'defesa', 'status'],
    blocks: [
      {
        heading: '1. Início do Combate & Iniciativa',
        bullets: [
          'Relíquias, Oferendas Preparadas e Mutações de início de combate (ON_COMBAT_START) disparam antes das ações de turno — incluindo ataques iniciais de relíquias e o Escudo de Ouro de Fafnir.',
          'A iniciativa compara a Agilidade efetiva da Sombra (Atributo + bônus de Dádivas como Crescente Lunar menos penalidades como Peso da Chave) contra a maior Agilidade dos inimigos vivos.',
          'Empates sempre favorecem A Sombra.',
        ],
      },
      {
        heading: '2. Regras de Emboscada (Inimigo Age Primeiro)',
        bullets: [
          'Quando o inimigo mais rápido possui Agilidade estritamente maior, ocorre a Emboscada de Turno 0: apenas o inimigo mais ágil vivo executa sua primeira intenção antes da sua mão inicial.',
          'Durante essa emboscada inicial exclusivamente, sua Constituição concede uma guarda reflexa temporária equivalente ao seu valor de Constituição, amortecendo ataques surpresa.',
          'Condições de Veneno ou Queimadura aplicadas na emboscada tornam-se visíveis primeiro e causam dano apenas no turno seguinte, dando ao jogador janela para agir ou purificar.',
        ],
      },
      {
        heading: '3. Ciclo Padrão de Turnos',
        bullets: [
          'Início do turno do jogador: Defesa remanescente é zerada (exceto por conservação de relíquias/Dádivas como Elmo de Hindarfjall ou Bastião Etéreo); Veneno e Queimadura na Sombra são resolvidos (Queimadura dissipa logo após o dano).',
          'Em seguida, Poderes e efeitos de início de turno disparam, Energia é restaurada e até 5 cartas são compradas (respeitando teto de 10 cartas na mão).',
          'Ao encerrar o turno: cada inimigo vivo limpa sua Defesa (exceto Fafnir enquanto durar seu Escudo de Ouro e bônus permanentes como Cila), sofre seus ticks de Veneno/Queimadura e executa sua intenção visível.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Fórmula de Dano & Modificadores', section: 'COMBAT_SYSTEM', entryId: 'combat-damage-math' },
      { label: 'Termo: Emboscada Inicial', section: 'GLOSSARY', entryId: 'gl-emboscada' },
    ],
  },
  {
    id: 'combat-damage-math',
    section: 'COMBAT_SYSTEM',
    subtitle: 'Fórmulas & Cartas',
    title: 'Cálculo de Dano, Escala de Atributos, Fraqueza e Custo X',
    summary:
      'Como o motor calcula cada acerto, interações entre Força e Fraqueza, múltiplos golpes, Custo X, Exaurir e Poderes.',
    tags: ['dano', 'escala', 'ceil', 'força', 'fraqueza', 'custo x', 'exaurir', 'poderes'],
    blocks: [
      {
        heading: 'Escala e Modificadores em Cadeia',
        bullets: [
          'Valor da carta: base + (Atributo × fator), arredondado sempre para o inteiro superior (teto). Exemplo: 4 + 1.5×Força com Força 1 = teto(5.5) = 6.',
          'Ordem ofensiva por golpe: primeiro soma-se a Força em combate (+1 por pilha) ao valor escalado; em seguida aplica-se Fraqueza do atacante (-10% por pilha, limitado a -40% com 4 pilhas). Todo ataque com dano bruto > 0 causa no mínimo 1 de dano por golpe.',
          'Ataques multi-acerto (ex.: 3×2 ou HITS em Custo X) aplicam Força e Fraqueza em cada golpe individualmente, absorvendo Defesa passo a passo antes de atingir o HP.',
        ],
      },
      {
        heading: 'Cartas Especiais: Custo X, Poderes e Exaurir',
        bullets: [
          'Cartas de Custo X: podem ser jogadas mesmo com 0 de Energia; ao jogar, consomem toda a Energia disponível no turno e multiplicam o número de acertos ou valores pela Energia gasta (X=0 resulta em 0).',
          'Poderes (POWER): permanecem ativos até o fim do combate atual em vez de irem ao descarte, ativando efeitos contínuos todo turno ou evento.',
          'Exaurir: cartas com essa propriedade (como Poção de Vida e Ilusão) vão para a pilha de Exauridas após o uso e não retornam ao embaralhamento naquele combate.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explorar Cartas no Códice', section: 'CODEX', codexTab: 'ARCHIVE' },
      { label: 'Mecânicas dos 6 Chefes', section: 'COMBAT_SYSTEM', entryId: 'combat-boss-mechanics' },
    ],
  },
  {
    id: 'combat-boss-mechanics',
    section: 'COMBAT_SYSTEM',
    subtitle: 'Desafios Únicos',
    title: 'Mecânicas Passivas dos Chefes e Interações Especiais',
    summary:
      'Particularidades reais de cada Chefe Abissal e como contornar escoltas, escudos persistentes e cartas de maldição.',
    tags: ['chefes', 'minotauro', 'orochi', 'cila', 'fafnir', 'loki', 'tifon', 'escolta'],
    blocks: [
      {
        heading: 'Resumo das Passivas dos 6 Chefes',
        table: {
          headers: ['Chefe (Mito)', 'Regra Única em Combate'],
          rows: [
            ['Minotauro (Dédalo)', 'Fúria do Labirinto: recebe +3 Força ao cruzar 75%, 50% e 25% do HP máximo.'],
            ['Yamata no Orochi (Izumo)', 'Escamas Peçonhentas: cada carta de ataque recebida aplica +1 Veneno de volta em A Sombra.'],
            ['Cila (Odisseia)', 'Escamas do Estreito: inicia com +5 Defesa permanente e ganha +5 por turno (+5 extra em turnos sem sofrer dano direto).'],
            ['Fafnir (Völsungos)', 'Couraça da Avareza: no Turno 1 ergue Defesa igual ao seu Ouro atual, mantida entre turnos até ser quebrada; não usa intenções de Defesa.'],
            ['Loki (Ragnarök)', 'Miragem de Naglfar: todo turno insere 2 cartas Ilusão (Custo 1, sem efeito, Exaure) na sua pilha de compra.'],
            ['Tífon (Tifonomaquia)', 'Tempestade do Etna: turnos ímpares aplicam Fraqueza (1); turnos pares aplicam Queimadura (3) na Sombra.'],
          ],
        },
      },
      {
        body: 'Vitória Rápida não se aplica a combates contra Chefes, mas abater chefes dos Mitos 1 e 2 restaura 100% do novo HP máximo ao incorporar a Dádiva Divina.',
      },
    ],
    relatedLinks: [
      { label: 'Inspecionar Chefes no Bestiário', section: 'CODEX', codexTab: 'BESTIARY' },
      { label: 'Mitologia por Trás dos Chefes', section: 'MYTHOLOGY', entryId: 'myth-grego' },
    ],
  },

  // ===== PROGRESSÃO & ECONOMIA =====
  {
    id: 'prog-intrajornada',
    section: 'PROGRESSION',
    subtitle: 'Curva na Partida',
    title: 'Progressão Entre Mitos, Dádivas Divinas e Curva de Cartas',
    summary:
      'Como o poder de A Sombra cresce do Mito 1 ao Mito 3 e como funcionam recompensas, Dádivas Divinas e a regra de escala em área.',
    tags: ['progressão', 'dádivas', 'cartas', 'ato 1', 'ato 2', 'ato 3', 'área'],
    blocks: [
      {
        heading: 'Escala Entre Atos',
        bullets: [
          'Os monstros evoluem bruscamente entre categorias: inimigos do Mito 1 (16–56 HP) evoluem para Mito 2 Épico (42–152 HP) e Mito 3 Apocalíptico (96–390 HP).',
          'As cartas seguem curva proporcional ao Mito em que surgem: no Mito 1, efeitos concentram-se em escala leve por custo (1, 2 ou 3 efeitos fracos); no Mito 2, efeitos médios; e no Mito 3, efeitos fortes. Efeitos em área (todos os inimigos) calibram-se um degrau abaixo de efeitos de alvo único.',
          'Curas em cartas são raras e dedicadas, possuindo Exaurir para preservar tensão entre encontros.',
        ],
      },
      {
        heading: 'Dádivas Divinas (Máx. 2 por Jornada)',
        bullets: [
          'Ao vencer os Chefes dos Mitos 1 e 2, você escolhe 1 dentre 4 Dádivas das divindades daquele Mito.',
          'Cada Dádiva adiciona +2 ao seu atributo principal, +1 aos outros 3 atributos (elevando +10 HP máx. pela Constituição + restaurando 100% da vida), veste um artefato visual na Sombra e ativa uma passiva mecânica única pelo resto da jornada.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Catálogo de Dádivas no Códice', section: 'CODEX', codexTab: 'ARCHIVE' },
      { label: 'Como Funcionam Lojas e Santuários', section: 'PROGRESSION', entryId: 'prog-economia-ouro' },
    ],
  },
  {
    id: 'prog-economia-ouro',
    section: 'PROGRESSION',
    subtitle: 'Ouro, Lojas & Santuários',
    title: 'Economia Interna: Ouro, Mercador e Santuário de Preparação',
    summary:
      'Fontes exatas de Ouro na partida, serviços do Mercador, custo-benefício das Oferendas Preparadas e escolhas do Hex 9.',
    tags: ['ouro', 'loja', 'mercador', 'reroll', 'oferenda', 'expurgar', 'temperar', 'santuário'],
    blocks: [
      {
        heading: 'Fontes e Preços em Ouro (Moeda da Partida)',
        table: {
          headers: ['Item / Serviço', 'Valor Base / Efeito'],
          rows: [
            ['Combate Básico / Elite / Chefe', '15–25 Ouro / 25–35 Ouro / 35 Ouro (+6 multi-inimigo; +8 Ato 2, +14 Ato 3).'],
            ['Cartas na Loja (4 ofertas)', '25 a 55 Ouro por carta do pool do Mito atual.'],
            ['Relíquia na Loja (1 única)', '75 Ouro (efeito nunca se repete na mesma jornada).'],
            ['Oferenda Preparada (máx. 1 ativa)', '20 a 35 Ouro (Incenso Turvo, Cinza Protetora ou Óleo de Ícaro para o próximo combate).'],
            ['Renovar Cartas (Reroll)', '15 Ouro — substitui as 4 cartas à venda (1 uso por visita).'],
            ['Expurgar Carta', '40 Ouro — remove 1 carta (indisponível se restar apenas 1 carta no baralho).'],
            ['Temperar Carta ◆+ (Ato 2+)', '60 Ouro — aprimora permanentemente 1 carta elegível na Loja.'],
          ],
        },
      },
      {
        body: 'No Hex 9 (Santuário de Preparação), você escolhe gratuitamente entre Descansar (+25% HP máx. por padrão), sacrificar 1 carta no Altar de Transmutação por 1 carta aleatória do Mito atual ou Temperar na Névoa (+) gratuitamente.',
      },
    ],
    relatedLinks: [
      { label: 'Economia Permanente (Moedas Abissais)', section: 'PROGRESSION', entryId: 'prog-moedas-abissais' },
    ],
  },
  {
    id: 'prog-moedas-abissais',
    section: 'PROGRESSION',
    subtitle: 'Permanente & Pós-Vitória',
    title: 'Moedas Abissais, Multiplicadores de Risco e Desbloqueios Pós-Vitória',
    summary:
      'Entenda quanto cada marco rende em Moedas Abissais, a paridade de 6.400 com o Altar e os modos pós-vitória (Ecos, Pactos e Mutações).',
    tags: ['moedas abissais', 'pactos', 'mutações', 'ecos', 'recompensa', '6400'],
    blocks: [
      {
        heading: 'Ganho de Moedas Abissais por Jornada e Conquistas',
        table: {
          headers: ['Marco Concluído', 'Moedas Abissais'],
          rows: [
            ['Combate Básico vencido', '+4 por vitória'],
            ['Guardião Elite abatido', '+10 por abate'],
            ['Chefe Menor (Ato 1) / Épico (Ato 2) / Apocalíptico (Ato 3)', '+20 / +35 / +60'],
            ['Evento narrativo resolvido', '+2 por evento'],
            ['Bônus de Vitória Completa (3 Mitos)', '+40 ao concluir'],
            ['Pactos de Desafio & Mutações Abissais', '+15%/pacto (até +60%) e +10%/mutação (até +20%)'],
            ['50 Conquistas (soma total)', 'Exatamente 6.400 Moedas (= 100% do Altar das Cinzas)'],
          ],
        },
      },
      {
        heading: 'Modificadores de Partida',
        bullets: [
          'Ecos de Abertura: 2 opções sorteadas pela Seed ao iniciar nova jornada, oferecendo trocas iniciais opcionais imediatas.',
          'Pactos de Desafio (Pós-Vitória): liberados após sua 1ª vitória para aumentar a dificuldade (Chefes reforçados, inimigos mais ágeis, lojas mais caras, santuário reduzido ou escolta aos 6 combates) em troca de mais Moedas Abissais.',
          'Mutações Duais (máx. 2 no início após 1ª vitória): concedem bônus fortes combinados a desvantagens contínuas. Vencer pelo menos 1 Mito carregando uma Mutação desbloqueia Eventos exclusivos de Mutação nos Atos 2 e 3.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Gastar Moedas no Altar das Cinzas', section: 'ALTAR' },
      { label: 'Ver 50 Conquistas', section: 'ACHIEVEMENTS' },
    ],
  },

  // ===== MITOLOGIA & REFERÊNCIAS =====
  {
    id: 'myth-grego',
    section: 'MYTHOLOGY',
    subtitle: 'Mitologia Grega',
    title: 'Labirinto de Dédalo, Odisseia e Tifonomaquia',
    summary:
      'Referências da mitologia grega clássica presentes nos três mitos helênicos do jogo e como foram adaptadas às mecânicas da Sombra.',
    tags: ['grega', 'dédalo', 'minotauro', 'ariadne', 'odisseia', 'cila', 'circe', 'tífon', 'olimpianos'],
    blocks: [
      {
        heading: 'O Labirinto de Dédalo & A Odisseia de Odisseu',
        bullets: [
          'Tradição Mitológica: no mito cretense, Dédalo ergueu o Labirinto para aprisionar o Minotauro, e Ariadne entregou o fio a Teseu; Talos era o autômato de bronze guardião de Creta, e Ícaro caiu ao aproximar asas de cera do sol. Na Odisseia de Homero, Odisseu enfrenta o ciclope Polifemo, a feiticeira Circe (neutralizada com a erva moly), as sereias amarrado ao mastro e o monstro de seis cabeças Cila no estreito.',
          'Adaptação no Jogo: esses episódios tornam-se eventos interativos (O Fio de Ariadne, Asas de Cera e Piche, O Filtro de Circe, O Mastro e as Sereias, O Gado Sagrado de Hélios), Dádivas de deuses (Hefesto, Ártemis, Atena, Minos, Posêidon, Zeus, Circe) e encontros de combate como Cila e sua couraça que endurece sem pressão direta.',
        ],
      },
      {
        heading: 'Tifonomaquia — A Ira de Tífon',
        bullets: [
          'Tradição Mitológica: segundo Hesíodo e Apolodoro, Tífon — filho de Tártaro e Gaia, companheiro de Equidna (mãe da Hidra e de Ortro) — ergueu-se no Monte Cássio e no Etna enfrentando Zeus, chegando a roubar os tendões do rei do Olimpo.',
          'Adaptação no Jogo: a batalha contra Tífon alterna ventos debilitantes e cinzas vulcânicas por paridade de turno, enquanto o evento Os Tendões Ocultos recria a recuperação furtiva de força antes do clímax apocalíptico.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Mitos Gregos no Códice', section: 'CODEX', codexTab: 'MYTHS' },
    ],
  },
  {
    id: 'myth-japones',
    section: 'MYTHOLOGY',
    subtitle: 'Mitologia Japonesa',
    title: 'Susanoo e Yamata no Orochi (Tradição Xintoísta)',
    summary:
      'Referências do Kojiki e Nihon Shoki envolvendo o vale de Izumo, o Rio Hi, os oito barris de saquê e os Três Tesouros Sagrados.',
    tags: ['japonesa', 'susanoo', 'orochi', 'amaterasu', 'tsukuyomi', 'omoikane', 'kusanagi', 'izumo'],
    blocks: [
      {
        heading: 'Lenda de Izumo & Os Três Tesouros Imperiais',
        bullets: [
          'Tradição Mitológica: exilado dos céus, Susanoo encontra na província de Izumo, às margens do Rio Hi, o casal que lamentava perder filhas para a serpente de oito cabeças Yamata no Orochi. Ao embriagar a fera com oito grandes cubas de saquê forte e proteger a jovem Kushinadahime transformada em pente, Susanoo abate a serpente e extrai de sua cauda a espada Kusanagi no Tsurugi — reunida depois ao espelho Yata (Amaterasu) e à joia Yasakani (associada a Omoikane no episódio da caverna celeste).',
          'Adaptação no Jogo: o evento Os Oito Barris de Saquê, o evento Espelho nas Águas de Izumo e o conjunto de Dádivas (Kusanagi de Susanoo, Crescente Lunar de Tsukuyomi, Joia Yasakani de Omoikane e Espelho Yata de Amaterasu) traduzem diretamente a lenda, acompanhados por youkai populares como Oni, Kappa e Tengu.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explorar Bestiário de Izumo', section: 'CODEX', codexTab: 'BESTIARY' },
    ],
  },
  {
    id: 'myth-nordico',
    section: 'MYTHOLOGY',
    subtitle: 'Mitologia Nórdica',
    title: 'Saga dos Völsungos (Fafnir) e Crepúsculo do Ragnarök',
    summary:
      'Referências da Edda Poética, Edda em Prosa e Saga dos Völsungos ligadas ao tesouro de Andvari, Sigurd, Loki, Fenrir e Jörmungandr.',
    tags: ['nórdica', 'sigurd', 'fafnir', 'ragnarök', 'loki', 'fenrir', 'odin', 'brynhild', 'andvari'],
    blocks: [
      {
        heading: 'Sigurd, Fafnir e o Ouro Amaldiçoado',
        bullets: [
          'Tradição Mitológica: o anão Andvari amaldiçoou seu anel e tesouro (Andvaranaut) antes de o ouro cair nas mãos de Fafnir, que se transformou em dragão guardião sobre Gnitaheiðr. Sigurd, instruído pelo traiçoeiro ferreiro Regin com a espada Gram reforjada, ocultou-se em uma trincheira para ferir o dragão e, ao provar de seu sangue, compreendeu a fala dos pássaros; em seguida atravessou o círculo de chamas para despertar a valquíria Brynhild.',
          'Adaptação no Jogo: a passiva Couraça da Avareza faz Fafnir erguer um escudo proporcional ao próprio Ouro do jogador (castigando a ganância acumulada), enquanto cartas e eventos recriam a trincheira, o anel, o ferreiro Regin e o Círculo de Chamas.',
        ],
      },
      {
        heading: 'Ragnarök e as Bestas do Crepúsculo',
        bullets: [
          'Tradição Mitológica: na profecia nórdica, o inverno de três anos sem verão (Fimbulvetr) antecede a ruptura da fita Gleipnir que prendia o lobo Fenrir, o erguimento da Serpente do Mundo Jörmungandr e a chegada do navio Naglfar comandado por Loki ao lado dos gigantes de fogo de Muspelheim, após Odin sacrificar um olho na Fonte de Mímir em busca de sabedoria.',
          'Adaptação no Jogo: Loki emprega Ilusões constantes via Miragem de Naglfar; eventos como A Fonte de Mímir e O Despertar de Jörmungandr traduzem os sacrifícios míticos em decisões entre atributos, cartas e vitalidade.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Elementos Originais da Sombra', section: 'MYTHOLOGY', entryId: 'myth-originais' },
    ],
  },
  {
    id: 'myth-originais',
    section: 'MYTHOLOGY',
    subtitle: 'Criações do Jogo',
    title: 'Universo Original de Myths of the Abyss',
    summary:
      'Separação clara dos conceitos originais criados exclusivamente para a narrativa sombria e mecânica do jogo.',
    tags: ['original', 'a sombra', 'chave ancestral', 'abismo', 'altar das cinzas', 'mutações', 'portal'],
    blocks: [
      {
        heading: 'Elementos Criados Exclusivamente para o Universo do Jogo',
        bullets: [
          'A Sombra e a Chave Ancestral: protagonista original de matéria escura silenciosa cuja única marca constante é uma chave de latão oxidado ao pescoço capaz de abrir e encerrar portais entre mitologias desconexas.',
          'Os Portais e a Travessia Tripla: a costura entre mitos gregos, nórdicos e japoneses em uma sequência de 3 portais não pertence às tradições originais — é a estrutura cosmológica própria do Abismo no jogo.',
          'Eventos Transversais e Sistemas Abissais: o Portal Sem Fechadura, o Escriba das Cinzas, a Sombra Espelhada, as Oferendas Preparadas, os Ecos de Abertura, o Altar das Cinzas, as Moedas Abissais e as Mutações Duais são criações originais pensadas para integrar gameplay e atmosfera.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Como Usar a Chave Ancestral', section: 'HOW_TO_PLAY', entryId: 'howto-combate-basico' },
    ],
  },
];

export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
  {
    id: 'gl-agilidade',
    term: 'Agilidade (AGI)',
    category: 'Atributos & Status',
    shortDefinition: 'Atributo que define a ordem de iniciativa em combate e escala cartas rápidas.',
    details:
      'No início do combate, se sua Agilidade efetiva for igual ou superior à maior Agilidade dos inimigos vivos, A Sombra age primeiro. Se for menor, o inimigo mais rápido executa uma emboscada antes do Turno 1.',
    relatedLink: { label: 'Ver Atributos', section: 'HOW_TO_PLAY', entryId: 'howto-atributos-status' },
  },
  {
    id: 'gl-altar-cinzas',
    term: 'Altar das Cinzas',
    category: 'Progressão',
    shortDefinition: 'Loja permanente entre partidas onde Moedas Abissais compram bônus nos 4 atributos.',
    details:
      'Cada atributo possui 3 níveis (custos 100, 500 e 1.000 moedas, travados respectivamente em 0, 1 e 5 vitórias), com opção de ativar/desativar bônus individuais ou reembolsar 100% gratuitamente.',
    relatedLink: { label: 'Abrir Altar das Cinzas', section: 'ALTAR' },
  },
  {
    id: 'gl-altar-transmutacao',
    term: 'Altar de Transmutação',
    category: 'Exploração',
    shortDefinition: 'Serviço gratuito do Santuário (Hex 9) que troca 1 carta do baralho por 1 garantida do Mito atual.',
    details:
      'Exige ao menos 2 cartas no baralho para nunca deixar o deck vazio e sempre busca entregar uma carta distinta da sacrificada.',
  },
  {
    id: 'gl-ato-mito',
    term: 'Ato / Mito',
    category: 'Exploração',
    shortDefinition: 'Cada um dos 3 estágios de uma jornada (Menor, Épico e Apocalíptico).',
    details:
      'Compostos por 10 hexágonos, os 3 Mitos são sorteados dentre os 6 mundos do catálogo. Entre os Atos 1 e 2 e entre os Atos 2 e 3, o jogador recebe uma Dádiva Divina.',
    relatedLink: { label: 'Ver 6 Mitos no Códice', section: 'CODEX', codexTab: 'MYTHS' },
  },
  {
    id: 'gl-baralho',
    term: 'Baralho',
    category: 'Cartas',
    shortDefinition: 'Conjunto permanente de cartas da Sombra durante a jornada atual.',
    details:
      'Inicia com 8 cartas (3 Golpe Sombrio, 3 Manto de Bruma, 1 Poção de Vida e 1 Golpe Mágico). Nunca pode ser reduzido abaixo de 1 carta.',
  },
  {
    id: 'gl-chave-ancestral',
    term: 'Chave Ancestral',
    category: 'Combate',
    shortDefinition: 'Habilidade tática de custo 0 de Energia utilizável 1 vez por Mito dentro do combate.',
    details:
      'Oferece 2 modos: Selo de Limiar (remove até 2 pilhas de debuffs, +6 Defesa, compra 2 cartas) ou Fenda do Portal (+2 Força no combate e iniciativa garantida no próximo turno). Recarrega ao derrotar o Chefe do Mito.',
    relatedLink: { label: 'Regras da Chave', section: 'HOW_TO_PLAY', entryId: 'howto-combate-basico' },
  },
  {
    id: 'gl-constituicao',
    term: 'Constituição (CON)',
    category: 'Atributos & Status',
    shortDefinition: 'Define o HP máximo (C × 10), escala cartas defensivas e protege em emboscadas iniciais.',
    details:
      'Cada +1 ponto permanente em Constituição acrescenta +10 ao HP máximo (também na Dádiva Divina e eventos). Em emboscadas de Turno 0, concede guarda reflexa igual ao valor de Constituição.',
  },
  {
    id: 'gl-custo-x',
    term: 'Custo X',
    category: 'Cartas',
    shortDefinition: 'Cartas que drenam toda a Energia restante no turno e escalam seus efeitos ou golpes pelo valor gasto.',
    details:
      'Podem ser jogadas inclusive com 0 Energia (produzindo 0 golpes/multiplicador). Existem 6 cartas de Custo X no jogo, uma por Mito.',
    relatedLink: { label: 'Regras de Custo X', section: 'COMBAT_SYSTEM', entryId: 'combat-damage-math' },
  },
  {
    id: 'gl-dadiva-divina',
    term: 'Dádiva Divina',
    category: 'Progressão',
    shortDefinition: 'Bênção concedida após derrotar os Chefes do Mito 1 e do Mito 2.',
    details:
      'Soma +2 em um atributo principal e +1 nos outros 3, restaura 100% do novo HP máximo ao entrar no próximo Mito, adiciona uma camada visual à Sombra e ativa uma passiva única.',
  },
  {
    id: 'gl-dano-direto',
    term: 'Dano Direto vs Dano Periódico (DoT)',
    category: 'Combate',
    shortDefinition: 'Dano direto passa pela Defesa antes do HP; Veneno e Queimadura ignoram Defesa.',
    details:
      'Ataques e habilidades de dano direto reduzem primeiro a Defesa acumulada da vítima. Dano periódico (Veneno e Queimadura) subtrai HP diretamente no início do turno da entidade.',
  },
  {
    id: 'gl-defesa',
    term: 'Defesa',
    category: 'Combate',
    shortDefinition: 'Escudo temporário que absorve dano direto antes do HP e expira no início do turno seguinte.',
    details:
      'Algumas passivas ou relíquias (como Bastião Etéreo e Elmo de Hindarfjall) permitem conservar parte da Defesa não consumida entre turnos. No caso do chefe Fafnir, o Escudo de Ouro inicial permanece até ser quebrado.',
  },
  {
    id: 'gl-eco-abertura',
    term: 'Eco de Abertura',
    category: 'Progressão',
    shortDefinition: 'Modificador opcional e imediato sorteado pela Seed antes de entrar no primeiro Mito.',
    details:
      'Existem 8 Ecos de Abertura no catálogo; a cada nova jornada 2 opções distintas são apresentadas como alternativa aos modificadores iniciais padrão.',
    relatedLink: { label: 'Ver Ecos no Códice', section: 'CODEX', codexTab: 'ARCHIVE' },
  },
  {
    id: 'gl-emboscada',
    term: 'Emboscada Inicial (Turno 0)',
    category: 'Combate',
    shortDefinition: 'Ação antecipada executada apenas pelo inimigo mais ágil quando sua Agilidade supera a da Sombra.',
    details:
      'Ocorre antes do primeiro turno jogável da Sombra. Debuffs aplicados na emboscada são exibidos primeiro e causam dano somente no turno seguinte.',
    relatedLink: { label: 'Sequência do Turno 0', section: 'COMBAT_SYSTEM', entryId: 'combat-turn-order' },
  },
  {
    id: 'gl-energia',
    term: 'Energia',
    category: 'Combate',
    shortDefinition: 'Recurso por turno (padrão 3/3) gasto ao jogar cartas da mão.',
    details:
      'Restaura no início de todo turno do jogador. Pode ser expandida pontualmente por cartas, relíquias, Oferenda Óleo de Ícaro ou permanentemente para 4/4 pela mutação Fenda Vazada.',
  },
  {
    id: 'gl-escolta-chefe',
    term: 'Escolta do Chefe',
    category: 'Exploração',
    shortDefinition: 'Penalidade tática quando A Sombra alcança o Chefe (Hex 10) com poucas batalhas prévias.',
    details:
      'Abaixo do mínimo exigido no Mito (5 batalhas por padrão, ou 6 com Pacto Emboscada Longa), o Chefe inicia o duelo escoltado por 1 Guardião Elite e 1 criatura Básica.',
  },
  {
    id: 'gl-exaurir',
    term: 'Exaurir',
    category: 'Cartas',
    shortDefinition: 'Remove a carta da partida atual até o fim do combate assim que é jogada.',
    details:
      'Cartas com Exaurir ficam registradas na contagem de Exauridas e não voltam para a pilha de compras nem ao embaralhamento durante aquele combate.',
  },
  {
    id: 'gl-forca',
    term: 'Força (Atributo & Status)',
    category: 'Atributos & Status',
    shortDefinition: 'Como atributo, escala cartas físicas; como status em combate, soma +1 de dano por golpe.',
    details:
      'Enquanto o atributo Força atua conforme a razão de escala descrita na carta, pilhas do status Força obtidas durante a luta somam +1 bruto em cada golpe de todo ataque.',
  },
  {
    id: 'gl-fraqueza',
    term: 'Fraqueza',
    category: 'Atributos & Status',
    shortDefinition: 'Condição persistente que reduz o dano bruto por golpe em 10% por pilha (máx. -40%).',
    details:
      'Permanece até o fim do combate salvo purificação (ex.: Selo de Limiar). Com 4 ou mais pilhas atinge a redução máxima de -40%, respeitando dano mínimo de 1 por golpe se o bruto for maior que 0.',
  },
  {
    id: 'gl-ilusao',
    term: 'Ilusão (Miragem)',
    category: 'Cartas',
    shortDefinition: 'Carta temporária de combate gerada pelo chefe Loki (Custo 1, sem efeito, Exaure).',
    details:
      'Loki adiciona 2 cópias de Ilusão por turno à pilha de compra da Sombra. Não entram no baralho permanente após a luta.',
  },
  {
    id: 'gl-intelecto',
    term: 'Intelecto (INT)',
    category: 'Atributos & Status',
    shortDefinition: 'Escala cartas arcanas, Defesa mágica e aplicação de condições como Veneno, Queimadura e Fraqueza.',
    details:
      'Também é verificado em certas escolhas especiais de eventos narrativos, como O Escriba das Cinzas e A Fonte de Mímir.',
  },
  {
    id: 'gl-moedas-abissais',
    term: 'Moedas Abissais',
    category: 'Progressão',
    shortDefinition: 'Moeda permanente obtida ao concluir jornadas e desbloquear Conquistas.',
    details:
      'Diferente do Ouro (que pertence apenas à jornada atual e zera ao encerrá-la), as Moedas Abissais nunca se perdem ao morrer e são gastas no Altar das Cinzas.',
    relatedLink: { label: 'Fórmula de Moedas', section: 'PROGRESSION', entryId: 'prog-moedas-abissais' },
  },
  {
    id: 'gl-mutacao-abissal',
    term: 'Mutação Abissal',
    category: 'Progressão',
    shortDefinition: 'Alteração dual pós-vitória que combina um bônus forte a uma penalidade contínua.',
    details:
      'Existem 3 Mutações selecionáveis no menu após a 1ª vitória (máx. 2) e 3 Mutações exclusivas de Eventos nos Atos 2–3 após concluir ao menos 1 Mito carregando uma Mutação.',
  },
  {
    id: 'gl-oferenda',
    term: 'Oferenda Preparada',
    category: 'Exploração',
    shortDefinition: 'Consumível único comprado na Loja que ativa um efeito automático no início do próximo combate.',
    details:
      'A Sombra carrega no máximo 1 Oferenda ativa por vez (comprar outra substitui a anterior). Consome-se logo ao entrar na batalha seguinte.',
  },
  {
    id: 'gl-pacto-desafio',
    term: 'Pacto de Desafio',
    category: 'Progressão',
    shortDefinition: 'Modificador opcional pós-vitória que endurece regras do Abismo em troca de +15% Moedas Abissais cada.',
    details:
      'Os 7 Pactos multiplicam recompensas permanentes até +60% sem exigir grind artificial e permitem testar builds avançadas.',
  },
  {
    id: 'gl-poder',
    term: 'Poder (Tipo de Carta)',
    category: 'Cartas',
    shortDefinition: 'Carta que aplica efeitos contínuos pelo resto do combate e não vai para o descarte.',
    details:
      'Após jogada, permanece visível na bandeja de Poderes ativos abaixo da barra de vida da Sombra até o fim da luta.',
  },
  {
    id: 'gl-queimadura',
    term: 'Queimadura',
    category: 'Atributos & Status',
    shortDefinition: 'Dano periódico instantâneo: causa X de dano direto ao HP uma vez e dissipa.',
    details:
      'Excelente para explodir dano acumulado contra chefes sem alimentar acúmulos prolongados; na Sombra, pode ser purificada antecipadamente com Selo de Limiar.',
  },
  {
    id: 'gl-reliquia',
    term: 'Relíquia',
    category: 'Progressão',
    shortDefinition: 'Artefato único por jornada que concede passiva automática em combate ou atalho de mapa.',
    details:
      'Combina 30 identidades visuais temáticas com 18 habilidades únicas — nenhuma relíquia com efeito duplicado pode surgir na mesma travessia.',
  },
  {
    id: 'gl-temperar',
    term: 'Temperar (+)',
    category: 'Cartas',
    shortDefinition: 'Aprimoramento permanente de uma carta do baralho no Santuário (Hex 9) ou Loja do Ato 2+.',
    details:
      'Eleva valores, escala ou reduz custo na versão aprimorada (+) pelo restante da jornada.',
  },
  {
    id: 'gl-veneno',
    term: 'Veneno',
    category: 'Atributos & Status',
    shortDefinition: 'Dano periódico persistente por turno até o fim do combate.',
    details:
      'Ignora Defesa tanto em inimigos quanto na Sombra. Em A Sombra, as pilhas respeitam o teto de 20% do HP máx. (mín. 3); em inimigos, não há limite.',
  },
  {
    id: 'gl-vitoria-rapida',
    term: 'Vitória Rápida',
    category: 'Combate',
    shortDefinition: 'Concluir um combate não-chefe até o Turno 3, recuperando até +8 HP.',
    details:
      'Recompensa decks ofensivos e decisivos; conta também para conquistas cumulativas e economia de vitalidade entre hexágonos.',
  },
];

export const BOSS_GUIDES: Record<string, BossGuideEntry> = {
  minotauro: {
    enemyId: 'minotauro',
    mythOriginNote:
      'Guardião cretense aprisionado no Labirinto erguido por Dédalo sob ordem do Rei Minos.',
    combatParticularities: [
      'A cada degrau de 25% do HP perdido (75%, 50%, 25%), ativa Fúria do Labirinto e ganha +3 Força permanente.',
      'Alterna ataques pesados (6 e 8 base) com Rugido (+1 Força e +4 Defesa).',
    ],
    suggestedStrategies: [
      'Acumule Defesa ou Fraqueza antes de empurrá-lo abaixo de 50% de HP se não puder finalizar em 1–2 turnos.',
      'Conclua ao menos 5 batalhas no mapa para enfrentá-lo sozinho, sem o Protótipo de Talos e Tributo Perdido na escolta.',
    ],
  },
  yamata_no_orochi: {
    enemyId: 'yamata_no_orochi',
    mythOriginNote:
      'Serpente ancestral de oito cabeças e oito caudas do vale de Izumo enfrentada pelo deus Susanoo.',
    combatParticularities: [
      'Escamas Peçonhentas aplica +1 Veneno na Sombra a cada carta de Ataque desferida contra ela.',
      'Seus turnos misturam ataque duplo (3×2), aplicação direta de Veneno (2) e golpe de cauda (10).',
    ],
    suggestedStrategies: [
      'Prefira poucos ataques concentrados de alto dano em vez de vários golpes pequenos de custo baixo.',
      'Use Selo de Limiar da Chave Ancestral ou dano direto/Queimadura (como Chama da Forja) para reduzir o acúmulo de Veneno.',
    ],
  },
  cila: {
    enemyId: 'cila',
    mythOriginNote:
      'Monstro marinho de múltiplas cabeças que espreitava o estreito temido por Odisseu.',
    combatParticularities: [
      'Inicia com +5 Defesa permanente e ganha +5 adicionais ao fim de cada turno — dobrando para +10 se não sofrer dano direto ao HP ou Defesa naquele turno.',
      'Alterna mordidas múltiplas (4×3) com Veneno e Fraqueza.',
    ],
    suggestedStrategies: [
      'Evite turnos passivos inteiros sem causar nenhum dano direto; até um golpe leve reduz à metade o crescimento da carapaça.',
      'Cartas ou passivas de Força alta e ataques multi-acerto atravessam a Defesa recorrente antes que ela se torne intransponível.',
    ],
  },
  fafnir: {
    enemyId: 'fafnir',
    mythOriginNote:
      'Antigo anão metamorfoseado em dragão pela cobiça ao tesouro e ao anel amaldiçoado de Andvari.',
    combatParticularities: [
      'Couraça da Avareza converte 100% do seu Ouro atual em Escudo no Turno 1 e conserva o restante entre turnos até ser quebrado.',
      'Nunca usa intenções de Defesa comum — alternando buffs de Força (+4), ataques pesados e Veneno.',
    ],
    suggestedStrategies: [
      'Planeje visitar a Loja antes do Hex 10 para gastar Ouro em cartas, Relíquias ou Temperar, entrando no combate mais forte e com um escudo menor para quebrar.',
      'Alternativamente, se buscar a conquista secreta de Fafnir, guarde >= 100 Ouro e use dano explosivo ou Custo X para romper a couraça.',
    ],
  },
  loki: {
    enemyId: 'loki',
    mythOriginNote:
      'Timoneiro ardiloso da nau Naglfar que conduz os adversários dos deuses ao Ragnarök.',
    combatParticularities: [
      'Miragem de Naglfar adiciona 2 cartas Ilusão (Custo 1, sem efeito, Exaure) em sua pilha de compra todo início de turno.',
      'Possui repertório variado com Veneno (7), Queimadura (7), Fraqueza (1), golpes duplos (11×2) e escudo com Força.',
    ],
    suggestedStrategies: [
      'Fontes de compra adicional (Olhos da Névoa, Runas do Andarilho, Selo de Limiar) e Energia extra evitam que suas mãos fiquem travadas por Ilusões.',
      'Priorize encerrar a luta de forma consistente antes que o baralho sature ou que os debuffs múltiplos acumulem.',
    ],
  },
  tifon: {
    enemyId: 'tifon',
    mythOriginNote:
      'Colosso das tempestades subterrâneas do Monte Etna e pai dos monstros ao lado de Equidna.',
    combatParticularities: [
      'Tempestade do Etna impõe ritmo fixo: turnos ímpares aplicam Fraqueza (1) e turnos pares aplicam Queimadura (3).',
      'Combina 390 de HP, golpes triplos (8×3), +9 Força e miasmas altos.',
    ],
    suggestedStrategies: [
      'Explore seus turnos pares para ataques pesados antes de renovar Fraqueza, ou guarde Selo de Limiar para limpar debuffs em sequência.',
      'Sustentação de Defesa recorrente e passivas de cura ou retenção fazem enorme diferença contra os golpes triplos escalados.',
    ],
  },
};

export const ABYSSAL_DICTIONARY_CATALOG: DictionaryCatalog = {
  articles: DICTIONARY_ARTICLES,
  glossary: GLOSSARY_ENTRIES,
  bossGuides: BOSS_GUIDES,
};

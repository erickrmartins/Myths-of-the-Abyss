# Direção Artística e UI — Estética Baseada em *LIMBO*

> **SSOT (Fonte Única de Verdade):** Este documento é a referência oficial da estética do projeto (baseada na direção visual de ***LIMBO*** da *Playdead*), da arquitetura de luz/nevoeiro, da escala cromática (`92% Monocromático + 8% Sinalizadores Cirúrgicos`), do design de **A Sombra**, inimigos, camadas modulares e interface minimalista.

## 1. Objetivo do Documento
Consolidar os fundamentos artísticos derivados de ***LIMBO*** (*Arnt Jensen* & *Morten Bramsen*), corrigindo desvios anteriores de fantasia medieval/RPG genérica, para assegurar coesão absoluta entre protagonista, adversários, cenários, eventos, cartas e interface.

---

## 2. Estudo de Design: *LIMBO* vs. RPGs de Fantasia Tradicionais

O erro anterior foi misturar a silhueta sombria de **A Sombra** com fundos marrom-dourados de masmorra, pergaminhos de taverna e monstros com *lineart* de card-game. A identidade deste jogo exige respeitar o que torna ***LIMBO*** visualmente inconfundível frente a RPGs clássicos (*Slay the Spire*, *Darkest Dungeon*, RPGs medievais):

| Aspecto | RPG de Fantasia Tradicional | Direção do Projeto (Baseada em ***LIMBO***) |
|---|---|---|
| **Filosofia** | **Adição:** tijolos, tochas laranjas, pergaminhos, armaduras, molduras douradas, *lineart* escura. | **Subtração:** remoção de ruído de textura e cores de taverna; o quadro comunica por **silhueta, luz, névoa e espaço negativo**. |
| **Hierarquia de Valor** | Fundos médios/escuros texturizados com personagens detalhados na frente. | **Inversão de Contraste:** Atores e terreno imediato em **preto/carvão profundo (`0–8%` valor)** recortados contra **névoa cinza luminosa (`40–78%` valor)** atrás. |
| **Profundidade (2D)** | Sala única em perspectiva cônica ou corredor 3D frontal. | **Diorama horizontal 2D em 4–5 planos** com compressão atmosférica de contraste e **desfoque ótico progressivo (*depth-of-field blur*)**. |
| **Bordas e Contornos** | Contornos pretos uniformes (*ink outlines* estilo HQ/mobile). | **Zero lineart:** formas esculpidas apenas por contraste de silhueta contra a névoa e fina luz de recorte (*rim light*). |
| **Pós-Processamento** | Renderização limpa e digitalmente estéril. | **Cinema Noir 35mm:** granulação orgânica sutil (*film grain*), vinheta ótica pesada, *bloom* suave nos feixes de luz e poeira suspensa. |
| **Interface (UI)** | Fitas vermelhas, botões chanfrados dourados, pergaminhos bege, ícones *cartoon glossy*. | **UI Austera de Obsidiana & Névoa:** placas foscas escuras sem ornamentos medievais, filetes de `1px` em cinza-bruma, glifos gravados a giz/carvão. |

### Cinco Pilares Visuais Obrigatórios
1. **Silhueta Inconfundível:** Protagonista e criaturas reconhecíveis instantaneamente apenas pelo recorte preto contra o nevoeiro.
2. **Hierarquia Inversa (Preto sobre Névoa Cinza):** Nunca colocar uma criatura negra na frente de uma parede também escura e cheia de ruído; abrir sempre bolsões de névoa cinza luminosa atrás da área de combate.
3. **Diorama Multi-Plano com Blur de Lente:** Primeiro plano extremo desfocado moldurando a câmera; plano jogável 100% nítido e horizontal; planos distantes apagados pela névoa.
4. **Anomalia Física Única (A Chave):** Em um mundo quase inteiramente monocromático, a **Chave de latão apagado** no pescoço da Sombra carrega um brilho metálico contido real — reforçando que é *"seu único traço real"*.
5. **Sinalização Tática Cirúrgica (`<= 8%`):** Pequenos pontos focais dessaturados comunicam HP, intenção hostil, energia e bloqueio para a leitura rápida do *deckbuilder* sem romper o silêncio monocromático.

---

## 3. Paleta de Cores (`92% Monocromático + 8% Sinalizadores Cirúrgicos`)

### Escala Base Monocromática (92% da tela)
| Papel | Nome | Hex | Uso Principal |
|---|---|---|---|
| **Base 01** | Breu Absoluto | `#050608` | Primeiro plano extremo (lente), solo jogável e núcleo denso da Sombra/inimigos |
| **Base 02** | Carvão | `#0E1013` | Superfícies de painéis, cartas e estruturas sombreadas |
| **Base 03** | Ardósia Escura | `#1D2125` | Planos médios de arquitetura, variações sutis de matéria e molduras foscas |
| **Base 04** | Névoa Média | `#4E5458` | Silhuetas distantes em *parallax*, névoa intermediária e textos secundários |
| **Base 05** | Bruma Alta | `#898F92` | Camada luminosa atrás das silhuetas de combate, feixes de luz e glifos gravados |
| **Base 06** | Luz Pálida | `#CFD4D6` | Olho pálido da Sombra, pontos de luz estourada (*bloom*) e tipografia primária |

### Sinalizadores Funcionais & Anomalias (<= 8% da tela — Uso Restrito)
| Categoria | Nome | Hex | Restrição de Uso |
|---|---|---|---|
| **Objeto Real** | Latão Oxidado | `#9E7D4A` | **Reservado** à Chave física da Sombra, brilhos sutis de Relíquias e seleções pontuais |
| **Perigo** | Carmesim Cinza | `#A34942` | Barra de HP, ponto ocular hostil minúsculo e intenção numérica de ataque |
| **Arcano / Defesa** | Gelo Nevoento | `#769194` | Energia, escudo de Bloqueio, intenção defensiva e bruma arcana fria |
| **Vida / Veneno** | Líquen Pálido | `#8B9470` | Cura, Constituição e marcadores discretos de Veneno |
| **Corrupção** | Ameixa Cinzenta | `#7A5366` | Elites, Debuffs (`Fraqueza`) e fissuras sobrenaturais |

---

## 4. Palco em *Side View*: 4–5 Planos Horizontais de *LIMBO*
Todo cenário de fundo (`1280 × 720 px`, `16:9`) **rejeita perspectiva cônica frontal 3D de corredor** e adota projeção **2D lateral horizontal contínua (*side-scrolling diorama*)**:
1. **Plano 0 — Pós-Processamento Global (Tela Inteira):** Grão fílmico 35mm contínuo, vinheta ótica escura nos cantos e micropartículas lentas de poeira/cinza.
2. **Plano 1 — Moldura de Lente (Primeiro Plano):** Silhuetas em `#050608` (pilares quebrados, ramos, correntes ou rochas) próximas às bordas com **desfoque pesado (`blur 4–8px`)**.
3. **Plano 2 — Palco Jogável (Nítido, `0px blur`):** Terreno horizontal baixo e escuro em `#050608`–`#0E1013` onde **A Sombra** (esquerda → direita) enfrenta inimigos (direita → esquerda). **Regra crítica:** imediatamente atrás dos corpos está a faixa de nevoeiro claro/médio (`#4E5458`–`#898F92`) para garantir silhueta limpa.
4. **Plano 3 — Estruturas Médias:** Monumentos, arcos, cascos ou troncos desfocados suavemente (`blur 1.5–3px`) sem detalhes de tijolos ou metal brilhante.
5. **Plano 4 — Abismo Nevoento e Raios de Luz:** Céu/abismo estourado em cinza pálido (`#898F92`–`#CFD4D6`) atravessado por feixes diagonais de luz volumétrica (*god rays*).

### Direção Ambiental dos 3 Mitos no Padrão *LIMBO* ([Sistema de Mitos](myths-system.md))
- **Mito I — O Labirinto de Dédalo (Grego / Menor):** Silhuetas monumentais de arcos ciclópicos e engrenagens colossais imóveis suspensas em névoa cinza fria; zero tijolo laranja, zero tochas de taverna — apenas feixes oblíquos pálidos cortando poeira de calcário.
- **Mito II — A Odisseia de Odisseu (Grego / Épico):** Mar noturno de espelho negro, arrecifes basálticos recortados nas bordas em *blur*, mastros naufragados submersos na névoa e disco lunar estourado em névoa cinza pálida com tênue reflexo `#769194`.
- **Mito III — Ragnarök (Nórdico / Apocalíptico):** Raízes colossais partidas em silhueta, chuva espessa de cinzas do *Fimbulvetr*, mar morto estacionado e fenda pálida vertical no céu sem sol com pontos quase imperceptíveis de brasa apagada `#A34942`.

---

## 5. Padrão Técnico de Sprites e Camadas

### Especificação Obrigatória
| Propriedade | Especificação Definida |
|---|---|
| **Resolução padrão (Protagonista/Inimigos)** | **`384 × 384` px** (Bosses: `512 × 512` px exibidos a `1.333×` no palco) |
| **Formato e Fundo** | `PNG` 100% transparente (ou silhuetas `SVG` vetorizadas sem ruído em fallback), sem chão nem sombra projetada |
| **Âncora e Escala** | Base alinhada ~10% acima da borda inferior com >= 10% margem lateral; Sombra `~58–64%` da altura, Básicos `64–72%`, Elites `76–82%`, Bosses `80–85%` |
| **Renderização Obrigatória** | **Zero contorno de nanquim/HQ (*lineless*)**, massa corporal predominantemente em preto/carvão (`#06080A`–`#1D2125`) que absorve luz, com apenas recorte sutil de névoa topo-esquerda a 45° |
| **Perspectiva** | *Side view* horizontal estrito (protagonista à **direita**; inimigos à **esquerda**, proibida pose 3/4 heróica de vitrine) |

### Arquitetura do Protagonista (**A Sombra**) no MVP
- **Núcleo Fixo (`shadow.png`, `384 × 384` px):** Sprite `v2` aprovado baseado na *concept sheet* — corpo esguio e assimétrico em matéria escura quase sólida, cabeça desproporcional lisa, **1 ponto ocular pálido (`#CFD4D6`)** e a **Chave de latão (`#9E7D4A`)** no peito.
- **Camada Animada das Sombras (`BACK` — `shadow_wisps_01..04.png`):** 4 frames cíclicos das volutes da cabeça e farrapos das costas/panturrilhas em `#050608`–`#1D2125`, com recorte limpo sem halos brancos atrás do núcleo.
- **Elementos Divinos Modulares (`BACK` / `FRONT`):** Arquivos separados `PNG` em silhueta obscura/etérea monocromática com micro-assinatura do mito (ex.: contorno lunar `#CFD4D6`, faísca fria `#769194`, brasa contida `#9E7D4A`), nunca obstruindo a Chave no peito.

---

## 6. Direção de Inimigos e Chefes no Padrão *LIMBO*
Ver elenco detalhado em [Bestiário](bestiary.md). Regras obrigatórias de contraste com a Sombra:
- **Forma acima de detalhe:** Em vez de anatomia de guerreiro realista, músculos expostos ou placas brilhantes de RPG, usar **silhuetas perturbadoras, alongadas, curvadas ou monolíticas** que lembrem a estranheza silenciosa das criaturas de *LIMBO*.
- **Economia visual absoluta:** Corpo 85–90% em massa negra/carvão (`#06080A`–`#25292E`), sem costuras de HQ, sem luz especular plástica.
- **Leitura imediata:** Apenas **1 elemento focal** por criatura denuncia perigo na névoa — ex.: fenda ocular minúscula em `#A34942`, elos quebrados ou chifres em cinza-osso apagado `#898F92`.

---

## 7. Direção de Cartas, Eventos e Interface Minimalista (UI/UX — Padrão das 3 Referências)

As referências visuais aprovadas de UI, Orbe, Pilha de Baralho e Carta unificam o ***LIMBO* claroscuro** com a **matéria sombria da própria protagonista**:
- **Monocromia Puro-Sangue na UI Base (`0%` cor saturada nos recipientes):** Painéis, molduras, cartas e ícones base utilizam escala acromática de breu (`#050608`), carvão (`#0E1013`), pedra gasta a pincel seco (`#6A6E72`–`#AEB2B4`) e luz leitosa (`#E4E6E6`), sem madeira, couro ou dourado de taverna.
- **Dois Motivos Unificadores Obrigatórios:**
  1. **Volutes de Sombra Vivas:** Pilhas de compra/descarte, orbe de energia e anéis de custo/contagem são abraçados por farrapos e tentáculos negros curvos idênticos aos de **A Sombra**.
  2. **Selo Losango de 4 Pontas (`◆`):** Ápice em losango facetado côncavo de pedra cinza marcando o topo/base do globo de energia, vértices e ponte divisória das cartas e emblema central do verso do baralho.
- **HUD Superior e Botões:** Barra translúcida escura (`rgba(8, 10, 12, 0.88)`) com borda fina em cinza-bruma e glifos monocromáticos esculpidos em pedra/carvão sem contorno de HQ.
- **Globo de Energia e Pilhas (`CombatScreen`):** Orbe central de névoa branca-cinzenta ascendente envolto em aro de pedra e labaredas negras, com o numeral exibido dentro do **encaixe circular negro na base (6h)**. Abaixo dele, pilha inclinada de 4 cartas em carvão com estrela-losango e contador circular espinhoso.
- **Cartas (`CardView`):** Estrutura limpa de **2 zonas** inspirada na carta básica aprovada: área pictórica ampla no topo (~65% em arco orgânico) com arte *full-bleed* em alto contraste de silhueta preta sobre clarão branco-névoa, ponte curva com `◆` central e câmara inferior em breu sólido para nome + descrição direta em serifa pálida (`#DCE0E1`), anel circular de custo espinhoso no topo-esquerdo e diferenciação sutil de tipo via borda/ornamento.
- **Mapa, Preparação, Loja e Eventos:** Monólito escuro em ardósia e névoa com traços de giz pálido (`MapScreen`), silhueta imóvel de **A Sombra** sob feixe vertical de luz (`PreparationScreen`), laje negra na penumbra (`ShopScreen`) e ilustrações quadradas em alto contraste *chiaroscuro* (`EventScreen`).

---

## 8. Relacionamento com Outros Sistemas
- Arquitetura visual e overlays globais: [Stack Tecnológica](technology-stack.md) e [Estrutura de Pastas](folder-structure.md).
- Mitos e bestiário alinhado ao estilo *LIMBO*: [Sistema de Mitos](myths-system.md) e [Bestiário](bestiary.md).
- Progressão modular: [Progressão de Personagem](character-progression.md) e [Sistema de Combate](combat-system.md).

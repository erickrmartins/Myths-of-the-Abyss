# Catálogo de Mitos Candidatos (Pesquisa)

> **Status:** 🟢 **Parcialmente aprovado** (ver §0). Nada deste documento está implementado. Os mitos já confirmados (*Labirinto de Dédalo*, *Odisseia de Odisseu*, *Ragnarök*) continuam documentados em [myths-system.md](myths-system.md) e [bestiary.md](bestiary.md) e **não** são repetidos aqui.

## 0. Decisões do Usuário (2026-12-23)
| Categoria | Mito | Status |
|---|---|---|
| Menor | **Susanoo e Yamata no Orochi** | ✅ **Implementado (`myth_orochi`)** |
| Épico | **Sigurd e o Dragão Fafnir** | ✅ **Implementado (`myth_volsung`)** |
| Apocalíptico | **Tifonomaquia — A Ira de Tífon** | ✅ **Implementado (`myth_typhon`)** |
| Épico | Duat, Gilgamesh, Jornada ao Oeste, Hércules, Argonautas | ❌ Não selecionados |
| Menor | Beowulf, Perseu | ❌ Não selecionados |
| Apocalíptico | Enuma Elish, Quinto Sol | ❌ Não selecionados |

> [!IMPORTANT]
> **Restrição de conteúdo (decidida):** por enquanto, **nenhum mito com ligação bíblica** (ex.: Beowulf usa a "prole de Caim"; Gilgamesh tem o Dilúvio de Utnapishtim, paralelo ao de Noé). Novos candidatos devem evitar essas conexões.

> [!NOTE]
> Com Tifonomaquia, o jogo passa a ter 3 mitos gregos (Dédalo, Odisseia, Tifonomaquia). A decisão foi do usuário; recomenda-se diferenciar Tífon visualmente (vulcão/tempestade) do Labirinto (calcário/bronze) e da Odisseia (mar noturno).

## 1. Objetivo do Documento
Pesquisar e documentar **3 novos mitos candidatos para cada categoria** (Menor, Épico e Apocalíptico), restritos a mitos **conhecidos mundialmente**, e recomendar **1 por categoria** para ser o próximo a entrar no jogo.

## 2. Critérios de Seleção e Avaliação
Cada candidato foi avaliado com as regras já decididas do projeto ([myths-system.md](myths-system.md), [map-and-exploration.md](map-and-exploration.md), [art-and-ui-direction.md](art-and-ui-direction.md)):

| Critério | O que significa |
|---|---|
| **Reconhecimento** | O jogador reconhece o mito pelo nome, chefe ou silhueta, sem precisar de explicação. |
| **Encaixe na categoria** | Menor = ameaça delimitada e local; Épico = jornada com várias provações; Apocalíptico = fim/refundação do mundo. |
| **Elenco natural** | A fonte já fornece ≥ 5 criaturas básicas, 1 Elite, 1 Evento e 1 Chefe sem precisar inventar monstros. |
| **Leitura LIMBO** | Funciona como silhueta escura contra névoa clara; formas reconhecíveis em preto. |
| **4 Divindades** | (Menor/Épico) A tradição oferece 4 figuras que mapeiam com clareza para Força, Agilidade, Intelecto e Constituição. |
| **Diversidade cultural** | Evita repetir a mesma tradição dentro de uma categoria e no conjunto de 3 mitos de uma partida. |

Escala de notas: 1 (fraco) a 5 (excelente).

> [!NOTE]
> O mapa é **procedural** (StS-like, 3 lanes × 10 andares). Por isso, cada mito define **pools** (inimigos, nomes de locais, evento, elite, chefe) em vez de uma sequência fixa. A "sequência de referência" serve apenas como exemplo de um caminho válido (andar 1 `COMBAT`, andar 9 `PREPARATION`, andar 10 `BOSS`, ≤ 1 `EVENT`, ≥ 5 batalhas).

---

## 3. Categoria I — Mitos Menores

### 3.1 Beowulf e a Prole de Caim *(Anglo-Saxão)*
- **Fonte cultural:** Poema épico em inglês antigo *Beowulf* (manuscrito Nowell Codex, c. 1000 d.C.).
- **Sinopse:** O salão de hidromel **Heorot**, do rei dinamarquês Hrothgar, é atacado durante doze anos pelo monstro **Grendel**. Beowulf arranca o braço de Grendel; em vingança, a **Mãe de Grendel** invade o salão, leva o conselheiro Æschere e retorna ao seu covil sob um **lago assombrado (o *mere*)**, onde a água arde à noite e serpentes marinhas nadam. Beowulf mergulha, a espada herdada *Hrunting* falha, e ele a vence com uma **espada antiga forjada por gigantes**, cuja lâmina derrete no sangue da criatura.
- **Por que é Menor:** Ameaça estritamente local (um salão, um pântano, um lago). Confinada e pessoal — ideal para introduzir o jogador.
- **Identidade visual:** Salão de madeira escura queimada, vigas com chifres de cervo, charcos com raízes congeladas, um lago negro que emite brilho frio por baixo. Silhuetas de chifres, garras e troncos retorcidos.
- **Paleta:** Madeira úmida `#49372F`, charco `#252D32`, névoa `#777A70`, brasa do salão `#C18A4B`, fogo frio do lago `#789A9B`.
- **Pool de locais:** *Portões de Heorot*, *Salão do Hidromel Silencioso*, *Trilha de Sangue no Pântano*, *Charneca dos Pântanos*, *Penhascos de Æschere*, *Margem do Lago Ardente*, *Raízes Congeladas*, *Câmara Submersa*.
- **Inimigos básicos (pool):** Guerreiro Danês Possuído, Lobo da Charneca, Serpente do Lago (*nicor*), Espírito do Pântano, Corvo do Campo de Batalha, Afogado do Mere.
- **Elite:** **Grendel** — braço único (após a mutilação), força bruta. *Relíquia visual:* **Braço de Grendel** (troféu pendurado no salão).
- **Evento:** **A Espada de Hrunting** — uma espada herdada é oferecida; aceitar dá poder agora, mas "falha" no momento crucial (risco/recompensa).
- **Chefe:** **A Mãe de Grendel** (*brimwylf*, "loba do mar"), em seu salão seco no fundo do lago.
  - *Proposta de mecânica:* invulnerável até que o jogador "encontre a espada dos gigantes" (ex.: após X turnos ou ao jogar N cartas de ataque), reforçando o mito da espada que falha.
- **Loja:** *Mercador de Hidromel* — oferendas de ouro do tesouro de Hrothgar.
- **Preparação:** *Fogueira dos Geatas* (cura 25% **ou** descarte + gacha).
- **Divindades / Elementos Divinos (4):**
  | Figura | Atributo | Item visual |
  |---|---|---|
  | **Beowulf** (força de 30 homens) | Força | *Cabo da Espada dos Gigantes* |
  | **Wiglaf** (o fiel escudeiro, rápido) | Agilidade | *Elmo de Javali de Wiglaf* |
  | **Hrothgar** (o rei sábio) | Intelecto | *Torque Dourado de Hrothgar* |
  | **Wealhtheow** (a rainha que sustenta o salão) | Constituição | *Taça de Hidromel de Wealhtheow* |
  > Observação: Beowulf é poema heroico, não panteão; as "divindades" são figuras míticas — permitido pela regra "divindades ou figuras míticas centrais".
- **Pontos fortes:** Estrutura perfeita (Grendel → Elite, Mãe → Chefe); horror atmosférico nativo; tradição ainda não usada.
- **Riscos:** Grendel e a Mãe são reconhecidos, mas o elenco básico precisa de criaturas folclóricas de apoio (*nicors*, afogados) pouco descritas no poema.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 4 | 5 | 3 | 5 | 4 | 5 | **26/30** |

---

### 3.2 Perseu e a Górgona *(Grego)*
- **Fonte cultural:** Mitologia grega (Hesíodo, *Teogonia*; Apolodoro, *Biblioteca* II; Ovídio, *Metamorfoses* IV).
- **Sinopse:** Perseu é enviado para trazer a cabeça de **Medusa**. Visita as **Greias** (três irmãs que compartilham um único olho e um único dente), obtém as sandálias aladas, o elmo da invisibilidade de Hades e o escudo espelhado de Atena, e decapita Medusa olhando apenas seu reflexo. Do pescoço dela nascem Pégaso e Crisaor; as irmãs imortais **Esteno e Euríale** o perseguem.
- **Por que é Menor:** Missão única, covil delimitado, ameaça pessoal.
- **Identidade visual:** Ilha rochosa coberta de **estátuas de vítimas petrificadas** em poses de pânico (silhuetas LIMBO excepcionais), serpentes como cabelos, espelhos de bronze.
- **Paleta:** Pedra `#41494A`, osso `#A69C83`, bronze `#874D36`, brilho petrificante `#A4A878`.
- **Pool de locais:** *Caverna das Greias*, *Bosque das Estátuas*, *Costa de Sérifo*, *Templo Profanado*, *Galeria de Reflexos*, *Ninho das Serpentes*.
- **Inimigos básicos:** Guerreiro Petrificado Desperto, Serpente da Górgona, Greia (sentinela cega), Harpia, Cão de Pedra, Escravo de Polidectes.
- **Elite:** **Esteno e Euríale** (as irmãs imortais) — ou **Crisaor**. *Relíquia visual:* *Olho das Greias*.
- **Evento:** **O Olho Compartilhado** — roubar o olho das Greias para obter informação (revelar o mapa) a um custo.
- **Chefe:** **Medusa**. *Proposta:* "olhar" que petrifica (bloqueia) cartas na mão; refletir o olhar inverte o efeito.
- **Divindades:** Atena (Intelecto — *Égide Espelhada*), Hermes (Agilidade — *Sandálias Aladas*), Hades (Constituição — *Elmo da Invisibilidade*), Zeus (Força — *Chuva de Ouro de Dânae*).
- **Pontos fortes:** Altíssimo reconhecimento; estátuas petrificadas são perfeitas para o estilo LIMBO; mecânica de chefe óbvia.
- **Riscos:** **Terceira tradição grega** (Dédalo e Odisseia já são gregos) — reduz drasticamente a diversidade de partidas; Atena e Zeus repetem divindades já usadas.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 5 | 5 | 4 | 5 | 3 | 1 | **23/30** |

---

### 3.3 Susanoo e Yamata no Orochi *(Japonês — Xintoísmo)*
- **Fonte cultural:** *Kojiki* (712 d.C.) e *Nihon Shoki* (720 d.C.).
- **Sinopse:** Expulso dos céus, o deus da tempestade **Susanoo** encontra um casal de idosos que já perdeu sete filhas para **Yamata no Orochi**, serpente de **oito cabeças e oito caudas** que se estende por oito vales e oito colinas. Ele transforma a última filha, Kushinadahime, em um pente, prepara **oito barris de saquê** atrás de uma cerca com oito portões, embriaga o monstro e o desmembra. Na cauda, encontra a espada **Kusanagi**.
- **Por que é Menor:** Uma aldeia, um vale, uma criatura — embora a criatura seja colossal.
- **Identidade visual:** Vales em névoa, toriis apodrecidos, cercas de madeira com oito portões, barris de saquê, a silhueta de oito pescoços serpenteando entre colinas.
- **Paleta:** Névoa `#777A70`, madeira `#49372F`, laca envelhecida `#874D36`, olhos de Orochi `#B84F43`.
- **Pool de locais:** *Rio Hi*, *Casa dos Anciãos*, *Vale das Oito Colinas*, *Cerca dos Oito Portões*, *Santuário Esquecido*, *Bosque de Cedros Negros*.
- **Inimigos básicos:** Serpente Jovem de Orochi, Oni da Névoa, Kappa do Rio Hi, Tengu Corvo, Espírito da Filha Devorada (*yūrei*), Raposa Kitsune Sombria.
- **Elite:** **A Cabeça Desgarrada de Orochi**. *Relíquia visual:* *Pente de Kushinadahime*.
- **Evento:** **Os Oito Barris** — oferecer recursos para "embriagar" o chefe (enfraquecê-lo no início do combate).
- **Chefe:** **Yamata no Orochi**. *Proposta:* 8 cabeças como "partes" com HP próprio; cada cabeça destruída remove uma ação.
- **Divindades:** Susanoo (Força — *Kusanagi*), Amaterasu (Constituição — *Espelho Yata*), Tsukuyomi (Agilidade — *Crescente Lunar*), Omoikane (Intelecto — *Joia Yasakani*).
- **Pontos fortes:** Mitologia muito difundida globalmente (anime/games); visual forte; tesouros imperiais mapeiam bem para itens.
- **Riscos:** Orochi tem escala de Épico; difícil caber como chefe da primeira fase sem parecer subdimensionado; muito explorado em jogos.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 4 | 3 | 4 | 4 | 5 | 5 | **25/30** |

---

## 4. Categoria II — Mitos Épicos

### 4.1 A Jornada Noturna de Rá pelo Duat *(Egípcio)*
- **Fonte cultural:** *Amduat* ("Aquilo que está no Mundo Inferior") e *Livro dos Portões* (Novo Império, tumbas do Vale dos Reis).
- **Sinopse:** Todo pôr do sol, Rá embarca na **barca solar** e atravessa as **doze horas da noite** no Duat — rios subterrâneos, portões guardados, lagos de fogo. Na **sexta hora** (meia-noite), sua alma se une ao corpo de Osíris e renasce. Durante toda a jornada, a serpente do caos **Apep (Apófis)** tenta beber o rio e engolir a barca para impedir o amanhecer; deuses como Set e guardiões armados de arpões a repelem.
- **Por que é Épico:** É literalmente uma **jornada** com várias provações em sequência, ameaças variadas e um inimigo cósmico — mas o mundo não acaba (o sol nasce).
- **Identidade visual:** Escuridão absoluta cortada por uma única fonte de luz (a barca solar) — o casamento mais natural possível com LIMBO: **luz seletiva** no meio do preto. Portões monumentais, colunas com hieróglifos meio apagados, rio negro, serpentes colossais em silhueta.
- **Paleta:** Abismo `#15191C`, ardósia `#252D32`, arenito queimado `#49372F`, ouro solar `#C18A4B` (raro, só na barca/luz), fogo dos lagos `#B84F43`.
- **Pool de locais (inspirados nas horas):** *Portão do Ocidente*, *Águas de Wernes*, *Areias de Sokar*, *Lago de Fogo*, *Portão das Serpentes*, *Câmara de Osíris*, *Caverna de Mehen*, *Margem dos Afogados*, *Horizonte Oriental*.
- **Inimigos básicos:** Guardião do Portão (com cabeça de chacal), Escorpião de Serket, Alma Condenada (*mut*), Crocodilo do Rio Subterrâneo, Babuíno Sentinela, Serpente Cuspidora de Fogo.
- **Elite:** **Ammit, a Devoradora** (crocodilo-leão-hipopótamo que devora corações impuros). *Relíquia visual:* *Pena de Maat*.
- **Evento:** **A Pesagem do Coração** — o coração é pesado contra a pena de Maat: recompensa ou punição conforme o estado do baralho/HP.
- **Chefe:** **Apep (Apófis)**. *Proposta:* drena energia ("bebe o rio") a cada turno; a barca/luz diminui — tensão visual de escuridão crescente.
- **Loja:** *Mercador do Barco dos Mortos* — moedas para Caronte egípcio (o barqueiro *Mahaf*).
- **Preparação:** *Sexta Hora — A União com Osíris* (cura 25% **ou** descarte + gacha).
- **Divindades / Elementos Divinos (4):**
  | Divindade | Atributo | Item visual |
  |---|---|---|
  | **Set** (o único forte o bastante para conter Apep) | Força | *Lança de Set* |
  | **Hórus** (o falcão) | Agilidade | *Olho de Hórus (Wedjat)* |
  | **Thoth** (escriba, sabedoria) | Intelecto | *Pena de Íbis de Thoth* |
  | **Osíris** (morte e renascimento) | Constituição | *Cajado e Mangual de Osíris* |
- **Pontos fortes:** Reconhecimento mundial altíssimo; estrutura de "horas" mapeia para andares; **o melhor encaixe visual com LIMBO** entre todos os candidatos; tradição inédita no jogo.
- **Riscos:** Apep, como serpente gigante, se aproxima visualmente de Jörmungandr (Ragnarök) — diferenciar por forma (anéis em espiral, cabeça de cobra-real) e contexto (rio, não oceano).

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 5 | 5 | 5 | 5 | 5 | 5 | **30/30** |

---

### 4.2 A Epopeia de Gilgamesh *(Mesopotâmico)*
- **Fonte cultural:** *Epopeia de Gilgamesh* (versão babilônica padrão, tabuletas de Nínive, c. 1200 a.C.), a obra literária mais antiga conhecida.
- **Sinopse:** O rei tirano de Uruk, **Gilgamesh**, e o homem selvagem **Enkidu** tornam-se amigos e matam **Humbaba**, guardião da Floresta de Cedros. Ao recusar Ishtar, ela envia o **Touro do Céu**, também abatido. Enkidu morre por punição divina; Gilgamesh, aterrorizado pela morte, atravessa as montanhas guardadas pelos **Homens-Escorpião**, as Águas da Morte, e encontra Utnapishtim, sobrevivente do Dilúvio — e perde a planta da imortalidade para uma serpente.
- **Por que é Épico:** Jornada longa e múltiplas provações (floresta, touro, montanhas, águas).
- **Identidade visual:** Muralhas de tijolo de barro, floresta de cedros colossais, portais montanhosos com homens-escorpião, águas imóveis da morte.
- **Paleta:** Barro `#49372F`, cedro `#41494A`, lápis-lazúli dessaturado `#789A9B`, ouro `#C18A4B`.
- **Pool de locais:** *Muralhas de Uruk*, *Floresta de Cedros*, *Montanha de Mashu*, *Túnel do Sol*, *Jardim de Gemas*, *Águas da Morte*, *Ilha de Utnapishtim*.
- **Inimigos básicos:** Homem-Escorpião, Leão da Estepe, Sentinela de Cedro, Lahmu (guardião cabeludo), Demônio Galla, Serpente do Poço.
- **Elite:** **O Touro do Céu**. *Relíquia visual:* *Chifre do Touro Celeste*.
- **Evento:** **A Planta da Imortalidade** — obter uma recompensa poderosa com chance de perdê-la ("a serpente a rouba").
- **Chefe:** **Humbaba**, guardião da floresta (rosto de entranhas, sete auras de terror). *Proposta:* 7 "auras" que precisam ser removidas.
- **Divindades:** Shamash (Agilidade — *Disco Solar*), Ishtar (Intelecto — *Estrela de Oito Pontas*), Enlil (Força — *Tiara de Chifres*), Ea/Enki (Constituição — *Vaso das Águas que Fluem*).
- **Pontos fortes:** Relevância histórica única; temática da mortalidade combina com a atmosfera melancólica.
- **Riscos:** Reconhecimento popular **menor** que Egito/Grécia; Humbaba como chefe aparece no início do poema (ordem narrativa invertida); mesma tradição do candidato apocalíptico *Enuma Elish*.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 3 | 5 | 4 | 4 | 4 | 4 | **24/30** |

---

### 4.3 Jornada ao Oeste *(Chinês)*
- **Fonte cultural:** Romance *Jornada ao Oeste* (Wu Cheng'en, séc. XVI), baseado no folclore chinês e budista.
- **Sinopse:** O monge Tang Sanzang viaja à Índia em busca das escrituras, protegido por **Sun Wukong** (o Rei Macaco), Zhu Bajie e Sha Wujing. Ao longo das **81 tribulações**, enfrentam demônios que querem comer a carne do monge para obter imortalidade — entre eles o **Rei Demônio Touro**, a **Princesa do Leque de Ferro** e a **Montanha Flamejante**.
- **Por que é Épico:** Jornada estruturada como sucessão de provações.
- **Identidade visual:** Montanhas em névoa (pintura a nanquim — combina com o acabamento painted monocromático), templos em ruínas, a Montanha Flamejante.
- **Paleta:** Nanquim `#15191C`, névoa `#777A70`, laca `#874D36`, chamas `#B84F43`.
- **Pool de locais:** *Montanha das Flores e Frutos*, *Caverna da Cortina d'Água*, *Templo da Seda Branca*, *Montanha Flamejante*, *Rio das Areias Movediças*, *Caverna da Teia*.
- **Inimigos básicos:** Demônio Ossudo Branco, Espírito Aranha, Demônio Lobo, Monge Corrompido, Espectro de Raposa, Soldado Demônio Touro.
- **Elite:** **Princesa do Leque de Ferro**. *Relíquia visual:* *Leque de Folha de Bananeira*.
- **Evento:** **As Escrituras sem Palavras** — escolha entre recompensa visível e uma oculta de maior valor.
- **Chefe:** **Rei Demônio Touro**.
- **Divindades:** Erlang Shen (Força — *Lança de Três Pontas*), Nezha (Agilidade — *Rodas de Fogo*), Guanyin (Intelecto — *Vaso de Salgueiro*), Imperador de Jade (Constituição — *Selo de Jade*).
- **Pontos fortes:** Enorme reconhecimento na Ásia (e crescente no Ocidente, ex.: *Black Myth: Wukong*).
- **Riscos:** É um **romance literário** com protagonistas definidos (Wukong) — conflita com a premissa d'A Sombra como única protagonista; tom original é aventuresco/cômico, distante do dark fantasy; associação direta com *Black Myth: Wukong* pode soar derivativa.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 4 | 4 | 5 | 3 | 4 | 5 | **25/30** |

---

## 5. Categoria III — Mitos Apocalípticos
> Lembrete: Mitos Apocalípticos **não** possuem Elementos Divinos — vencer o chefe encerra a partida.

### 5.1 Enuma Elish — A Guerra de Tiamat *(Babilônico)*
- **Fonte cultural:** *Enuma Elish* (épico babilônico da criação, tabuletas de Assurbanipal, c. séc. XII a.C.).
- **Sinopse:** No princípio só existiam **Apsu** (água doce) e **Tiamat** (o mar salgado primordial). Os deuses jovens matam Apsu; enlutada e furiosa, Tiamat cria um **exército de onze monstros** — Bašmu, Ušumgallu, Mušmaḫḫū, **Mušḫuššu**, **Laḫmu**, **Ugallu**, Uridimmu, **Girtablullû** (homem-escorpião), Umū dabrūtu (tempestades), **Kulullû** (homem-peixe) e **Kusarikku** (homem-touro) — e coloca **Kingu** no comando, com a **Tábua dos Destinos**. **Marduk** a enfrenta com os quatro ventos, prende-a numa rede, rasga-a ao meio e, com seu corpo, cria o céu e a terra.
- **Por que é Apocalíptico:** É a **destruição de uma ordem cósmica inteira** — o caos primordial contra a existência. O mundo literalmente é desfeito e refeito a partir do cadáver do chefe.
- **Identidade visual:** Mar primordial sem horizonte, céu e água indistintos, ruínas de zigurates submersos, tempestades em espiral, silhuetas colossais emergindo da água. Combina com o lado **cósmico** da identidade *mixed*.
- **Paleta:** Abismo `#15191C`, mar primordial `#252D32`, sal/osso `#A69C83`, corrupção `#8E536B`, magia fria `#789A9B`, relâmpago de Marduk `#C18A4B` (raro).
- **Pool de locais:** *Confluência das Águas*, *Corpo de Apsu*, *Zigurate Submerso*, *Portão de Ishtar Afogado*, *Os Quatro Ventos*, *Trono de Kingu*, *Ventre de Tiamat*.
- **Inimigos básicos (direto da fonte):** Girtablullû (homem-escorpião), Kulullû (homem-peixe), Ugallu (demônio com cabeça de leão), Uridimmu (cão louco), Kusarikku (homem-touro), Bašmu (serpente com chifres), Laḫmu (o cabeludo).
- **Elite:** **Mušḫuššu** (o dragão do Portão de Ishtar) **ou Kingu**. *Relíquia visual:* *Fragmento da Tábua dos Destinos*.
- **Evento:** **A Tábua dos Destinos** — reescrever o destino: trocar uma carta/relíquia por outra aleatória de raridade superior com risco.
- **Chefe:** **Tiamat**. *Proposta:* combate em fases; gera "monstros do caos" como minions; a fase final ocorre "dentro dela" (fundo muda para o céu se formando).
- **Loja:** *Escriba de Babilônia* — tabuletas e talismãs.
- **Preparação:** *Rede de Marduk* (cura 25% **ou** descarte + gacha).
- **Pontos fortes:** **O elenco mais completo de todos** (11 monstros nomeados pela própria fonte = bestiário pronto, sem invenção); escala cósmica genuína; Mušḫuššu tem silhueta icônica; tradição inédita.
- **Riscos:** Reconhecimento popular de *Tiamat* é alto (D&D, games), mas o nome *Enuma Elish* é menos conhecido — usar título de apresentação "**A Guerra de Tiamat**".

| Reconhecimento | Encaixe | Elenco | LIMBO | Diversidade | **Total** |
|---|---|---|---|---|---|
| 4 | 5 | 5 | 5 | 5 | **24/25** |

---

### 5.2 O Fim do Quinto Sol *(Asteca / Mexica)*
- **Fonte cultural:** Mito dos Cinco Sóis (*Legenda de los Soles*, *Códice Chimalpopoca*; Pedra do Sol).
- **Sinopse:** O mundo já foi destruído quatro vezes. Vivemos no **Quinto Sol** (*Nahui Ollin*, "4 Movimento"), que terminará em terremotos. Nesse fim, as **Tzitzimimeh** — divindades estelares esqueléticas — descerão do céu durante um eclipse para devorar a humanidade, lideradas por **Itzpapalotl**, a "Borboleta de Obsidiana". A cerimônia do **Fogo Novo**, a cada 52 anos, existia para impedir isso.
- **Por que é Apocalíptico:** Fim literal e profetizado do mundo atual.
- **Identidade visual:** Eclipse permanente, pirâmides fendidas, céu com estrelas que descem como esqueletos, obsidiana, borboletas de lâminas.
- **Paleta:** Obsidiana `#15191C`, pedra vulcânica `#41494A`, coroa do eclipse `#A69C83`, sangue `#B84F43`, jade apagado `#A4A878`.
- **Pool de locais:** *Templo Maior Fendido*, *Calçada dos Mortos*, *Mictlan — Rio Apanohuaya*, *Campo do Fogo Novo*, *Pirâmide do Eclipse*.
- **Inimigos básicos:** Tzitzimitl Menor, Cão Xoloitzcuintli Espectral, Guerreiro Jaguar Morto, Cihuateteo (mulheres mortas no parto), Esqueleto de Mictlan, Serpente de Obsidiana.
- **Elite:** **Mictlantecuhtli**, senhor dos mortos. *Relíquia visual:* *Espelho Fumegante*.
- **Evento:** **O Fogo Novo** — sacrificar HP/carta para "acender o fogo" e enfraquecer o chefe.
- **Chefe:** **Itzpapalotl**.
- **Pontos fortes:** Apocalipse profético autêntico; visual único (obsidiana + eclipse).
- **Riscos:** Tradição com descendentes vivos e temas de sacrifício humano exigem tratamento respeitoso; fontes são parcialmente coloniais (filtradas por cronistas espanhóis); reconhecimento global menor que Ragnarök/Tiamat.

| Reconhecimento | Encaixe | Elenco | LIMBO | Diversidade | **Total** |
|---|---|---|---|---|---|
| 3 | 5 | 4 | 5 | 5 | **22/25** |

---

### 5.3 Tifonomaquia — A Ira de Tífon *(Grego)*
- **Fonte cultural:** Hesíodo (*Teogonia*), Apolodoro (*Biblioteca* I.6), Nono (*Dionisíacas*).
- **Sinopse:** Gaia, furiosa com a derrota dos Titãs, gera **Tífon** — o monstro mais terrível do mito grego, com cem cabeças de serpente, olhos de fogo, alcançando as estrelas. Os deuses fogem para o Egito disfarçados de animais. Tífon arranca os tendões de Zeus; Hermes os recupera; Zeus o derrota com raios e o enterra sob o **Monte Etna**. Com ele, **Equidna** gera a prole dos monstros (Cérbero, Hidra, Quimera).
- **Por que é Apocalíptico:** A última ameaça que quase derruba o Olimpo e a ordem cósmica.
- **Identidade visual:** Vulcões, céu rasgado, o Olimpo em ruínas, uma silhueta de proporção colossal.
- **Paleta:** Cinza vulcânica `#41494A`, lava `#B84F43`, raio `#C18A4B`, fumaça `#777A70`.
- **Inimigos básicos:** Cria de Equidna, Quimera Jovem, Hidra Menor, Cão de Ortro, Gigante da Gigantomaquia, Harpia da Tempestade.
- **Elite:** **Equidna**. **Evento:** *Os Tendões de Zeus*. **Chefe:** **Tífon**.
- **Pontos fortes:** Escala monumental; elenco rico (a prole de Equidna).
- **Riscos:** **Quarta tradição grega** no jogo; Hidra/Cérbero são clichês muito usados; duplicaria Zeus e o tom do Labirinto/Odisseia.

| Reconhecimento | Encaixe | Elenco | LIMBO | Diversidade | **Total** |
|---|---|---|---|---|---|
| 3 | 4 | 5 | 4 | 1 | **17/25** |

---

## 6. Resumo Comparativo

| Categoria | Mito | Tradição | Nota |
|---|---|---|---|
| Menor | **Beowulf e a Prole de Caim** | Anglo-Saxã | **26/30** |
| Menor | Susanoo e Yamata no Orochi | Japonesa | 25/30 |
| Menor | Perseu e a Górgona | Grega | 23/30 |
| Épico | **A Jornada Noturna de Rá pelo Duat** | Egípcia | **30/30** |
| Épico | Jornada ao Oeste | Chinesa | 25/30 |
| Épico | A Epopeia de Gilgamesh | Mesopotâmica | 24/30 |
| Apocalíptico | **Enuma Elish — A Guerra de Tiamat** | Babilônica | **24/25** |
| Apocalíptico | O Fim do Quinto Sol | Asteca | 22/25 |
| Apocalíptico | Tifonomaquia | Grega | 17/25 |

## 7. Recomendação — Um por Categoria
> [!WARNING]
> **Superada pelas decisões do §0.** Mantida apenas como histórico da primeira rodada.

```mermaid
flowchart LR
  M["Menor: Beowulf e a Prole de Caim"] --> E["Épico: A Jornada Noturna de Rá pelo Duat"] --> A["Apocalíptico: A Guerra de Tiamat"]
```

1. **Menor → Beowulf e a Prole de Caim.** Estrutura Elite→Chefe já existe na fonte (Grendel → Mãe de Grendel); horror local e contido, ideal para a primeira fase; tradição inédita. Perseu teria reconhecimento maior, mas seria o terceiro mito grego.
2. **Épico → A Jornada Noturna de Rá pelo Duat.** Melhor nota geral: a jornada das 12 horas mapeia para andares, o elenco é rico e a premissa "uma única luz atravessando a escuridão absoluta" é a tradução mais pura da estética LIMBO do projeto.
3. **Apocalíptico → Enuma Elish — A Guerra de Tiamat.** A própria fonte entrega os 11 monstros do bestiário, o chefe é o caos primordial e o desfecho (o mundo refeito a partir do corpo do chefe) é um final de partida forte.

> [!TIP]
> Com essas três adições, cada categoria passa a ter **2 mitos** e o sorteio gera **8 combinações de partida** (2 × 2 × 2), com 5 tradições culturais diferentes (grega, nórdica, anglo-saxã, egípcia, babilônica).

## 8. Pontos Pendentes
- Aprovação dos 3 mitos recomendados (ou substituições).
- Definição numérica de HP/intenções dos novos inimigos e chefes ([bestiary.md](bestiary.md) e [combat-system.md](combat-system.md)).
- Mecânicas especiais de chefe propostas acima (espada dos gigantes, drenagem de Apep, fases de Tiamat) são **ideias**, não regras.
- Pools de relíquias visuais de Elite (a habilidade vem do pool geral, conforme [events-and-rewards.md](events-and-rewards.md)).
- Prompts de arte e sprites dos novos elencos.

---

## 9. Segunda Rodada — Mitos Épicos sem Ligação Bíblica
> **Status:** 🟡 Proposta — aguardando escolha do usuário. Os três evitam conexões bíblicas e tradições já usadas na categoria Épico.

### 9.1 Popol Vuh — A Descida a Xibalbá *(Maia K'iche')*
- **Fonte cultural:** *Popol Vuh*, livro sagrado dos Maias K'iche' (Guatemala). Conteúdo pré-colombiano, transcrito em K'iche' no séc. XVI; cenas do Jogo de Bola e de Xibalbá aparecem em cerâmica maia clássica (séc. VII–IX), anterior a qualquer contato europeu.
- **Sinopse:** Os **Gêmeos Heróis, Hunahpú e Xbalanqué**, são convocados ao submundo **Xibalbá** pelos senhores da morte **Hun-Camé (Um Morte)** e **Vucub-Camé (Sete Morte)**, que já haviam matado seu pai. Eles atravessam rios de sangue e pus, uma encruzilhada de quatro caminhos e uma série de **Casas de provação**: Casa da Escuridão, Casa das Navalhas, Casa do Frio, Casa dos Jaguares, Casa do Fogo e **Casa dos Morcegos**, onde **Camazotz** decapita Hunahpú. Eles vencem com astúcia, fingem a própria morte, renascem e derrotam os senhores de Xibalbá. Depois disso, sobem aos céus como Sol e Lua.
- **Por que é Épico:** Uma **jornada** por provações em sequência, cada uma diferente da outra, com morte e renascimento. A ameaça é o submundo inteiro, não um monstro só, e o mundo não acaba.
- **Identidade visual:** Escadarias que descem para o escuro, rios de sangue e pus (em tons dessaturados), quadras de jogo de bola em ruínas, templos cobertos por raízes, morcegos gigantes em silhueta contra uma névoa pálida. Cada "Casa" muda a leitura de luz: escuridão total, lâminas brilhando, geada, olhos de jaguar, brasas. É muito forte para o estilo LIMBO.
- **Paleta:** Abismo `#15191C`, calcário musgoso `#777A70`, raízes `#49372F`, sangue seco `#874D36`, jade apagado `#A4A878`, brasa `#B84F43` (só na Casa do Fogo).
- **Pool de locais:** *Escadaria de Xibalbá*, *Rio de Pus*, *Rio de Sangue*, *Encruzilhada dos Quatro Caminhos*, *Casa da Escuridão*, *Casa das Navalhas*, *Casa do Frio*, *Casa dos Jaguares*, *Casa do Fogo*, *Quadra do Jogo de Bola*.
- **Inimigos básicos (senhores e servos de Xibalbá citados na fonte):** Jaguar da Casa dos Jaguares, Navalha Viva (lâmina de obsidiana animada), Servo de Xiquiripat (*Crosta Voadora*), Servo de Cuchumaquic (*Sangue Reunido*), Ahalpuh (*Mestre do Pus*), Chamiabac (*Cetro de Ossos*), Coruja Mensageira de Xibalbá.
- **Elite:** **Camazotz, o Morcego da Morte**, dono da Casa dos Morcegos. *Relíquia visual:* *Asa de Camazotz*.
- **Evento:** **O Jogo de Bola de Xibalbá**: uma aposta contra os senhores da morte. Ganhar dá uma recompensa; perder cobra um preço.
- **Chefe:** **Hun-Camé e Vucub-Camé**, os senhores gêmeos da morte (o jogo já suporta múltiplos inimigos). *Proposta:* os dois compartilham um ciclo. Se um morre, o outro tenta revivê-lo em X turnos, o que espelha a morte e o renascimento dos Gêmeos.
- **Loja:** *Mercador de Copal*: incenso, cacau e oferendas.
- **Preparação:** *Fogueira de Xmucané* (cura 25% **ou** descarte + gacha).
- **Divindades / Elementos Divinos (4):**
  | Figura | Atributo | Item visual |
  |---|---|---|
  | **Xbalanqué** (o gêmeo-jaguar) | Força | *Pele de Jaguar de Xbalanqué* |
  | **Hunahpú** (o caçador da zarabatana) | Agilidade | *Zarabatana de Hunahpú* |
  | **Gucumatz** (a Serpente Emplumada criadora) | Intelecto | *Pena de Quetzal de Gucumatz* |
  | **Xmucané** (a avó ancestral) | Constituição | *Pedra de Moer de Xmucané* |
- **Pontos fortes:** O elenco e os locais vêm prontos da fonte (Casas e senhores com nomes). É uma tradição nova no jogo. O tema morte/renascimento combina com A Sombra. Não tem ligação bíblica.
- **Riscos:** Pouca gente conhece o nome *Popol Vuh*, mas *Xibalbá* e *Camazotz* são bem reconhecidos em games e na cultura pop. Use o título de apresentação "**A Descida a Xibalbá**".

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 4 | 5 | 5 | 5 | 5 | 5 | **29/30** |

---

### 9.2 Cath Maige Tuired — O Olho de Balor *(Celta Irlandês)*
- **Fonte cultural:** *Cath Maige Tuired* ("A Segunda Batalha de Mag Tuired") e *Lebor Gabála Érenn* (ciclo mitológico irlandês).
- **Sinopse:** Os **Tuatha Dé Danann** vivem oprimidos pelos **Fomorianos**, raça de gigantes deformados do mar. O jovem **Lugh** reúne os deuses para a guerra. Na batalha final, o rei fomoriano **Balor do Olho Maligno**, cujo olho mata quem ele olha e precisa de quatro homens para abrir a pálpebra, é morto por Lugh com uma **pedra de funda que atravessa o olho**.
- **Por que é Épico:** Uma guerra entre raças divinas com várias frentes de batalha, mas sem fim do mundo.
- **Identidade visual:** Falésias atlânticas em névoa, dólmens, a Ilha de Tory, fortalezas de pedra seca e gigantes fomorianos com membros assimétricos. Essa silhueta "errada" conversa com a da Sombra.
- **Paleta:** Granito `#41494A`, turfa `#49372F`, mar cinza `#252D32`, névoa `#777A70`, olho de Balor `#B84F43`.
- **Pool de locais:** *Ilha de Tory*, *Planície de Mag Tuired*, *Dólmen dos Ancestrais*, *Forja de Goibniu*, *Poço de Sláine*, *Torre de Vidro de Balor*.
- **Inimigos básicos:** Guerreiro Fomoriano, Gigante de Um Braço, Cão de Guerra Fomoriano, Druida Fomoriano, Banshee, Corvo da Morrígan.
- **Elite:** **Bres, o Rei Tirano**. *Relíquia visual:* *Braço de Prata de Nuada*.
- **Evento:** **O Poço de Sláine**, um poço de cura que pode ser envenenado.
- **Chefe:** **Balor do Olho Maligno**. *Proposta:* o olho "abre" a cada N turnos com dano massivo; acertar no turno de abertura causa dano crítico.
- **Divindades:** Nuada (Força — *Espada da Luz*), Lugh (Agilidade — *Lança de Assal*), Brígida (Intelecto — *Chama de Brígida*), Dagda (Constituição — *Caldeirão da Abundância*).
- **Pontos fortes:** Mecânica de chefe muito clara e visual; tradição celta inédita; sem ligação bíblica no núcleo do mito.
- **Riscos:** Reconhecimento global médio (Balor e Dagda são conhecidos sobretudo em RPGs). Os textos foram copiados por monges medievais, mas o enredo não envolve personagens bíblicos.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 3 | 4 | 4 | 5 | 5 | 5 | **26/30** |

---

### 9.3 Ramayana — A Ponte para Lanka *(Hindu)*
- **Fonte cultural:** *Ramayana* de Valmiki (sânscrito, c. séc. V–I a.C.).
- **Sinopse:** O príncipe Rama é exilado. Sua esposa Sita é sequestrada pelo rei-demônio de dez cabeças **Ravana**. Com **Hanuman** e um exército de vanaras, Rama constrói uma ponte de pedras sobre o oceano até **Lanka**, enfrenta os rakshasas, incluindo o gigante adormecido **Kumbhakarna**, e mata Ravana.
- **Por que é Épico:** Jornada, travessia e cerco, que é o formato clássico de épico.
- **Identidade visual:** Florestas densas, a ponte de pedras flutuantes, a cidade dourada de Lanka em chamas e a silhueta de dez cabeças de Ravana.
- **Inimigos básicos:** Rakshasa Guerreiro, Tataka (demônia), Maricha (o cervo dourado ilusório), Arqueiro de Lanka, Naga, Pishacha.
- **Elite:** **Kumbhakarna**. **Evento:** *O Cervo Dourado* (ilusão: recompensa falsa ou verdadeira). **Chefe:** **Ravana**.
- **Divindades:** Hanuman (Força), Vayu (Agilidade), Saraswati (Intelecto), Agni (Constituição).
- **Pontos fortes:** Altíssimo reconhecimento em mais de um bilhão de pessoas; o elenco é rico.
- **Riscos:** Rama e Hanuman são **divindades veneradas por uma religião viva**, então a sensibilidade cultural é alta. Rama também é o protagonista do mito, o que conflita com A Sombra ser a única protagonista. Isso se parece com o motivo pelo qual a Bíblia foi evitada.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 5 | 5 | 5 | 4 | 4 | 2 | **25/30** |

---

### 9.4 Recomendação Épica — **Popol Vuh: A Descida a Xibalbá**
- Tem a melhor estrutura de jornada da rodada: as **Casas de provação** viram pools de locais e dão uma identidade de luz diferente para cada andar.
- O chefe duplo (Um Morte e Sete Morte) e a elite Camazotz vêm prontos da fonte.
- O tema de morte e renascimento conversa com a natureza da Sombra.
- Não tem ligação bíblica nem é uma religião hoje praticada em massa como o hinduísmo.

```mermaid
flowchart LR
  M["Menor: Susanoo e Yamata no Orochi ✅"] --> E["Épico: A Descida a Xibalbá (recomendado)"] --> A["Apocalíptico: Tifonomaquia ✅"]
```

---

## 10. Terceira Rodada — Mitos Épicos Famosos no Ocidente
> **Status:** 🟡 Proposta — aguardando escolha. Foco: mitos amplamente conhecidos pelo público ocidental (cinema, literatura, games), sem ligação bíblica.

### Triagem inicial (descartados antes da análise completa)
| Mito | Motivo do descarte |
|---|---|
| Rei Arthur / Távola Redonda | O núcleo (Santo Graal, cavalaria cristã) é ligado à Bíblia, o que viola a restrição do §0. |
| Guerra de Troia (*Ilíada*) | Guerra entre humanos com pouquíssimas criaturas, então o elenco é fraco. Seria o 4º mito grego. |
| Eneida | Repete a estrutura da Odisseia (fuga marítima + descida ao submundo). |
| Orfeu e Eurídice | Escopo de Mito Menor (uma descida, um objetivo). |

---

### 10.1 A Saga dos Völsungos — Sigurd e o Dragão Fafnir *(Nórdico-Germânico)*
- **Fonte cultural:** *Völsunga saga* (Islândia, séc. XIII), *Edda Poética* (*Reginsmál*, *Fáfnismál*, *Sigrdrífumál*) e a versão alemã *Nibelungenlied*. No Ocidente moderno ficou famosa pelo *Anel do Nibelungo* de Wagner, e é a principal inspiração de Tolkien para Smaug e para o Anel.
- **Sinopse:** Loki mata Ótr, filho do anão Hreidmar, e, para pagar a dívida de sangue, rouba o ouro do anão **Andvari** e seu anel **Andvaranaut**. Andvari amaldiçoa o tesouro: *todo dono terá morte violenta*. **Fafnir** mata o próprio pai pelo ouro e se transforma em **dragão** na charneca de **Gnitaheiðr**. Seu irmão, o ferreiro **Regin**, cria o jovem **Sigurd** e reforja **Gram**, a espada partida de seu pai Sigmund. Seguindo o conselho de Odin, Sigurd cava uma vala, se esconde nela e perfura o coração do dragão por baixo. Ao provar o sangue do coração, passa a entender os pássaros, que o avisam da traição de Regin. Depois, atravessa um **muro de fogo** em Hindarfjall e desperta a valquíria **Brynhild**. A maldição do anel acaba destruindo todos.
- **Por que é Épico:** É uma jornada com provações em sequência (forja, charneca, covil, muro de fogo). A ameaça é pessoal e amaldiçoada, não o fim do mundo, o que a diferencia de Ragnarök.
- **Identidade visual:** Charnecas de turfa em névoa, ossos e ouro meio enterrados, a vala escura de onde Sigurd ataca (uma composição LIMBO perfeita: silhueta pequena diante de uma barriga colossal passando por cima), a forja de Regin, o muro de chamas na montanha. O **ouro amaldiçoado** é o único acento quente, ecoando a chave dourada da Sombra.
- **Paleta:** Turfa `#49372F`, charneca `#41494A`, névoa `#777A70`, ouro amaldiçoado `#C18A4B` (raro), escama de Fafnir `#252D32`, muro de fogo `#B84F43`.
- **Pool de locais:** *Salão de Siggeir*, *Floresta dos Lobisomens*, *Forja de Regin*, *Cachoeira de Andvari*, *Charneca de Gnitaheiðr*, *Trilha do Dragão*, *A Vala de Sigurd*, *Covil do Tesouro*, *Hindarfjall*.
- **Inimigos básicos (todos com origem na saga):**
  - **Úlfhéðinn**: guerreiro com pele de lobo amaldiçoada (na saga, Sigmund e Sinfjötli vestem peles que os transformam em lobos).
  - **Loba de Siggeir**: a loba que devorou os irmãos de Sigmund na floresta.
  - **Guerreiro dos Filhos de Hunding**: inimigos de sangue dos Völsungos.
  - **Anão Amaldiçoado de Andvari**: guardião do ouro, corroído pela ganância.
  - **Serpente de Gnitaheiðr**: cria venenosa do rastro de Fafnir.
  - **Draugr Ganancioso**: morto que não larga o ouro.
  - **Corvo Mensageiro**: um dos pássaros que falam após o sangue do dragão.
- **Elite:** **Regin, o Ferreiro Traidor**. *Relíquia visual:* *Fragmento de Gram*.
- **Evento:** **A Maldição de Andvaranaut**: pegar o anel dá uma grande recompensa agora, com custo crescente depois (ex.: HP máximo reduzido a cada combate). Isso reproduz a maldição da saga.
- **Chefe:** **Fafnir**.
  - *Proposta de mecânica:* Fafnir tem escamas (bloqueio alto e constante) e veneno em área. A cada N turnos ele "passa por cima da vala": um turno em que o bloqueio cai a zero e o dano recebido é dobrado. A janela recria o golpe de Sigurd.
- **Loja:** *O Mercador de Hreidmar*: ouro de sangue.
- **Preparação:** *Muro de Fogo de Hindarfjall* (cura 25% **ou** descarte + gacha).
- **Divindades / Elementos Divinos (4):**
  | Figura | Atributo | Item visual |
  |---|---|---|
  | **Sigurd** (matador de dragões) | Força | *Gram, a Espada Reforjada* |
  | **Brynhild** (a valquíria) | Agilidade | *Elmo Alado de Brynhild* |
  | **Odin** (o andarilho de um olho, conselheiro de Sigurd) | Intelecto | *Runas do Andarilho* |
  | **Sigmund** (o Völsungo imune a veneno) | Constituição | *Cálice do Veneno de Sigmund* |
  > Odin aparece em Ragnarök apenas como contexto. Como Mitos Apocalípticos não têm Elementos Divinos, não há duplicidade de item.
- **Pontos fortes:** É o mito de dragão mais famoso do Ocidente. Tem tema de ouro amaldiçoado e anel, chefe icônico e um ponto fraco mecânico tirado da própria fonte. **Não é grego.** Conecta-se a Ragnarök por meio de **Loki**, que causa a maldição.
- **Riscos:** É a segunda tradição nórdica do jogo (Ragnarök). Como as categorias são diferentes e as paletas também (charneca/ouro × cinzas/fogo cósmico), o impacto é baixo. Uma partida pode sortear Völsungos + Ragnarök; isso é aceitável, e o fio "a maldição de Loki" pode até virar uma linha narrativa.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 5 | 5 | 5 | 5 | 5 | 3 | **28/30** |

---

### 10.2 Os Doze Trabalhos de Hércules *(Greco-Romano)*
- **Fonte cultural:** Apolodoro (*Biblioteca* II.5), Diodoro Sículo; Hércules/Héracles é talvez o herói mítico mais famoso do Ocidente.
- **Sinopse:** Enlouquecido por Hera, Hércules mata a família e, como penitência, serve ao rei Euristeu realizando doze trabalhos: Leão de Nemeia, Hidra de Lerna, Corça de Cerineia, Javali de Erimanto, Estábulos de Áugias, Aves do Estínfalo, Touro de Creta, Éguas de Diomedes, Cinto de Hipólita, Gado de Gerião, Pomos das Hespérides (guardados por Ládon) e captura de Cérbero.
- **Por que é Épico:** Uma série de provações em locais diferentes, como uma jornada.
- **Elenco:** Aves do Estínfalo, Javali de Erimanto, Égua de Diomedes, Amazona de Hipólita, Cão Ortro, Touro de Creta. **Elite:** Hidra de Lerna. **Evento:** Os Estábulos de Áugias. **Chefe:** Gerião (gigante de três corpos) ou Cérbero.
- **Divindades:** Héracles (Força), Hermes (Agilidade), Atena (Intelecto), Hera (Constituição).
- **Pontos fortes:** Reconhecimento máximo; elenco gigantesco.
- **Riscos (graves):**
  - Seria o **4º mito grego**.
  - **Colide com a Tifonomaquia aprovada:** Hidra, Cérbero, Ortro e o Leão de Nemeia são **filhos de Tífon e Equidna**, ou seja, exatamente o elenco da Tifonomaquia.
  - O Touro de Creta conecta com o Labirinto de Dédalo (pai do Minotauro).
  - Atena e Hermes repetiriam divindades já usadas.

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 5 | 5 | 3 | 4 | 3 | 1 | **21/30** |

---

### 10.3 Jasão e os Argonautas — O Velocino de Ouro *(Grego)*
- **Fonte cultural:** Apolônio de Rodes, *Argonáutica* (séc. III a.C.); muito popularizado no Ocidente pelo filme de 1963 (esqueletos de Harryhausen).
- **Sinopse:** Jasão reúne heróis no navio *Argo* para buscar o **Velocino de Ouro** na Cólquida. Enfrentam as Harpias, as **Simplégades** (rochas que se chocam), os Touros de Bronze de Eetes, os **Spartoi** (guerreiros nascidos de dentes de dragão) e o **dragão insone** que guarda o velocino, adormecido por Medeia. Na volta, o gigante de bronze **Talos**.
- **Elenco:** Harpia, Spartoi (guerreiro de dentes de dragão), Touro de Bronze, Sereia, Gigante de Seis Braços (Gegeneis). **Elite:** Touros de Eetes. **Evento:** As Simplégades. **Chefe:** O Dragão da Cólquida.
- **Divindades:** Hera (Constituição), Atena (Intelecto), Hermes (Agilidade), Ares (Força).
- **Pontos fortes:** Muito conhecido; os esqueletos Spartoi são uma silhueta excelente.
- **Riscos (graves):**
  - Seria o 4º mito grego e é **também uma viagem marítima grega**, quase redundante com a **Odisseia** na mesma categoria Épica (sereias, ilhas, navio).
  - **Talos já é usado** como Elite do Labirinto de Dédalo (Protótipo de Talos).

| Reconhecimento | Encaixe | Elenco | LIMBO | Divindades | Diversidade | **Total** |
|---|---|---|---|---|---|---|
| 4 | 5 | 4 | 4 | 3 | 1 | **21/30** |

---

### 10.4 Recomendação Épica (Ocidente) — **A Saga dos Völsungos: Sigurd e o Dragão Fafnir**
- É o único dos três que **não colide** com mitos já aprovados: Hércules divide o elenco com a Tifonomaquia, e os Argonautas duplicam a Odisseia e reusam Talos.
- O reconhecimento no Ocidente é altíssimo (Wagner, Tolkien, *O Hobbit*, *God of War*), sem ligação bíblica.
- O ponto fraco de Fafnir (a vala) vira uma mecânica de chefe clara e fiel à fonte.
- O **ouro amaldiçoado** como único acento quente conversa com a chave dourada da Sombra.

```mermaid
flowchart LR
  M["Menor: Susanoo e Yamata no Orochi ✅"] --> E["Épico: Sigurd e o Dragão Fafnir (recomendado)"] --> A["Apocalíptico: Tifonomaquia ✅"]
```

> [!NOTE]
> A Descida a Xibalbá (§9.4) continua válida como alternativa não ocidental.

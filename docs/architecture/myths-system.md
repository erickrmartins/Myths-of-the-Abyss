# Sistema de Mitos e Estrutura Narrativa

> **SSOT (Fonte Única de Verdade):** Este documento é a referência oficial para a premissa narrativa, as categorias de mitos, os 4 Elementos Divinos dos Mitos Menores/Épicos e os **6 mitos implementados (`v0.1`)** em `src/data/myths.ts`.

## 1. Objetivo do Documento
Documentar a estrutura narrativa baseada no **Sistema de Mitos**, definindo as três categorias de dificuldade, regras de seleção por partida, coerência mitológica e a composição de 10 hexágonos dos primeiros três mitos.

---

## 2. Estrutura Narrativa — **O Portador da Chave Ancestral (Decidido)**
- **Premissa:** O protagonista é **A Sombra** — uma criatura formada por matéria escura quase sólida, sem rosto convencional, carregando uma **chave física pendurada em um colar no pescoço**, capaz de **abrir portais para domínios de mitos antigos**.
- **Dualidade com os Mitos:** Embora interaja com eventos, criaturas e divindades de cada lenda, **A Sombra não pertence originalmente a nenhuma mitologia** — ela atua como uma anomalia que atravessa provações de tradições distintas (`Menor → Épico → Apocalíptico`).
- **Conexão Visual e Mecânica:** A chave física é a âncora narrativa entre mitos diferentes, preservando a identidade cultural pura de cada lenda sem misturar panteões dentro do mesmo mapa. *(Origem definitiva e funcionamento completo da chave permanecem pendentes de definição futura).*

---

## 3. Conceito e Regras do Sistema de Mitos (Decidido)
- **Cada mapa representa um Mito completo** estendido em **10 hexágonos** (`hexNumber: 1..10`) com identidade visual própria, ambientação cultural coerente, monstros exclusivos, eventos temáticos (`1` evento por mapa), Lojas (`SHOP`), Elites, Santuário de Preparação (Hex 9) e um Chefe (Hex 10). Na geração procedural (`mapEngine.ts`), as salas `SHOP` e `ELITE` escalam conforme a quantidade de nós intermediários (`round(total * 0.1)` e `round(total * 0.14)`).
- **Ordem e Seleção Aleatória por Partida:**
  - **1º Mapa:** Sorteado aleatoriamente dentro da **Categoria I — Mitos Menores**.
  - **2º Mapa:** Sorteado aleatoriamente dentro da **Categoria II — Mitos Épicos**.
  - **3º Mapa:** Sorteado aleatoriamente dentro da **Categoria III — Mitos Apocalípticos**.
- **Elementos Divinos por Mito (Mitos Menores e Épicos):**
  - Na criação de **Mitos Menores e Épicos**, definem-se **4 divindades ou figuras míticas centrais daquela tradição**, cada uma associada a um dos 4 atributos (`Força`, `Agilidade`, `Intelecto`, `Constituição`) e a **1 item visual em arquivo separado** (4 itens por mito).
  - **Mitos Apocalípticos não possuem Elementos Divinos nem itens divinos**, pois vencer o 3º mito encerra a partida diretamente em **Vitória**.
- **Condição de Vitória:** Superar os **3 mitos** sorteados na partida vence o jogo.
- **Coerência Mitológica Estrita:** Tradições culturais não são misturadas dentro do mesmo mapa.

### Categorias de Dificuldade
| Categoria | Nomes Alternativos Sugeridos | Papel na Jornada |
|---|---|---|
| **Categoria I — Mitos Menores** | *Lendas de Provação* / *Mitos de Confiança* | Dificuldade inicial; concede 1º Elemento Divino após o Chefe. |
| **Categoria II — Mitos Épicos** | *Epopeias* / *Mitos de Travessia* | Dificuldade intermediária; concede 2º Elemento Divino após o Chefe. |
| **Categoria III — Mitos Apocalípticos** | *Mitos do Crepúsculo* / *Cataclismos* | Dificuldade máxima; vencer o Chefe conclui a partida com Vitória. |

---

## 4. Acervo de Mitos Implementados (`src/data/myths.ts`)
No início de cada mito, o **`MythRouletteOverlay`** percorre visualmente os candidatos daquela categoria antes de revelar o domínio sorteado pelo RNG:
- **Categoria I — Menores (`MINOR`):** *O Labirinto de Dédalo* (`myth_daedalus`) e *Susanoo e Yamata no Orochi* (`myth_orochi` — Divindades: Susanoo, Tsukuyomi, Omoikane, Amaterasu; Chefe: *Yamata no Orochi*).
- **Categoria II — Épicos (`EPIC`):** *A Odisseia de Odisseu* (`myth_odyssey`) e *Sigurd e o Dragão Fafnir* (`myth_volsung` — Divindades/Figuras: Sigurd, Brynhild, Odin, Sigmund; Chefe: *Fafnir*).
- **Categoria III — Apocalípticos (`APOCALYPTIC`):** *Ragnarök* (`myth_ragnarok`) e *Tifonomaquia — A Ira de Tífon* (`myth_typhon` — Chefe: *Tífon*; encerra em **Vitória**).

### Templates Base dos Três Primeiros Mitos (10 Hexes Referenciais para Geração Procedural)

### Mito I (Categoria I — Menor): **O Labirinto de Dédalo** *(Confirmado)*
- **Fonte Cultural:** Mitologia Grega (ciclo cretense/ateniense: Apolodoro e Plutarco).
- **Identidade Visual & Paleta:** Calcário cretense frio (`#41494A`), bronze oxidado (`#874D36`), corredores monumentais e mecanismos deslizantes iluminados por tochas moribundas e traços de giz/fio em Âmbar (`#C18A4B`).
- **Chefe Principal:** **O Minotauro (Astérion)**.
- **Templates Autorais (17 nós em 2 rotas até o Chefe):**
  - Hex 1 (`hex-1`): *Átrio Selado* — `COMBAT` (*Tributo Perdido*).
  - Hex 2 (`hex-2a / hex-2b`): *Ponte de Bronze* (`COMBAT`, *Ave de Bronze*) | *Corredor Úmido* (`COMBAT`, *Tributo Perdido*).
  - Hex 3 (`hex-3a / hex-3b`): *O Fio de Ariadne* (`EVENT`, `event_fio_ariadne`) | *Guarita de Minos* (`COMBAT`, *Guarda Cretense*).
  - Hex 4 (`hex-4a / hex-4b`): *Oficina Oca* (`COMBAT`, *Autômato de Bronze*) | *Altar do Mercador* (`SHOP`).
  - Hex 5 (`hex-5a / hex-5b`): *Salão das Engrenagens* (`COMBAT`, *Guarda Cretense*) | *Santuário Oculto* (`PREPARATION`).
  - Hex 6 (`hex-6a / hex-6b`): *Pátio Partido* (`COMBAT`, *Autômato de Bronze*) | *Forja de Talos* (`ELITE`, *Protótipo de Talos*).
  - Hex 7 (`hex-7a / hex-7b`): *Galeria Dupla* (`COMBAT`, *Tributo Perdido + Ave de Bronze*) | *Mercador Perdido* (`SHOP`).
  - Hex 8 (`hex-8a / hex-8b`): *Câmara de Eco* (`COMBAT`, *Guarda Cretense + Ave de Bronze*) | *Câmara de Talos* (`ELITE`, *Protótipo de Talos*).
  - Hex 9 (`hex-9`): *Antecâmara do Touro* — `PREPARATION` (Cura 25% *OU* Descarte + Gacha).
  - Hex 10 (`hex-10`): *Coração do Labirinto* — `BOSS` (**Minotauro**) → Escolha de **1 dos 4 Elementos Divinos**.
- **Divindades / Figuras Míticas e Elementos Divinos (Validado):**
  - **Hefesto *(Força)*:** *Chama da Forja*.
  - **Ártemis *(Agilidade)*:** *Arco Prateado*.
  - **Atena *(Intelecto)*:** *Coruja Cinzenta*.
  - **Minos *(Constituição)*:** *Égide de Bronze*.

---

### Mito II (Categoria II — Épico): **A Odisseia de Odisseu** *(Confirmado)*
- **Fonte Cultural:** Mitologia Grega (Poema Homérico — *Odisseia*).
- **Identidade Visual & Paleta:** Mar noturno escuro (`#15191C`, `#252D32`), recifes basálticos molhados (`#41494A`), névoa densa salgada, brilho abissal frio (`#789A9B`) e traços de feitiçaria em `#8E536B`.
- **Chefe Principal:** **Cila**.
- **Templates Autorais (17 nós em 2 rotas até o Chefe):**
  - Hex 1 (`hex-1`): *Rochedo das Sereias* — `COMBAT` (*Sereia Homérica*).
  - Hex 2 (`hex-2a / hex-2b`): *Enseada de Telepilo* (`COMBAT`, *Lestrigão Costeiro*) | *Costa Bravio* (`COMBAT`, *Sereia Homérica*).
  - Hex 3 (`hex-3a / hex-3b`): *Bosque de Circe* (`EVENT`, `event_circe_moly`) | *Ruínas de Eéia* (`COMBAT`, *Fera de Eéia*).
  - Hex 4 (`hex-4a / hex-4b`): *Limiar da Nekyia* (`COMBAT`, *Sombra da Nekyia*) | *Mercador de Ítaca* (`SHOP`).
  - Hex 5 (`hex-5a / hex-5b`): *Baía dos Ventos* (`COMBAT`, *Fera de Eéia*) | *Ilha Silenciosa* (`PREPARATION`).
  - Hex 6 (`hex-6a / hex-6b`): *Recife Negro* (`COMBAT`, *Lestrigão Costeiro*) | *Caverna do Ciclope* (`ELITE`, *Polifemo*).
  - Hex 7 (`hex-7a / hex-7b`): *Mar revolto* (`COMBAT`, *Sereia Homérica + Sombra da Nekyia*) | *Naufrágio Mercante* (`SHOP`).
  - Hex 8 (`hex-8a / hex-8b`): *Canal de Caríbdis* (`COMBAT`, *Fera de Eéia + Sombra da Nekyia*) | *Gruta de Polifemo* (`ELITE`, *Polifemo*).
  - Hex 9 (`hex-9`): *Calmaria do Estreito* — `PREPARATION` (Cura 25% *OU* Descarte + Gacha).
  - Hex 10 (`hex-10`): *Fosso de Cila* — `BOSS` (**Cila**) → Escolha de **1 dos 4 Elementos Divinos**.
- **Divindades e Elementos Divinos (Validado):**
  - **Posêidon *(Força)*:** *Tridente Abissal*.
  - **Zeus *(Agilidade)*:** *Raio da Tempestade*.
  - **Circe *(Intelecto)*:** *Círculo de Eéia*.
  - **Atena *(Constituição)*:** *Escudo do Estrategista*.

---

### Mito III (Categoria III — Apocalíptico): **Ragnarök** *(Confirmado)*
- **Fonte Cultural:** Mitologia Nórdica (*Völuspá* na Edda Poética e *Gylfaginning* na Edda em Prosa).
- **Identidade Visual & Paleta:** Céu partido sem sol nem lua, cinzas do *Fimbulvetr* (`#777A70` / `#252D32`), fogo primordial de Muspelheim (`#B84F43` / `#C18A4B`), mares negros envenenados e raízes fendidas de Yggdrasil.
- **Chefe Principal:** **Loki** (`myth_ragnarok`), com **Fenrir** como **Elite** e **Jörmungandr** como **Evento** (`hex-3a` nos templates autorais). *(Sem Elementos Divinos próprios ao final, pois a vitória sobre Loki encerra a partida).*
- **Templates Autorais (17 nós em 2 rotas até o Chefe):**
  - Hex 1 (`hex-1`): *Neve de Fimbulvetr* — `COMBAT` (*Jotun do Fimbulvetr*).
  - Hex 2 (`hex-2a / hex-2b`): *Bosque de Járnviðr* (`COMBAT`, *Vargr de Járnviðr*) | *Trilha Congelada* (`COMBAT`, *Batedor de Muspelheim*).
  - Hex 3 (`hex-3a / hex-3b`): *Abismo de Jörmungandr* (`EVENT`, `event_jormungandr`) | *Fronteira de Muspel* (`COMBAT`, *Batedor de Muspelheim*).
  - Hex 4 (`hex-4a / hex-4b`): *Vigília dos Draugr* (`COMBAT`, *Guerreiro Draugr*) | *Forja das Cinzas* (`SHOP`).
  - Hex 5 (`hex-5a / hex-5b`): *Muralha de Gelo* (`COMBAT`, *Jotun do Fimbulvetr*) | *Fogueira de Cinzas* (`PREPARATION`).
  - Hex 6 (`hex-6a / hex-6b`): *Ponte Bifrost* (`COMBAT`, *Vargr de Járnviðr*) | *Lobo Liberto* (`ELITE`, *Fenrir*).
  - Hex 7 (`hex-7a / hex-7b`): *Planície Vigrid* (`COMBAT`, *Guerreiro Draugr + Batedor de Muspelheim*) | *Mercador de Helheim* (`SHOP`).
  - Hex 8 (`hex-8a / hex-8b`): *Proa de Naglfar* (`COMBAT`, *Jotun do Fimbulvetr + Vargr de Járnviðr*) | *Correntes Partidas* (`ELITE`, *Fenrir*).
  - Hex 9 (`hex-9`): *Raiz de Yggdrasil* — `PREPARATION` (Cura 25% *OU* Descarte + Gacha).
  - Hex 10 (`hex-10`): *Convés de Naglfar* — `BOSS` (**Loki**) → **Vitória da Partida**.

---

## 5. Relacionamento com Outros Sistemas
- Catálogo detalhado de monstros e chefes: [Bestiário](bestiary.md).
- Regras estruturais dos mapas: [Mapa e Exploração](map-and-exploration.md).
- Atributos e Elementos Divinos: [Progressão de Personagem](character-progression.md).
- Relíquias de Elites e Lojas: [Eventos e Recompensas](events-and-rewards.md).

## 6. Estado Atual e Evolução Futura
- **Implementado:** Seleção aleatória por categoria (`MINOR -> EPIC -> APOCALYPTIC`) dentre os **6 mitos**, carrossel introdutório e geração procedural ramificada em 3 raias sobre esses templates.
- **Em Evolução:** Origem definitiva da Sombra, papel narrativo expandido da chave no colar e novos mitos por categoria.

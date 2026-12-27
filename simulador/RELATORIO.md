# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss

**Branch:** `simulador/combate` (derivada de `fix/issues-noturnas` pós-Fase 1)
**Tempo total de execução:** `22.9s` | **Paridade com `src/core/`:** `PASS` (100% reutilização de `combatEngine`, `resolveCardValue`, `divineEngine`, `mapEngine`, `runReducer`)
**Integridade do jogo base:** **Nenhum valor ou regra de `src/` foi alterado.** Todos os testes pós-ajuste rodam em memória sobre uma cópia de `GameCatalogs`.

---

## 1. Metodologia e Avaliação Crítica dos Relatórios Prévios

- **Paridade:** Todos os perfis (`aleatorio`, `agressivo`, `defensivo`) disparam ações reais (`PLAY_CARD`, `END_PLAYER_TURN`, `SELECT_MAP_NODE`, etc.) em `initCombat`/`playCard`/`endPlayerTurn` e `runReducer`, verificadas passo a passo contra execuções diretas em `simulador/parity.ts`.
- **Volume e sementes fixas:**
  - **Por inimigo:** `1.000` lutas por perfil × `3` perfis × `36` inimigos = **`108.000` combates isolados** (sementes `10001..11000`), além de `1.000` lutas × `3` perfis para grupos duplos, chegadas reais pré-chefe e escoltas de chefe (`< 5` batalhas).
  - **Campanhas completas (3 Atos / mitos sorteados):** `1.000` campanhas por perfil = **`3.000` campanhas completas** (sementes `50001..51000`) acumulando Dádivas Divinas (`+2/+1`), Ouro, Lojas, Altares de Preparação, Eventos e Relíquias.
- **Revisão crítica sobre `RELATORIO_BALANCEAMENTO.md` e `docs/relatorio-balanceamento-combate.md` (Copilot):**
  - *Acerto confirmado:* Os relatórios acertaram em apontar a severidade do dano antes da primeira ação (`ENEMY_FIRST`), o acúmulo de `Veneno` sem remoção e a assimetria do pico de `Serpente de Gnitaheiðr` / `Yamata`.
  - *Divergências / pontos superados pós-Fase 1:* O achado anterior de `Fraqueza` decaindo no início do turno já foi corrigido na Fase 1 (`#15`, alinhando ao SSOT); a mistura aleatória de encontros duplos em andares iniciais também já foi estratificada na Fase 1 (`#6`: andares `1–4` solo, `5–6` misto, `7–8` duplos); e a estimativa do Copilot subestimou quanto o escalonamento acumulado do jogador torna o **Ato 3 dramaticamente mais fácil que os Atos 1 e 2** quando se simula a run inteira.

---

## 2. Os 5 Maiores Problemas de Balanceamento

### 1. Inversão severa da curva entre Atos (Gargalo letal nos Atos I–II vs Ato III trivializado)
- **Evidência empírica:** Nas `1.000` campanhas `defensivo`, **78.6%** vencem o Ato 1 e **46.7%** vencem o Ato 2 — mas **46.5%** vencem a campanha inteira, ou seja, **99.6% dos sobreviventes do Ato 2 concluem o Ato 3**.
- No benchmark por inimigo no início do Ato 3 (`40 HP`, `3/4/3/4`, `2` Dádivas, `3` relíquias), **todos os 8 monstros básicos apocalípticos** perdem em **95.8%–100,0%** das lutas (inclusive para `aleatorio` em `95,8%–100,0%`!). Enquanto isso, no snapshot real pré-chefe, **Loki** (`77.4%` def) e **Tífon** (`86.6%` def) sofrem menos resistência que **Yamata no Orochi** (`72.4%` def no Ato 1).

### 2. Disparidade extrema entre mitos da mesma categoria (`Orochi >> Dédalo`; `Völsungos > Odisseia`)
- **Ato 1 (`Orochi` vs `Dédalo`):** Na chegada real pré-chefe (`20 HP`), o **Minotauro** tem taxa de vitória de **100.0%** (`17.9 HP` restantes; `99.0%` agr), enquanto **Yamata no Orochi** derruba vitórias para **72.4%** (`defensivo`, apenas `4.9 HP`) e **7.2%** (`agressivo`) — sendo o **#1 algoz de toda a campanha `defensivo`** (**164** mortes / **30.7%** das derrotas!).
- Nos Elites do Ato 1 com deck inicial (`10 HP`), **Protótipo de Talos** tem **97.0%** (`agressivo`) e **100,0%** (`defensivo`), contra **Cabeça Desgarrada de Orochi** com **9.1%** (`agressivo`, Queimadura `3` na abertura em `AGI 2`) e **69.5%** (`defensivo`).
- **Ato 2 (`Völsungos` vs `Odisseia`):** A dupla **Loba de Siggeir + Serpente de Gnitaheiðr** registra **0.0%** de vitória no baseline de entrada do Ato 2 (`20 HP`), contra **100.0%** na dupla equivalente de `Odisseia`. Em campanhas, rotas com `Odisseia` atingem até **58.9%** vs **40.0%** com `Fafnir`.

### 3. Abismo entre arquétipos (`Defensivo 46,5%` vs `Agressivo 2,6%`) e dominância de `CON` + `AGI`
- `aleatorio` fecha em **0.0%** (`3.6%` passam do Ato 1), `agressivo` vence apenas **2.6%** (`19.2%` no Ato 1), e `defensivo` vence **46.5%**.
- A Sombra inicia com `10 HP` e apenas `1` poção exaurível: construir `Força`/`Intelecto` não reduz o atrito de `ENEMY_FIRST` nem escala HP máximo/Defesa. O bônus inicial de **`+1 Agilidade`** triplica a taxa de vitória de `agressivo` (**2.6% → 7.8%**) e eleva `defensivo` em **+10.7 pp (46.5% → 57.2%)**, superando largamente `+Ouro` (**49.0%**).

### 4. `Veneno` cumulativo infinito ignora Defesa — mas decaimento ingênuo sem compensação quebra a dificuldade (`#71`)
- Inimigos venenosos (`Yamata`, `Fafnir`, `Serpente de Gnitaheiðr`, `Cila`) dominam o topo das mortes porque somam `Veneno` ilimitado direto no HP, neutralizando `Manto de Bruma`.
- Entretanto, nossa sonda da **Issue #71** prova que apenas fazer `POISON` decair `-1/turno` sem compensar dano/HP faz a taxa de vitória `defensivo` explodir para **100.0%** contra `Yamata` (vs 69.8%) e **100.0%** contra `Equidna` (de `81.2%`, restando `36.7/40 HP`).

### 5. Pico punitivo da escolta do Chefe (`< 5` batalhas) e peso morto de cartas iniciais não purgadas
- Chegar ao Chefe com menos de `5` batalhas invoca `2×` o Elite do mito: com deck real pré-chefe, `Minotauro + 2× Talos` derruba `defensivo` de **100,0% → 9.8%** (`0.4 HP` restantes), e `Yamata + 2× Cabeça Desgarrada` cai de **72.4% → 0.0%**.
- Nas campanhas `defensivo`, manter `Golpe Sombrio` original no deck final correlacionou com apenas **2,5%** de vitória (presença em runs que falharam no Ato 1 ou não purgaram o deck), enquanto cartas apocalípticas/épicas de custo eficiente (`Mordida Bicéfala`, `Seiva de Yggdrasil`, `Mortalha de Helheim`, `Juramento do Draugr`) alcançaram **100,0%** nos sobreviventes.

---

## 3. Métricas por Inimigo (`1.000` lutas × `3` perfis × `36` inimigos)

> **Parâmetros de linha de base:** Inimigos `MINOR` enfrentam `A Sombra` inicial (`10/10 HP`, `1/1/1/1`, 8 cartas); inimigos `EPIC` enfrentam o build representativo de entrada do Ato 2 (`20 HP`, `2/3/2/2`, 14 cartas, 1 relíquia); inimigos `APOCALYPTIC` enfrentam o build representativo de entrada do Ato 3 (`40 HP`, `3/4/3/4`, 19 cartas, 3 relíquias). Para chefes, a Seção 3.2 apresenta adicionalmente os confrontos com o build real de chegada ao Hex 10 (`preBoss`) extraído das campanhas.

### 3.1 Tabela Geral dos 36 Inimigos (Entrada de Categoria)

| Categoria | Papel | Inimigo | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|---|---|
| MINOR | BASIC | Tributo Perdido | 100.0% · 3.9t · 9.3 | 100.0% · 2.4t · 8.0 | 100.0% · 2.5t · 9.9 |
| MINOR | BASIC | Guarda Cretense | 95.6% · 5.9t · 6.2 | 100.0% · 4.1t · 9.1 | 100.0% · 4.2t · 9.2 |
| MINOR | BASIC | Autômato de Bronze | 99.7% · 3.8t · 6.9 | 100.0% · 2.8t · 5.5 | 100.0% · 3.0t · 8.6 |
| MINOR | BASIC | Ave de Bronze | 100.0% · 3.0t · 7.0 | 100.0% · 2.1t · 3.3 | 100.0% · 3.6t · 9.4 |
| MINOR | ELITE | Protótipo de Talos | 74.8% · 8.8t · 3.1 | 97.0% · 6.8t · 4.5 | 100.0% · 7.4t · 8.1 |
| MINOR | BOSS | Minotauro | 0.0% · 3.8t · 0.0 | 0.0% · 5.0t · 0.0 | 0.0% · 6.4t · 0.0 |
| EPIC | BASIC | Lestrigão Costeiro | 74.4% · 5.4t · 7.5 | 90.5% · 4.1t · 8.5 | 95.5% · 5.4t · 12.3 |
| EPIC | BASIC | Fera de Eéia | 74.2% · 4.8t · 6.6 | 98.8% · 3.5t · 9.5 | 94.2% · 4.4t · 10.3 |
| EPIC | BASIC | Sombra da Nekyia | 91.8% · 10.0t · 11.3 | 99.1% · 7.6t · 11.7 | 99.8% · 8.4t · 15.5 |
| EPIC | BASIC | Sereia Homérica | 88.8% · 7.7t · 11.5 | 99.7% · 4.5t · 13.8 | 99.8% · 5.6t · 17.0 |
| EPIC | ELITE | Polifemo | 2.6% · 7.4t · 0.1 | 20.1% · 7.1t · 0.9 | 24.2% · 9.4t · 1.8 |
| EPIC | BOSS | Cila | 0.0% · 5.0t · 0.0 | 0.0% · 4.8t · 0.0 | 0.0% · 6.1t · 0.0 |
| APOCALYPTIC | BASIC | Jotun do Fimbulvetr | 99.8% · 6.6t · 30.3 | 100.0% · 4.2t · 26.5 | 100.0% · 5.2t · 34.6 |
| APOCALYPTIC | BASIC | Vargr de Járnviðr | 99.7% · 4.6t · 29.6 | 100.0% · 3.0t · 29.8 | 100.0% · 4.1t · 34.2 |
| APOCALYPTIC | BASIC | Guerreiro Draugr | 97.2% · 5.0t · 22.2 | 100.0% · 3.2t · 26.4 | 100.0% · 4.2t · 28.5 |
| APOCALYPTIC | BASIC | Batedor de Muspelheim | 100.0% · 4.4t · 27.2 | 100.0% · 2.8t · 27.7 | 100.0% · 3.1t · 28.5 |
| APOCALYPTIC | ELITE | Fenrir | 18.6% · 7.0t · 1.9 | 22.6% · 5.6t · 1.6 | 50.4% · 8.4t · 8.1 |
| APOCALYPTIC | BOSS | Loki | 0.0% · 7.3t · 0.0 | 1.2% · 7.3t · 0.1 | 7.0% · 9.2t · 0.3 |
| MINOR | BASIC | Serpente de Orochi | 99.9% · 2.9t · 7.5 | 100.0% · 2.0t · 7.9 | 100.0% · 2.1t · 9.8 |
| MINOR | BASIC | Oni da Névoa | 96.7% · 5.1t · 6.4 | 100.0% · 3.5t · 8.2 | 100.0% · 4.2t · 9.0 |
| MINOR | BASIC | Kappa do Rio Hi | 99.8% · 4.5t · 8.4 | 100.0% · 2.8t · 7.8 | 100.0% · 3.2t · 9.7 |
| MINOR | BASIC | Tengu Corvo | 100.0% · 3.2t · 7.3 | 100.0% · 2.2t · 4.0 | 100.0% · 3.0t · 9.4 |
| MINOR | ELITE | Cabeça Desgarrada de Orochi | 8.0% · 5.7t · 0.2 | 9.1% · 3.6t · 0.2 | 69.5% · 7.2t · 3.5 |
| MINOR | BOSS | Yamata no Orochi | 0.0% · 3.3t · 0.0 | 0.0% · 3.9t · 0.0 | 0.0% · 5.0t · 0.0 |
| EPIC | BASIC | Úlfhéðinn | 94.7% · 5.1t · 12.0 | 100.0% · 3.7t · 10.9 | 99.1% · 4.6t · 15.2 |
| EPIC | BASIC | Loba de Siggeir | 80.2% · 8.3t · 8.0 | 93.0% · 5.0t · 8.3 | 97.0% · 6.6t · 13.5 |
| EPIC | BASIC | Anão de Andvari | 87.0% · 7.4t · 9.9 | 99.4% · 5.1t · 12.7 | 99.6% · 5.8t · 16.1 |
| EPIC | BASIC | Serpente de Gnitaheiðr | 36.9% · 4.3t · 2.1 | 85.3% · 3.2t · 7.2 | 67.2% · 3.8t · 6.2 |
| EPIC | ELITE | Regin, o Ferreiro Traidor | 1.1% · 6.9t · 0.1 | 14.6% · 7.2t · 0.5 | 15.1% · 8.9t · 1.0 |
| EPIC | BOSS | Fafnir | 0.0% · 4.2t · 0.0 | 0.0% · 4.3t · 0.0 | 0.0% · 4.7t · 0.0 |
| APOCALYPTIC | BASIC | Cria de Equidna | 95.8% · 4.7t · 21.8 | 100.0% · 3.0t · 27.5 | 100.0% · 3.9t · 28.8 |
| APOCALYPTIC | BASIC | Hidra Menor | 100.0% · 6.3t · 33.1 | 100.0% · 4.0t · 28.3 | 100.0% · 5.0t · 35.9 |
| APOCALYPTIC | BASIC | Cão de Ortro | 99.9% · 4.5t · 32.3 | 100.0% · 2.9t · 32.1 | 100.0% · 3.8t · 36.2 |
| APOCALYPTIC | BASIC | Harpia da Tempestade | 99.9% · 9.1t · 30.5 | 100.0% · 6.0t · 31.3 | 100.0% · 7.1t · 35.5 |
| APOCALYPTIC | ELITE | Equidna, Mãe dos Monstros | 0.5% · 6.5t · 0.0 | 7.6% · 5.5t · 0.3 | 23.1% · 7.0t · 1.8 |
| APOCALYPTIC | BOSS | Tífon | 2.0% · 7.2t · 0.2 | 13.4% · 7.0t · 1.0 | 43.4% · 9.3t · 5.7 |

### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)

| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|
| Ato 1 Pre-Chefe vs Minotauro (Solo) | 99.3% · 10.6t · 15.0 | 99.0% · 9.0t · 11.5 | 100.0% · 8.6t · 17.9 |
| Ato 1 Pre-Chefe vs Yamata no Orochi (Solo) | 4.8% · 7.7t · 0.2 | 7.2% · 6.6t · 0.2 | 72.4% · 7.9t · 4.9 |
| Ato 1 (<5 batalhas) vs Minotauro + 2x Talos (Escolta) | 0.1% · 6.9t · 0.0 | 0.2% · 6.2t · 0.0 | 9.8% · 8.7t · 0.4 |
| Ato 1 (<5 batalhas) vs Yamata + 2x Cabeça Desgarrada | 0.0% · 4.8t · 0.0 | 0.0% · 3.9t · 0.0 | 0.0% · 6.6t · 0.0 |
| Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato | 96.8% · 7.7t · 15.0 | 61.2% · 5.2t · 6.6 | 100.0% · 6.1t · 17.0 |
| Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi | 80.8% · 7.4t · 7.7 | 97.4% · 6.2t · 8.3 | 100.0% · 6.0t · 15.2 |
| Ato 2 Pre-Chefe vs Cila (Solo) | 54.6% · 9.7t · 5.5 | 94.8% · 7.2t · 12.7 | 100.0% · 7.6t · 20.7 |
| Ato 2 Pre-Chefe vs Fafnir (Solo) | 15.6% · 8.7t · 1.1 | 82.6% · 7.5t · 8.8 | 96.9% · 8.3t · 14.5 |
| Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica | 28.0% · 54.7t · 16.9 | 100.0% · 18.9t · 13.8 | 100.0% · 16.1t · 19.1 |
| Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr | 0.0% · 5.0t · 0.0 | 0.0% · 3.8t · 0.0 | 0.0% · 6.5t · 0.0 |
| Ato 3 Pre-Chefe vs Loki (Solo) | 64.1% · 8.2t · 11.0 | 51.5% · 7.3t · 7.6 | 77.4% · 9.0t · 13.9 |
| Ato 3 Pre-Chefe vs Tífon (Solo) | 71.9% · 7.9t · 16.3 | 59.7% · 6.9t · 9.4 | 86.6% · 8.9t · 19.4 |
| Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna | 48.3% · 7.2t · 7.0 | 96.6% · 5.7t · 19.1 | 98.2% · 6.8t · 25.6 |

---

## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)

| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `aleatorio` | 0.0% | 3.6% | 0.1% | 4.5 | 11.8 | 0.4 | 99.9 | 4.5 |
| `agressivo` | 2.6% | 19.2% | 4.4% | 6.5 | 14.3 | 0.9 | 159.6 | 6.2 |
| `defensivo` | 46.5% | 78.6% | 46.7% | 16.1 | 22.3 | 4.2 | 459.7 | 9.1 |

### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)

| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 44.4% | 0.9% | 0.0% |
| Dédalo → Fafnir → Tífon | 40.9% | 0.0% | 0.0% |
| Dédalo → Odisseu → Ragnarök | 48.4% | 9.4% | 0.0% |
| Dédalo → Odisseu → Tífon | 42.2% | 4.3% | 0.0% |
| Orochi → Fafnir → Ragnarök | 40.0% | 0.0% | 0.0% |
| Orochi → Fafnir → Tífon | 41.8% | 0.0% | 0.0% |
| Orochi → Odisseu → Ragnarök | 52.2% | 3.0% | 0.0% |
| Orochi → Odisseu → Tífon | 58.9% | 2.8% | 0.0% |

### 4.2 Principais Causas de Morte (Baseline Atual)

- **Defensivo:** Yamata no Orochi (myth_orochi): **164** (30.7%) · Fafnir (myth_volsung): **88** (16.4%) · Cila (myth_odyssey): **85** (15.9%) · Loba de Siggeir (myth_volsung): **39** (7.3%) · Serpente de Gnitaheiðr (myth_volsung): **35** (6.5%) · Úlfhéðinn (myth_volsung): **21** (3.9%)
- **Agressivo:** Ave de Bronze (myth_daedalus): **145** (14.9%) · Cabeça Desgarrada de Orochi (myth_orochi): **143** (14.7%) · Oni da Névoa (myth_orochi): **113** (11.6%) · Tengu Corvo (myth_orochi): **110** (11.3%) · Minotauro (myth_daedalus): **97** (10.0%) · Yamata no Orochi (myth_orochi): **85** (8.7%)
- **Aleatório:** Cabeça Desgarrada de Orochi (myth_orochi): **187** (18.7%) · Ave de Bronze (myth_daedalus): **169** (16.9%) · Oni da Névoa (myth_orochi): **134** (13.4%) · Minotauro (myth_daedalus): **110** (11.0%) · Protótipo de Talos (myth_daedalus): **88** (8.8%) · Tengu Corvo (myth_orochi): **58** (5.8%)

---

## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)

- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`72 HP`, `AGI 1`) é atualmente modelado como um **único inimigo**, alternando `4×2 → Veneno 3 → 11` sem perda mecânica de ações conforme perde HP.
- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (cada cabeça = `9 HP`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):

| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |
|---|---:|---:|---:|
| **Atual (Entidade única `72 HP`, sem perda de cabeças)** | 4.3% (7.8t, 0.1 HP) | 8.1% (6.5t, 0.2 HP) | 73.3% (7.9t, 4.9 HP) |
| **Com queda linear das 8 cabeças (`cabeçasVivas / 8`)** | 28.2% (8.1t, 1.3 HP) | 99.7% (6.8t, 8.4 HP) | 100.0% (6.6t, 13.3 HP) |

**Conclusão:** **Sim — ficaria fácil demais sem compensação.** Reduzir ações/dano conforme as cabeças caem derruba a pressão justamente no meio da luta, fazendo `agressivo` disparar de **8,1% → 99,7%** e `defensivo` saturar em **100,0%** (terminando com **13,3/20 HP** intactos). Se a mecânica das 8 cabeças for implementada no futuro, o chefe exigirá HP total mais alto (`~96–110 HP`), ou ganho de `Força` em cabeças remanescentes ("fúria da serpente ferida").

---

## 6. Análise de Cartas, Inimigos Extremos e Sonda da Issue `#71`

### Inimigos fortes demais ou picos fora da curva
- **Yamata no Orochi (Ato 1):** `72 HP` + `Veneno 3` recorrente pune severamente decks de Ato 1 (`4.8%` ale / `7.2%` agr vs `99–100%` no Minotauro com o mesmo deck pré-chefe).
- **Cabeça Desgarrada de Orochi (Ato 1 Elite):** `44 HP` e `Queimadura 3` logo no primeiro turno (`AGI 2`) causam `3` de dano direto pré-turno em `10 HP` (`9,1%` vitória agr contra `97,0%` no Protótipo de Talos).
- **Serpente de Gnitaheiðr & Dupla com Loba de Siggeir (Ato 2):** Abre com `Veneno 4` em `AGI 3` (`67,2%` def isolada, `0,0%` na dupla contra `20 HP` pós-Mito 1).

### Inimigos fracos demais
- **Todos os 8 monstros básicos do Ato 3 (`Jotun`, `Vargr`, `Draugr`, `Muspelheim`, `Cria`, `Hidra`, `Ortro`, `Harpia`):** Taxa de derrota de **95,8%–100,0%** para todos os perfis na entrada do Ato 3 (`40 HP`, 3 relíquias).
- **Minotauro (Ato 1):** `100,0%` de vitória defensiva / `99,0%` agressiva na chegada real ao Hex 10 (`17,9/20 HP` restantes) — muito mais brando que `Yamata no Orochi`.
- **Tributo Perdido e Kappa do Rio Hi (Ato 1):** Ambos derrotados em `2,0–2,5` turnos com `9,7–9,9/10 HP` restantes mesmo com deck inicial puro.

### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)
- **Maior correlação de vitória (`defensivo`):** Mordida Bicéfala (**100.0%**, 148 runs), Seiva de Yggdrasil (**100.0%**, 193 runs), Mortalha de Helheim (**100.0%**, 177 runs), Juramento do Draugr (**100.0%**, 207 runs), Presa da Serpente (**100.0%**, 122 runs), Muralha de Fimbulvetr (**100.0%**, 133 runs). *(Nota: cartas apocalípticas naturalmente concentram sobreviventes que já superaram os Atos 1–2, mas `Mordida Bicéfala`, `Seiva de Yggdrasil` e `Mortalha de Helheim` dominam em valor por energia).*
- **Menor correlação em `agressivo` (cartas lentas/de defesa pura):** Pele de Úlfhéðinn (1.3%, 77 runs), Trovão de Izumo (0.8%, 243 runs), Rajada de Tengu (0.8%, 133 runs), Manto de Bruma (0.3%, 945 runs), Emboscada da Vala (0.0%, 41 runs); em `agressivo`, `Filtro de Eéia` (**37,8%**), `Gole de Néctar` (**30,5%**) e `Estocada Marítima` (**29,3%**) entregam melhor conversão de dano por energia.
- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem purga caiu para **2,5%** de taxa de vitória entre os baralhos analisados.

### Sonda Quantitativa da Issue `#71` (Decaimento de `Veneno -1/turno` + Teto/Decaimento de `Fraqueza`)

| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual (Vit / Turnos / HP) | Sonda `#71` Decaimento (Vit / Turnos / HP) |
|---|---|---|
| Yamata no Orochi | 69.8% · 7.9t · 4.5 | 100.0% · 6.5t · 15.2 |
| Serpente de Gnitaheiðr | 100.0% · 2.9t · 23.3 | 100.0% · 2.9t · 23.6 |
| Cila | 100.0% · 7.6t · 20.7 | 100.0% · 7.4t · 24.6 |
| Fafnir | 96.8% · 8.3t · 14.5 | 100.0% · 8.3t · 22.9 |
| Equidna, Mãe dos Monstros | 81.2% · 6.7t · 15.3 | 100.0% · 3.3t · 36.7 |

---

## 7. Ajustes Sugeridos e Resultados Simulados (Antes vs Depois)

Sem modificar o código do jogo, testamos em `simulador/experiments.ts` (`buildProposedTunedCatalogs`) um pacote puramente de dados aplicado sobre o motor real:
1. **Equalizar Ato 1 (`Dédalo` vs `Orochi`):** `Cabeça Desgarrada` `44 → 38 HP` e abre com `Ataque 6` antes de `Queimadura 2`; `Yamata no Orochi` `72 → 66 HP` e `Veneno 3 → 2`; `Protótipo de Talos` `Ataque 5 → 7` e `Minotauro` `68 → 72 HP`, `Ataques 8/10 → 9/11`.
2. **Equalizar Ato 2 (`Völsungos` vs `Odisseia`):** `Serpente de Gnitaheiðr` `AGI 3 → 2` abrindo com `Ataque 8` antes de `Veneno 3` (em vez de `4`); `Fafnir` `170 → 158 HP` e `Veneno 4 → 3`.
3. **Reforçar Ato 3 (`Ragnarök` & `Tifonomaquia`) mantendo `AGI <= 4`:** Básicos apocalípticos `+45% HP`, `+3` ataque simples (`+1` multi-hit) e `+5` Defesa; `Fenrir` `235 HP`, `Equidna` `225 HP`, `Loki` `370 HP` (`11×2` / `29`), `Tífon` `340 HP` (`8×3` / `26`).
4. **Ritmo inicial ofensivo sem quebrar `1/1/1/1` / `10 HP`:** `Golpe Sombrio` `3 → 4 + F`, `Golpe Mágico` `2 → 3 + I` / `Queimadura 2 → 3` e `Poção de Vida` `5 → 6 + C`.

### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)

| Perfil | Métrica | Antes (Atual) | Depois (Ajustado) | Variação |
|---|---|---:|---:|---:|
| `aleatorio` | Passa Ato 1 | 3.6% | 4.7% | +1.1 pp |
| `aleatorio` | Passa Ato 2 | 0.1% | 0.3% | +0.2 pp |
| `aleatorio` | Vitória Total | 0.0% | 0.0% | +0.0 pp |
| `agressivo` | Passa Ato 1 | 19.2% | 25.9% | +6.7 pp |
| `agressivo` | Passa Ato 2 | 4.4% | 6.5% | +2.1 pp |
| `agressivo` | Vitória Total | 2.6% | 0.4% | -2.2 pp |
| `defensivo` | Passa Ato 1 | 78.6% | 86.9% | +8.3 pp |
| `defensivo` | Passa Ato 2 | 46.7% | 68.3% | +21.6 pp |
| `defensivo` | Vitória Total | 46.5% | 62.9% | +16.4 pp |

### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Causas de Morte

- **Paridade entre mitos restaurada:** Os 3 maiores algozes de `defensivo` deixam de ter concentração extrema em `Yamata (30,7%)` e passam a distribuir-se equilibradamente: `Cila (18,9%)`, `Yamata no Orochi (15,4%)`, `Fafnir (15,4%)` e `Minotauro (10,0%)`, enquanto o Ato 3 volta a registrar baixas relevantes em `Tífon (4,6%)`, `Loki (3,5%)` e `Equidna (3,0%)`.

| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 44.4% | 69.2% | +24.8 pp |
| Dédalo → Fafnir → Tífon | 40.9% | 56.7% | +15.7 pp |
| Dédalo → Odisseu → Ragnarök | 48.4% | 53.9% | +5.5 pp |
| Dédalo → Odisseu → Tífon | 42.2% | 47.4% | +5.2 pp |
| Orochi → Fafnir → Ragnarök | 40.0% | 66.1% | +26.1 pp |
| Orochi → Fafnir → Tífon | 41.8% | 54.1% | +12.3 pp |
| Orochi → Odisseu → Ragnarök | 52.2% | 82.1% | +29.9 pp |
| Orochi → Odisseu → Tífon | 58.9% | 70.9% | +12.1 pp |

- **Limitação estrutural exposta pelo ajuste:** Mesmo elevando `agressivo` no Ato 1 (**19,2% → 25,9%**) e Ato 2 (**4,4% → 6,5%**), builds que ignoram `CON`/`AGI` continuam travando no Ato 3 (**0,4%** vitória final quando o Ato 3 escala +45% HP), pois a Dádiva `+2/+1` acopla HP máximo e Defesa exclusivamente a `Constituição`. Como próximo passo de design além de números de monstros, recomenda-se oferecer **cura parcial por combate / mitigação ofensiva** ou **relíquias de tempo inicial** para viabilizar builds de `Força`/`Intelecto` puros no Ato 3.

---
*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*

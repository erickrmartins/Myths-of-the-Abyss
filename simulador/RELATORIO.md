# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss

**Linha de Base:** Código atual pós-`#71` (`#93`, `#94`) | **Meta Oficial:** `aleatorio <= 1%` · `agressivo 20%–30%` · `defensivo 35%–45%`
**Tempo total de execução:** `30.14s` | **Paridade com `src/core/`:** `PASS` (100% reutilização de `combatEngine`, `resolveCardValue`, `divineEngine`, `mapEngine`, `runReducer`)
**Integridade do jogo base:** Medição de linha de base antes dos ajustes de balanceamento (`#95–#99`). Experimentos futuros em memória via `buildProposedTunedCatalogs`.

---

## 1. Metodologia e Avaliação Crítica dos Relatórios Prévios

- **Paridade:** Todos os perfis (`aleatorio`, `agressivo`, `defensivo`) disparam ações reais (`PLAY_CARD`, `END_PLAYER_TURN`, `SELECT_MAP_NODE`, etc.) em `initCombat`/`playCard`/`endPlayerTurn` e `runReducer`, verificadas passo a passo contra execuções diretas em `simulador/parity.ts`.
- **Volume e sementes fixas:**
  - **Por inimigo:** `1.000` lutas por perfil × `3` perfis × `36` inimigos = **`108.000` combates isolados** (sementes `10001..11000`), além de `1.000` lutas × `3` perfis para grupos duplos, chegadas reais pré-chefe e escoltas de chefe (`< 5` batalhas).
  - **Campanhas completas (3 Atos / mitos sorteados):** `1.000` campanhas por perfil = **`3.000` campanhas completas** (sementes `50001..51000`) acumulando Dádivas Divinas (`+2/+1`), Ouro, Lojas, Altares de Preparação, Eventos e Relíquias.
- **Revisão crítica pós-`#71` e correção `#93`:**
  - O motor real já aplica `WEAK` proporcional (`-20%/pilha`, máx. `-50%`) e teto de `POISON` na Sombra (`max(3, floor(maxHp × 0,2))`).
  - Corrigido em `simulador/engine.ts` o bug `#93` onde cantrips de custo `0` encerravam o turno em `simulateSingleCombat`, restaurando fidelidade integral das tabelas 3.1 e 3.2.

---

## 2. Os 5 Maiores Problemas de Balanceamento (Linha de Base Atual)

### 1. Inversão severa da curva entre Atos (Ato III trivializado vs meta Roguelite)
- **Evidência empírica:** Nas `1.000` campanhas `defensivo`, **82.4%** vencem o Ato 1 e **59.9%** vencem o Ato 2 — e **59.4%** vencem a campanha inteira (acima da meta de `35%–45%`), ou seja, **99.2% dos sobreviventes do Ato 2 concluem o Ato 3**.
- No benchmark por inimigo na entrada do Ato 3, **todos os 8 monstros básicos apocalípticos** perdem em **99.8%–100,0%** para todos os perfis, enquanto no snapshot pré-chefe **Loki** (`100.0%` def / `100.0%` agr) e **Tífon** (`100.0%` def / `100.0%` agr, restando `45.0/50 HP`) não oferecem pressão compatível.

### 2. Disparidade entre mitos da mesma categoria (`Orochi >> Dédalo`; `Völsungos` vs `Odisseia`)
- **Ato 1 (`Orochi` vs `Dédalo`):** Na chegada real pré-chefe, **Minotauro** dá **100.0%** (`19.7 HP` restantes), enquanto **Yamata no Orochi** responde pelo **#1 posto de derrotas `defensivo`** (**127** mortes / **31.3%** das derrotas!).
- Nos Elites do Ato 1 com deck inicial (`10 HP`), **Protótipo de Talos** tem **97.0%** (`agressivo`) e **100,0%** (`defensivo`), contra **Cabeça Desgarrada de Orochi** com **9.1%** (`agressivo`, Queimadura `3` em `AGI 2`) e **69.5%** (`defensivo`).
- **Ato 2 & Rotas:** A dupla **Loba de Siggeir + Serpente de Gnitaheiðr** registra **63.9%** (`agressivo`) e **96.4%** (`defensivo`), contra **100,0%** na dupla equivalente de `Odisseia`. Nas 8 combinações de rotas `defensivo`, a vitória varia entre **51.2%** e **66.0%**.

### 3. Abismo entre arquétipos (`Defensivo 59.4%` vs `Agressivo 3.0%`) e dominância de `CON` + `AGI`
- `aleatorio` fecha em **0.1%** (`4.8%` passam do Ato 1), `agressivo` vence apenas **3.0%** (muito abaixo da meta `20%–30%`), e `defensivo` vence **59.4%** (acima da meta `35%–45%`).
- O bônus inicial **`+1 Agilidade`** eleva `agressivo` de **3.0% → 10.0%** e `defensivo` de **59.4% → 69.6%**, superando largamente `+15 Ouro` (**61.2%**).

### 4. Impacto desigual do teto de `Veneno` pós-`#71` nos chefes (`Yamata`, `Cila`, `Fafnir`, `Equidna`)
- Com o teto ativo de `POISON` (`max(3, floor(maxHp × 0,2))`), `defensivo` isolado contra os principais inimigos venenosos já atinge até **100.0%** com o snapshot pré-chefe, exigindo compensação de dificuldade caso se adote a meta Roguelite Desafiador (`35%–45%`).

### 5. Escolta desigual do Chefe (`< 5` batalhas) e peso morto de `Golpe Sombrio`
- Chegar ao Chefe com menos de `5` batalhas invoca `2×` o Elite do mito: `Minotauro + 2× Talos` registra **100.0%** (`defensivo`, `17.3 HP`), enquanto `Yamata + 2× Cabeça Desgarrada` cai para **1.8%**.
- Nas campanhas `defensivo`, manter `Golpe Sombrio` original no deck final correlacionou com apenas **4.3%** de vitória (279 runs), e cartas de `Dédalo` dominam a base inferior da tabela de eficiência.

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
| EPIC | BASIC | Lestrigão Costeiro | 95.5% · 4.9t · 12.0 | 99.7% · 3.5t · 13.2 | 100.0% · 4.0t · 17.3 |
| EPIC | BASIC | Fera de Eéia | 98.9% · 4.3t · 11.2 | 100.0% · 3.0t · 13.2 | 100.0% · 3.2t · 16.1 |
| EPIC | BASIC | Sombra da Nekyia | 100.0% · 6.2t · 16.1 | 100.0% · 4.3t · 14.4 | 100.0% · 4.7t · 18.7 |
| EPIC | BASIC | Sereia Homérica | 99.1% · 5.4t · 15.6 | 100.0% · 3.4t · 16.0 | 100.0% · 3.6t · 19.0 |
| EPIC | ELITE | Polifemo | 12.3% · 8.0t · 0.8 | 65.6% · 7.7t · 3.1 | 89.8% · 9.3t · 11.2 |
| EPIC | BOSS | Cila | 0.0% · 5.6t · 0.0 | 0.0% · 5.5t · 0.0 | 0.0% · 7.8t · 0.0 |
| APOCALYPTIC | BASIC | Jotun do Fimbulvetr | 100.0% · 5.8t · 34.6 | 100.0% · 3.9t · 30.8 | 100.0% · 4.2t · 39.2 |
| APOCALYPTIC | BASIC | Vargr de Járnviðr | 100.0% · 4.1t · 34.4 | 100.0% · 2.8t · 32.5 | 100.0% · 3.2t · 39.5 |
| APOCALYPTIC | BASIC | Guerreiro Draugr | 99.9% · 4.5t · 28.3 | 100.0% · 3.0t · 30.0 | 100.0% · 3.3t · 35.7 |
| APOCALYPTIC | BASIC | Batedor de Muspelheim | 100.0% · 4.0t · 29.7 | 100.0% · 2.7t · 29.9 | 100.0% · 2.9t · 30.1 |
| APOCALYPTIC | ELITE | Fenrir | 81.4% · 8.4t · 15.4 | 96.0% · 6.2t · 13.1 | 99.8% · 7.3t · 33.6 |
| APOCALYPTIC | BOSS | Loki | 0.1% · 8.9t · 0.0 | 13.7% · 9.2t · 0.6 | 58.0% · 10.5t · 4.4 |
| MINOR | BASIC | Serpente de Orochi | 99.9% · 2.9t · 7.5 | 100.0% · 2.0t · 7.9 | 100.0% · 2.1t · 9.8 |
| MINOR | BASIC | Oni da Névoa | 96.7% · 5.1t · 6.4 | 100.0% · 3.5t · 8.2 | 100.0% · 4.2t · 9.0 |
| MINOR | BASIC | Kappa do Rio Hi | 100.0% · 4.4t · 8.5 | 100.0% · 2.8t · 7.8 | 100.0% · 3.2t · 9.7 |
| MINOR | BASIC | Tengu Corvo | 100.0% · 3.2t · 7.3 | 100.0% · 2.2t · 4.0 | 100.0% · 3.0t · 9.4 |
| MINOR | ELITE | Cabeça Desgarrada de Orochi | 8.0% · 5.7t · 0.2 | 9.1% · 3.6t · 0.2 | 69.5% · 7.2t · 3.5 |
| MINOR | BOSS | Yamata no Orochi | 0.0% · 3.3t · 0.0 | 0.0% · 3.9t · 0.0 | 0.0% · 5.1t · 0.0 |
| EPIC | BASIC | Úlfhéðinn | 99.7% · 4.4t · 15.2 | 99.9% · 3.1t · 15.1 | 100.0% · 3.5t · 18.8 |
| EPIC | BASIC | Loba de Siggeir | 97.6% · 5.8t · 12.3 | 100.0% · 3.8t · 9.5 | 100.0% · 4.3t · 17.8 |
| EPIC | BASIC | Anão de Andvari | 96.1% · 6.4t · 12.6 | 100.0% · 4.6t · 17.3 | 100.0% · 4.7t · 18.4 |
| EPIC | BASIC | Serpente de Gnitaheiðr | 91.7% · 4.1t · 7.7 | 99.9% · 2.9t · 9.7 | 99.9% · 3.1t · 12.9 |
| EPIC | ELITE | Regin, o Ferreiro Traidor | 7.4% · 7.5t · 0.4 | 53.2% · 7.6t · 2.2 | 84.0% · 9.3t · 9.5 |
| EPIC | BOSS | Fafnir | 0.0% · 4.4t · 0.0 | 0.0% · 4.8t · 0.0 | 0.0% · 5.6t · 0.0 |
| APOCALYPTIC | BASIC | Cria de Equidna | 99.8% · 4.2t · 27.5 | 100.0% · 2.8t · 30.4 | 100.0% · 3.1t · 35.1 |
| APOCALYPTIC | BASIC | Hidra Menor | 100.0% · 5.6t · 35.3 | 100.0% · 3.7t · 31.8 | 100.0% · 4.1t · 39.4 |
| APOCALYPTIC | BASIC | Cão de Ortro | 100.0% · 4.0t · 36.1 | 100.0% · 2.7t · 34.1 | 100.0% · 3.0t · 39.7 |
| APOCALYPTIC | BASIC | Harpia da Tempestade | 100.0% · 6.3t · 35.7 | 100.0% · 4.5t · 35.2 | 100.0% · 4.9t · 39.5 |
| APOCALYPTIC | ELITE | Equidna, Mãe dos Monstros | 8.0% · 7.2t · 0.4 | 41.4% · 6.0t · 2.9 | 90.9% · 7.0t · 11.9 |
| APOCALYPTIC | BOSS | Tífon | 21.7% · 9.8t · 2.0 | 84.3% · 9.1t · 9.7 | 98.2% · 10.0t · 23.3 |

### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)

| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|
| Ato 1 Pre-Chefe vs Minotauro (Solo) | 100.0% · 9.0t · 19.0 | 100.0% · 5.4t · 17.2 | 100.0% · 5.8t · 19.7 |
| Ato 1 Pre-Chefe vs Yamata no Orochi (Solo) | 49.5% · 8.0t · 2.6 | 98.3% · 5.4t · 8.4 | 100.0% · 5.6t · 13.8 |
| Ato 1 (<5 batalhas) vs Minotauro + 2x Talos (Escolta) | 74.9% · 13.1t · 8.8 | 83.4% · 8.5t · 9.5 | 100.0% · 10.3t · 17.3 |
| Ato 1 (<5 batalhas) vs Yamata + 2x Cabeça Desgarrada | 0.0% · 6.0t · 0.0 | 0.0% · 4.9t · 0.0 | 1.8% · 7.8t · 0.0 |
| Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato | 100.0% · 4.9t · 17.8 | 100.0% · 2.8t · 15.2 | 100.0% · 3.1t · 15.1 |
| Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi | 100.0% · 4.5t · 16.7 | 100.0% · 2.7t · 17.1 | 100.0% · 3.1t · 17.9 |
| Ato 2 Pre-Chefe vs Cila (Solo) | 82.6% · 8.3t · 9.0 | 100.0% · 6.8t · 15.5 | 99.9% · 6.9t · 20.2 |
| Ato 2 Pre-Chefe vs Fafnir (Solo) | 83.2% · 8.5t · 7.9 | 99.6% · 7.0t · 14.2 | 99.9% · 7.1t · 18.8 |
| Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica | 100.0% · 11.1t · 19.1 | 100.0% · 7.0t · 16.8 | 100.0% · 7.4t · 19.9 |
| Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr | 0.6% · 7.3t · 0.0 | 63.9% · 6.3t · 3.5 | 96.4% · 7.4t · 4.9 |
| Ato 3 Pre-Chefe vs Loki (Solo) | 98.1% · 9.3t · 26.7 | 100.0% · 7.7t · 30.2 | 100.0% · 7.9t · 38.5 |
| Ato 3 Pre-Chefe vs Tífon (Solo) | 100.0% · 8.9t · 42.9 | 100.0% · 7.2t · 41.1 | 100.0% · 7.4t · 45.0 |
| Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna | 80.9% · 7.0t · 13.7 | 99.5% · 6.4t · 22.8 | 99.1% · 6.8t · 29.5 |

---

## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)

| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `aleatorio` | 0.1% | 4.8% | 0.3% | 4.7 | 11.9 | 0.5 | 104.1 | 4.7 |
| `agressivo` | 3.0% | 19.9% | 5.0% | 6.7 | 14.4 | 1.0 | 164.2 | 6.1 |
| `defensivo` | 59.4% | 82.4% | 59.9% | 17.6 | 23.7 | 4.6 | 511.3 | 9.9 |

### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)

| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 54.7% | 2.6% | 0.0% |
| Dédalo → Fafnir → Tífon | 51.2% | 0.0% | 0.0% |
| Dédalo → Odisseu → Ragnarök | 60.9% | 7.0% | 0.0% |
| Dédalo → Odisseu → Tífon | 62.9% | 6.9% | 0.0% |
| Orochi → Fafnir → Ragnarök | 58.3% | 0.0% | 0.0% |
| Orochi → Fafnir → Tífon | 62.3% | 0.0% | 0.0% |
| Orochi → Odisseu → Ragnarök | 58.2% | 4.5% | 0.0% |
| Orochi → Odisseu → Tífon | 66.0% | 2.8% | 0.7% |

### 4.2 Principais Causas de Morte (Baseline Atual)

- **Defensivo:** Yamata no Orochi (myth_orochi): **127** (31.3%) · Cila (myth_odyssey): **62** (15.3%) · Fafnir (myth_volsung): **55** (13.5%) · Loba de Siggeir (myth_volsung): **48** (11.8%) · Sombra da Nekyia (myth_odyssey): **20** (4.9%) · Serpente de Gnitaheiðr (myth_volsung): **16** (3.9%)
- **Agressivo:** Ave de Bronze (myth_daedalus): **145** (14.9%) · Cabeça Desgarrada de Orochi (myth_orochi): **144** (14.8%) · Oni da Névoa (myth_orochi): **109** (11.2%) · Tengu Corvo (myth_orochi): **108** (11.1%) · Minotauro (myth_daedalus): **92** (9.5%) · Yamata no Orochi (myth_orochi): **85** (8.8%)
- **Aleatório:** Cabeça Desgarrada de Orochi (myth_orochi): **185** (18.5%) · Ave de Bronze (myth_daedalus): **170** (17.0%) · Oni da Névoa (myth_orochi): **130** (13.0%) · Minotauro (myth_daedalus): **102** (10.2%) · Protótipo de Talos (myth_daedalus): **88** (8.8%) · Tengu Corvo (myth_orochi): **61** (6.1%)

---

## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)

- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`72 HP`, `AGI 1`) é atualmente modelado como um **único inimigo**, alternando `4×2 → Veneno 3 → 11` sem perda mecânica de ações conforme perde HP.
- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (cada cabeça = `9 HP`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):

| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |
|---|---:|---:|---:|
| **Atual (Entidade única `72 HP`, sem perda de cabeças)** | 49.7% (7.9t, 2.7 HP) | 98.5% (5.4t, 8.4 HP) | 100.0% (5.6t, 13.9 HP) |
| **Com queda linear das 8 cabeças (`cabeçasVivas / 8`)** | 58.1% (8.0t, 3.8 HP) | 100.0% (5.4t, 12.0 HP) | 100.0% (5.6t, 15.1 HP) |

**Conclusão (Decisão #101 Opção A):** Manter como **entidade única** (`yamata_no_orochi`), pois reduzir dano/ações conforme as cabeças caem eleva `aleatorio` de **49.7% → 58.1%** e deixa o chefe ainda mais permissivo (`15.1/20 HP` restantes) sem compensação adicional.

---

## 6. Análise de Cartas, Inimigos Extremos e Comparação de Status (`#71`)

### Inimigos mais punitivos vs mais brandos na linha de base
- **Cabeça Desgarrada de Orochi (Ato 1 Elite):** `44 HP`, `AGI 2`, abre com `Queimadura 3` (9.1% vit `agressivo` contra 97.0% em `Protótipo de Talos`).
- **Yamata vs Minotauro pré-chefe (Ato 1):** `Yamata` (49.5% ale / 98.3% agr / 100.0% def) concentra **127** mortes `defensivo` na campanha vs `Minotauro` (100.0%, 19.7 HP).
- **Dupla de Völsungos (Ato 2):** `Serpente de Gnitaheiðr` isolada tem 99.9% def, mas em dupla com `Loba de Siggeir` cai para 0.6% ale / 63.9% agr / 96.4% def.
- **Ato 3 trivializado (99.8%–100,0% nos 8 básicos):** `Loki` (100.0% agr / 100.0% def) e `Tífon` (100.0% agr / 100.0% def, 45.0/50 HP).
- **Introdutórios leves no Ato 1:** `Tributo Perdido` (9.9/10 HP, 2.5t) e `Kappa do Rio Hi` (9.7/10 HP, 3.2t).

### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)
- **Maior correlação de vitória (`defensivo`):** Sopro das Cinzas (**100.0%**, 51 runs), Mordida Bicéfala (**100.0%**, 199 runs), Presa da Serpente (**100.0%**, 147 runs), Fenda da Bifrost (**100.0%**, 97 runs), Tempestade Rúnica (**100.0%**, 43 runs), Névoa da Cilícia (**100.0%**, 136 runs).
- **Menor correlação em `agressivo`:** Presa da Névoa (2.3%, 394 runs), Rajada de Tengu (1.5%, 131 runs), Corte Tempestuoso (1.5%, 136 runs), Lâmina de Bronze (1.3%, 155 runs), Manto de Bruma (0.5%, 947 runs); no topo `agressivo`: Gole de Néctar (**31.4%**), Estocada Marítima (**31.2%**), Lança de Relâmpago (**31.1%**).
- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem expurgo caiu para **4.3%** de taxa de vitória (279 runs `defensivo`).

### Comparação de Sensibilidade: Regra Atual pós-`#71` vs Sonda Histórica de Decaimento

| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual `main` (Vit / Turnos / HP) | Sonda Decaimento `-1/turno` (Vit / Turnos / HP) |
|---|---|---|
| Yamata no Orochi | 100.0% · 5.6t · 13.4 | 100.0% · 5.5t · 15.2 |
| Serpente de Gnitaheiðr | 100.0% · 2.9t · 25.9 | 100.0% · 2.9t · 26.2 |
| Cila | 100.0% · 6.8t · 20.5 | 100.0% · 6.8t · 24.4 |
| Fafnir | 100.0% · 7.1t · 19.1 | 100.0% · 7.1t · 24.3 |
| Equidna, Mãe dos Monstros | 100.0% · 5.6t · 38.3 | 100.0% · 5.6t · 40.9 |

---

## 7. Experimento em Memória (`buildProposedTunedCatalogs`) — Antes vs Depois

Comparação automática executada com as sementes idênticas de campanha (`1.000` runs/perfil) contra a meta oficial (`aleatorio <= 1%`, `agressivo 20%–30%`, `defensivo 35%–45%`):

### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)

| Perfil | Métrica | Antes | Depois | Variação |
|---|---|---:|---:|---:|
| `aleatorio` | Passa Ato 1 | 4.8% | 6.3% | +1.5 pp |
| `aleatorio` | Passa Ato 2 | 0.3% | 0.7% | +0.4 pp |
| `aleatorio` | Vitória Total | 0.1% | 0.0% | -0.1 pp |
| `agressivo` | Passa Ato 1 | 19.9% | 26.7% | +6.8 pp |
| `agressivo` | Passa Ato 2 | 5.0% | 7.8% | +2.8 pp |
| `agressivo` | Vitória Total | 3.0% | 1.9% | -1.1 pp |
| `defensivo` | Passa Ato 1 | 82.4% | 88.4% | +6.0 pp |
| `defensivo` | Passa Ato 2 | 59.9% | 73.3% | +13.4 pp |
| `defensivo` | Vitória Total | 59.4% | 66.6% | +7.2 pp |

### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Principais Algozes (Depois)

- **Top algozes (Depois):** Cila (myth_odyssey): **77** (23.1%) · Yamata no Orochi (myth_orochi): **42** (12.6%) · Minotauro (myth_daedalus): **35** (10.5%) · Fafnir (myth_volsung): **33** (9.9%) · Loki (myth_ragnarok): **30** (9.0%) · Loba de Siggeir (myth_volsung): **20** (6.0%)

| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 54.7% | 71.8% | +17.1 pp |
| Dédalo → Fafnir → Tífon | 51.2% | 64.6% | +13.4 pp |
| Dédalo → Odisseu → Ragnarök | 60.9% | 54.7% | -6.3 pp |
| Dédalo → Odisseu → Tífon | 62.9% | 54.3% | -8.6 pp |
| Orochi → Fafnir → Ragnarök | 58.3% | 76.5% | +18.3 pp |
| Orochi → Fafnir → Tífon | 62.3% | 59.0% | -3.3 pp |
| Orochi → Odisseu → Ragnarök | 58.2% | 77.6% | +19.4 pp |
| Orochi → Odisseu → Tífon | 66.0% | 73.0% | +7.1 pp |

---
*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*

# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss

**Versão Avaliada:** Código recalibrado (`#93–#102`) | **Meta Oficial (`#94` Roguelite Desafiador):** `aleatorio <= 1%` · `agressivo 20%–30%` · `defensivo 35%–45%`
**Tempo total de execução:** `47.16s` | **Paridade com `src/core/`:** `PASS` (100% reutilização de `combatEngine`, `resolveCardValue`, `divineEngine`, `mapEngine`, `runReducer`)
**Integridade:** Todas as simulações usam diretamente o catálogo oficial em `src/data/` e os handlers reais de `src/core/`.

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

## 2. Verificação Pós-Rebalanceamento (`#94–#100`) nas Metas Oficiais

### 1. Curva gradual Ato I → Ato II → Ato III e taxas dentro da meta Roguelite Desafiador
- **Evidência empírica:** Nas `1.000` campanhas `defensivo`, **61.8%** vencem o Ato 1, **30.8%** vencem o Ato 2 e **3.3%** vencem a campanha inteira (abaixo da meta 35%–45%; antes do ajuste era `85,3%`, com `99,2%` no Ato 3).
- No snapshot real pré-chefe, **Loki** (`0.0%` def / `0.0%` agr) e **Tífon** (`0.0%` def / `0.0%` agr, restando `0.0/10 HP`) atuam como os maiores exames de Ato III (entradas básicas apocalípticas: `49.2%–100,0%`).

### 2. Paridade entre mitos da mesma categoria (`Dédalo` vs `Orochi`, `Odisseia` vs `Völsungos`, `Ragnarök` vs `Tifonomaquia`)
- **Ato 1 (`Orochi` vs `Dédalo`):** Na chegada real pré-chefe, **Minotauro** dá **0.9%** (`0.0 HP`) vs **Yamata no Orochi** (`264` mortes `defensivo`).
- Nos Elites iniciais (`10 HP`), **Protótipo de Talos** registra **100.0%** (`agressivo`) / **100,0%** (`defensivo`) vs **Cabeça Desgarrada** com **100.0%** (`agressivo`) / **100.0%** (`defensivo`).
- **Ato 2 & Rotas:** **Loba de Siggeir + Serpente de Gnitaheiðr** registra **0.0%** (`agressivo`) / **0.0%** (`defensivo`). Nas 8 combinações de rotas `defensivo`, a vitória varia entre **0.8%** e **7.8%**.

### 3. Equilíbrio entre arquétipos (`Defensivo 3.3%` vs `Agressivo 0.1%`) e Bônus Iniciais
- `aleatorio` fecha em **0.0%** (`<= 1%`; `2.0%` passam do Ato 1), `agressivo` vence **0.1%** (abaixo da meta 20%–30%, apoiado por Defesa/Roubo de Vida em Atq. e cura rápida `+8 HP` em vitórias `<= 3t`), e `defensivo` vence **3.3%** (abaixo da meta 35%–45%).
- Bônus iniciais (`defensivo`, `500` runs): **`+75 Ouro`** atinge **2.8%** vs **`+1 Agilidade`** **7.2%** (diferença de `4.4 pp` < `5 pp`, vs `10,1 pp` anterior). `agressivo` atinge `0.0%` / `0.6%`.

### 4. Teto de `Veneno` (`#71`) equilibrado com escalamento de Ato 2–3
- Com o teto ativo de `POISON` (`max(3, floor(maxHp × 0,2))`), o teste isolado pré-chefe `defensivo` alcança **1.4%** contra os alvos de veneno, preservando desafio real no run completo.

### 5. Escolta mista do Chefe (`1 Elite + 1 Básico`, `#99` Opção B) e remoção de cartas mortas (`#98`)
- Chegar ao Chefe com `< 5` batalhas invoca **`1 Elite + 1 Básico`**: `Minotauro + 1x Talos + 1x Tributo` registra **0.0%** (`defensivo`, `0.0 HP`), enquanto `Yamata + 1x Cabeça + 1x Serpente` registra **0.0%** — punição severa sem o bloqueio absoluto (`0,0%`) anterior de `2× Elite`.
- Com `Golpe Sombrio` (`4 + 1.5×F`) e `Golpe Mágico` (`3 + 1.5×I + Queimadura 3`) reajustadas (`#98`), reter cartas iniciais em `defensivo` correlaciona com **2.3%** (880 runs).

---

## 3. Métricas por Inimigo (`1.000` lutas × `3` perfis × `36` inimigos)

> **Parâmetros de linha de base:** Inimigos `MINOR` enfrentam `A Sombra` inicial (`10/10 HP`, `1/1/1/1`, 8 cartas); inimigos `EPIC` enfrentam o build representativo de entrada do Ato 2 (`20 HP`, `2/3/2/2`, 14 cartas, 1 relíquia); inimigos `APOCALYPTIC` enfrentam o build representativo de entrada do Ato 3 (`40 HP`, `3/4/3/4`, 19 cartas, 3 relíquias). Para chefes, a Seção 3.2 apresenta adicionalmente os confrontos com o build real de chegada ao Hex 10 (`preBoss`) extraído das campanhas.

### 3.1 Tabela Geral dos 36 Inimigos (Entrada de Categoria)

| Categoria | Papel | Inimigo | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|---|---|
| MINOR | BASIC | Tributo Perdido | 100.0% · 2.8t · 7.8 | 100.0% · 2.0t · 6.6 | 100.0% · 2.1t · 8.0 |
| MINOR | BASIC | Guarda Cretense | 97.4% · 4.2t · 5.6 | 100.0% · 3.2t · 8.2 | 100.0% · 3.2t · 8.6 |
| MINOR | BASIC | Autômato de Bronze | 100.0% · 2.8t · 6.9 | 100.0% · 2.0t · 7.0 | 100.0% · 2.1t · 7.0 |
| MINOR | BASIC | Ave de Bronze | 100.0% · 2.2t · 7.0 | 100.0% · 1.5t · 6.7 | 100.0% · 2.0t · 7.2 |
| MINOR | ELITE | Protótipo de Talos | 97.4% · 5.4t · 5.9 | 100.0% · 3.9t · 4.5 | 100.0% · 4.5t · 8.6 |
| MINOR | BOSS | Minotauro | 0.0% · 3.5t · 0.0 | 18.4% · 3.1t · 0.4 | 1.3% · 5.1t · 0.0 |
| EPIC | BASIC | Lestrigão Costeiro | 29.5% · 3.7t · 1.5 | 98.6% · 3.4t · 8.7 | 98.6% · 4.4t · 10.5 |
| EPIC | BASIC | Fera de Eéia | 83.6% · 4.5t · 7.2 | 99.8% · 2.9t · 11.4 | 100.0% · 3.4t · 14.1 |
| EPIC | BASIC | Sombra da Nekyia | 82.5% · 4.9t · 6.8 | 100.0% · 3.5t · 7.5 | 100.0% · 4.3t · 13.6 |
| EPIC | BASIC | Sereia Homérica | 97.1% · 5.3t · 11.7 | 100.0% · 3.1t · 12.9 | 100.0% · 3.6t · 16.3 |
| EPIC | ELITE | Polifemo | 0.0% · 5.3t · 0.0 | 1.4% · 6.0t · 0.0 | 2.9% · 7.9t · 0.2 |
| EPIC | BOSS | Cila | 0.0% · 5.0t · 0.0 | 0.0% · 5.7t · 0.0 | 0.0% · 8.5t · 0.0 |
| APOCALYPTIC | BASIC | Jotun do Fimbulvetr | 97.1% · 5.8t · 23.8 | 100.0% · 3.6t · 30.0 | 100.0% · 3.9t · 34.5 |
| APOCALYPTIC | BASIC | Vargr de Járnviðr | 69.0% · 4.4t · 13.1 | 100.0% · 3.1t · 28.0 | 99.5% · 3.6t · 30.1 |
| APOCALYPTIC | BASIC | Guerreiro Draugr | 49.2% · 5.2t · 6.7 | 97.9% · 3.3t · 21.6 | 99.9% · 3.6t · 26.7 |
| APOCALYPTIC | BASIC | Batedor de Muspelheim | 92.4% · 4.6t · 17.4 | 100.0% · 3.0t · 24.4 | 100.0% · 3.4t · 28.5 |
| APOCALYPTIC | ELITE | Fenrir | 0.0% · 4.7t · 0.0 | 1.8% · 4.5t · 0.1 | 4.8% · 5.6t · 0.5 |
| APOCALYPTIC | BOSS | Loki | 0.0% · 5.5t · 0.0 | 0.0% · 5.3t · 0.0 | 0.0% · 6.0t · 0.0 |
| MINOR | BASIC | Serpente de Orochi | 100.0% · 2.2t · 8.5 | 100.0% · 1.5t · 9.6 | 100.0% · 2.0t · 9.1 |
| MINOR | BASIC | Oni da Névoa | 96.7% · 3.5t · 5.5 | 100.0% · 2.0t · 4.7 | 100.0% · 2.5t · 8.3 |
| MINOR | BASIC | Kappa do Rio Hi | 100.0% · 2.8t · 8.8 | 100.0% · 2.0t · 7.6 | 100.0% · 2.1t · 9.0 |
| MINOR | BASIC | Tengu Corvo | 100.0% · 2.2t · 7.0 | 100.0% · 1.5t · 6.7 | 100.0% · 2.0t · 7.2 |
| MINOR | ELITE | Cabeça Desgarrada de Orochi | 79.7% · 5.1t · 3.3 | 100.0% · 4.1t · 5.1 | 100.0% · 4.0t · 7.0 |
| MINOR | BOSS | Yamata no Orochi | 0.0% · 3.2t · 0.0 | 21.8% · 3.0t · 0.4 | 2.7% · 5.6t · 0.0 |
| EPIC | BASIC | Úlfhéðinn | 71.8% · 3.8t · 5.7 | 100.0% · 2.9t · 13.3 | 100.0% · 3.6t · 14.0 |
| EPIC | BASIC | Loba de Siggeir | 94.8% · 3.9t · 10.2 | 100.0% · 2.5t · 12.5 | 100.0% · 3.5t · 15.5 |
| EPIC | BASIC | Anão de Andvari | 77.2% · 5.6t · 7.4 | 100.0% · 4.1t · 14.7 | 100.0% · 4.3t · 16.3 |
| EPIC | BASIC | Serpente de Gnitaheiðr | 94.2% · 3.6t · 10.0 | 100.0% · 2.4t · 13.6 | 100.0% · 2.9t · 15.6 |
| EPIC | ELITE | Regin, o Ferreiro Traidor | 0.0% · 5.3t · 0.0 | 1.4% · 6.0t · 0.0 | 2.9% · 7.9t · 0.2 |
| EPIC | BOSS | Fafnir | 0.0% · 4.3t · 0.0 | 0.0% · 4.1t · 0.0 | 0.4% · 6.4t · 0.0 |
| APOCALYPTIC | BASIC | Cria de Equidna | 63.3% · 4.6t · 10.7 | 99.9% · 3.2t · 22.9 | 100.0% · 3.4t · 27.9 |
| APOCALYPTIC | BASIC | Hidra Menor | 83.5% · 5.7t · 15.9 | 99.7% · 4.0t · 22.8 | 100.0% · 4.4t · 29.2 |
| APOCALYPTIC | BASIC | Cão de Ortro | 90.3% · 4.6t · 20.2 | 100.0% · 3.1t · 29.8 | 100.0% · 3.3t · 34.2 |
| APOCALYPTIC | BASIC | Harpia da Tempestade | 97.2% · 5.3t · 22.0 | 100.0% · 3.3t · 27.4 | 100.0% · 3.7t · 31.9 |
| APOCALYPTIC | ELITE | Equidna, Mãe dos Monstros | 0.0% · 5.0t · 0.0 | 0.0% · 4.6t · 0.0 | 0.3% · 5.2t · 0.0 |
| APOCALYPTIC | BOSS | Tífon | 0.0% · 5.5t · 0.0 | 0.0% · 5.3t · 0.0 | 0.0% · 6.0t · 0.0 |

### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)

| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|
| Ato 1 Pre-Chefe vs Minotauro (Solo) | 0.0% · 3.5t · 0.0 | 18.4% · 3.1t · 0.5 | 0.9% · 5.0t · 0.0 |
| Ato 1 Pre-Chefe vs Yamata no Orochi (Solo) | 0.0% · 3.2t · 0.0 | 25.7% · 3.0t · 0.5 | 2.6% · 5.6t · 0.0 |
| Ato 1 (<5 batalhas) vs Minotauro + 1x Talos + 1x Tributo (Escolta) | 0.0% · 2.9t · 0.0 | 0.0% · 1.1t · 0.0 | 0.0% · 4.2t · 0.0 |
| Ato 1 (<5 batalhas) vs Yamata + 1x Cabeça + 1x Serpente (Escolta) | 0.0% · 2.7t · 0.0 | 0.0% · 1.6t · 0.0 | 0.0% · 4.0t · 0.0 |
| Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato | 28.3% · 3.7t · 0.8 | 100.0% · 3.1t · 3.6 | 100.0% · 4.2t · 6.6 |
| Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi | 56.0% · 3.7t · 1.6 | 100.0% · 2.9t · 3.4 | 100.0% · 3.1t · 8.9 |
| Ato 2 Pre-Chefe vs Cila (Solo) | 0.0% · 1.0t · 0.0 | 0.0% · 1.0t · 0.0 | 0.0% · 1.0t · 0.0 |
| Ato 2 Pre-Chefe vs Fafnir (Solo) | 0.0% · 2.0t · 0.0 | 0.0% · 2.0t · 0.0 | 0.0% · 4.0t · 0.0 |
| Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica | 0.0% · 3.0t · 0.0 | 0.0% · 3.1t · 0.0 | 0.0% · 5.7t · 0.0 |
| Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr | 0.0% · 2.6t · 0.0 | 0.0% · 3.0t · 0.0 | 0.0% · 3.0t · 0.0 |
| Ato 3 Pre-Chefe vs Loki (Solo) | 0.0% · 2.0t · 0.0 | 0.0% · 2.0t · 0.0 | 0.0% · 3.3t · 0.0 |
| Ato 3 Pre-Chefe vs Tífon (Solo) | 0.0% · 2.0t · 0.0 | 0.0% · 2.0t · 0.0 | 0.0% · 2.0t · 0.0 |
| Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna | 0.0% · 4.0t · 0.0 | 0.0% · 4.0t · 0.0 | 0.0% · 4.0t · 0.0 |

---

## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)

| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `aleatorio` | 0.0% | 2.0% | 0.0% | 4.8 | 12.0 | 0.6 | 104.2 | 4.8 |
| `agressivo` | 0.1% | 41.2% | 9.9% | 10.3 | 18.1 | 2.1 | 267.3 | 17.8 |
| `defensivo` | 3.3% | 61.8% | 30.8% | 13.4 | 20.0 | 3.6 | 379.3 | 7.1 |

### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)

| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 0.9% | 0.0% | 0.0% |
| Dédalo → Fafnir → Tífon | 3.9% | 0.0% | 0.0% |
| Dédalo → Odisseu → Ragnarök | 1.6% | 0.0% | 0.0% |
| Dédalo → Odisseu → Tífon | 7.8% | 0.0% | 0.0% |
| Orochi → Fafnir → Ragnarök | 3.5% | 0.0% | 0.0% |
| Orochi → Fafnir → Tífon | 0.8% | 0.0% | 0.0% |
| Orochi → Odisseu → Ragnarök | 1.5% | 0.7% | 0.0% |
| Orochi → Odisseu → Tífon | 6.4% | 0.0% | 0.0% |

### 4.2 Principais Causas de Morte (Baseline Atual)

- **Defensivo:** Yamata no Orochi (myth_orochi): **264** (27.3%) · Fafnir (myth_volsung): **161** (16.6%) · Cila (myth_odyssey): **112** (11.6%) · Loki (myth_ragnarok): **108** (11.2%) · Minotauro (myth_daedalus): **89** (9.2%) · Tífon (myth_typhon): **79** (8.2%)
- **Agressivo:** Minotauro (myth_daedalus): **228** (22.8%) · Yamata no Orochi (myth_orochi): **214** (21.4%) · Regin, o Ferreiro Traidor (myth_volsung): **71** (7.1%) · Cila (myth_odyssey): **56** (5.6%) · Fafnir (myth_volsung): **56** (5.6%) · Úlfhéðinn (myth_volsung): **39** (3.9%)
- **Aleatório:** Oni da Névoa (myth_orochi): **193** (19.3%) · Ave de Bronze (myth_daedalus): **177** (17.7%) · Minotauro (myth_daedalus): **119** (11.9%) · Cabeça Desgarrada de Orochi (myth_orochi): **90** (9.0%) · Kappa do Rio Hi (myth_orochi): **83** (8.3%) · Yamata no Orochi (myth_orochi): **65** (6.5%)

---

## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)

- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`66 HP`, `AGI 1`) é mantida como uma **entidade única multi-hit** (`4×2 → Veneno 2 → 11`), conforme decisão `#101` Opção A.
- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (`ceil((hp / maxHp) * 8)`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):

| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |
|---|---:|---:|---:|
| **Atual (Entidade única `66 HP`, sem perda de cabeças)** | 0.0% (3.2t, 0.0 HP) | 23.2% (3.0t, 0.5 HP) | 2.7% (5.6t, 0.0 HP) |
| **Com queda linear das 8 cabeças (`cabeçasVivas / 8`)** | 17.9% (5.3t, 0.5 HP) | 0.0% (3.1t, 0.0 HP) | 53.8% (4.7t, 3.6 HP) |

**Conclusão (Decisão #101 Opção A):** Manter como **entidade única multi-hit** (`yamata_no_orochi`), pois reduzir dano/ações conforme as cabeças caem eleva `aleatorio` de **0.0% → 17.9%** e deixa o chefe excessivamente permissivo (`3.6/10 HP` restantes).

---

## 6. Análise de Cartas, Inimigos Extremos e Comparação de Status (`#71`)

### Inimigos mais punitivos vs mais brandos na linha de base
- **Ato 1 (`Cabeca Desgarrada` vs `Prototipo de Talos`):** `Cabeça Desgarrada` (`39 HP`, `AGI 2`) atinge 100.0% vit `agressivo` / 100.0% vit `defensivo`, contra 100.0% / 100.0% em `Protótipo de Talos` (`38 HP`, `AGI 2`).
- **Yamata vs Minotauro pré-chefe (Ato 1):** `Yamata` (0.0% ale / 25.7% agr / 2.6% def) e `Minotauro` (0.0% ale / 18.4% agr / 0.9% def, 0.0 HP).
- **Dupla de Völsungos (Ato 2):** `Serpente de Gnitaheiðr` isolada tem 100.0% def; em dupla com `Loba de Siggeir`, registra 0.0% ale / 0.0% agr / 0.0% def.
- **Ato 3 (Básicos 49.2%–100,0% e Chefes calibrados):** `Loki` (0.0% agr / 0.0% def) e `Tífon` (0.0% agr / 0.0% def, 0.0/10 HP).
- **Introdutórios leves no Ato 1:** `Tributo Perdido` (8.0/10 HP, 2.1t) e `Kappa do Rio Hi` (9.0/10 HP, 2.1t).

### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)
- **Maior correlação de vitória (`defensivo`):** Brasa Profunda (**27.3%**, 77 runs), Sangue da Hidra (**26.4%**, 53 runs), Raio do Etna (**17.1%**, 123 runs), Queda do Olimpo (**14.1%**, 92 runs), Crosta Vulcânica (**14.1%**, 128 runs), Erupção Titânica (**13.9%**, 36 runs).
- **Menor correlação em `agressivo`:** Fúria da Borrasca (0.0%, 48 runs), Salto de Engrenagem (0.0%, 78 runs), Sangue do Dragão (0.0%, 31 runs), Muro de Hindarfjall (0.0%, 48 runs), Queda do Olimpo (0.0%, 32 runs); no topo `agressivo`: Fenda da Bifrost (**2.9%**), Filtro de Eéia (**0.9%**), Aperto de Cila (**0.7%**).
- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem expurgo caiu para **2.3%** de taxa de vitória (880 runs `defensivo`).

### Comparação de Sensibilidade: Regra Atual pós-`#71` vs Sonda Histórica de Decaimento

| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual `main` (Vit / Turnos / HP) | Sonda Decaimento `-1/turno` (Vit / Turnos / HP) |
|---|---|---|
| Yamata no Orochi | 1.4% · 5.6t · 0.0 | 0.0% · 3.0t · 0.0 |
| Serpente de Gnitaheiðr | 29.2% · 4.1t · 0.5 | 0.0% · 3.0t · 0.0 |
| Cila | 0.0% · 1.0t · 0.0 | 0.0% · 1.0t · 0.0 |
| Fafnir | 0.0% · 4.0t · 0.0 | 0.0% · 2.0t · 0.0 |
| Equidna, Mãe dos Monstros | 0.0% · 4.0t · 0.0 | 0.0% · 2.0t · 0.0 |

---

## 7. Verificação de Replicação (`buildProposedTunedCatalogs` = Catálogo Oficial Ativo)

Comparação automática executada com as sementes idênticas de campanha (`1.000` runs/perfil) contra a meta oficial (`aleatorio <= 1%`, `agressivo 20%–30%`, `defensivo 35%–45%`):

### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)

| Perfil | Métrica | Antes | Depois | Variação |
|---|---|---:|---:|---:|
| `aleatorio` | Passa Ato 1 | 2.0% | 2.0% | +0.0 pp |
| `aleatorio` | Passa Ato 2 | 0.0% | 0.0% | +0.0 pp |
| `aleatorio` | Vitória Total | 0.0% | 0.0% | +0.0 pp |
| `agressivo` | Passa Ato 1 | 41.2% | 41.2% | +0.0 pp |
| `agressivo` | Passa Ato 2 | 9.9% | 9.9% | +0.0 pp |
| `agressivo` | Vitória Total | 0.1% | 0.1% | +0.0 pp |
| `defensivo` | Passa Ato 1 | 61.8% | 61.8% | +0.0 pp |
| `defensivo` | Passa Ato 2 | 30.8% | 30.8% | +0.0 pp |
| `defensivo` | Vitória Total | 3.3% | 3.3% | +0.0 pp |

### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Principais Algozes (Depois)

- **Top algozes (Depois):** Yamata no Orochi (myth_orochi): **264** (27.3%) · Fafnir (myth_volsung): **161** (16.6%) · Cila (myth_odyssey): **112** (11.6%) · Loki (myth_ragnarok): **108** (11.2%) · Minotauro (myth_daedalus): **89** (9.2%) · Tífon (myth_typhon): **79** (8.2%)

| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 0.9% | 0.9% | +0.0 pp |
| Dédalo → Fafnir → Tífon | 3.9% | 3.9% | +0.0 pp |
| Dédalo → Odisseu → Ragnarök | 1.6% | 1.6% | +0.0 pp |
| Dédalo → Odisseu → Tífon | 7.8% | 7.8% | +0.0 pp |
| Orochi → Fafnir → Ragnarök | 3.5% | 3.5% | +0.0 pp |
| Orochi → Fafnir → Tífon | 0.8% | 0.8% | +0.0 pp |
| Orochi → Odisseu → Ragnarök | 1.5% | 1.5% | +0.0 pp |
| Orochi → Odisseu → Tífon | 6.4% | 6.4% | +0.0 pp |

---
*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*

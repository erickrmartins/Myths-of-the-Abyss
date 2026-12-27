# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss

**Versão Avaliada:** Código recalibrado (`#93–#102`) | **Meta Oficial (`#94` Roguelite Desafiador):** `aleatorio <= 1%` · `agressivo 20%–30%` · `defensivo 35%–45%`
**Tempo total de execução:** `21.32s` | **Paridade com `src/core/`:** `PASS` (100% reutilização de `combatEngine`, `resolveCardValue`, `divineEngine`, `mapEngine`, `runReducer`)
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
- **Evidência empírica:** Nas `1.000` campanhas `defensivo`, **88.9%** vencem o Ato 1, **74.5%** vencem o Ato 2 e **42.3%** vencem a campanha inteira (dentro da meta `35%–45%`; antes do ajuste era `85,3%`, com `99,2%` no Ato 3).
- No snapshot real pré-chefe, **Loki** (`9.6%` def / `2.9%` agr) e **Tífon** (`41.9%` def / `23.4%` agr, restando `2.6/50 HP`) atuam como os maiores exames de Ato III (entradas básicas apocalípticas: `58.3%–100,0%`).

### 2. Paridade entre mitos da mesma categoria (`Dédalo` vs `Orochi`, `Odisseia` vs `Völsungos`, `Ragnarök` vs `Tifonomaquia`)
- **Ato 1 (`Orochi` vs `Dédalo`):** Na chegada real pré-chefe, **Minotauro** dá **99.9%** (`14.4 HP`) vs **Yamata no Orochi** (`38` mortes `defensivo`).
- Nos Elites iniciais (`10 HP`), **Protótipo de Talos** registra **92.9%** (`agressivo`) / **100,0%** (`defensivo`) vs **Cabeça Desgarrada** com **96.2%** (`agressivo`) / **100.0%** (`defensivo`).
- **Ato 2 & Rotas:** **Loba de Siggeir + Serpente de Gnitaheiðr** registra **27.2%** (`agressivo`) / **64.9%** (`defensivo`). Nas 8 combinações de rotas `defensivo`, a vitória varia entre **31.3%** e **52.0%**.

### 3. Equilíbrio entre arquétipos (`Defensivo 42.3%` vs `Agressivo 22.0%`) e Bônus Iniciais
- `aleatorio` fecha em **0.0%** (`<= 1%`; `20.3%` passam do Ato 1), `agressivo` vence **22.0%** (dentro da meta `20%–30%`, apoiado por Defesa/Roubo de Vida em Atq. e cura rápida `+8 HP` em vitórias `<= 3t`), e `defensivo` vence **42.3%** (dentro da meta `35%–45%`).
- Bônus iniciais (`defensivo`, `500` runs): **`+75 Ouro`** atinge **50.8%** vs **`+1 Agilidade`** **52.0%** (diferença de `1.2 pp` < `5 pp`, vs `10,1 pp` anterior). `agressivo` atinge `25.2%` / `35.0%`.

### 4. Teto de `Veneno` (`#71`) equilibrado com escalamento de Ato 2–3
- Com o teto ativo de `POISON` (`max(3, floor(maxHp × 0,2))`), o teste isolado pré-chefe `defensivo` alcança **100.0%** contra os alvos de veneno, preservando desafio real no run completo.

### 5. Escolta mista do Chefe (`1 Elite + 1 Básico`, `#99` Opção B) e remoção de cartas mortas (`#98`)
- Chegar ao Chefe com `< 5` batalhas invoca **`1 Elite + 1 Básico`**: `Minotauro + 1x Talos + 1x Tributo` registra **50.2%** (`defensivo`, `3.5 HP`), enquanto `Yamata + 1x Cabeça + 1x Serpente` registra **14.0%** — punição severa sem o bloqueio absoluto (`0,0%`) anterior de `2× Elite`.
- Com `Golpe Sombrio` (`4 + 1.5×F`) e `Golpe Mágico` (`3 + 1.5×I + Queimadura 3`) reajustadas (`#98`), reter cartas iniciais em `defensivo` correlaciona com **0.6%** (162 runs).

---

## 3. Métricas por Inimigo (`1.000` lutas × `3` perfis × `36` inimigos)

> **Parâmetros de linha de base:** Inimigos `MINOR` enfrentam `A Sombra` inicial (`10/10 HP`, `1/1/1/1`, 8 cartas); inimigos `EPIC` enfrentam o build representativo de entrada do Ato 2 (`20 HP`, `2/3/2/2`, 14 cartas, 1 relíquia); inimigos `APOCALYPTIC` enfrentam o build representativo de entrada do Ato 3 (`40 HP`, `3/4/3/4`, 19 cartas, 3 relíquias). Para chefes, a Seção 3.2 apresenta adicionalmente os confrontos com o build real de chegada ao Hex 10 (`preBoss`) extraído das campanhas.

### 3.1 Tabela Geral dos 36 Inimigos (Entrada de Categoria)

| Categoria | Papel | Inimigo | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|---|---|
| MINOR | BASIC | Tributo Perdido | 100.0% · 2.4t · 8.3 | 100.0% · 1.6t · 8.6 | 100.0% · 2.0t · 8.2 |
| MINOR | BASIC | Guarda Cretense | 98.0% · 3.9t · 6.0 | 100.0% · 2.8t · 7.5 | 100.0% · 3.0t · 8.8 |
| MINOR | BASIC | Autômato de Bronze | 100.0% · 2.8t · 7.0 | 100.0% · 2.0t · 7.0 | 100.0% · 2.1t · 7.0 |
| MINOR | BASIC | Ave de Bronze | 100.0% · 2.2t · 7.0 | 100.0% · 1.5t · 6.7 | 100.0% · 2.0t · 7.2 |
| MINOR | ELITE | Protótipo de Talos | 99.0% · 5.2t · 6.2 | 92.9% · 3.6t · 4.7 | 100.0% · 4.0t · 8.7 |
| MINOR | BOSS | Minotauro | 0.0% · 3.1t · 0.0 | 0.0% · 3.1t · 0.0 | 0.0% · 3.6t · 0.0 |
| EPIC | BASIC | Lestrigão Costeiro | 64.4% · 4.3t · 4.3 | 98.1% · 3.2t · 14.2 | 99.4% · 4.2t · 11.9 |
| EPIC | BASIC | Fera de Eéia | 95.2% · 4.7t · 10.9 | 100.0% · 2.9t · 15.1 | 100.0% · 3.1t · 17.2 |
| EPIC | BASIC | Sombra da Nekyia | 92.9% · 5.9t · 10.4 | 100.0% · 4.0t · 12.4 | 100.0% · 5.1t · 16.6 |
| EPIC | BASIC | Sereia Homérica | 99.5% · 6.3t · 14.8 | 100.0% · 3.4t · 15.3 | 100.0% · 4.0t · 18.4 |
| EPIC | ELITE | Polifemo | 0.0% · 6.4t · 0.0 | 0.9% · 5.9t · 0.0 | 0.4% · 8.7t · 0.0 |
| EPIC | BOSS | Cila | 0.0% · 4.4t · 0.0 | 0.0% · 4.0t · 0.0 | 0.0% · 6.3t · 0.0 |
| APOCALYPTIC | BASIC | Jotun do Fimbulvetr | 97.1% · 6.3t · 22.9 | 100.0% · 4.1t · 31.9 | 100.0% · 5.1t · 31.4 |
| APOCALYPTIC | BASIC | Vargr de Járnviðr | 69.4% · 4.7t · 10.4 | 99.8% · 3.3t · 29.9 | 96.7% · 4.5t · 18.7 |
| APOCALYPTIC | BASIC | Guerreiro Draugr | 58.3% · 5.7t · 6.0 | 99.2% · 3.7t · 22.8 | 99.4% · 4.8t · 19.2 |
| APOCALYPTIC | BASIC | Batedor de Muspelheim | 98.3% · 4.9t · 18.8 | 100.0% · 3.2t · 26.6 | 100.0% · 4.1t · 27.5 |
| APOCALYPTIC | ELITE | Fenrir | 0.0% · 5.1t · 0.0 | 0.0% · 4.6t · 0.0 | 0.0% · 6.0t · 0.0 |
| APOCALYPTIC | BOSS | Loki | 0.0% · 5.5t · 0.0 | 0.0% · 5.5t · 0.0 | 0.0% · 5.9t · 0.0 |
| MINOR | BASIC | Serpente de Orochi | 100.0% · 2.2t · 8.5 | 100.0% · 1.5t · 9.6 | 100.0% · 2.0t · 9.1 |
| MINOR | BASIC | Oni da Névoa | 98.9% · 3.3t · 6.2 | 100.0% · 2.0t · 4.8 | 100.0% · 2.5t · 8.3 |
| MINOR | BASIC | Kappa do Rio Hi | 100.0% · 2.8t · 8.8 | 100.0% · 2.0t · 7.6 | 100.0% · 2.1t · 9.0 |
| MINOR | BASIC | Tengu Corvo | 100.0% · 2.2t · 7.0 | 100.0% · 1.5t · 6.7 | 100.0% · 2.0t · 7.2 |
| MINOR | ELITE | Cabeça Desgarrada de Orochi | 83.8% · 4.9t · 3.6 | 96.2% · 4.0t · 5.0 | 100.0% · 4.0t · 7.1 |
| MINOR | BOSS | Yamata no Orochi | 0.0% · 3.2t · 0.0 | 0.0% · 3.0t · 0.0 | 0.0% · 4.2t · 0.0 |
| EPIC | BASIC | Úlfhéðinn | 90.3% · 4.1t · 8.9 | 100.0% · 2.9t · 16.5 | 100.0% · 3.6t · 16.2 |
| EPIC | BASIC | Loba de Siggeir | 99.3% · 4.4t · 13.2 | 100.0% · 2.7t · 15.9 | 100.0% · 3.4t · 18.3 |
| EPIC | BASIC | Anão de Andvari | 97.1% · 5.7t · 12.5 | 100.0% · 3.7t · 16.1 | 100.0% · 3.9t · 18.3 |
| EPIC | BASIC | Serpente de Gnitaheiðr | 99.1% · 3.8t · 12.8 | 100.0% · 2.6t · 15.9 | 100.0% · 2.9t · 17.2 |
| EPIC | ELITE | Regin, o Ferreiro Traidor | 0.0% · 6.4t · 0.0 | 0.9% · 5.9t · 0.0 | 0.4% · 8.7t · 0.0 |
| EPIC | BOSS | Fafnir | 0.0% · 4.0t · 0.0 | 0.0% · 4.1t · 0.0 | 0.0% · 4.9t · 0.0 |
| APOCALYPTIC | BASIC | Cria de Equidna | 64.0% · 5.0t · 8.8 | 99.9% · 3.3t · 25.5 | 98.3% · 4.1t · 23.7 |
| APOCALYPTIC | BASIC | Hidra Menor | 95.4% · 6.6t · 18.2 | 99.7% · 4.4t · 23.4 | 100.0% · 5.8t · 29.5 |
| APOCALYPTIC | BASIC | Cão de Ortro | 92.0% · 4.9t · 18.0 | 99.9% · 3.2t · 32.7 | 100.0% · 4.0t · 31.1 |
| APOCALYPTIC | BASIC | Harpia da Tempestade | 95.2% · 6.5t · 18.4 | 100.0% · 4.2t · 20.8 | 100.0% · 5.2t · 31.1 |
| APOCALYPTIC | ELITE | Equidna, Mãe dos Monstros | 0.0% · 5.0t · 0.0 | 0.0% · 5.0t · 0.0 | 0.0% · 5.3t · 0.0 |
| APOCALYPTIC | BOSS | Tífon | 0.0% · 5.2t · 0.0 | 0.0% · 5.1t · 0.0 | 0.0% · 5.7t · 0.0 |

### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)

| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|
| Ato 1 Pre-Chefe vs Minotauro (Solo) | 91.4% · 4.6t · 6.8 | 99.8% · 3.2t · 14.3 | 99.9% · 3.4t · 14.4 |
| Ato 1 Pre-Chefe vs Yamata no Orochi (Solo) | 96.2% · 4.5t · 8.3 | 100.0% · 3.1t · 14.0 | 100.0% · 3.0t · 15.4 |
| Ato 1 (<5 batalhas) vs Minotauro + 1x Talos + 1x Tributo (Escolta) | 0.1% · 4.2t · 0.0 | 6.0% · 4.6t · 0.1 | 50.2% · 4.8t · 3.5 |
| Ato 1 (<5 batalhas) vs Yamata + 1x Cabeça + 1x Serpente (Escolta) | 0.3% · 4.2t · 0.0 | 5.1% · 4.2t · 0.4 | 14.0% · 4.3t · 0.6 |
| Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato | 100.0% · 3.2t · 17.3 | 100.0% · 2.2t · 18.8 | 100.0% · 2.2t · 18.2 |
| Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi | 100.0% · 3.1t · 18.1 | 100.0% · 2.1t · 18.8 | 100.0% · 2.1t · 18.7 |
| Ato 2 Pre-Chefe vs Cila (Solo) | 11.8% · 5.5t · 0.5 | 80.6% · 4.7t · 4.6 | 89.2% · 5.3t · 6.6 |
| Ato 2 Pre-Chefe vs Fafnir (Solo) | 4.4% · 4.6t · 0.1 | 36.2% · 4.1t · 4.3 | 48.9% · 4.7t · 3.3 |
| Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica | 1.9% · 3.5t · 0.1 | 10.9% · 3.4t · 0.9 | 79.4% · 7.2t · 4.5 |
| Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr | 2.0% · 3.2t · 0.1 | 27.2% · 3.5t · 0.8 | 64.9% · 7.0t · 4.2 |
| Ato 3 Pre-Chefe vs Loki (Solo) | 0.7% · 3.5t · 0.0 | 2.9% · 3.5t · 0.1 | 9.6% · 3.9t · 0.2 |
| Ato 3 Pre-Chefe vs Tífon (Solo) | 2.6% · 3.4t · 0.2 | 23.4% · 3.5t · 1.1 | 41.9% · 4.0t · 2.6 |
| Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna | 2.1% · 3.9t · 0.2 | 64.0% · 4.0t · 8.2 | 59.8% · 4.1t · 9.0 |

---

## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)

| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `aleatorio` | 0.0% | 20.3% | 0.6% | 6.9 | 13.6 | 1.0 | 164.8 | 7.8 |
| `agressivo` | 22.0% | 85.1% | 59.1% | 18.4 | 25.5 | 3.9 | 542.1 | 45.8 |
| `defensivo` | 42.3% | 88.9% | 74.5% | 19.2 | 25.2 | 5.3 | 574.1 | 5.9 |

### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)

| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 46.2% | 12.8% | 0.0% |
| Dédalo → Fafnir → Tífon | 52.0% | 24.4% | 0.0% |
| Dédalo → Odisseu → Ragnarök | 31.3% | 24.2% | 0.0% |
| Dédalo → Odisseu → Tífon | 37.1% | 30.2% | 0.0% |
| Orochi → Fafnir → Ragnarök | 49.6% | 13.0% | 0.0% |
| Orochi → Fafnir → Tífon | 41.8% | 24.6% | 0.0% |
| Orochi → Odisseu → Ragnarök | 41.8% | 20.1% | 0.0% |
| Orochi → Odisseu → Tífon | 39.7% | 25.5% | 0.0% |

### 4.2 Principais Causas de Morte (Baseline Atual)

- **Defensivo:** Loki (myth_ragnarok): **149** (25.8%) · Tífon (myth_typhon): **123** (21.3%) · Minotauro (myth_daedalus): **63** (10.9%) · Cila (myth_odyssey): **49** (8.5%) · Fafnir (myth_volsung): **47** (8.1%) · Yamata no Orochi (myth_orochi): **38** (6.6%)
- **Agressivo:** Loki (myth_ragnarok): **116** (14.9%) · Tífon (myth_typhon): **114** (14.6%) · Minotauro (myth_daedalus): **83** (10.6%) · Fafnir (myth_volsung): **60** (7.7%) · Cila (myth_odyssey): **53** (6.8%) · Regin, o Ferreiro Traidor (myth_volsung): **46** (5.9%)
- **Aleatório:** Minotauro (myth_daedalus): **200** (20.0%) · Oni da Névoa (myth_orochi): **132** (13.2%) · Yamata no Orochi (myth_orochi): **120** (12.0%) · Ave de Bronze (myth_daedalus): **100** (10.0%) · Kappa do Rio Hi (myth_orochi): **84** (8.4%) · Cabeça Desgarrada de Orochi (myth_orochi): **48** (4.8%)

---

## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)

- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`66 HP`, `AGI 1`) é mantida como uma **entidade única multi-hit** (`4×2 → Veneno 2 → 11`), conforme decisão `#101` Opção A.
- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (`ceil((hp / maxHp) * 8)`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):

| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |
|---|---:|---:|---:|
| **Atual (Entidade única `66 HP`, sem perda de cabeças)** | 96.5% (4.5t, 8.2 HP) | 100.0% (3.1t, 14.0 HP) | 100.0% (3.1t, 15.3 HP) |
| **Com queda linear das 8 cabeças (`cabeçasVivas / 8`)** | 100.0% (4.5t, 15.7 HP) | 100.0% (3.1t, 16.8 HP) | 100.0% (3.0t, 17.8 HP) |

**Conclusão (Decisão #101 Opção A):** Manter como **entidade única multi-hit** (`yamata_no_orochi`), pois reduzir dano/ações conforme as cabeças caem eleva `aleatorio` de **96.5% → 100.0%** e deixa o chefe excessivamente permissivo (`17.8/20 HP` restantes).

---

## 6. Análise de Cartas, Inimigos Extremos e Comparação de Status (`#71`)

### Inimigos mais punitivos vs mais brandos na linha de base
- **Ato 1 (`Cabeca Desgarrada` vs `Prototipo de Talos`):** `Cabeça Desgarrada` (`39 HP`, `AGI 2`) atinge 96.2% vit `agressivo` / 100.0% vit `defensivo`, contra 92.9% / 100.0% em `Protótipo de Talos` (`38 HP`, `AGI 2`).
- **Yamata vs Minotauro pré-chefe (Ato 1):** `Yamata` (96.2% ale / 100.0% agr / 100.0% def) e `Minotauro` (91.4% ale / 99.8% agr / 99.9% def, 14.4 HP).
- **Dupla de Völsungos (Ato 2):** `Serpente de Gnitaheiðr` isolada tem 100.0% def; em dupla com `Loba de Siggeir`, registra 2.0% ale / 27.2% agr / 64.9% def.
- **Ato 3 (Básicos 58.3%–100,0% e Chefes calibrados):** `Loki` (2.9% agr / 9.6% def) e `Tífon` (23.4% agr / 41.9% def, 2.6/50 HP).
- **Introdutórios leves no Ato 1:** `Tributo Perdido` (8.2/10 HP, 2.0t) e `Kappa do Rio Hi` (9.0/10 HP, 2.1t).

### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)
- **Maior correlação de vitória (`defensivo`):** Seiva de Yggdrasil (**73.5%**, 34 runs), Abraço de Equidna (**64.4%**, 73 runs), Sangue da Hidra (**63.7%**, 331 runs), Mortalha de Helheim (**63.3%**, 30 runs), Passo de Brynhild (**63.0%**, 154 runs), Vendaval de Tífon (**61.1%**, 296 runs).
- **Menor correlação em `agressivo`:** Trovão de Izumo (19.0%, 294 runs), Salto de Engrenagem (19.0%, 63 runs), Postura do Oni (17.9%, 140 runs), Égide do Corredor (17.6%, 51 runs), Manto de Bruma (1.0%, 412 runs); no topo `agressivo`: Abraço de Equidna (**52.7%**), Vendaval de Tífon (**47.5%**), Raio do Etna (**47.2%**).
- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem expurgo caiu para **0.6%** de taxa de vitória (162 runs `defensivo`).

### Comparação de Sensibilidade: Regra Atual pós-`#71` vs Sonda Histórica de Decaimento

| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual `main` (Vit / Turnos / HP) | Sonda Decaimento `-1/turno` (Vit / Turnos / HP) |
|---|---|---|
| Yamata no Orochi | 100.0% · 3.0t · 15.4 | 100.0% · 3.0t · 15.5 |
| Serpente de Gnitaheiðr | 100.0% · 1.4t · 23.9 | 100.0% · 1.4t · 23.9 |
| Cila | 89.8% · 5.3t · 6.7 | 99.4% · 5.1t · 11.2 |
| Fafnir | 48.2% · 4.7t · 3.6 | 64.6% · 4.7t · 4.2 |
| Equidna, Mãe dos Monstros | 66.6% · 3.0t · 7.1 | 73.6% · 3.0t · 8.3 |

---

## 7. Verificação de Replicação (`buildProposedTunedCatalogs` = Catálogo Oficial Ativo)

Comparação automática executada com as sementes idênticas de campanha (`1.000` runs/perfil) contra a meta oficial (`aleatorio <= 1%`, `agressivo 20%–30%`, `defensivo 35%–45%`):

### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)

| Perfil | Métrica | Antes | Depois | Variação |
|---|---|---:|---:|---:|
| `aleatorio` | Passa Ato 1 | 20.3% | 20.3% | +0.0 pp |
| `aleatorio` | Passa Ato 2 | 0.6% | 0.6% | +0.0 pp |
| `aleatorio` | Vitória Total | 0.0% | 0.0% | +0.0 pp |
| `agressivo` | Passa Ato 1 | 85.1% | 85.1% | +0.0 pp |
| `agressivo` | Passa Ato 2 | 59.1% | 59.1% | +0.0 pp |
| `agressivo` | Vitória Total | 22.0% | 22.0% | +0.0 pp |
| `defensivo` | Passa Ato 1 | 88.9% | 88.9% | +0.0 pp |
| `defensivo` | Passa Ato 2 | 74.5% | 74.5% | +0.0 pp |
| `defensivo` | Vitória Total | 42.3% | 42.3% | +0.0 pp |

### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Principais Algozes (Depois)

- **Top algozes (Depois):** Loki (myth_ragnarok): **149** (25.8%) · Tífon (myth_typhon): **123** (21.3%) · Minotauro (myth_daedalus): **63** (10.9%) · Cila (myth_odyssey): **49** (8.5%) · Fafnir (myth_volsung): **47** (8.1%) · Yamata no Orochi (myth_orochi): **38** (6.6%)

| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 46.2% | 46.2% | +0.0 pp |
| Dédalo → Fafnir → Tífon | 52.0% | 52.0% | +0.0 pp |
| Dédalo → Odisseu → Ragnarök | 31.3% | 31.3% | +0.0 pp |
| Dédalo → Odisseu → Tífon | 37.1% | 37.1% | +0.0 pp |
| Orochi → Fafnir → Ragnarök | 49.6% | 49.6% | +0.0 pp |
| Orochi → Fafnir → Tífon | 41.8% | 41.8% | +0.0 pp |
| Orochi → Odisseu → Ragnarök | 41.8% | 41.8% | +0.0 pp |
| Orochi → Odisseu → Tífon | 39.7% | 39.7% | +0.0 pp |

---
*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*

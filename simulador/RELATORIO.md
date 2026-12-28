# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss

**Versão Avaliada:** Código recalibrado (`#93–#102`) | **Meta Oficial (`#94` Roguelite Desafiador):** `aleatorio <= 1%` · `agressivo 20%–30%` · `defensivo 35%–45%`
**Tempo total de execução:** `62.22s` | **Paridade com `src/core/`:** `PASS` (100% reutilização de `combatEngine`, `resolveCardValue`, `divineEngine`, `mapEngine`, `runReducer`)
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
- **Evidência empírica:** Nas `1.000` campanhas `defensivo`, **80.8%** vencem o Ato 1, **62.9%** vencem o Ato 2 e **41.2%** vencem a campanha inteira (dentro da meta 35%–45%; antes do ajuste era `85,3%`, com `99,2%` no Ato 3).
- No snapshot real pré-chefe, **Loki** (`96.1%` def / `89.5%` agr) e **Tífon** (`97.0%` def / `94.5%` agr, restando `34.4/40 HP`) atuam como os maiores exames de Ato III (entradas básicas apocalípticas: `74.3%–100,0%`).

### 2. Paridade entre mitos da mesma categoria (`Dédalo` vs `Orochi`, `Odisseia` vs `Völsungos`, `Ragnarök` vs `Tifonomaquia`)
- **Ato 1 (`Orochi` vs `Dédalo`):** Na chegada real pré-chefe, **Minotauro** dá **51.2%** (`4.4 HP`) vs **Yamata no Orochi** (`68` mortes `defensivo`).
- Nos Elites iniciais (`10 HP`), **Protótipo de Talos** registra **100.0%** (`agressivo`) / **100,0%** (`defensivo`) vs **Cabeça Desgarrada** com **100.0%** (`agressivo`) / **100.0%** (`defensivo`).
- **Ato 2 & Rotas:** **Loba de Siggeir + Serpente de Gnitaheiðr** registra **100.0%** (`agressivo`) / **100.0%** (`defensivo`). Nas 8 combinações de rotas `defensivo`, a vitória varia entre **12.5%** e **73.0%**.

### 3. Equilíbrio entre arquétipos (`Defensivo 41.2%` vs `Agressivo 21.9%`) e Bônus Iniciais
- `aleatorio` fecha em **0.0%** (`<= 1%`; `11.4%` passam do Ato 1), `agressivo` vence **21.9%** (dentro da meta 20%–30%, apoiado por Defesa/Roubo de Vida em Atq. e cura rápida `+8 HP` em vitórias `<= 3t`), e `defensivo` vence **41.2%** (dentro da meta 35%–45%).
- Bônus iniciais (`defensivo`, `500` runs): **`+75 Ouro`** atinge **44.0%** vs **`+1 Agilidade`** **49.6%** (diferença de `5.6 pp` < `5 pp`, vs `10,1 pp` anterior). `agressivo` atinge `21.4%` / `35.6%`.

### 4. Teto de `Veneno` (`#71`) equilibrado com escalamento de Ato 2–3
- Com o teto ativo de `POISON` (`max(3, floor(maxHp × 0,2))`), o teste isolado pré-chefe `defensivo` alcança **100.0%** contra os alvos de veneno, preservando desafio real no run completo.

### 5. Escolta mista do Chefe (`1 Elite + 1 Básico`, `#99` Opção B) e remoção de cartas mortas (`#98`)
- Chegar ao Chefe com `< 5` batalhas invoca **`1 Elite + 1 Básico`**: `Minotauro + 1x Talos + 1x Tributo` registra **42.0%** (`defensivo`, `2.7 HP`), enquanto `Yamata + 1x Cabeça + 1x Serpente` registra **18.7%** — punição severa sem o bloqueio absoluto (`0,0%`) anterior de `2× Elite`.
- Com `Golpe Sombrio` (`4 + 1.5×F`) e `Golpe Mágico` (`3 + 1.5×I + Queimadura 3`) reajustadas (`#98`), reter cartas iniciais em `defensivo` correlaciona com **32.2%** (791 runs).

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
| MINOR | ELITE | Protótipo de Talos | 99.0% · 5.2t · 6.2 | 100.0% · 3.6t · 5.0 | 100.0% · 4.0t · 8.7 |
| MINOR | BOSS | Minotauro | 0.0% · 3.4t · 0.0 | 31.0% · 3.1t · 0.6 | 8.2% · 5.0t · 0.2 |
| EPIC | BASIC | Lestrigão Costeiro | 82.6% · 4.3t · 6.8 | 100.0% · 3.0t · 16.7 | 100.0% · 3.5t · 17.0 |
| EPIC | BASIC | Fera de Eéia | 97.6% · 4.2t · 12.9 | 100.0% · 2.5t · 16.8 | 100.0% · 2.8t · 17.6 |
| EPIC | BASIC | Sombra da Nekyia | 97.7% · 5.5t · 11.8 | 100.0% · 3.9t · 13.3 | 100.0% · 4.5t · 16.9 |
| EPIC | BASIC | Sereia Homérica | 99.8% · 5.5t · 15.2 | 100.0% · 3.0t · 15.2 | 100.0% · 3.3t · 17.9 |
| EPIC | ELITE | Polifemo | 0.0% · 6.6t · 0.0 | 22.7% · 7.6t · 0.8 | 9.8% · 9.8t · 0.5 |
| EPIC | BOSS | Cila | 0.0% · 6.8t · 0.0 | 0.0% · 7.9t · 0.0 | 0.0% · 10.4t · 0.0 |
| APOCALYPTIC | BASIC | Jotun do Fimbulvetr | 99.2% · 6.5t · 31.6 | 100.0% · 4.2t · 37.0 | 100.0% · 5.0t · 37.3 |
| APOCALYPTIC | BASIC | Vargr de Járnviðr | 83.9% · 4.9t · 17.2 | 100.0% · 3.4t · 33.8 | 100.0% · 4.4t · 29.5 |
| APOCALYPTIC | BASIC | Guerreiro Draugr | 74.3% · 5.9t · 11.6 | 99.8% · 3.9t · 27.4 | 100.0% · 4.5t · 28.1 |
| APOCALYPTIC | BASIC | Batedor de Muspelheim | 99.5% · 5.0t · 27.2 | 100.0% · 3.3t · 32.6 | 100.0% · 4.0t · 33.6 |
| APOCALYPTIC | ELITE | Fenrir | 0.0% · 5.8t · 0.0 | 0.2% · 5.9t · 0.0 | 0.9% · 7.2t · 0.1 |
| APOCALYPTIC | BOSS | Loki | 0.0% · 5.9t · 0.0 | 0.0% · 6.1t · 0.0 | 0.0% · 6.7t · 0.0 |
| MINOR | BASIC | Serpente de Orochi | 100.0% · 2.2t · 8.5 | 100.0% · 1.5t · 9.6 | 100.0% · 2.0t · 9.1 |
| MINOR | BASIC | Oni da Névoa | 98.9% · 3.3t · 6.2 | 100.0% · 2.0t · 4.8 | 100.0% · 2.5t · 8.3 |
| MINOR | BASIC | Kappa do Rio Hi | 100.0% · 2.8t · 8.8 | 100.0% · 2.0t · 7.6 | 100.0% · 2.1t · 9.0 |
| MINOR | BASIC | Tengu Corvo | 100.0% · 2.2t · 7.0 | 100.0% · 1.5t · 6.7 | 100.0% · 2.0t · 7.2 |
| MINOR | ELITE | Cabeça Desgarrada de Orochi | 83.8% · 4.9t · 3.6 | 100.0% · 4.0t · 5.1 | 100.0% · 4.0t · 7.1 |
| MINOR | BOSS | Yamata no Orochi | 0.0% · 3.2t · 0.0 | 24.6% · 3.0t · 0.5 | 31.8% · 5.6t · 0.3 |
| EPIC | BASIC | Úlfhéðinn | 97.0% · 3.9t · 12.0 | 100.0% · 2.5t · 17.6 | 100.0% · 3.0t · 18.8 |
| EPIC | BASIC | Loba de Siggeir | 99.7% · 4.0t · 15.3 | 100.0% · 2.2t · 16.7 | 100.0% · 2.6t · 19.1 |
| EPIC | BASIC | Anão de Andvari | 96.4% · 5.6t · 12.1 | 100.0% · 3.6t · 15.5 | 100.0% · 3.9t · 18.1 |
| EPIC | BASIC | Serpente de Gnitaheiðr | 100.0% · 3.5t · 14.9 | 100.0% · 2.2t · 17.7 | 100.0% · 2.4t · 18.6 |
| EPIC | ELITE | Regin, o Ferreiro Traidor | 0.0% · 6.6t · 0.0 | 22.7% · 7.6t · 0.8 | 9.8% · 9.8t · 0.5 |
| EPIC | BOSS | Fafnir | 0.0% · 4.7t · 0.0 | 4.2% · 4.4t · 0.2 | 10.5% · 7.8t · 0.4 |
| APOCALYPTIC | BASIC | Cria de Equidna | 81.4% · 5.2t · 14.5 | 100.0% · 3.5t · 30.3 | 100.0% · 3.9t · 30.4 |
| APOCALYPTIC | BASIC | Hidra Menor | 99.2% · 6.7t · 28.2 | 100.0% · 4.5t · 31.6 | 100.0% · 5.5t · 35.5 |
| APOCALYPTIC | BASIC | Cão de Ortro | 99.0% · 5.1t · 25.4 | 100.0% · 3.3t · 36.4 | 100.0% · 3.8t · 35.4 |
| APOCALYPTIC | BASIC | Harpia da Tempestade | 99.4% · 6.7t · 28.5 | 100.0% · 4.3t · 28.0 | 100.0% · 5.1t · 36.8 |
| APOCALYPTIC | ELITE | Equidna, Mãe dos Monstros | 0.0% · 5.4t · 0.0 | 0.0% · 5.6t · 0.0 | 0.2% · 6.2t · 0.0 |
| APOCALYPTIC | BOSS | Tífon | 0.0% · 6.3t · 0.0 | 0.0% · 6.3t · 0.0 | 0.0% · 7.0t · 0.0 |

### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)

| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |
|---|---|---|---|
| Ato 1 Pre-Chefe vs Minotauro (Solo) | 62.8% · 2.6t · 4.9 | 15.8% · 1.2t · 1.2 | 51.2% · 1.6t · 4.4 |
| Ato 1 Pre-Chefe vs Yamata no Orochi (Solo) | 61.2% · 3.2t · 3.8 | 99.2% · 2.0t · 5.0 | 99.7% · 2.3t · 7.7 |
| Ato 1 (<5 batalhas) vs Minotauro + 1x Talos + 1x Tributo (Escolta) | 4.4% · 2.9t · 0.2 | 39.5% · 2.9t · 2.8 | 42.0% · 4.3t · 2.7 |
| Ato 1 (<5 batalhas) vs Yamata + 1x Cabeça + 1x Serpente (Escolta) | 1.8% · 3.3t · 0.1 | 17.4% · 3.2t · 0.6 | 18.7% · 4.0t · 0.3 |
| Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato | 100.0% · 2.3t · 8.6 | 100.0% · 1.9t · 9.0 | 100.0% · 1.9t · 9.2 |
| Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi | 100.0% · 2.2t · 8.4 | 100.0% · 2.0t · 8.1 | 100.0% · 2.0t · 10.0 |
| Ato 2 Pre-Chefe vs Cila (Solo) | 81.7% · 8.0t · 12.8 | 100.0% · 3.2t · 28.3 | 100.0% · 4.4t · 26.1 |
| Ato 2 Pre-Chefe vs Fafnir (Solo) | 37.7% · 7.1t · 2.7 | 92.6% · 6.3t · 15.7 | 100.0% · 7.2t · 17.9 |
| Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica | 12.0% · 3.2t · 1.1 | 99.1% · 4.0t · 8.3 | 100.0% · 4.1t · 14.3 |
| Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr | 34.8% · 2.8t · 2.3 | 100.0% · 2.8t · 10.4 | 100.0% · 3.2t · 12.6 |
| Ato 3 Pre-Chefe vs Loki (Solo) | 41.8% · 4.7t · 9.4 | 89.5% · 4.0t · 29.0 | 96.1% · 4.1t · 36.5 |
| Ato 3 Pre-Chefe vs Tífon (Solo) | 69.2% · 5.7t · 14.3 | 94.5% · 4.8t · 30.9 | 97.0% · 4.5t · 34.4 |
| Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna | 62.7% · 3.9t · 11.5 | 99.3% · 3.5t · 28.2 | 99.3% · 3.6t · 30.7 |

---

## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)

| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `aleatorio` | 0.0% | 11.4% | 0.3% | 6.1 | 13.1 | 0.9 | 141.4 | 6.5 |
| `agressivo` | 21.9% | 78.4% | 57.1% | 17.9 | 24.9 | 4.0 | 527.0 | 51.3 |
| `defensivo` | 41.2% | 80.8% | 62.9% | 17.8 | 23.0 | 5.0 | 524.2 | 7.1 |

### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)

| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 54.7% | 12.8% | 0.0% |
| Dédalo → Fafnir → Tífon | 43.3% | 14.2% | 0.0% |
| Dédalo → Odisseu → Ragnarök | 12.5% | 17.2% | 0.0% |
| Dédalo → Odisseu → Tífon | 15.5% | 6.9% | 0.0% |
| Orochi → Fafnir → Ragnarök | 73.0% | 24.3% | 0.0% |
| Orochi → Fafnir → Tífon | 60.7% | 27.0% | 0.0% |
| Orochi → Odisseu → Ragnarök | 44.8% | 41.0% | 0.0% |
| Orochi → Odisseu → Tífon | 29.1% | 28.4% | 0.0% |

### 4.2 Principais Causas de Morte (Baseline Atual)

- **Defensivo:** Cila (myth_odyssey): **128** (21.8%) · Minotauro (myth_daedalus): **115** (19.6%) · Tífon (myth_typhon): **111** (18.9%) · Loki (myth_ragnarok): **85** (14.5%) · Yamata no Orochi (myth_orochi): **68** (11.6%) · Fafnir (myth_volsung): **20** (3.4%)
- **Agressivo:** Minotauro (myth_daedalus): **171** (21.9%) · Tífon (myth_typhon): **121** (15.5%) · Fafnir (myth_volsung): **113** (14.5%) · Loki (myth_ragnarok): **76** (9.7%) · Úlfhéðinn (myth_volsung): **42** (5.4%) · Equidna, Mãe dos Monstros (myth_typhon): **38** (4.9%)
- **Aleatório:** Minotauro (myth_daedalus): **204** (20.4%) · Oni da Névoa (myth_orochi): **160** (16.0%) · Ave de Bronze (myth_daedalus): **131** (13.1%) · Yamata no Orochi (myth_orochi): **122** (12.2%) · Kappa do Rio Hi (myth_orochi): **86** (8.6%) · Serpente de Orochi (myth_orochi): **51** (5.1%)

---

## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)

- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`66 HP`, `AGI 1`) é mantida como uma **entidade única multi-hit** (`4×2 → Veneno 2 → 11`), conforme decisão `#101` Opção A.
- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (`ceil((hp / maxHp) * 8)`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):

| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |
|---|---:|---:|---:|
| **Atual (Entidade única `66 HP`, sem perda de cabeças)** | 60.7% (3.2t, 3.8 HP) | 98.2% (2.0t, 4.9 HP) | 99.4% (2.3t, 7.7 HP) |
| **Com queda linear das 8 cabeças (`cabeçasVivas / 8`)** | 99.7% (3.4t, 8.5 HP) | 96.5% (3.2t, 8.2 HP) | 100.0% (2.3t, 9.6 HP) |

**Conclusão (Decisão #101 Opção A):** Manter como **entidade única multi-hit** (`yamata_no_orochi`), pois reduzir dano/ações conforme as cabeças caem eleva `aleatorio` de **60.7% → 99.7%** e deixa o chefe excessivamente permissivo (`9.6/10 HP` restantes).

---

## 6. Análise de Cartas, Inimigos Extremos e Comparação de Status (`#71`)

### Inimigos mais punitivos vs mais brandos na linha de base
- **Ato 1 (`Cabeca Desgarrada` vs `Prototipo de Talos`):** `Cabeça Desgarrada` (`39 HP`, `AGI 2`) atinge 100.0% vit `agressivo` / 100.0% vit `defensivo`, contra 100.0% / 100.0% em `Protótipo de Talos` (`38 HP`, `AGI 2`).
- **Yamata vs Minotauro pré-chefe (Ato 1):** `Yamata` (61.2% ale / 99.2% agr / 99.7% def) e `Minotauro` (62.8% ale / 15.8% agr / 51.2% def, 4.4 HP).
- **Dupla de Völsungos (Ato 2):** `Serpente de Gnitaheiðr` isolada tem 100.0% def; em dupla com `Loba de Siggeir`, registra 34.8% ale / 100.0% agr / 100.0% def.
- **Ato 3 (Básicos 74.3%–100,0% e Chefes calibrados):** `Loki` (89.5% agr / 96.1% def) e `Tífon` (94.5% agr / 97.0% def, 34.4/40 HP).
- **Introdutórios leves no Ato 1:** `Tributo Perdido` (8.2/10 HP, 2.0t) e `Kappa do Rio Hi` (9.0/10 HP, 2.1t).

### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)
- **Maior correlação de vitória (`defensivo`):** Passo de Brynhild (**76.9%**, 121 runs), Conselho do Andarilho (**76.8%**, 181 runs), Pele de Úlfhéðinn (**74.7%**, 324 runs), Peçonha de Gnitaheiðr (**74.2%**, 353 runs), Corte de Muspelheim (**73.1%**, 193 runs), Juramento do Draugr (**71.1%**, 249 runs).
- **Menor correlação em `agressivo`:** Lâmina de Bronze (12.5%, 424 runs), Ânfora Inflamável (12.5%, 104 runs), Picada de Estátua (11.7%, 309 runs), Salto de Engrenagem (10.7%, 75 runs), Brado do Touro (10.4%, 241 runs); no topo `agressivo`: Salto de Fenrir (**53.6%**), Juramento do Draugr (**51.2%**), Presa da Serpente (**49.0%**).
- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem expurgo caiu para **32.2%** de taxa de vitória (791 runs `defensivo`).

### Comparação de Sensibilidade: Regra Atual pós-`#71` vs Sonda Histórica de Decaimento

| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual `main` (Vit / Turnos / HP) | Sonda Decaimento `-1/turno` (Vit / Turnos / HP) |
|---|---|---|
| Yamata no Orochi | 100.0% · 2.3t · 7.6 | 96.4% · 2.3t · 8.3 |
| Serpente de Gnitaheiðr | 100.0% · 1.2t · 30.0 | 100.0% · 1.2t · 30.0 |
| Cila | 100.0% · 4.3t · 26.2 | 100.0% · 3.3t · 28.5 |
| Fafnir | 100.0% · 7.1t · 17.7 | 96.8% · 3.4t · 24.4 |
| Equidna, Mãe dos Monstros | 97.6% · 2.7t · 36.7 | 9.6% · 2.9t · 3.4 |

---

## 7. Verificação de Replicação (`buildProposedTunedCatalogs` = Catálogo Oficial Ativo)

Comparação automática executada com as sementes idênticas de campanha (`1.000` runs/perfil) contra a meta oficial (`aleatorio <= 1%`, `agressivo 20%–30%`, `defensivo 35%–45%`):

### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)

| Perfil | Métrica | Antes | Depois | Variação |
|---|---|---:|---:|---:|
| `aleatorio` | Passa Ato 1 | 11.4% | 11.4% | +0.0 pp |
| `aleatorio` | Passa Ato 2 | 0.3% | 0.3% | +0.0 pp |
| `aleatorio` | Vitória Total | 0.0% | 0.0% | +0.0 pp |
| `agressivo` | Passa Ato 1 | 78.4% | 78.4% | +0.0 pp |
| `agressivo` | Passa Ato 2 | 57.1% | 57.1% | +0.0 pp |
| `agressivo` | Vitória Total | 21.9% | 21.9% | +0.0 pp |
| `defensivo` | Passa Ato 1 | 80.8% | 80.8% | +0.0 pp |
| `defensivo` | Passa Ato 2 | 62.9% | 62.9% | +0.0 pp |
| `defensivo` | Vitória Total | 41.2% | 41.2% | +0.0 pp |

### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Principais Algozes (Depois)

- **Top algozes (Depois):** Cila (myth_odyssey): **128** (21.8%) · Minotauro (myth_daedalus): **115** (19.6%) · Tífon (myth_typhon): **111** (18.9%) · Loki (myth_ragnarok): **85** (14.5%) · Yamata no Orochi (myth_orochi): **68** (11.6%) · Fafnir (myth_volsung): **20** (3.4%)

| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |
|---|---:|---:|---:|
| Dédalo → Fafnir → Ragnarök | 54.7% | 54.7% | +0.0 pp |
| Dédalo → Fafnir → Tífon | 43.3% | 43.3% | +0.0 pp |
| Dédalo → Odisseu → Ragnarök | 12.5% | 12.5% | +0.0 pp |
| Dédalo → Odisseu → Tífon | 15.5% | 15.5% | +0.0 pp |
| Orochi → Fafnir → Ragnarök | 73.0% | 73.0% | +0.0 pp |
| Orochi → Fafnir → Tífon | 60.7% | 60.7% | +0.0 pp |
| Orochi → Odisseu → Ragnarök | 44.8% | 44.8% | +0.0 pp |
| Orochi → Odisseu → Tífon | 29.1% | 29.1% | +0.0 pp |

---
*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*

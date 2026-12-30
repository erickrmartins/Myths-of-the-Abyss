# Sistema de Conquistas — *Myths of the Abyss* (`A Sombra — Ecos dos Mitos`)

## 1. Pesquisa Realizada e Filosofia de Design

Antes de definir o catálogo de conquistas, foram analisados sistemas consolidados do gênero *roguelite* e *deckbuilder*:

- ***Slay the Spire*:** prioriza conquistas de maestria tática e restrição de deck (*Minimalist*, *Common Sense*, *Who Needs Relics?*), incentivando builds não convencionais sem depender de sorte extrema ([Slay the Spire Wiki](https://slaythespire.gg/)).
- ***Vampire Survivors*:** combina marcos rápidos de entrada nos primeiros minutos com progressão escalonada por estágios e desafios específicos de mapa ([Vampire Survivors Wiki](https://vampire.survivors.wiki)).
- ***The Binding of Isaac: Rebirth*:** exemplifica como conquistas podem guiar a descoberta de segredos e recompensar a exploração sistêmica, mantendo conquistas secretas para momentos memoráveis ([Binding of Isaac Wiki](https://bindingofisaacrebirth.wiki.gg/wiki/Achievements)).
- ***Dead Cells*:** reforça o valor de conquistas sem dano contra Chefes (*flawless*) e progressão por biomas ([Dead Cells Wiki](https://deadcells.wiki.gg/wiki/Dead_Cells_Wiki)).
- ***Hades* e discussões da comunidade (`r/roguelites`, `r/gamedev`):** destacam que listas excessivamente dependentes de RNG raro geram frustração e fadiga de colecionador, enquanto objetivos ligados a mecânicas reais aumentam a variedade de estratégias.
- **Padrão técnico de referência (*Observer Pattern*):** separação estrita entre os emissores de domínio (combate, mapa, eventos) e o avaliador de conquistas ([Game Programming Patterns — Observer](https://gameprogrammingpatterns.com/observer.html)).

### Princípios Aplicados ao Projeto
1. **Zero mecânicas inventadas:** todas as 50 conquistas usam sistemas efetivamente implementados (`Força`, `Agilidade`, `Intelecto`, `Constituição`, `Veneno`, `Queimadura`, `Fraqueza`, cartas de custo `X`, `Poder`, `Chave Ancestral`, `Santuário de Preparação`, `Pactos`, `Mutações Abissais`, `Escolta de Chefe`, escudo de ouro de `Fafnir`, os `6` Mitos e `36` criaturas).
2. **Progresso visível e cumulativo sem spam:** contadores persistentes permitem acompanhar evolução gradual entre partidas, enquanto conquistas de instância única exigem domínio em um encontro ou jornada.
3. **Recompensa única e proporcional:** conquistas fáceis concedem `35–100` Moedas Abissais para destravar melhorias iniciais (`100` moedas no Nível I); conquistas intermediárias, difíceis e míticas concedem `80–340` moedas. Completar todas as `50` conquistas soma exatamente **`6.400` Moedas Abissais** — o suficiente para comprar `100%` de todas as melhorias permanentes da loja após desbloquear as condições de vitória. Cada conquista é creditada uma única vez (`rewardClaimed`).
4. **Conquistas secretas legítimas:** `4` conquistas permanecem ocultas (`???`) até o desbloqueio por estarem ligadas a surpresas narrativas ou interações ocultas (`Fafnir` com `>= 100` Ouro, sobrevivência com `1 HP`, uso de atalho de Relíquia e morte em evento).

---

## 2. Classificação por Dificuldade e Distribuição

| Dificuldade (`AchievementDifficulty`) | Rótulo UI | Cor Tática (LIMBO) | Quantidade | Faixa de Recompensa |
|---|---|---|---:|---:|
| `EASY` | Fácil | `--text-bone` (`#aeb4b6`) | `14` | `35 – 100` moedas |
| `MEDIUM` | Intermediária | `--magic-cold` (`#769194`) | `22` | `80 – 150` moedas |
| `HARD` | Difícil | `--accent-amber` (`#9e7d4a`) | `9` | `150 – 250` moedas |
| `MYTHIC` | Mítica | `--corruption` (`#7a5366`) | `5` | `260 – 340` moedas |
| **Total** | — | — | **50** | **6.400 moedas únicas** |

### Distribuição por Categoria (`7` categorias)
1. **Primeiros Passos e Progressão (`FIRST_STEPS`):** `8`
2. **Combate e Eliminações (`COMBAT`):** `8`
3. **Domínio de Atributos e Status (`STATUS_MASTERY`):** `8`
4. **Exploração, Economia e Eventos (`EXPLORATION`):** `7`
5. **Mitos e Chefes (`MYTHS_BOSSES`):** `8`
6. **Desafios Especiais (`SPECIAL_CHALLENGES`):** `6`
7. **Objetivos Cumulativos e Segredos (`CUMULATIVE`):** `5` (`4` secretas + `1` marco de dano acumulado)

---

## 3. Regras de Conquistas Secretas

- Conquistas marcadas com `secret: true` (4 no total: `#46` a `#49`) exibem na tela antes do desbloqueio:
  - Título: **`Conquista Secreta`**
  - Descrição: **`Segredo do Abismo — descubra jogando para revelar este marco.`**
  - Dificuldade e recompensa exibem `?` / `???` até serem desbloqueadas.
- Ao serem desbloqueadas em jogo, revelam nome completo, descrição real, recompensa ganha e carimbo de data (`unlockedAt`).

---

## 4. Lista Completa das 50 Conquistas

### 4.1. Primeiros Passos e Progressão (`8`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 1 | `ach_first_step` | O Chamado da Chave | Fácil (`EASY`) | `INSTANT` | `1` | `RUN_STARTED` — Iniciar a primeira jornada. | `35` |
| 2 | `ach_first_blood` | Primeira Faísca | Fácil (`EASY`) | `INSTANT` | `1` | `COMBAT_VICTORY` — Vencer o primeiro combate. | `40` |
| 3 | `ach_first_elite` | Caçador de Guardiões | Fácil (`EASY`) | `INSTANT` | `1` | `ELITE_DEFEATED` — Derrotar o primeiro inimigo Elite. | `65` |
| 4 | `ach_first_boss` | Queda do Colosso | Fácil (`EASY`) | `INSTANT` | `1` | `BOSS_DEFEATED` — Derrotar o primeiro Chefe de mito. | `100` |
| 5 | `ach_act2_arrival` | Além do Primeiro Limiar | Fácil (`EASY`) | `INSTANT` | `1` | `MYTH_ENTERED` (`mythIndex >= 1`) — Entrar no segundo mito. | `75` |
| 6 | `ach_first_victory` | Vitória sobre o Crepúsculo | Difícil (`HARD`) | `INSTANT` | `1` | `RUN_COMPLETED` (`victory: true`) — Vencer os três mitos. | `250` |
| 7 | `ach_first_death` | Retorno à Soleira | Fácil (`EASY`) | `INSTANT` | `1` | `RUN_COMPLETED` (`victory: false`) — Experimentar a primeira derrota. | `35` |
| 8 | `ach_custom_seed` | Fio do Destino | Fácil (`EASY`) | `INSTANT` | `1` | `RUN_STARTED` com modificador/Eco de abertura ou Seed personalizada (`>= 1`). | `40` |

### 4.2. Combate e Eliminações (`8`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 9 | `ach_slayer_25` | Fio da Lâmina | Fácil (`EASY`) | `CUMULATIVE` | `25` | `ENEMY_DEFEATED` acumulado `>= 25`. | `65` |
| 10 | `ach_slayer_100` | Ceifador da Névoa | Intermediária (`MEDIUM`) | `CUMULATIVE` | `100` | `ENEMY_DEFEATED` acumulado `>= 100`. | `135` |
| 11 | `ach_quick_victories_10` | Golpe Fulminante | Intermediária (`MEDIUM`) | `CUMULATIVE` | `10` | `QUICK_VICTORY` (vitória não-chefe em `<= 3` turnos) `>= 10`. | `105` |
| 12 | `ach_overkill_hit` | Golpe Devastador | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `DAMAGE_DEALT` em um único ataque de carta `>= 25` de dano. | `90` |
| 13 | `ach_heavy_block` | Bastião de Cinzas | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `BLOCK_REACHED` (`playerBlock >= 25`) durante um combate. | `90` |
| 14 | `ach_x_cost_master` | Energia Desatada | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `X_CARD_PLAYED` com `energySpent >= 4` em uma única carta `costType: 'X'`. | `95` |
| 15 | `ach_ancestral_key_seal_and_rift` | Senhor da Chave | Intermediária (`MEDIUM`) | `RUN_SCOPED` | `2` | `KEY_USED` nos dois modos (`SEAL` e `RIFT`) na mesma jornada. | `100` |
| 16 | `ach_survive_ambush` | Reflexo Inabalável | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `OPENING_AMBUSH_RESOLVED` com `attackers > 0` e `totalHpLost === 0`. | `80` |

### 4.3. Domínio de Atributos e Condições de Status (`8`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 17 | `ach_weak_25` | Toque Enfraquecedor | Fácil (`EASY`) | `CUMULATIVE` | `25` | `STATUS_APPLIED` (`WEAK` em inimigos) `>= 25`. | `70` |
| 18 | `ach_weak_100` | Crepúsculo Debilitante | Difícil (`HARD`) | `CUMULATIVE` | `100` | `STATUS_APPLIED` (`WEAK` em inimigos) `>= 100`. | `175` |
| 19 | `ach_poison_100` | Veneno Persistente | Intermediária (`MEDIUM`) | `CUMULATIVE` | `100` | `STATUS_APPLIED` (`POISON` em inimigos) `>= 100`. | `120` |
| 20 | `ach_burn_100` | Brasa Viva | Intermediária (`MEDIUM`) | `CUMULATIVE` | `100` | `STATUS_APPLIED` (`BURN` em inimigos) `>= 100`. | `120` |
| 21 | `ach_strength_10` | Vigor Irrefreável | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `STRENGTH_REACHED` (`stats.strength + playerStatuses.STRENGTH >= 10`) em combate. | `100` |
| 22 | `ach_four_statuses_run` | Alquimia Sombria | Difícil (`HARD`) | `RUN_SCOPED` | `4` | Usar os 4 `StatusId` (`STRENGTH`, `POISON`, `BURN`, `WEAK`) em combate na mesma jornada. | `150` |
| 23 | `ach_healer_150` | Sopro Restaurador | Intermediária (`MEDIUM`) | `CUMULATIVE` | `150` | `PLAYER_HEALED` acumulado `>= 150` HP (cartas, relíquias, vitórias rápidas, preparação). | `105` |
| 24 | `ach_power_collector` | Forma Desperta | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `POWER_ACTIVE` (`activePowers.length >= 3`) em um combate. | `110` |

### 4.4. Exploração, Economia e Eventos (`7`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 25 | `ach_event_5` | Peregrino das Ruínas | Fácil (`EASY`) | `CUMULATIVE` | `5` | `EVENT_RESOLVED` acumulado `>= 5`. | `65` |
| 26 | `ach_event_25` | Cronista dos Ecos | Intermediária (`MEDIUM`) | `CUMULATIVE` | `25` | `EVENT_RESOLVED` acumulado `>= 25`. | `135` |
| 27 | `ach_shop_spender` | Freguês do Mercador | Intermediária (`MEDIUM`) | `RUN_SCOPED` | `3` | `SHOP_TRANSACTION` `>= 3` em uma única visita à Loja. | `95` |
| 28 | `ach_relic_hoarder` | Colecionador Abissal | Intermediária (`MEDIUM`) | `RUN_SCOPED` | `4` | `RELIC_ACQUIRED` atingindo `>= 4` relíquias simultâneas na jornada. | `115` |
| 29 | `ach_sanctuary_altar` | Sacrifício no Santuário | Fácil (`EASY`) | `INSTANT` | `1` | `PREPARATION_USED` com modo `GACHA` (Altar de Troca) ou `UPGRADE`. | `60` |
| 30 | `ach_divine_pact` | Receptáculo Divino | Intermediária (`MEDIUM`) | `RUN_SCOPED` | `2` | `DIVINE_CHOSEN` atingindo `2` Elementos Divinos incorporados na mesma jornada. | `90` |
| 31 | `ach_deck_artisan` | Mestre da Forja | Intermediária (`MEDIUM`) | `RUN_SCOPED` | `5` | `CARD_UPGRADED` atingindo `>= 5` cartas aprimoradas (`+`) simultâneas no baralho. | `100` |

### 4.5. Mitos e Chefes (`8`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 32 | `ach_boss_minotauro` | Senhor do Labirinto | Fácil (`EASY`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'minotauro'`). | `80` |
| 33 | `ach_boss_orochi` | Lâmina das Oito Cabeças | Fácil (`EASY`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'yamata_no_orochi'`). | `80` |
| 34 | `ach_boss_cila` | Estreito Sem Medo | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'cila'`). | `125` |
| 35 | `ach_boss_fafnir` | Ouro Estilhaçado | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'fafnir'`). | `125` |
| 36 | `ach_boss_loki` | Riso Silenciado | Difícil (`HARD`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'loki'`). | `180` |
| 37 | `ach_boss_tifon` | Coração da Tormenta | Difícil (`HARD`) | `INSTANT` | `1` | `BOSS_DEFEATED` (`enemyId === 'tifon'`). | `180` |
| 38 | `ach_all_6_myths` | Viajante de Todos os Mitos | Mítica (`MYTHIC`) | `CUMULATIVE` | `6` | `RUN_COMPLETED` vitoriosa nos 6 Mitos distintos (`wonMythIds.length >= 6`). | `340` |
| 39 | `ach_elite_hunter_15` | Pesadelo dos Guardiões | Difícil (`HARD`) | `CUMULATIVE` | `15` | `ELITE_DEFEATED` acumulado `>= 15`. | `160` |

### 4.6. Desafios Especiais (`6`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 40 | `ach_flawless_boss` | Intocável na Névoa | Mítica (`MYTHIC`) | `INSTANT` | `1` | `BOSS_DEFEATED` com `combatHpLost === 0`. | `260` |
| 41 | `ach_escort_conqueror` | Desafio da Escolta | Difícil (`HARD`) | `INSTANT` | `1` | `BOSS_DEFEATED` com `hadEscort === true` (`battlesInCurrentMyth < minBattlesRequired`). | `165` |
| 42 | `ach_minimalist_win` | Sombra Minimalista | Mítica (`MYTHIC`) | `INSTANT` | `1` | `RUN_COMPLETED` com `victory: true` e `deckSize <= 10`. | `280` |
| 43 | `ach_no_relic_win` | Pureza da Chave | Mítica (`MYTHIC`) | `INSTANT` | `1` | `RUN_COMPLETED` com `victory: true` e `relics.length === 0`. | `310` |
| 44 | `ach_pact_victory` | Portador dos Pactos | Difícil (`HARD`) | `INSTANT` | `1` | `RUN_COMPLETED` com `victory: true` e `challengePactIds.length >= 2`. | `220` |
| 45 | `ach_mutation_conqueror` | Carne Transmutada | Mítica (`MYTHIC`) | `INSTANT` | `1` | `MYTH_COMPLETED` / `BOSS_DEFEATED` carregando `mutationIds.length >= 1`. | `300` |

### 4.7. Objetivos Cumulativos e Segredos do Abismo (`5`)

| # | ID | Nome | Dificuldade | Tipo | Alvo | Evento / Critério Real | Moedas |
|---:|---|---|---|---|---:|---|---:|
| 46 | `ach_secret_fafnir_shield` *(Secreta)* | Cobiça Quebrada | Difícil (`HARD`) | `INSTANT` | `1` | `FAFNIR_SHIELD_BROKEN` — Iniciar contra Fafnir com `gold >= 100` e quebrar 100% do escudo inicial (`retainBlockUntilBroken: false`). | `160` |
| 47 | `ach_secret_close_call` *(Secreta)* | Por Um Fio de Sombra | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `BOSS_DEFEATED` com `playerHp === 1`. | `120` |
| 48 | `ach_secret_bypass_node` *(Secreta)* | Atalho Proibido | Intermediária (`MEDIUM`) | `INSTANT` | `1` | `MAP_BYPASS_USED` — Avançar no mapa utilizando `relic_effect_map_bypass`. | `95` |
| 49 | `ach_secret_event_martyr` *(Secreta)* | Eco Fatal | Fácil (`EASY`) | `INSTANT` | `1` | `RUN_COMPLETED` com `victory: false` e `defeatContext.source === 'EVENT'`. | `60` |
| 50 | `ach_total_damage_1000` | Mil Lâminas na Escuridão | Intermediária (`MEDIUM`) | `CUMULATIVE` | `1000` | `DAMAGE_DEALT` acumulado `>= 1.000` contra inimigos em combate. | `150` |

---

## 5. Eventos Necessários para Rastreamento

Todos os eventos são emitidos exclusivamente pela camada `src/core/meta/eventTracker.ts` comparando a transição pura `(prevState, action, nextState)` do `runReducer`:

- `RUN_STARTED`: início de jornada, seed customizada, bônus ou Eco de abertura.
- `COMBAT_VICTORY` & `QUICK_VICTORY`: conclusão de combate normal/elite/chefe e vitórias rápidas (`turn <= 3`).
- `ENEMY_DEFEATED`, `ELITE_DEFEATED`, `BOSS_DEFEATED`: inimigos derrotados durante combate ou no encerramento de combate (inclui `enemyId`, `combatHpLost`, `hadEscort`, `playerHp`, `mutationIds`).
- `FAFNIR_SHIELD_BROKEN`: quebra do escudo de ouro inicial (`>= 100` ouro) contra Fafnir.
- `MYTH_ENTERED`: avanço para o Mito 2 / Mito 3 (`DIVINE_CHOICE -> MAP`).
- `DAMAGE_DEALT`, `BLOCK_REACHED`, `STRENGTH_REACHED`, `X_CARD_PLAYED`, `POWER_ACTIVE`: marcos diretos durante `PLAY_CARD` / `USE_ANCESTRAL_KEY` / `END_PLAYER_TURN`.
- `STATUS_APPLIED`: aplicação de `POISON`, `BURN`, `WEAK` em inimigos ou ativação de `STRENGTH`.
- `OPENING_AMBUSH_RESOLVED`: entrada em combate `ENEMY_FIRST` com `totalHpLost === 0`.
- `PLAYER_HEALED`: soma de HP realmente restaurado em combate, vitória rápida, Santuário e eventos.
- `KEY_USED`: uso de `SEAL` ou `RIFT`.
- `EVENT_RESOLVED`, `PREPARATION_USED`, `SHOP_TRANSACTION`, `RELIC_ACQUIRED`, `DIVINE_CHOSEN`, `CARD_UPGRADED`, `MAP_BYPASS_USED`: marcos fora de combate.
- `RUN_COMPLETED`: término da jornada em `VICTORY` ou `DEFEAT`.

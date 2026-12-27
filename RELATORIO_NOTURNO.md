# RELATÓRIO NOTURNO — Myths of the Abyss

**Branch de correções (Fase 1):** `fix/issues-noturnas` (criada a partir de `main` @ `2d6abab`)  
**Branch do simulador (Fase 2):** `simulador/combate` (pendente — será criada após encerrar Fase 1)  
**Última atualização:** 2026-12-27 (Inicialização da fila completa)

---

## Resumo Executivo

### Issues Resolvidas (`15`)
- `#1` — `ON_TURN_END` movido para após `runEnemyPhase` em `ENEMY_FIRST`, catch-up de aliados mais lentos não emboscados na virada `ENEMY_FIRST -> PLAYER_FIRST` e recálculo de iniciativa após `ON_COMBAT_START`.
- `#3` — Persistência em `localStorage` preservada quando `GameProvider` monta em `START` (limpando apenas em fases terminais, `EXIT_END_RUN` e `abandonCurrentRun`).
- `#51` — `playCard` mantém carta fora de `discardPile`/`exhaustPile`/`activePowers` durante efeitos e hooks (`DRAW` não reembaralha a própria carta) e `startCombatForEnemyIds` delega `VICTORY` no Turno 0 para `handleCombatOutcome`.
- `#50` — `StartScreen.tsx` prioriza sessão pausada em memória (`resolveContinueStrategy` -> `resumeFromMenu()`) sobre checkpoint de mapa em `localStorage`, mantendo combate ativo intacto.
- `#59` — Alinhada a categoria Menor (`myth_orochi` vs `myth_daedalus`): AGI de `serpente_orochi`/`kappa_rio_hi`/`yamata_no_orochi` ajustada para `1`, aberturas `MINOR` limitadas a `<= 5` dano, cartas de Orochi alinhadas dentro de `±15%` por energia e duplos limitados a `2`.
- `#2` — Adicionado `exhaust: true` e descrição `Exaure.` em `orochi_river_drag`, `volsung_odin_counsel` e `typhon_ash_surge`, além de invariante em `dataIntegrity.test.ts`.
- `#5` — Mantida a fórmula `maxHp = constitution * 10`, calibrados picos de abertura dos Mitos 2–3 (`polifemo`, `cila`, `fenrir`, `cao_ortro`, `equidna`, `tifon`) e adicionada guarda reflexa transitória (`playerBlock += constitution`, com clamp pós-emboscada) em `ENEMY_FIRST` no Turno 0.
- `#6` — Estratificados combates procedurais por andar (`1–4` solo, `5–6` misto, `7–8` duplos), priorizado `SHOP` para `floor >= 4` com relocação garantida do bucket para nunca descartar `ELITE`/`SHOP`/`EVENT`; `PREPARATION` intermediária omitida conforme validação/SSOT (preserva folga `>= 5` batalhas).
- `#15` — Removido o decremento de `WEAK` no início do turno em `tickTurnStatuses`, alinhando código ao SSOT (`combat-system.md:60`) para não anular debuffs de 1 pilha.
- `#14` — Sincronizado `nextCombat.enemies` antes e após `ON_DAMAGE_TAKEN` (e `triggerKillRelics`) em `runEnemyPhase`, restaurando o efeito completo de *Espinhos da Sombra* em combates simples e múltiplos.
- `#64` — Definida hierarquia centralizada de tokens `z-index` em `tokens.css` (`floating-nav < hud < inline-modal < overlay-peek < pause-modal < roulette-modal`), corrigindo `ShopScreen` (`zIndex 70 -> 45`) e garantindo botões `Cancelar` acima do hover das cartas.
- `#4` — Adicionado `exhaust: true` e descrição `Exaure.` em `orochi_kushinada_ward`, `volsung_sigmund_toast` (`7+CON`) e `typhon_phoenix_ember` (`8+CON`), com invariante garantindo `exhaust` em todas as cartas com `HEAL`.
- `#12` — Telas secundárias (`ShopScreen`, `DivineChoiceScreen`, `PreparationScreen`, `EventScreen`, `MapScreen`) adaptadas com `flexWrap: 'wrap'`, `overflowY: 'auto'`, `.scrollViewport` horizontal no mapa e confirmação explícita (`Incorporar Dádiva`) em `DivineChoiceScreen`.
- `#17` — Implementado validador estrutural completo `isValidSavedRun` em `loadSavedRun` (atributos, HP `1..maxHp`, cartas/relíquias, RNG, nós e subestados obrigatórios por fase) e validado fallback de retomada em memória mesmo sob falha do `localStorage`.
- `#26` — Adicionados sub-rótulos curtos (`Def.`, `Ven.`, `Queim.`, `For.`, `Fraq.`) nas intenções, eliminado aninhamento de botões em `EnemyStageView` e adicionados popovers interativos (`role="status"`) acessíveis por toque/teclado em intenções e status.

### Issues Travadas ou Puladas (`0`)
- Nenhuma ainda.

### Como Testar
- **Instalar dependências (se necessário):** `npm ci`
- **Executar suíte de testes:** `npx vitest run` (ou `npm test`)
- **Verificar tipos TypeScript:** `npx tsc --noEmit` *(obs.: o script `npm run typecheck` ainda não existe em `main` @ `2d6abab`)*
- **Build de produção:** `npm run build`
- **Rodar localmente:** `npm run dev`
- **Auditoria de dependências:** `npm audit`

### Estado da Simulação (Fase 2)
- **Status:** Não iniciada (aguardando conclusão integral da Fase 1 em `fix/issues-noturnas` e abertura do PR consolidado).
- **Relatório previsto:** `/simulador/RELATORIO.md` (em `simulador/combate`).

---

## Diagnóstico Inicial (Baseline em `main` @ `2d6abab`)

1. **Documentação:** Não há `README.md` na raiz do repositório; a documentação oficial está em `docs/README.md` e `docs/architecture/*.md` (vários arquivos ainda desatualizados em `main` frente à implementação de `src/` — alvo das issues `#44` e `#69`). Foram também lidos os relatórios prévios de balanceamento (`RELATORIO_BALANCEAMENTO.md` e `docs/relatorio-balanceamento-combate.md`) e pesquisa de mercado (`docs/mercado/relatorio-pesquisa-de-mercado.md`).
2. **Estado dos testes e build na base (`2d6abab`):**
   - `npm run typecheck`: **falha** (`Missing script: "typecheck"` em `package.json`).
   - `npx tsc --noEmit`: passa (código `0`), porém `tsconfig.json` ainda expõe `types: ["node", "vitest/globals"]` para `src/` (alvo da issue `#19`).
   - `npx vitest run`: **9 arquivos / 30 testes** passando em ~`2.70s` (apenas `tests/core/` — sem cobertura de `storageAdapter`, `GameContext`, `soundEngine` ou UI).
   - `npm run build`: passa (`tsc -b && vite build`, 82 módulos transformados).
   - `npm audit --json`: **6 vulnerabilidades em `devDependencies`** (`3 critical`, `3 moderate`: `vitest@2.1.9`, `vite-node`, `vite@5.4.21` aninhado, `esbuild`, `tinypool`, `@vitest/mocker`; `0` em dependências de produção `react`/`react-dom`) — alvo da issue `#57`.
3. **Observação sobre branches existentes:** A branch `main` (`2d6abab`) está no baseline pré-Sprint 1; diversas correções já possuem histórico em branches paralelas aguardando merge (`fix/sprint1-*`, `feat/sprint2-*`, `docs/sprint2-*`, `feat/sprint3-*`, `fix/sprint4-*`, `feat/sprint5-*`, consolidadas localmente em `qa/sprint1-preview`), além de decisões explícitas de validação (`validation: rejected`, `duplicate`, `deferred`). Todas as **64 issues abertas** têm label explícita `priority:*` e serão processadas rigorosamente a partir de `fix/issues-noturnas`.

---

## Critério de Ordenação da Fila (`64` Issues Abertas)

1. **Prioridade da label:** `priority: critical` (6) → `priority: high` (21) → `priority: medium` (26) → `priority: low` (11). *(Nenhuma issue está sem label de prioridade.)*
2. **Dentro da mesma prioridade:** questões que **desbloqueiam outras** primeiro (respeitando ordem topológica de dependências dentro do nível — bloqueadoras diretas no mesmo nível primeiro, depois bloqueadoras de níveis inferiores), desempate pela **data de criação mais antiga (`createdAt` ascendente)**.

| Ordem | Issue | Prioridade | Validação | Depende de | Desbloqueia | Criada em | Título | Status | Observações / Commit |
|---|---|---|---|---|---|---|---|---|---|
| 1 | #1 | `critical` | `changes-required` | — | #51, #72 | 2026-12-24 | [GAMEPLAY] ON_TURN_END (Bastião Etéreo) resolve antes da fase inimiga em turnos ENEMY_FIRST e troca de iniciativa pula ações | Resolvida | `endPlayerTurn` + `initCombat` + 2 testes em `combat.test.ts` (`npx tsc --noEmit`, `32/32` testes) |
| 2 | #3 | `critical` | `approved` | #54 | #17, #19, #43, #50, #69 | 2026-12-24 | [TECH UI] GameProvider apaga o save do localStorage imediatamente no mount / reload da página | Resolvida | `storageAdapter.ts` + `GameContext.tsx` + `persistence.test.ts` (`npx tsc --noEmit`, `33/33` testes) |
| 3 | #51 | `critical` | `approved` | #1 | #2, #16, #41 | 2026-12-26 | [BUG] playCard envia carta à discardPile antes de resolver efeitos DRAW (loop infinito com Fio Guia) e startCombatForEnemyIds trava em VICTORY no Turno 0 | Resolvida | `combatEngine.ts` + `runReducer.ts` + testes (`npx tsc --noEmit`, `35/35` testes) |
| 4 | #50 | `critical` | `approved` | #3 | #17, #19, #69 | 2026-12-26 | [BUG] Retomar partida do Menu Principal durante Combate descarta combate ativo e volta ao checkpoint de Mapa | Resolvida | `StartScreen.tsx` + `persistence.test.ts` (`npx tsc --noEmit`, `36/36` testes, `vite build`) |
| 5 | #59 | `critical` | `approved` | — | #5, #6, #72 | 2026-12-26 | [DESIGN] Disparidade severa dentro da categoria Menor: myth_orochi possui 5/6 inimigos com AGI 2 e cartas 50% mais fortes que Dédalo | Resolvida | `enemies.ts` + `cards.ts` + `myths.ts` + `dataIntegrity.test.ts` (`npx tsc --noEmit`, `36/36` testes) |
| 6 | #2 | `critical` | `approved` | #51 | — | 2026-12-24 | [BALANCE] Cartas de custo 0 sem exhaust (volsung_odin_counsel, typhon_ash_surge) e compra irrestrita (orochi_river_drag) permitem loop infinito no Turno 1 | Resolvida | `cards.ts` + `dataIntegrity.test.ts` (`npx tsc --noEmit`, `36/36` testes) |
| 7 | #5 | `high` | `changes-required` | #59 | #71, #72 | 2026-12-24 | [BALANCE] Dano explosivo e ENEMY_FIRST nos Mitos 2–3 superam HP base (constitution * 10) | Resolvida | `enemies.ts` + `combatEngine.ts` + `combat.test.ts` (`npx tsc --noEmit`, `37/37` testes) |
| 8 | #6 | `high` | `changes-required` | #59 | #24, #30, #37, #44, #56, #60, #70, #72 | 2026-12-24 | [LEVEL DESIGN] Geração procedural achata ritmo de combate, pode descartar nós do bucket e omite PREPARATION intermediária | Resolvida | `mapEngine.ts` + `map.test.ts` (`npx tsc --noEmit`, `37/37` testes; `PREPARATION` mantida no Hex 9 por SSOT) |
| 9 | #15 | `high` | `approved` | — | #14, #71 | 2026-12-24 | [GAMEPLAY CODE] WEAK decai no início do turno do afetado, anulando debuffs de 1 pilha | Resolvida | `statusEffects.ts` + `combat.test.ts` (`npx tsc --noEmit`, `38/38` testes) |
| 10 | #14 | `high` | `approved` | #15 | #61 | 2026-12-24 | [GAMEPLAY CODE] Mutações de ON_DAMAGE_TAKEN (Espinhos da Sombra) são sobrescritas em runEnemyPhase | Resolvida | `combatEngine.ts` + `combat.test.ts` (`npx tsc --noEmit`, `39/39` testes) |
| 11 | #64 | `high` | `approved` | — | #49, #65 | 2026-12-26 | [UI/UX] Colisão de z-index no expurgo de ShopScreen (zIndex 70) oculta Pause, Baralho e Mapa atrás do modal enquanto HudBar segue ativa | Resolvida | `tokens.css` + modais + `uiIntegrity.test.ts` (`npx tsc --noEmit`, `40/40` testes, `vite build`) |
| 12 | #4 | `high` | `approved` | — | #24 | 2026-12-24 | [BALANCE] Cartas de HEAL sem exhaust (orochi_kushinada_ward, volsung_sigmund_toast, typhon_phoenix_ember) permitem cura infinita | Resolvida | `cards.ts` + `dataIntegrity.test.ts` (`npx tsc --noEmit`, `40/40` testes) |
| 13 | #12 | `high` | `approved` | — | #67 | 2026-12-24 | [UI/UX] Telas secundárias (ShopScreen, DivineChoiceScreen, PreparationScreen, MapScreen) cortam em telas estreitas | Resolvida | `ShopScreen`, `DivineChoiceScreen`, `PreparationScreen`, `EventScreen`, `MapScreen` + `uiIntegrity.test.ts` (`npx tsc --noEmit`, `41/41` testes, `vite build`) |
| 14 | #17 | `high` | `approved` | #3, #50, #54 | #19, #69 | 2026-12-24 | [QA] loadSavedRun sem validação de schema e saveAndReturnToMenu isola runs se localStorage falhar | Resolvida | `storageAdapter.ts` + `persistence.test.ts` (`npx tsc --noEmit`, `42/42` testes, `vite build`) |
| 15 | #26 | `high` | `changes-required` | — | #25, #45 | 2026-12-24 | [ONBOARDING] Intenções inimigas e status dependem de tooltip (hover) e não comunicam efeitos em touch ou leitura rápida | Resolvida | `EnemyStageView.tsx` + `EntityHealthBar.tsx` + `uiIntegrity.test.ts` (`npx tsc --noEmit`, `43/43` testes, `vite build`) |
| 16 | #47 | `high` | `approved` | — | #22 | 2026-12-24 | [PLAYTEST] Tela de derrota exibe a arte/nome do Chefe do Mito mesmo quando a morte ocorre em nós comuns (4/5 jogadores) | Pendente | — |
| 17 | #60 | `high` | `approved` | #6 | #20, #24, #73 | 2026-12-26 | [DESIGN] Economia de Ouro congelada entre Mitos 1–3 frente à inflação de +39% nas cartas, Loja morta no Andar 2 e preço fora do teto | Pendente | — |
| 18 | #61 | `high` | `approved` | #14 | #73 | 2026-12-26 | [DESIGN] Relíquia morta contra Chefes/Elites (Adrenalina Abissal), disparidade de 3x entre efeitos e descrição incorreta em Eco de Pedra | Pendente | — |
| 19 | #65 | `high` | `approved` | #64 | #9, #38, #49, #66 | 2026-12-26 | [UI/UX] Ausência de role=dialog, focus trap, fechamento por Escape e scroll vertical em modais globais e inline | Pendente | — |
| 20 | #72 | `high` | `changes-required` | #1, #5, #6, #59 | #25 | 2026-12-26 | [RESEARCH] Prever Agilidade inimiga nos nós do mapa e mitigar cascata de status em ENEMY_FIRST (Darkest Dungeon II, Wildfrost, Ring of Pain) | Pendente | — |
| 21 | #75 | `high` | `changes-required` | #53 | #24 | 2026-12-26 | [RESEARCH] Eliminar resultado vazio (10% nada) pós-sacrifício no Altar Gacha (Hex 9) em favor de transmutação ou consolação (Slay the Spire, Balatro, Vault of the Void) | Pendente | — |
| 22 | #11 | `high` | `changes-required` | #39 | — | 2026-12-24 | [UI/UX] Leque da mão transborda com 7–10 cartas e corta em viewports <= 860px | Pendente | — |
| 23 | #21 | `high` | `changes-required` | — | — | 2026-12-24 | [RESEARCH] Preview explícito de dano e status antes da ação (referência: Wildfrost) | Pendente | — |
| 24 | #52 | `high` | `approved` | — | — | 2026-12-26 | [BUG] applyDivineElementChoice recalcula maxHp = constitution * 10 e apaga maxHpDelta permanentes de Eventos | Pendente | — |
| 25 | #62 | `high` | `approved` | — | — | 2026-12-26 | [DESIGN] Escolha 2 de Os Oito Barris domina Escolha 3, dispara falso alerta fatal no EventScreen e combates de evento dão recompensa inferior | Pendente | — |
| 26 | #70 | `high` | `rejected` | #6, #7, #31, #56 | — | 2026-12-26 | [RESEARCH] Substituir emboscada punitiva de 2 Elites no Chefe (< 5 batalhas) para viabilizar Atalho Dimensional (Inscryption, Darkest Dungeon, Slay the Spire) | Pendente | — |
| 27 | #71 | `high` | `changes-required` | #5, #15, #45 | — | 2026-12-26 | [RESEARCH] Reformular assimetria de status (WEAK plano/POISON infinito/BURN 1 tick), achatamento +2/+1 e ausência de upgrades (Gordian Quest, Wildfrost, Across the Obelisk) | Pendente | — |
| 28 | #7 | `medium` | `approved` | — | #31, #45, #70 | 2026-12-24 | [EXPERIENCE] Penalidade das 5 batalhas está escondida em tooltip e arestas do mapa não destacam rota ativa | Pendente | — |
| 29 | #25 | `medium` | `changes-required` | #26, #72 | #45 | 2026-12-24 | [ONBOARDING] Jogador iniciante não compreende por que o inimigo ataca antes do Turno 1 (Agilidade / Iniciativa) | Pendente | — |
| 30 | #54 | `medium` | `changes-required` | — | #3, #17, #18, #19, #32, #33, #34 | 2026-12-26 | [BUG] soundEngine acessa localStorage fora de try/catch (risco de SecurityError em iframe) e App.tsx não possui ErrorBoundary | Pendente | — |
| 31 | #18 | `medium` | `changes-required` | #54 | #19, #32, #33, #34 | 2026-12-24 | [PERFORMANCE] soundEngine agenda osciladores em AudioContext suspenso e lê localStorage a cada SFX | Pendente | — |
| 32 | #19 | `medium` | `changes-required` | #3, #17, #18, #50, #54 | #57, #69 | 2026-12-24 | [BUILD] Zero cobertura de testes para GameContext/storageAdapter/soundEngine e tsconfig mistura tipos Node em src/ | Pendente | — |
| 33 | #32 | `medium` | `approved` | #18, #54 | #33, #34 | 2026-12-24 | [AUDIO] Ausência de controle de volume (apenas botão binário de mudo na HUD) | Pendente | — |
| 34 | #56 | `medium` | `approved` | #6 | #16, #44, #69, #70 | 2026-12-26 | [CODE] Mapa procedural consome PRNG em não-combates, aceita useBypass em nós já desbloqueados e mantém código morto | Pendente | — |
| 35 | #66 | `medium` | `approved` | #65 | #29, #38, #74 | 2026-12-26 | [UI/UX] prefers-reduced-motion ignorado em stageShake e roleta, ausência de :focus-visible e indicadores dependentes apenas de cor | Pendente | — |
| 36 | #67 | `medium` | `approved` | #12 | #13, #27, #39 | 2026-12-26 | [UI/UX] DivineChoiceScreen não pré-visualiza Dádiva focada no mount, CardView não distingue tipos de carta e RibbonTitle transborda | Pendente | — |
| 37 | #39 | `medium` | `approved` | #67 | #11, #27 | 2026-12-24 | [ACCESSIBILITY] Textos das cartas (0.65rem–0.68rem) e rótulos secundários abaixo do tamanho confortável de leitura | Pendente | — |
| 38 | #27 | `medium` | `changes-required` | #39, #67 | #45 | 2026-12-24 | [ONBOARDING] Escalonamento de cartas por atributos (F/A/I/C) não é evidente na primeira partida | Pendente | — |
| 39 | #31 | `medium` | `approved` | #7 | #70 | 2026-12-24 | [NARRATIVE] Oportunidade narrativa: conectar a punição dos 2 Elites no Chefe (< 5 batalhas) à lógica do mito | Pendente | — |
| 40 | #33 | `medium` | `approved` | #18, #32, #54 | #34 | 2026-12-24 | [AUDIO] Ações principais fora do combate (mapa, loja, eventos, escolha divina e carrossel) não possuem feedback sonoro | Pendente | — |
| 41 | #45 | `medium` | `changes-required` | #7, #25, #26, #27 | #20, #71 | 2026-12-24 | [VISION] Divergência de escopo entre estética LIMBO minimalista e complexidade de sistemas numéricos ocultos | Pendente | — |
| 42 | #53 | `medium` | `changes-required` | — | #24, #75 | 2026-12-26 | [BUG] Remoção de carta na Loja e Eventos permite zerar o baralho (1 -> 0 cartas), causando soft-lock em combate | Pendente | — |
| 43 | #69 | `medium` | `changes-required` | #3, #17, #19, #44, #50, #56 | #40 | 2026-12-26 | [DOCUMENTATION] Documentação técnica (data-models, state-management, persistence, testing-strategy, folder-structure) contradiz src/core/ e storageAdapter | Pendente | — |
| 44 | #9 | `medium` | `approved` | #65 | — | 2026-12-24 | [EXPERIENCE] StartScreen sobrescreve save ativo sem confirmação e não possui resumo Como Jogar | Pendente | — |
| 45 | #13 | `medium` | `approved` | #67 | — | 2026-12-24 | [UI/UX] Inconsistências diegéticas (RewardScreen, HudBar, EnemyStageView) e IDs SVG duplicados em CardArtwork | Pendente | — |
| 46 | #22 | `medium` | `changes-required` | #29, #47 | — | 2026-12-24 | [RESEARCH] Progressão narrativa reativa após derrotas (referência: Hades) | Pendente | — |
| 47 | #38 | `medium` | `changes-required` | #65, #66 | — | 2026-12-24 | [ACCESSIBILITY] Ausência de atalhos de teclado no combate (selecionar cartas e encerrar turno) | Pendente | — |
| 48 | #41 | `medium` | `changes-required` | #51 | — | 2026-12-24 | [EDGE-CASE] Cliques rápidos repetidos em PLAY_CARD ou END_PLAYER_TURN durante animações/transições | Pendente | — |
| 49 | #49 | `medium` | `approved` | #64, #65 | — | 2026-12-24 | [PLAYTEST] Modais de Altar Gacha e Expurgar Carta sofrem vazamento visual de fundo e botão Cancelar sobrepõe cartas (2/5 jogadores) | Pendente | — |
| 50 | #57 | `medium` | `changes-required` | #19 | — | 2026-12-26 | [TECH-DEBT] Vulnerabilidades críticas/moderadas em devDependencies (npm audit: vitest/vite/tinypool/esbuild) e falta de CSP/fontes locais | Pendente | — |
| 51 | #58 | `medium` | `changes-required` | — | — | 2026-12-26 | [TECH-DEBT] 8/24 tokens CSS não utilizados em tokens.css, classes CSS órfãs e desvio da paleta monocromática LIMBO | Pendente | — |
| 52 | #73 | `medium` | `changes-required` | #60, #61 | — | 2026-12-26 | [RESEARCH] Alinhar afinidade visual-mecânica nas Relíquias Híbridas e mitigar RNG de Loja (Slay the Spire, Chrono Ark, Roguebook) | Pendente | — |
| 53 | #74 | `medium` | `changes-required` | #66 | — | 2026-12-26 | [RESEARCH] Diferenciais Web/itch.io & LIMBO: Undo determinístico por replay, Pactos Modulares pós-vitória e acessibilidade para daltonismo monocromático (Monster Train 2, Wildfrost, Hades) | Pendente | — |
| 54 | #44 | `low` | `changes-required` | #6, #56 | #40, #69 | 2026-12-24 | [VISION] Documentação de visão (myths-system.md / map-and-exploration.md) ainda cita mapa linear v0.1 e apenas 3 mitos | Pendente | — |
| 55 | #29 | `low` | `approved` | #66 | #22 | 2026-12-24 | [NARRATIVE] Oportunidade narrativa: dar presença visual e ambiental à Chave Ancestral nas transições entre mitos | Pendente | — |
| 56 | #16 | `low` | `changes-required` | #51, #56 | — | 2026-12-24 | [ARCHITECTURE] RunState plano com objetos embutidos, runReducer monolítico e drawCards duplicado em hooks.ts | Pendente | — |
| 57 | #20 | `low` | `deferred` | #45, #60 | — | 2026-12-24 | [RESEARCH] Melhoria pontual de cartas na Loja ou Preparação (referência: Monster Train) | Pendente | — |
| 58 | #24 | `low` | `duplicate` | #4, #6, #53, #60, #75 | — | 2026-12-24 | [RESEARCH] Alerta de design: evitar gargalo punitivo de remoção de cartas iniciais (lição de Slay the Spire) | Pendente | — |
| 59 | #30 | `low` | `changes-required` | #6 | — | 2026-12-24 | [NARRATIVE] Falta de contexto ambiental: apenas O Labirinto de Dédalo utiliza narrativeText nos nós do mapa | Pendente | — |
| 60 | #34 | `low` | `deferred` | #18, #32, #33, #54 | — | 2026-12-24 | [AUDIO] Oportunidade: ambiência minimalista (vento/eco grave) por categoria de mito sem música tradicional | Pendente | — |
| 61 | #37 | `low` | `deferred` | #6 | — | 2026-12-24 | [REPLAYABILITY] Apenas 1 Elite e 1 Evento por mito tornam a segunda visita ao mesmo mito previsível | Pendente | — |
| 62 | #40 | `low` | `changes-required` | #44, #69 | — | 2026-12-24 | [ACCESSIBILITY] Inconsistência terminológica na localização (Defesa vs Bloqueio e mistura PT/EN no título) | Pendente | — |
| 63 | #42 | `low` | `deferred` | — | — | 2026-12-24 | [EDGE-CASE] Entrada de Seed personalizada inválida ou negativa em StartScreen cai silenciosamente em Date.now() | Pendente | — |
| 64 | #43 | `low` | `deferred` | #3 | — | 2026-12-24 | [EDGE-CASE] Reload (F5) durante MythRouletteOverlay reexibe a animação mesmo após o jogador já ter visto o sorteio | Pendente | — |

---

## Registro Detalhado por Issue

- **#1 (`critical`) — Resolvida:** Reproduzida a execução prematura de `ON_TURN_END` (Bastião Etéreo retendo Block indevido em `ENEMY_FIRST`), o salto de aliados mais lentos quando a iniciativa vira `ENEMY_FIRST -> PLAYER_FIRST` após Turno 1 e o `determineTurnOrder`/`fastestIdx` ignorando abates em `ON_COMBAT_START`. Aplicada correção isolada em `src/core/types/combat.ts` (`ambushActedEnemyIds`), `src/core/combat/combatEngine.ts` (`runUnactedAmbushEnemiesPhase`, ordem em `endPlayerTurn` e recomputação em `initCombat`) e coberta por 2 novos testes em `tests/core/combat.test.ts`. Verificado com `npx tsc --noEmit` (0 erros) e `npx vitest run` (`9/9` arquivos, `32/32` testes).
- **#3 (`critical`) — Resolvida:** Confirmado em `src/ui/hooks/storageAdapter.ts` (`syncRunPersistence` apagava `SAVE_STORAGE_KEY` em `state.phase === 'START'`) e `src/ui/context/GameContext.tsx` (`useEffect` inicial recarregava `savedRun` apagado). Removida a remoção em `START`, garantida limpeza explícita em `EXIT_END_RUN`/fases terminais e criado `tests/core/persistence.test.ts`. Verificado com `npx tsc --noEmit` (0 erros) e `npx vitest run` (`10/10` arquivos, `33/33` testes).
- **#51 (\critical\) — Resolvida:** Reproduzido em \src/core/combat/combatEngine.ts\ (\playCard\ movia a carta jogada para \discardPile\ antes de resolver \effects\, permitindo que *Fio Guia* reembaralhasse a si mesma com \drawPile\ vazio) e \src/core/run/runReducer.ts\ (\startCombatForEnemyIds\ não tratava \outcome === VICTORY\ vindo de \ON_COMBAT_START\). Adiada a inserção na pilha de destino para depois de efeitos/hooks e delegado \VICTORY\ inicial para \handleCombatOutcome\, com testes novos em \	ests/core/combat.test.ts\ e \	ests/core/runFlow.test.ts\. Verificado com px tsc --noEmit\ e px vitest run\ (/10\ arquivos, 
/35\ testes).
- **#50 (`critical`) — Resolvida:** Confirmado em `src/ui/screens/StartScreen.tsx` que `handleContinue` verificava `if (savedRun)` antes de `resumeFromMenu()`, descartando o combate ativo em memória e recarregando o checkpoint de mapa. Adicionada prioridade explícita para sessão pausada em memória (`resolveContinueStrategy`), mantido fallback `LOAD_SAVED` pós-reload e coberto em `tests/core/persistence.test.ts`. Verificado com `npx tsc --noEmit`, `npx vitest run` (`10/10` arquivos, `36/36` testes) e `npm run build` (`82` módulos).
- **#59 (`critical`) — Resolvida:** Confirmada disparidade severa em `myth_orochi` (`5/6` inimigos com `AGI 2`, emboscada Turno 0 até `8` dano em `10 HP`, `4/9` encontros duplos e cartas `+50%` acima de Dédalo). Aplicado rebalanceamento declarativo em `src/data/enemies.ts`, `src/data/cards.ts` e `src/data/myths.ts` com invariantes em `tests/core/dataIntegrity.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `36/36` testes).
- **#2 (`critical`) — Resolvida:** Confirmado que `orochi_river_drag`, `volsung_odin_counsel` e `typhon_ash_surge` podiam gerar energia/compra infinita a custo 0. Adicionado `exhaust: true` + `Exaure.` em `src/data/cards.ts` e asserção de integridade em `tests/core/dataIntegrity.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `36/36` testes).
- **#5 (`high`) — Resolvida:** Confirmados picos de até `24–27` de dano e `AGI 5` na abertura dos Mitos 2–3 frente ao HP base (`20–30`). Preservada `maxHp = constitution * 10`, ajustados os ataques/agilidade de abertura em `src/data/enemies.ts` (`polifemo`, `cila`, `fenrir`, `cao_ortro`, `equidna`, `tifon`) e adicionada guarda reflexa `constitution` restrita à emboscada do Turno 0 em `src/core/combat/combatEngine.ts`, com teste em `tests/core/combat.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `37/37` testes).
- **#6 (`high`) — Resolvida:** Confirmado que `buildProceduralMythMapNodes` sorteava encontros duplos nos andares iniciais `1–4` e podia descartar nós do bucket em layouts densos. Aplicada estratificação por andar (`soloTemplates` até andar `4`, `doubleTemplates` em `7–8`) e realocação garantida de bucket sem descartar `ELITE`/`SHOP`/`EVENT` (mantendo `PREPARATION` apenas no Hex 9 conforme relatório de validação para preservar `>= 5` batalhas). Verificado em `200 seeds × 6 mitos` com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `37/37` testes).
- **#15 (`high`) — Resolvida:** Confirmado em `src/core/combat/statusEffects.ts` que `tickTurnStatuses` decrementava `WEAK` em `1` antes do ataque, anulando qualquer aplicação de 1 pilha apesar de `combat-system.md:60` especificar duração pelo combate inteiro. Removido o decremento e adicionado teste em `tests/core/combat.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `38/38` testes).
- **#14 (`high`) — Resolvida:** Confirmado em `src/core/combat/combatEngine.ts` (`runEnemyPhase`) que `nextEnemies` local sobrescrevia `nextCombat.enemies` após `applyRelicHooks('ON_DAMAGE_TAKEN', ...)`, anulando `BURN`/`WEAK` aplicados por *Espinhos da Sombra*. Aplicada sincronização bidirecional entre `nextEnemies` e `nextCombat.enemies` antes/depois dos hooks (e abates por retaliação), com teste multi-inimigo em `tests/core/combat.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`10/10` arquivos, `39/39` testes).
- **#64 (`high`) — Resolvida:** Confirmado em `ShopScreen.tsx` que o modal de expurgo usava `zIndex: 70` acima de `PAUSE` (`60`) e `DECK`/`MAP_PEEK` (`55`), ocultando-os atrás do seletor. Definidos tokens `--z-*` em `src/ui/styles/tokens.css`, aplicados em `HudBar`, `GlobalModals`, `DeckModal`, `MythRouletteOverlay`, `ShopScreen`, `EventScreen` e `PreparationScreen` (incluindo `zIndex: 45` no wrapper de `Cancelar`/`Voltar`) e adicionado `tests/core/uiIntegrity.test.ts`. Verificado com `npx tsc --noEmit`, `npx vitest run` (`11/11` arquivos, `40/40` testes) e `npm run build`.
- **#4 (`high`) — Resolvida:** Confirmado que `orochi_kushinada_ward`, `volsung_sigmund_toast` e `typhon_phoenix_ember` não possuíam `exhaust: true`, permitindo cura infinita. Adicionado `exhaust: true` + `Exaure.` (e calibrado valor de `volsung_sigmund_toast` para `7+CON` e `typhon_phoenix_ember` para `8+CON`) em `src/data/cards.ts`, além de asserção global em `tests/core/dataIntegrity.test.ts`. Verificado com `npx tsc --noEmit` e `npx vitest run` (`11/11` arquivos, `40/40` testes).
- **#12 (`high`) — Resolvida:** Confirmado que `ShopScreen`, `DivineChoiceScreen`, `PreparationScreen`, `EventScreen` e `MapScreen` cortavam em viewports estreitos por `nowrap`/`overflow: hidden` e que `DivineChoiceScreen` confirmava Dádiva no primeiro toque. Adicionados `flexWrap: 'wrap'`, `overflowY: 'auto'`, `.scrollViewport` (`min-width: 960px`) em `MapScreen.module.css`, seleção prévia com botão explícito `Incorporar Dádiva` (`confirm-divine-btn`) e cobertura em `tests/core/uiIntegrity.test.ts`. Verificado com `npx tsc --noEmit`, `npx vitest run` (`11/11` arquivos, `41/41` testes) e `npm run build`.
- **#17 (`high`) — Resolvida:** Confirmado que `loadSavedRun` validava apenas 4 propriedades superficiais, aceitando saves parcialmente corrompidos que quebrariam telas secundárias (`Shop`/`Event`/`Preparation`/`Reward`/`DivineChoice`). Implementado `isValidSavedRun` em `src/ui/hooks/storageAdapter.ts` e testado em `tests/core/persistence.test.ts` (inclusive resiliência de retomada em memória via `resolveContinueStrategy` quando `localStorage` lança `SecurityError`). Verificado com `npx tsc --noEmit`, `npx vitest run` (`11/11` arquivos, `42/42` testes) e `npm run build`.
- **#26 (`high`) — Resolvida:** Confirmado que `EnemyStageView.tsx` e `EntityHealthBar.tsx` dependiam apenas de `title` (hover), ocultavam o tipo exato do debuff na intenção e aninhavam o botão. Adicionados sub-rótulos (`Ven.`/`Queim.`/`Fraq.`/`Def.`/`For.`), botão dedicado para intenção separado do botão de seleção do inimigo e popovers interativos `role="status"` por toque/clique/foco para intenções e status, com verificação em `tests/core/uiIntegrity.test.ts`. Testado com `npx tsc --noEmit`, `npx vitest run` (`11/11` arquivos, `43/43` testes) e `npm run build`.

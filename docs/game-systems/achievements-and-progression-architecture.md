# Arquitetura de Integração — Conquistas e Progressão Permanente

## 1. Visão Geral em 3 Camadas

Mantendo a regra arquitetural estrita de `Myths of the Abyss`:

- **`src/core/` (regras puras, zero React / DOM / `localStorage`):**
  - `src/core/types/meta.ts`: contratos de `AchievementDefinition`, `AchievementProgressEntry`, `MetaStatUpgradeDefinition`, `MetaProgressionState`, `GameDomainEvent`, `RunMetaTracker` e `RunEndMetaRewardBreakdown`.
  - `src/core/meta/metaEngine.ts`: cálculo de modificadores ativos (`resolveActiveMetaStatBonuses`), avaliação e compra com requisito de vitórias (`evaluateMetaTierPurchase`, `purchaseMetaStatUpgrade`), reembolso/toggle de melhorias (`refundAllMetaUpgrades`, `toggleMetaStatDisabled`), cálculo determinístico de moedas de fim de jornada (`calculateRunCoinBreakdown`), aplicação idempotente de eventos de domínio e encerramento de jornada (`applyDomainEventsToMeta`, `finalizeRunMetaRewards`).
  - `src/core/meta/eventTracker.ts`: avaliador puro `collectTransitionDomainEvents(prevState, action, nextState, catalogs)` que extrai `GameDomainEvent[]` diretamente das transições de `runReducer`, mantendo a UI livre de verificações de conquista.
  - `src/core/run/runReducer.ts`, `runCombatHandlers.ts`, `combatEngine.ts`, `hooks.ts`: adicionam rastreamento leve em `RunState.metaTracker` (`combatDamageTaken`, `maxSingleHitDamage`, `brokeRichFafnirShield`, etc.) sem acoplar lógica de persistência ao motor de combate.
  - `src/core/persistence/migrations.ts`: upgrade retrocompatível `SAVE_SCHEMA_VERSION = 4` e `HISTORY_SCHEMA_VERSION = 3`, sanitização anti-corrupção, migração automática de dados de `Codex` antigos e utilitários puros de exportação/importação de backup JSON.
- **`src/data/` (catálogos declarativos):**
  - `src/data/achievements.ts`: definição declarativa das exatas `50` conquistas (`ACHIEVEMENTS`, ordem estável e IDs imutáveis).
  - `src/data/metaUpgrades.ts`: definição declarativa das `12` melhorias permanentes (`4` atributos × `3` níveis, `META_STAT_UPGRADES`) e registro extensível de categorias (`META_UPGRADE_CATEGORIES`).
  - Exportados por `src/data/index.ts` em `GAME_CATALOGS`.
- **`src/ui/` (apresentação e persistência centralizada):**
  - `src/ui/hooks/storageAdapter.ts`: leitura/gravação atômica em `shadow_myths_history_v1`, sincronização de eventos/resumo de fim de jornada, compra/reembolso na loja permanente e exportação/importação de save.
  - `src/ui/context/GameContext.tsx`: orquestra transições de ações em um único ponto central (`dispatch`), atualiza `runHistory` com eventos reais sem duplicação em `StrictMode`, enfileira notificações discretas (`achievementToasts`) e repassa `metaStatBonuses` ao iniciar nova jornada.
  - `src/ui/components/AchievementsModal.tsx`: catálogo das 50 conquistas, filtros por categoria/dificuldade/estado, barra de progresso, sigilo de conquistas secretas e recompensas.
  - `src/ui/components/MetaShopModal.tsx`: loja permanente inspirada em *Vampire Survivors* no padrão visual *LIMBO*.
  - `src/ui/components/AchievementToastBanner.tsx`: notificação discreta não intrusiva no canto superior direito ao desbloquear conquista.
  - Integração pontual em `StartScreen.tsx` (botões + saldo de Moedas Abissais + backup JSON no Códice/Loja), `EndRunScreen.tsx` (resumo detalhado de Moedas e conquistas ganhas) e `HudBar.tsx` (identificação explícita dos modificadores permanentes no detalhamento F/A/I/C).

---

## 2. Fluxo de Eventos e Idempotência Anti-Duplicação

```text
[UI Dispatch (RunAction)]
         │
         ▼
[runReducer(prevState, action, catalogs)]  ──► atualiza RunState + RunState.metaTracker (puro)
         │
         ▼ (fora do reducer puro — imune a React StrictMode double-invoke)
[collectTransitionDomainEvents(prevState, action, nextState, catalogs)]
         │
         ▼
[applyDomainEventsToMeta(meta, events, catalogAchievements)]
   ├─ dedupe por seq/runToken (ex.: processedActionSeq & processedRunTokens)
   ├─ atualiza contadores cumulativos e flags por partida
   ├─ verifica desbloqueios -> creditamento ÚNICO de rewardCoins (rewardClaimed = true)
   └─ em VICTORY / DEFEAT -> [finalizeRunMetaRewards(...)] calcula Moedas da Jornada (1x por runToken)
         │
         ▼
[storageAdapter -> safeSetStorageItem(HISTORY_STORAGE_KEY)]
```

### Garantias contra Duplicação e Exploits
1. **StrictMode-safe:** `runReducer` permanece `100%` puro e determinístico; os eventos de domínio só são consolidados em `GameContext` depois de comparar a transição efetiva `(prevState, action, nextState)` com guarda de `lastProcessedActionKey` / `processedRunTokens`.
2. **Idempotência de run (`runToken`):** toda jornada iniciada em `START_RUN` gera um token determinístico/único (`${seed}_${metaSeedSalt}`); se o jogador recarregar a página em `VICTORY`/`DEFEAT`, pausar no meio ou tentar re-emitir `recordCompletedRun` para o mesmo `runToken`, nenhuma moeda é concedida em duplicidade.
3. **Recompensa única de conquista (`rewardClaimed` + `unlocked`):** cada conquista possui booleano dedicado; após `rewardClaimed = true`, jamais soma moedas novamente.
4. **Reset de combate sem ganho:** como `COMBAT` não é salvo no `localStorage` (`PERSISTABLE_RUN_PHASES`), recarregar durante um combate restaura o checkpoint de `MAP` antes de entrar no combate, e `processedSeq` / `processedRunTokens` impedem que vitórias repetidas antes de avançar dupliquem contadores indevidamente.

---

## 3. Persistência e Migração de Saves

- **`SAVE_STORAGE_KEY = 'shadow_myths_run_v1'` (`SAVE_SCHEMA_VERSION = 4`):**
  - Novos campos opcionais: `metaStatBonuses?: Partial<Stats>`, `metaTracker?: RunMetaTracker`, `runToken?: string`.
  - Migração automática de versões `v1`, `v2` e `v3 -> v4`: preserva intactos personagem, cartas, relíquias, mapa e seed; preenche defaults seguros quando campos novos estão ausentes.
- **`HISTORY_STORAGE_KEY = 'shadow_myths_history_v1'` (`HISTORY_SCHEMA_VERSION = 3`):**
  - Novo campo normalizado em `RunHistoryState`: `meta: MetaProgressionState`.
  - Migração automática de `v1` e `v2 -> v3`:
    - Preserva todas as estatísticas anteriores (`victories`, `defeats`, `clearedMythIds`, `wonMythIds`, `recentRuns`, `Codex`).
    - Inicializa `meta` com `abyssalCoins: 0`, níveis `0/0/0/0` e pré-sincroniza conquistas verificáveis do histórico legado (`victories`, `defeats`, `wonMythIds.length` e chefes contidos em `defeatedEnemyIds`, sem perder progresso antigo!).
- **Exportação e Importação de Backup:**
  - `exportSaveArchive()` serializa `history` (com `meta` e conquistas) + `savedRun` opcional com `archiveVersion` e timestamp.
  - `importSaveArchive(json)` passa tudo pelas funções de migração e validação (`migrateRunHistory`, `migrateSavedRun`, `isValidSavedRun`), rejeitando arquivos inválidos sem corromper o save atual.

---

## 4. Plano de Testes (QA)

1. **Conquistas (`tests/core/achievements.test.ts`):**
   - Exatamente `50` definições únicas válidas no catálogo, distribuição e referências reais de mitos/chefes/cartas/status.
   - Desbloqueio instantâneo, progresso parcial cumulativo, conquistas de escopo único por jornada (`KEY_USED`, `4` status, loja, relíquias), conquistas secretas (`Fafnir`, `1 HP`, `MAP_BYPASS`, `EVENT` fatal).
   - Imunidade a duplicação de evento/recompensa e persistência após recarga.
2. **Moedas e Melhorias (`tests/core/metaProgression.test.ts`):**
   - Fórmulas de moedas reduzidas em derrota e vitória (com e sem Pactos/Mutações) e paridade exata `6.400 === 6.400` entre todas as 50 conquistas e o custo total da loja (`4 × [100 + 500 + 1.000]`).
   - Compra válida com pré-requisitos por vitória (`0` / `1` / `5` vitórias), saldo insuficiente, teto estrito de 3 níveis por atributo, reembolso completo, toggle ON/OFF e aplicação correta de `metaStatBonuses` na criação da run mantendo `RACES.shadow.initialStats` puro em `1/1/1/1`.
   - Sanitização contra saldo negativo ou dados corrompidos.
3. **Migração e Integração (`tests/core/persistence.test.ts`, `tests/core/uiIntegrity.test.ts`):**
   - Migração `v1/v2 -> v3` no histórico e `v1/v2/v3 -> v4` em `RunState`, além de exportação/importação JSON.
   - Ausência de regressão nos testes existentes de combate, mapas (`200` seeds × `6` mitos), `typecheck` e `vite build`.

# Persistência

> **SSOT (Fonte Única de Verdade):** Este documento define a política de salvamento local via `localStorage` e recuperação de sessão.

## 1. Objetivo do Documento
Definir como o estado da partida é armazenado e restaurado localmente no navegador, protegendo contra recarregamentos acidentais sem adicionar backend.

## 2. Descrição do Sistema
Aplicação *single-player* no cliente utilizando exclusivamente **`localStorage`**, sem necessidade de servidor ou banco de dados remoto.

## 3. Política de Auto-Save (Implementada — Entre Nós e Fases)
- **Chaves de Armazenamento (`src/ui/hooks/storageAdapter.ts`):**
  - `SAVE_STORAGE_KEY = 'shadow_myths_run_v1'`: snapshot da partida em andamento nas fases persistíveis (`MAP`, `REWARD`, `SHOP`, `PREPARATION`, `EVENT`, `DIVINE_CHOICE`), omitindo estado transitório de combate (`activeCombat`) e gravado com `schemaVersion: SAVE_SCHEMA_VERSION`.
  - `HISTORY_STORAGE_KEY = 'shadow_myths_history_v1'`: Crônica Abissal (`RunHistoryState` — vitórias, derrotas, mitos superados e últimas 8 execuções), gravado com `schemaVersion: HISTORY_SCHEMA_VERSION`.
- **Preservação na Montagem (`START`) e Pausa:** Quando a aplicação monta em `START`, `syncRunPersistence` **não apaga** o save ativo em `localStorage`; durante uma partida aberta, `saveAndReturnToMenu()` permite retornar ao Menu Inicial mantendo inclusive retomada em memória (`pausedToStart`) de um combate em andamento sem perder a gravação em disco.
- **Comportamento em `F5` Durante Combate:** Se a página for recarregada no meio de um combate, o jogador retoma no último checkpoint salvo antes da batalha (`MAP`).
- **Limpeza Pós-Partida (*Permadeath*):** Ao atingir `VICTORY`, `DEFEAT` ou derrota fatal no Turno 0 (`COMBAT` com `outcome === 'DEFEAT'`), `syncRunPersistence` remove imediatamente `SAVE_STORAGE_KEY`, enquanto `GameContext` registra o resumo na Crônica (`recordCompletedRun`) e mantém `EndRunScreen` em memória até `EXIT_END_RUN`.

## 4. Versionamento, Migração (`v1 -> atual`) e Validação de Schema
- **Versões de Schema (`src/core/persistence/migrations.ts`, re-exportadas por `src/ui/hooks/storageAdapter.ts`):**
  - `SAVE_SCHEMA_VERSION = 2` e `HISTORY_SCHEMA_VERSION = 2`.
  - Payloads legados que omitem `schemaVersion` são interpretados como `v1`, preservando compatibilidade com as chaves `shadow_myths_run_v1` e `shadow_myths_history_v1`.
  - Versões futuras (`> SAVE_SCHEMA_VERSION` ou `> HISTORY_SCHEMA_VERSION`), negativas, zero, fracionárias ou não numéricas são rejeitadas graciosamente (`null` para run salva; `createEmptyRunHistory()` para histórico).
- **Pipeline `migrate -> validate`:**
  - **Partida salva (`loadSavedRun(catalogs)`):** executa `JSON.parse` -> `migrateSavedRun(parsed, catalogs)` -> `isValidSavedRun(migrated)`.
    - `migrateSavedRun` é uma função 100% pura e determinística em `src/core/persistence/migrations.ts` (sem acesso a `window`, `localStorage`, React ou `src/data/`). Ela preenche defaults seguros (`usedRelicEffectIds ?? []`, `modifierIds ?? []`, `challengePactIds ?? []`, `character.divineElementIds ?? []`, `character.relics ?? []`, `character.mutationIds ?? []`), hidrata cartas, relíquias, eventos e escolhas divinas a partir de `GameCatalogs` mantendo compatibilidade estrutural e remove `schemaVersion` antes de devolver o `RunState` de domínio.
    - `isValidSavedRun` valida compatibilidade de `schemaVersion` (aceitando `undefined` apenas para objetos em memória ou saída limpa de migração, e rejeitando versões futuras/inválidas), tipos, intervalos de HP (`1 <= hp <= maxHp`), atributos, baralho mínimo (`deck.length >= 1`), nós do mapa e subestados obrigatórios nas 6 fases persistíveis (`MAP`, `REWARD`, `SHOP`, `PREPARATION`, `EVENT`, `DIVINE_CHOICE`).
  - **Crônica Abissal (`loadRunHistory()`):** executa `JSON.parse` -> `migrateRunHistory(parsed)` dentro de `try/catch`.
    - `migrateRunHistory` aceita `v1` (sem `schemaVersion`) e `v2`, filtra strings válidas em `clearedMythIds`/`wonMythIds`, valida e sanitiza cada item de `recentRuns[]` (`seed`, `victory`, `mythOrder`, `clearedMythIds`, `challengePactIds`, `mythsCleared`, `battlesWon`), descarta itens malformados, limita o histórico a 8 entradas e remove `schemaVersion` do `RunHistoryState` retornado.
- **Proteção de Armazenamento:** Todo acesso a `localStorage` passa por `src/ui/hooks/safeStorage.ts` (`try/catch`), protegendo ambientes restritos (`SecurityError` em *iframe*/itch.io ou cota cheia) tanto em `storageAdapter.ts` quanto em `soundEngine.ts`.

## 5. Relacionamento com Outros Sistemas
- Contratos de `RunState` e `RunSummary`: [Modelos de Dados](data-models.md).
- Transições de fase e pausa: [Gerenciamento de Estado](state-management.md).
- Inexistência de backend: [Stack Tecnológica](technology-stack.md).

## 6. Estado Atual
- **Estado de Implementação:** **Implementado** (`src/core/persistence/migrations.ts`, `src/ui/hooks/safeStorage.ts` e `src/ui/hooks/storageAdapter.ts`) e testado em `tests/core/persistence.test.ts`.

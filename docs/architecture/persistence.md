# Persistência

> **SSOT (Fonte Única de Verdade):** Este documento define a política de salvamento local via `localStorage` e recuperação de sessão.

## 1. Objetivo do Documento
Definir como o estado da partida é armazenado e restaurado localmente no navegador, protegendo contra recarregamentos acidentais sem adicionar backend.

## 2. Descrição do Sistema
Aplicação *single-player* no cliente utilizando exclusivamente **`localStorage`**, sem necessidade de servidor ou banco de dados remoto.

## 3. Política de Auto-Save (Implementada — Entre Nós e Fases)
- **Chaves de Armazenamento (`src/ui/hooks/storageAdapter.ts`):**
  - `SAVE_STORAGE_KEY = 'shadow_myths_run_v1'`: snapshot da partida em andamento nas fases persistíveis (`MAP`, `REWARD`, `SHOP`, `PREPARATION`, `EVENT`, `DIVINE_CHOICE`), omitindo estado transitório de combate (`activeCombat`).
  - `HISTORY_STORAGE_KEY = 'shadow_myths_history_v1'`: Crônica Abissal (`RunHistoryState` — vitórias, derrotas, mitos superados e últimas 8 execuções).
- **Preservação na Montagem (`START`) e Pausa:** Quando a aplicação monta em `START`, `syncRunPersistence` **não apaga** o save ativo em `localStorage`; durante uma partida aberta, `saveAndReturnToMenu()` permite retornar ao Menu Inicial mantendo inclusive retomada em memória (`pausedToStart`) de um combate em andamento sem perder a gravação em disco.
- **Comportamento em `F5` Durante Combate:** Se a página for recarregada no meio de um combate, o jogador retoma no último checkpoint salvo antes da batalha (`MAP`).
- **Limpeza Pós-Partida (*Permadeath*):** Ao atingir `VICTORY`, `DEFEAT` ou derrota fatal no Turno 0 (`COMBAT` com `outcome === 'DEFEAT'`), `syncRunPersistence` remove imediatamente `SAVE_STORAGE_KEY`, enquanto `GameContext` registra o resumo na Crônica (`recordCompletedRun`) e mantém `EndRunScreen` em memória até `EXIT_END_RUN`.

## 4. Tratamento de Erros e Validação de Schema
- `isValidSavedRun` valida estruturalmente tipos, intervalos de HP (`1 <= hp <= maxHp`), atributos, baralho mínimo (`deck.length >= 1`), nós do mapa e subestados obrigatórios da fase salva (`pendingReward`, `shopState`, `preparationState`, `eventState`, `divineChoices`). Payloads inválidos ou JSON corrompido retornam `null` com fallback seguro para `START`.
- Todo acesso a `localStorage` passa por `src/ui/hooks/safeStorage.ts` (`try/catch`), protegendo ambientes restritos (`SecurityError` em *iframe*/itch.io ou cota cheia) tanto em `storageAdapter.ts` quanto em `soundEngine.ts`.

## 5. Relacionamento com Outros Sistemas
- Contratos de `RunState` e `RunSummary`: [Modelos de Dados](data-models.md).
- Transições de fase e pausa: [Gerenciamento de Estado](state-management.md).
- Inexistência de backend: [Stack Tecnológica](technology-stack.md).

## 6. Estado Atual
- **Estado de Implementação:** **Implementado** (`src/ui/hooks/safeStorage.ts` e `src/ui/hooks/storageAdapter.ts`) e testado em `tests/core/persistence.test.ts`.

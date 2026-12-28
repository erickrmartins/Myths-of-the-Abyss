# Gerenciamento de Estado

> **SSOT (Fonte Única de Verdade):** Este documento define a máquina de estados (`RunPhase`), a arquitetura React de estado (`useReducer` + Context) e a fronteira entre estado de jornada e combate.

## 1. Objetivo do Documento
Definir como o estado da jornada e o estado transitório de combate são organizados, atualizados de forma previsível por `RunAction` e sincronizados com a interface React.

## 2. Descrição do Sistema
O estado do jogo é dividido em dois níveis gerenciados pelo núcleo puro (`src/core/`):
1. **Estado Persistente da Jornada (`RunState`):** Semente RNG (`seed` numérico + `rng`), ordem sorteada dos mitos (`mythOrder`), mapa atual (`currentMapNodes`), contadores (`battlesInCurrentMyth`, `totalBattlesWon`, `eliteWins`, `bossWins`, `goldEarned`), personagem (`A Sombra`, atributos, HP, ouro, deck, até 2 Elementos Divinos, Relíquias únicas), habilidades já sorteadas (`usedRelicEffectIds`), subestados ativos (`pendingReward`, `shopState`, `preparationState`, `eventState`, `divineChoices`), `challengePactIds` e `runSummary`.
2. **Estado Ativo de Combate (`CombatState`):** `activeCombat`, presente apenas durante a fase `COMBAT` e descartado ao vencer ou recarregar em um checkpoint anterior.

## 3. Máquina de Estados da Partida (`RunPhase`)

```mermaid
stateDiagram-v2
    [*] --> START : Abrir Aplicacao
    START --> MAP : START_RUN
    START --> [*] : LOAD_SAVED_RUN (Restaura savedState.phase salvo)
    MAP --> COMBAT : SELECT_MAP_NODE (Combate / Elite / Boss)
    MAP --> EVENT : SELECT_MAP_NODE (Evento)
    MAP --> SHOP : SELECT_MAP_NODE (Loja)
    MAP --> PREPARATION : SELECT_MAP_NODE (Preparacao Hex 9)
    PREPARATION --> MAP : CHOOSE_PREPARATION_HEAL / DISMISS_PREPARATION_FEEDBACK
    SHOP --> MAP : LEAVE_SHOP
    COMBAT --> REWARD : Vencer Combate, Elite ou Boss (Mito 1-2)
    COMBAT --> VICTORY : Vencer Boss Final (Mito 3)
    COMBAT --> DEFEAT : ACKNOWLEDGE_COMBAT_DEFEAT ou derrota em turno
    REWARD --> DIVINE_CHOICE : FINISH_REWARD (Apos Boss Mito 1-2)
    REWARD --> MAP : FINISH_REWARD (Combate/Elite)
    DIVINE_CHOICE --> MAP : CHOOSE_DIVINE_ELEMENT (Gera proximo mito)
    EVENT --> MAP : ACKNOWLEDGE_EVENT_OUTCOME
    EVENT --> COMBAT : ACKNOWLEDGE_EVENT_OUTCOME (Se pendingCombatEnemyIds)
    EVENT --> DEFEAT : HP <= 0 no evento
    VICTORY --> START : EXIT_END_RUN
    DEFEAT --> START : EXIT_END_RUN (Permadeath)
```

## 4. Responsabilidades e Integração React
- **`src/core/run/runReducer.ts`:** Recebe `(state: RunState, action: RunAction, catalogs: GameCatalogs)` e retorna o próximo `RunState` válido de forma pura e imutável.
- **`src/ui/context/GameContext.tsx`:** Empacota `useReducer` + `React Context`, sincroniza `localStorage` via `storageAdapter.ts`, registra runs concluídas e descobertas do **Códice Abissal** na Crônica (`recordCompletedRun` e `recordCodexDiscovery`, incluindo o desbloqueio `hasClearedMythWithMutation`) e suporta `saveAndReturnToMenu` / `resumeFromMenu` (`pausedToStart`).

## 5. Regras e Restrições
- **Fluxo Unidirecional:** Componentes React nunca alteram propriedades de `RunState` ou `CombatState` diretamente.
- **Validação no Núcleo:** Transições inválidas (ex.: jogar carta sem energia, comprar item sem Ouro, avançar para nó não conectado sem usar carga de Relíquia de atalho) são bloqueadas no `core/`.
- **Descarte de `CombatState`:** Ao vencer ou recarregar entre nós, `combat` é limpo, preservando HP restante, Ouro, cartas e Relíquias no `RunState`.

## 6. Relacionamento com Outros Sistemas
- Contratos completos de `RunState`, `CombatState`, `RunPhase` e `RunAction`: [Modelos de Dados](data-models.md).
- Política de auto-save entre nós/fases: [Persistência](persistence.md).
- Separação entre `core/` e `ui/`: [Arquitetura de Sistemas](system-architecture.md).

## 7. Estado Atual
- **Estado de Implementação:** **Implementado (`v0.1`)** em `src/core/run/` (`runReducer.ts`, `runCombatHandlers.ts`, `runNonCombatHandlers.ts`, `runRewardsAndSummary.ts`, `openingEchoes.ts`) e `src/ui/context/GameContext.tsx`.

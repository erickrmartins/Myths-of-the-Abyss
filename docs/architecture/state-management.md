# Gerenciamento de Estado

> **SSOT (Fonte Única de Verdade):** Este documento define a máquina de estados (`RunPhase`), a arquitetura React de estado (`useReducer` + Context) e a fronteira entre estado de jornada e combate.

## 1. Objetivo do Documento
Definir como o estado da jornada e o estado transitório de combate são organizados, atualizados de forma previsível por `RunAction` e sincronizados com a interface React.

## 2. Descrição do Sistema
O estado do jogo é dividido em dois níveis gerenciados pelo núcleo puro (`src/core/`):
1. **Estado Persistente da Jornada (`RunState`):** Semente RNG, mitos sorteados, mapa de 10 hexágonos, personagem (`A Sombra`, atributos, HP, ouro, deck, até 2 Elementos Divinos, Relíquias únicas), habilidades já sorteadas (`usedRelicEffectIds`), sub-estados ativos (`pendingReward`, `shopState`, `activeEventId`) e `summary`.
2. **Estado Ativo de Combate (`CombatState`):** Subestado presente apenas durante a fase `COMBAT`, descartado ao fim da luta ou em recarregamento entre nós.

## 3. Máquina de Estados da Partida (`RunPhase`)

```mermaid
stateDiagram-v2
    [*] --> START : Abrir Aplicacao
    START --> MAP : START_NEW_RUN
    START --> [*] : LOAD_SAVED_RUN (Restaura savedState.phase salvo)
    MAP --> COMBAT : SELECT_NODE (Combate / Elite / Boss)
    MAP --> EVENT : SELECT_NODE (Evento)
    MAP --> SHOP : SELECT_NODE (Loja)
    MAP --> PREPARATION : SELECT_NODE (Preparacao Hex 9)
    PREPARATION --> MAP : CHOOSE_PREPARATION_HEAL / DISMISS_PREPARATION_FEEDBACK
    SHOP --> MAP : LEAVE_SHOP
    COMBAT --> REWARD : Vencer Combate ou Elite
    COMBAT --> DIVINE_CHOICE : Vencer Boss do Mito 1 ou 2
    COMBAT --> VICTORY : Vencer Boss do Mito 3 (Loki)
    COMBAT --> DEFEAT : HP da Sombra <= 0
    REWARD --> MAP : CLAIM_REWARD_CARD
    DIVINE_CHOICE --> MAP : CHOOSE_DIVINE_ELEMENT (Gera mapa do proximo mito)
    EVENT --> MAP : RESOLVE_EVENT
    EVENT --> COMBAT : RESOLVE_EVENT (Se evento iniciar combate)
    EVENT --> DEFEAT : Perder todo HP em evento
    VICTORY --> START : EXIT_END_RUN
    DEFEAT --> START : EXIT_END_RUN (Permadeath)
```

## 4. Responsabilidades e Integração React
- **`src/core/run/`:** Recebe `(state: RunState, action: RunAction)` e retorna o próximo `RunState` válido de forma pura e imutável.
- **`src/ui/hooks/` (Decisão Técnica: `useReducer` + React Context):** Gerencia o despacho de `RunAction` sem dependências externas adicionais, aciona o adaptador de `localStorage` nas transições de nó/fase e expõe seletores/ações para as telas. Ao carregar via `LOAD_SAVED_RUN`, restaura diretamente `savedState.phase` (qualquer fase não-`COMBAT`, inclusive `REWARD`, `SHOP`, `PREPARATION`, `EVENT`, `DIVINE_CHOICE`, `VICTORY` ou `DEFEAT`).

## 5. Regras e Restrições
- **Fluxo Unidirecional:** Componentes React nunca alteram propriedades de `RunState` ou `CombatState` diretamente.
- **Validação no Núcleo:** Transições inválidas (ex.: jogar carta sem energia, comprar item sem Ouro, avançar para nó não conectado sem usar carga de Relíquia de atalho) são bloqueadas no `core/`.
- **Descarte de `CombatState`:** Ao vencer ou recarregar entre nós, `combat` é limpo, preservando HP restante, Ouro, cartas e Relíquias no `RunState`.

## 6. Relacionamento com Outros Sistemas
- Contratos completos de `RunState`, `CombatState`, `RunPhase` e `RunAction`: [Modelos de Dados](data-models.md).
- Política de auto-save entre nós/fases: [Persistência](persistence.md).
- Separação entre `core/` e `ui/`: [Arquitetura de Sistemas](system-architecture.md).

## 7. Estado Atual
- **Estado de Implementação:** **Não implementado.**

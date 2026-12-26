# Arquitetura de Sistemas

> **SSOT (Fonte Única de Verdade):** Este documento define a arquitetura em 3 camadas, regras de dependência, composição de efeitos, *Event Hooks* e RNG determinístico.

## 1. Objetivo do Documento
Descrever a arquitetura de software do jogo, garantindo baixo acoplamento, testabilidade sem UI e extensibilidade para novos mitos, cartas, Relíquias e futuras mutações.

## 2. Descrição da Arquitetura
Modelo em **3 camadas desacopladas** (`core`, `data`, `ui`):

```mermaid
flowchart TD
    UI["Camada UI (React + CSS Modules: Screens, Components, Hooks)"] -->|Despacha RunAction| Core["Camada Core (Motor Puro: Combat, Map, Divine, Run)"]
    Core -->|Retorna novo RunState| UI
    Data["Camada Data (Definicoes: Myths, DivineElements, Cards, Enemies, Events, Relics, Races)"] -->|Fornece dados estaticos| Core
    Data -->|Fornece metadados e caminhos PNG| UI
    Persistence["Adaptador de Persistencia (localStorage)"] <-->|Serializa e restaura RunState| UI
```

## 3. Responsabilidades de Cada Camada
- **`src/core/` (Motor Puro):** Executa regras de combate, cálculo de escalonamento, geração/validação de mapa de 10 hexágonos, aplicação de Elementos Divinos, sorteio sem repetição de Relíquias e transições de `RunState`. Opera sobre dados imutáveis e RNG com *seed*.
- **`src/data/` (Conteúdo Declarativo):** Armazena definições estáticas de mitos, Elementos Divinos, cartas, inimigos, eventos, Relíquias e origens (`races`).
- **`src/ui/` (Interface e Integração):** Renderiza `RunState`, compõe os sprites em camadas da Sombra + itens modulares e conecta o motor ao `localStorage`.

## 4. Mecanismos-Chave

### A. Efeitos Componíveis e Cálculo Único
Cartas declaram `CardEffect[]`. Tanto o combate quanto a pré-visualização em `CardView` usam as funções puras `resolveCardBaseValue(effect, stats)` e `resolveCardAttackDamage(effect, stats, playerStatuses)` em `src/core/combat/resolveCardValue.ts` (arredondamento `Math.ceil`), garantindo que o número exibido na mão seja idêntico ao aplicado no turno.

### B. Sistema de Modificadores por Event Hooks
**Relíquias obtidas de Elites** (e futuras mutações) utilizam ouvintes de eventos síncronos (*Event Hooks*) sem acoplar regras específicas por ID dentro do loop principal:
- `onRunStart` / `onNodeEnter` / `canBypassMapConnection` (ex.: Relíquia de atalho até 3 vezes)
- `onCombatStart` / `onCombatEnd`
- `onTurnStart` / `onTurnEnd`
- `onCardPlayed` / `onBeforeDamageDealt` / `onDamageTaken`

### C. RNG Determinístico (Seeded RNG)
Toda aleatoriedade (sorteio dos 3 mitos, ordem de compra, drops de combate, Altar de Transmutação 100%, sorteio de habilidades únicas de Relíquias e Loja) utiliza um gerador pseudoaleatório puro baseado em `(seed, rngState)`, sem chamadas a `Math.random()`.

## 5. Regras e Restrições
- **Dependência Unidirecional:** `ui/` importa `core/` e `data/`. `core/` nunca importa `React`, `DOM` ou `window.localStorage`.
- **Simplicidade:** Sem ECS completo ou barramentos assíncronos enquanto listas tipadas de efeitos e hooks síncronos atenderem ao escopo.

## 6. Relacionamento com Outros Sistemas
- Mapeamento em pastas: [Estrutura de Pastas](folder-structure.md).
- Contratos de dados: [Modelos de Dados](data-models.md).
- Testes unitários no `core/`: [Estratégia de Testes](testing-strategy.md).

## 7. Estado Atual e Pontos em Aberto
- **Estado de Implementação:** **Implementado (`v0.1`).** As 3 camadas (`src/core/`, `src/data/`, `src/ui/`), `resolveCardValue.ts`, `applyRelicHooks`, `drawCards` em `combatEngine.ts`, RNG determinístico (`seededRng.ts`) e motor de áudio (`soundEngine.ts`) estão ativos nesta branch.
- **Refinamento Futuro:** Evoluir modularização de `runReducer.ts` em sub-redutores e regras avançadas de precedência entre Relíquias.

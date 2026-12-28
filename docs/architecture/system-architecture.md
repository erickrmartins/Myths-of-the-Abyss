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

### B. Sistema Unificado de Modificadores por Event Hooks (`dispatchCombatHooks`)
**Pactos, Traits de Chefe, Mutações Abissais, Passivas Divinas, Relíquias, Poderes Contínuos e Oferendas** executam via pipeline síncrono determinístico em `src/core/combat/hooks.ts` (`CHALLENGE_PACTS -> BOSS_TRAITS -> MUTATIONS -> DIVINE_PASSIVES -> RELICS -> ACTIVE_POWERS -> PREPARED_OFFERING`):
- `ON_COMBAT_START` / `ON_COMBAT_END`
- `ON_TURN_START` / `ON_ENEMY_TURN_START` / `ON_TURN_END`
- `ON_ATTACK_PLAYED` / `ON_BOSS_ATTACKED` / `ON_SKILL_PLAYED` / `ON_STATUS_APPLIED`
- `ON_DAMAGE_TAKEN` / `ON_BLOCK_BROKEN` / `ON_ENEMY_KILLED` / `ON_HEAL`

### C. RNG Determinístico (Seeded RNG)
Toda aleatoriedade (sorteio dos 3 mitos, geração ramificada de mapas, ordem de compra, drops de combate, Altar 100%, sorteio de Relíquias/Oferendas e Eventos) utiliza exclusivamente `src/core/rng/seededRng.ts`, sem chamadas a `Math.random()`.

## 5. Regras e Restrições
- **Dependência Unidirecional:** `ui/` importa `core/` e `data/`. `core/` nunca importa `React`, `DOM` ou `window.localStorage`.
- **Simplicidade:** Sem ECS completo ou barramentos assíncronos enquanto listas tipadas de efeitos e hooks síncronos atenderem ao escopo.

## 6. Relacionamento com Outros Sistemas
- Mapeamento em pastas: [Estrutura de Pastas](folder-structure.md).
- Contratos de dados: [Modelos de Dados](data-models.md).
- Testes unitários no `core/`: [Estratégia de Testes](testing-strategy.md).

## 7. Estado Atual e Pontos em Aberto
- **Estado de Implementação:** **Implementado (`v0.1`).** As 3 camadas (`src/core/`, `src/data/`, `src/ui/`), sub-redutores modulares (`runReducer.ts`, `runCombatHandlers.ts`, `runNonCombatHandlers.ts`, `runRewardsAndSummary.ts`), `dispatchCombatHooks`, `simulador/`, RNG determinístico (`seededRng.ts`) e motor de áudio (`soundEngine.ts`) estão ativos.

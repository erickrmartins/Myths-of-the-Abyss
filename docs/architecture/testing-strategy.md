# Estratégia de Testes

> **SSOT (Fonte Única de Verdade):** Este documento define os critérios de validação automatizada em `tests/core/` com Vitest.

## 1. Objetivo do Documento
Estabelecer como os sistemas críticos serão validados automaticamente para evitar regressões conforme novos mitos, cartas, inimigos e Relíquias forem adicionados.

## 2. Organização e Ferramental (Decidido)
- **Framework:** **Vitest** rodando sobre Node (sem renderização de UI).
- **Localização Oficial dos Testes:** Pasta dedicada **`tests/core/`**, espelhando os módulos de `src/core/` e validando a integridade de `src/data/`.

## 3. Sistemas Críticos e Suíte Implementada (`tests/core/`)

| Arquivo | Escopo Validado |
|---|---|
| `combat.test.ts` | Escalonamento (`Math.ceil`), Energia (`3`), compra (`5`), mão máxima (`10`), `drawCards`, status (`POISON`, `BURN`, `WEAK`, `STRENGTH`), ordem de turno por Agilidade e Turn-0 Emboscada. |
| `divine.test.ts` | Escolha de 1 entre 4 Elementos Divinos (`+2/+1`), preservação de bônus permanentes de HP (`maxHpDelta`), acúmulo entre Mitos 1–2 e ausência de Dádivas no Mito 3 (`VICTORY`). |
| `events.test.ts` & `eventsAndShop.test.ts` | Resolução de escolhas de Eventos narrativos, Loja (`SHOP`), compra/remoção de cartas com piso mínimo de 1 carta, Preparação (Cura 25% e Altar de Transmutação 100%). |
| `map.test.ts` | Topologia procedural multi-raia em 10 hexes (`200` seeds × 6 mitos), `ELITE >= 4`, zero colisões não-combate e zero descarte de especiais, punição `< 5` batalhas no Chefe (1 Elite + 1 Básico) e `MAP_BYPASS`. |
| `relics.test.ts` | Pool único de Relíquias de Elite sem repetição na partida e hooks síncronos (`ON_COMBAT_START`, `ON_DAMAGE_TAKEN`, `ON_ENEMY_KILLED`, etc.). |
| `persistence.test.ts` | Preservação de save na montagem em `START` e durante `COMBAT`, round-trip em `MAP`/`REWARD`/`SHOP`/`PREPARATION`/`EVENT`/`DIVINE_CHOICE`, limpeza terminal em `VICTORY`/`DEFEAT`, validação estrita de schema (`isValidSavedRun`), tolerância a `SecurityError` (`safeStorage`) e Crônica (`recordCompletedRun`). |
| `audio.test.ts` | Existência dos 15 `.mp3` em `public/assets/audio/`, roteamento de BGM por mito/Chefe, guarda `< 80ms` de `AudioContext` suspenso, cache em memória, volume `0` / mudo e cues de transição. |
| `uiIntegrity.test.ts` | Invariantes de UI/acessibilidade (`ModalDialog`, `:focus-visible`, `prefers-reduced-motion`, z-index tokens, atalhos/legibilidade, onboarding diegético e áudio nas telas). |
| `dataIntegrity.test.ts` | Integridade referencial de todos os catálogos em `src/data/` e existência física dos sprites/UI em `public/`. |
| `rng.test.ts` & `runFlow.test.ts` | Determinismo com seed e fluxo completo ponta a ponta entre os 3 mitos até `VICTORY`/`DEFEAT`. |

## 4. Comandos de Verificação
- `npm test` (`vitest run`) — Executa toda a suíte em Node (`vite.config.ts`).
- `npm run typecheck` — Valida tipos estritos isolados da aplicação (`tsconfig.app.json`), suíte completa (`tsc --noEmit`) e simulador (`tsconfig.simulador.json`).
- `npm run build` — Executa checagem TS app + `tsc -b` + `vite build`.
- `node simulador/run.mjs` — Executa checagem de paridade com `src/core` (`[PARITY OK]`), `108.000+` combates e `3.000` campanhas sob metas `#94`.

## 5. Relacionamento com Outros Sistemas
- Separação entre `core/` e `ui/`: [Arquitetura de Sistemas](system-architecture.md).
- Estrutura de pastas com `tests/core/`: [Estrutura de Pastas](folder-structure.md).
- Contratos validados: [Modelos de Dados](data-models.md).

## 6. Estado Atual
- **Estado de Implementação:** **Implementado e ativo (`v0.1`).**

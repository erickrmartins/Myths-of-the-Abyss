# Arquitetura do Projeto — Índice e Fontes Únicas de Verdade (SSOT)

Esta pasta contém a documentação arquitetural e de Game Design do projeto, organizada de forma modular para evitar duplicações e contradições.

> **Estado Atual do Repositório:** Protótipo jogável `v0.1` implementado (`src/core/`, `src/data/`, `src/ui/`, `public/assets/`, `tests/core/`). Contém **6 mitos jogáveis** (2 por categoria), geração procedural ramificada de 10 hexágonos e áudio completo integrado.

---

## Hierarquia de Autoridade (Single Source of Truth)
Sempre que houver dúvida sobre um assunto específico, o documento abaixo tem autoridade oficial sobre o tema (os demais documentos devem apenas referenciá-lo por link):

1. **Identidade, Pilares e Limites do MVP:** [Visão Geral do Projeto](project-overview.md)
2. **Narrativa, Categorias de Mitos, Divindades e Sequência dos 10 Hexágonos:** [Sistema de Mitos](myths-system.md)
3. **Inimigos, Elites e Chefes por Mito:** [Bestiário](bestiary.md)
4. **Atributos, Fórmula de HP e Elementos Divinos:** [Progressão de Personagem](character-progression.md)
5. **Regras de Turno, Cartas, Escalonamento e Status:** [Sistema de Combate](combat-system.md)
6. **Topologia de Hexágonos e Mínimo de Combates:** [Mapa e Exploração](map-and-exploration.md)
7. **Relíquias Híbridas de Elite, Preparação (Hex 9), Lojas e Eventos:** [Eventos e Recompensas](events-and-rewards.md)
8. **Direção Visual, A Sombra, Itens Modulares em Camadas e UI/UX:** [Direção Artística e UI](art-and-ui-direction.md)
9. **Contratos TypeScript e Estruturas de Dados:** [Modelos de Dados](data-models.md)
10. **Máquina de Estados (`RunPhase`) e Ações (`RunAction`):** [Gerenciamento de Estado](state-management.md)
11. **Arquitetura em 3 Camadas, Hooks e RNG:** [Arquitetura de Sistemas](system-architecture.md)
12. **Stack, CSS, Estado React e Distribuição:** [Stack Tecnológica](technology-stack.md)
13. **Árvore de Diretórios e `public/assets/`:** [Estrutura de Pastas](folder-structure.md)
14. **Salvamento Local (`localStorage`):** [Persistência](persistence.md)
15. **Suíte Vitest em `tests/core/`:** [Estratégia de Testes](testing-strategy.md)
16. **Fases de Implementação:** [Roadmap de Desenvolvimento](development-roadmap.md)

---

## Mapa da Documentação

### Visão Geral e Arte
- [Visão Geral do Projeto](project-overview.md) — Conceito central, identidade e pilares do MVP.
- [Stack Tecnológica](technology-stack.md) — Vite, React, TypeScript, CSS Modules, `useReducer` + Context, Vitest e distribuição.
- [Direção Artística e UI](art-and-ui-direction.md) — Estética baseada em *LIMBO* (claroscuro monocromático, 4–5 planos, **A Sombra**, Chave física, itens modulares e UI austera).
- [Arquitetura de Sistemas](system-architecture.md) — Camadas (`core`, `data`, `ui`), *Event Hooks* e RNG determinístico.
- [Estrutura de Pastas](folder-structure.md) — Árvore real de `public/assets/` (sprites PNG/SVG + `.mp3`), `src/` e `tests/core/`.

### Sistemas de Gameplay
- [Sistemas do Jogo](game-systems.md) — Visão integrada do *core loop* completo.
- [Sistema de Mitos](myths-system.md) — Mitos Menores, Épicos e Apocalípticos (6 mitos jogáveis), roleta de sorteio e 4 divindades/itens por mito.
- [Catálogo de Mitos Candidatos](myths-catalog.md) — Pesquisa original de mitos candidatos que originou os mitos adicionais.
- [Progressão de Personagem](character-progression.md) — Atributos (`1/1/1/1`), `HP = Constituição × 10`, Ouro `0` e **Sistema de Elementos Divinos** (sem classes).
- [Sistema de Combate](combat-system.md) — Combate por turnos, escalonamento (`Math.ceil`), mão (`10`) e status (`Bloqueio`, `Veneno`, `Queimadura`, `Força`, `Fraqueza`).
- [Bestiário](bestiary.md) — Elenco completo dos 6 mitos implementados em `src/data/enemies.ts`.
- [Mapa e Exploração](map-and-exploration.md) — Mapas procedurais ramificados de 10 hexágonos em 3 raias e regra mínima de 5 batalhas.
- [Eventos e Recompensas](events-and-rewards.md) — Relíquias híbridas de Elites, Preparação (Cura 25% / Altar de Transmutação garantido), Lojas (`SHOP`) e eventos.

### Engenharia, Dados e Qualidade
- [Modelos de Dados](data-models.md) — Contratos TypeScript completos em `src/core/types/`.
- [Gerenciamento de Estado](state-management.md) — Máquina de estados (`RunPhase`), 21 `RunAction` e `GameContext`.
- [Persistência](persistence.md) — Auto-save e crônica histórica em `localStorage` com `safeStorage` e limpeza imediata em `VICTORY`/`DEFEAT`.
- [Estratégia de Testes](testing-strategy.md) — Testes Vitest em `tests/core/` e validação de integridade de `src/data/`.
- [Roadmap de Desenvolvimento](development-roadmap.md) — Plano de implementação da Etapa 1 à Etapa 4.

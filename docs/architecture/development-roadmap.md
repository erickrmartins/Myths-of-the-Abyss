# Roadmap de Desenvolvimento

## 1. Objetivo do Documento
Organizar as etapas incrementais de implementação do projeto, suas dependências e o checklist de entregas.

## 2. Estado Atual
O protótipo **`v0.1` (*Vertical Slice* completo)** encontra-se jogável com os 6 mitos (2 Menores, 2 Épicos, 2 Apocalípticos), mapa procedural ramificado em 3 raias, áudio integrado (`15` `.mp3` + controle de volume/mudo) e suíte Vitest em verde, passando atualmente pelos **Sprints de Estabilidade e Estrutura Técnica (Sprints 1–2)** antes de balanceamento avançado e polimento visual (Sprints 3–4).

## 3. Plano de Implementação em Etapas

### Etapa 0 — Alinhamento e Documentação (Concluída)
Decisões de stack, protagonista **A Sombra** com chave física, remoção de classes em favor dos **Elementos Divinos** (Mitos I e II), Relíquias híbridas de Elites, Lojas nos 3 mitos, Preparação (25% cura / descarte + gacha 10% nada), números base (`HP = Constituição × 10`, `Ouro = 0`, status `-X`/`+X`, mão `10`, `Math.ceil`) e topologia linear de 10 hexes fechadas.

### Etapa 1 e Etapa 2 — Fundação Core, UI Completa, 6 Mitos e Áudio (**Implementadas**)
- Núcleo puro em `src/core/` (`combat`, `map` multi-raia, `divine`, `events`, `rng`, `run`).
- Catálogos de **6 mitos**, cartas escaláveis, relíquias híbridas, eventos, lojas, Santuário (Hex 9), Pactos Pós-Vitória e Crônica Abissal.
- Todas as 9 telas em `src/ui/screens/` + camadas visuais da Sombra + `soundEngine.ts` (15 `.mp3` + Web Audio fallback).
- Suíte Vitest abrangente em `tests/core/`.

### Etapa 3 — Sprints de Estabilidade, Balanceamento & UX (**Em Andamento**)
1. **Sprints 1–2 (Estabilidade & Estrutura Técnica):** Resolução de bugs críticos de combate/persistência (PRs `#77`, `#78`, `#79`), áudio completo (`#18`, `#32`, `#33`, `#34` — PR `#80`), estratificação/determinismo do mapa procedural, guarda de turno e deduplicação (`#6`, `#56`, `#41`, `#16` — PR `#81`), além da separação `tsconfig.app.json` e sincronização documental nesta entrega (`#19`, `#44`, `#69`).
2. **Sprint 3 (Balanceamento & Economia):** Ajustes de escala de cartas de cura, curvas de ouro/loja, status/emboscadas e economia dos Mitos 2–3.
3. **Sprint 4 (UI/UX & Acessibilidade):** Responsividade do leque de cartas/telas secundárias, atalhos de teclado, `prefers-reduced-motion`, foco/modais (`role=dialog`).

### Etapa 4 — Expansões Pós-MVP (Futuro)
- Ativar **ramificação completa** no mapa de 10 hexágonos (`nextNodeIds[]` múltiplos por camada).
- Adicionar novos mitos em cada categoria (Menor, Épico, Apocalíptico) para ampliar a variedade aleatória.
- Novas origens jogáveis além de `A Sombra` e sistema de mutações.
- Meta-progressão opcional e empacotamento Desktop (Tauri/Electron) para distribuição além do itch.io.

## 4. Relacionamento com Outros Sistemas
- Escopo geral: [Visão Geral do Projeto](project-overview.md).
- Testes em `tests/core/`: [Estratégia de Testes](testing-strategy.md).
- Organização dos arquivos: [Estrutura de Pastas](folder-structure.md).

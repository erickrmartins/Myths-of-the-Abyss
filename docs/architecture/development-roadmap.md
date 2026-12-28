# Roadmap de Desenvolvimento

## 1. Objetivo do Documento
Organizar as etapas incrementais de implementação do projeto, suas dependências e o checklist de entregas.

## 2. Estado Atual
O **`v0.1` (*Vertical Slice* completo e expandido)** encontra-se jogável com **6 mitos** (2 Menores, 2 Épicos, 2 Apocalípticos), mapa procedural ramificado em **3 raias**, **16 passivas divinas**, **64 aprimoramentos `+`**, **6 Poderes contínuos**, **Chave Ancestral 1/1**, **3 Oferendas**, **traits exclusivos nos 6 Chefes**, **19 eventos**, **7 Pactos Pós-Vitória**, **6 Mutações Abissais Duais**, **Códice Abissal**, áudio completo e suíte Vitest + `simulador/` calibrado.

## 3. Plano de Implementação em Etapas

### Etapa 0 — Alinhamento e Documentação (Concluída)
Decisões de stack, protagonista **A Sombra** com chave física, Elementos Divinos (Mitos I e II), Relíquias híbridas de Elites, Lojas nos mitos, Preparação (Cura 25% / Altar 100% / Temperar `+`), números base (`HP = Constituição × 10`, `Ouro = 0`, `Math.ceil`) e topologia de 10 hexágonos fechadas.

### Etapa 1, Etapa 2 e Etapa 3 — Núcleo Puro, UI Completa, 6 Mitos, Balanceamento e Ciclo 1–5 (**Concluídas**)
- Núcleo puro em `src/core/` (`combat`, `hooks`, `map` multi-raia, `divine`, `events`, `persistence/migrations`, `rng`, `run` modularizado em sub-redutores).
- Catálogos completos (`6` mitos, `64` cartas + upgrades, `18 × 30` relíquias, `19` eventos com SVG autoral, `3` Oferendas, `7` Pactos, `6` Mutações Duais, Ecos de Abertura).
- Interface completa em `src/ui/` + **Códice Abissal** (`CodexModal`) + `soundEngine.ts` + acessibilidade (`ModalDialog`, atalhos de teclado, `prefers-reduced-motion`).
- Auditoria numérica com `simulador/` (`108.000+` combates & `3.000` campanhas) atingindo a meta Roguelite Desafiador (`#94`) e documentação SSOT sincronizada (`#120`).

### Etapa 4 — Expansões Futuras (Backlog Pós-v0.1)
- Adicionar novos mitos por categoria (Menor, Épico, Apocalíptico) e novas cartas temáticas.
- Novas origens jogáveis além de `A Sombra`.
- Empacotamento Desktop nativo opcional (Tauri/Electron) complementar à build Web (`itch.io`).

## 4. Relacionamento com Outros Sistemas
- Escopo geral: [Visão Geral do Projeto](project-overview.md).
- Testes em `tests/core/`: [Estratégia de Testes](testing-strategy.md).
- Organização dos arquivos: [Estrutura de Pastas](folder-structure.md).

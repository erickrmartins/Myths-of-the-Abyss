# Stack Tecnológica

## 1. Objetivo do Documento
Registrar as tecnologias aprovadas para a construção do jogo, decisões de estilização e estado no React, justificativas e estratégia de distribuição.

## 2. Descrição da Stack (Aprovado)

| Camada / Ferramenta | Papel na Arquitetura | Decisão |
|---|---|---|
| **Web (Navegador)** | Plataforma alvo inicial | **Aprovado** |
| **TypeScript** | Linguagem principal (lógica pura e UI) | **Aprovado** |
| **Vite** | Bundler e servidor de desenvolvimento (`base: './'`) | **Aprovado** |
| **React** | Interface declarativa (telas, mapa, cartas, HUD, camadas PNG) | **Aprovado** |
| **CSS Modules + Tokens CSS** | Estilização modular com variáveis da paleta oficial | **Decidido** |
| **`useReducer` + Context** | Ligação de estado no React sem dependências extras | **Decidido** |
| **Vitest** | Testes unitários do motor `core/` e integridade de `data/` | **Aprovado** |
| **localStorage** | Persistência local da *run* entre nós/fases | **Decidido** |

## 3. Responsabilidades por Tecnologia
- **TypeScript:** Garantir contratos explícitos entre os dados estáticos (`myths`, `divineElements`, `cards`, `enemies`, `relics`, `events`, `races`) e o motor de jogo em `src/core/`.
- **React + CSS Modules:** Renderizar telas declarativas, cartas e a composição em camadas (`A Sombra` + itens divinos separados) com isolamento de estilos.
- **Vite:** Compilar TypeScript e assets estáticos de `public/assets/` com configuração `base: './'` compatível com hospedagem em subdiretórios/iframe.
- **Vitest:** Executar testes determinísticos em Node sobre `src/core/` e `src/data/` sem renderizar UI.

## 4. Justificativas (Sem Phaser e Sem Backend)
- **Por que não usar Phaser no MVP:** Jogos de cartas por turnos com mapa em hexes e interface rica de texto são muito mais produtivos em React + CSS Modules, evitando sincronização de estado duplicado entre React e Canvas.
- **Por que não usar Backend no MVP:** Aplicação 100% *single-player* no cliente; sem necessidade funcional de servidor ou banco de dados remoto.

## 5. Distribuição
- **Web (itch.io):** O build estático do Vite (`dist/` com `base: './'`) sobe diretamente em arquivo `.zip` para o itch.io.
- **Desktop Futuro (Steam / PC):** Como `core/` é agnóstico de plataforma e a UI é Web padrão, o projeto pode ser empacotado futuramente via **Tauri** ou **Electron** com alto reaproveitamento de código.

## 6. Relacionamento com Outros Sistemas
- Organização física das pastas e `public/assets/`: [Estrutura de Pastas](folder-structure.md).
- Estratégia de salvamento local: [Persistência](persistence.md).

## 7. Estado Atual
- **Estado de Implementação:** **Não implementado** (`package.json`, `tsconfig.json` e `vite.config.ts` serão criados na Etapa 1).

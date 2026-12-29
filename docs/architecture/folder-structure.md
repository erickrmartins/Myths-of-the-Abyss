# Estrutura de Pastas

## 1. Objetivo do Documento
Documentar o estado real atual dos diretórios do projeto e especificar a estrutura planejada de código-fonte, assets estáticos e testes.

## 2. Estado Atual Real do Projeto
O projeto `v0.1` encontra-se implementado em camadas desacopladas (`src/core/`, `src/data/`, `src/ui/`), com ativos visuais/sonoros em `public/assets/` e suíte Vitest em `tests/core/`:

```text
jogo/
├── docs/
│   ├── README.md
│   ├── text-about-map-generation-and-locations.md
│   └── architecture/          # Documentação arquitetural e SSOTs
├── public/
│   ├── icons/                 # Ícones PWA (192x192, 512x512, maskable e apple-touch-icon)
│   └── assets/
│       ├── audio/             # 18 arquivos .mp3 (7 trilhas BGM de menu/mitos/chefes + 8 SFX + 3 sons de seleção de mito)
│       ├── backdrops/         # 6 cenários dos mitos jogáveis (JPG/PNG monocromáticos)
│       ├── cards/             # 64 retratos .jpg das cartas (4 iniciais + 60 míticas)
│       ├── characters/        # shadow.png (sprite estático de A Sombra)
│       ├── enemies/           # Sprites PNG estáticos dos 36 inimigos, elites e chefes
│       ├── events/            # Artes dos eventos narrativos
│       ├── items/             # 16 camadas SVG modulares dos Elementos Divinos sobre A Sombra
│       ├── relics/            # Ícones SVG das relíquias
│       └── ui/                # Arte de tela inicial (title_screen.jpg), prólogo (history-1.jpg) e HUD monocromática (limbo/: map_parchment.png, shop_rug.png, glyph_*.png)
├── src/
│   ├── core/                  # Motor puro de regras (zero dependência de React/DOM/localStorage)
│   │   ├── types/             # Contratos TypeScript (cards, combat, events, map, relics, run, stats)
│   │   ├── combat/            # combatEngine.ts, deckDraw.ts, hooks.ts, resolveCardValue.ts, statusEffects.ts
│   │   ├── map/               # mapEngine.ts (gerador procedural 3 raias 10 hexes + MAP_BYPASS)
│   │   ├── divine/            # divineEngine.ts (seleção de 1 de 4 Elementos Divinos + passivas)
│   │   ├── events/            # eventEngine.ts, preparationEngine.ts, shopEngine.ts, relicPool.ts
│   │   ├── persistence/       # migrations.ts (migração pura SAVE_SCHEMA_VERSION = 3 / HISTORY_SCHEMA_VERSION = 2)
│   │   ├── rng/               # seededRng.ts (Mulberry32 determinístico)
│   │   └── run/               # openingEchoes.ts, runReducer.ts, runCombatHandlers.ts, runNonCombatHandlers.ts, runRewardsAndSummary.ts
│   ├── data/                  # Catálogos declarativos (6 mitos, cartas, inimigos, eventos, mutações, oferendas, ecos, relíquias, raça, modificadores)
│   ├── ui/                    # Camada visual em React + CSS Modules
│   │   ├── audio/             # soundEngine.ts (BGM loop, volume, mudo em cache, MP3 + fallback Web Audio)
│   │   ├── components/        # CardArtwork, CardView, CodexModal, DeckCardGrid, DeckModal, DiegeticUi, EnemyStageView, EntityHealthBar, ErrorBoundary, EventArtwork, GameIcons, GlobalModals, HudBar, LimboAtmosphere, MapNodeView, MobileLandscapeGuard, ModalDialog, MythRouletteOverlay, ShadowLayeredSprite...
│   │   ├── context/           # GameContext.tsx (GameProvider, pausa para menu, histórico e Códice)
│   │   ├── hooks/             # safeStorage.ts, storageAdapter.ts, useMobileEnvironment.ts, usePwaLifecycle.ts
│   │   ├── screens/           # Start, Map, Combat, Reward, Shop, Preparation, DivineChoice, Event, EndRun
│   │   └── styles/            # tokens.css e global.css
│   ├── App.tsx                # Roteamento por RunPhase + AudioDirector
│   └── main.tsx               # Ponto de entrada Vite
├── simulador/                 # Simulador headless determinístico (engine, profiles, parity, experiments, generateReport, run.mjs)
├── tests/
│   └── core/                  # Suíte Vitest (audio, combat, dataIntegrity, divine, events, eventsAndShop, map, persistence, relics, rng, runFlow, uiIntegrity)
├── index.html
├── package.json
├── tsconfig.app.json          # Checagem estrita somente de src/ sem tipos Node
├── tsconfig.simulador.json    # Checagem de tipos do simulador Node
├── tsconfig.json
└── vite.config.ts
```

## 3. Responsabilidades por Diretório
- **`docs/`:** Fonte oficial de decisões de design e arquitetura.
- **`public/assets/`:** Assets visuais (`PNG`/`JPG`/`SVG`) e sonoros (`.mp3`) referenciáveis via `./assets/...` de forma compatível com `base: './'`.
- **`src/core/`:** Único local autorizado a executar regras de jogo e produzir novas versões de `RunState`.
- **`src/data/`:** Definições estáticas; sem lógica de execução de combate ou UI.
- **`src/ui/`:** Apresentação visual, áudio, composição em camadas da Sombra e persistência local segura.
- **`tests/core/`:** Verificação de regressão das regras críticas, integridade de `src/data/` e segurança de persistência/áudio.

## 4. Relacionamento com Outros Sistemas
- Regras de dependência: [Arquitetura de Sistemas](system-architecture.md).
- Padrão de testes em `tests/core/`: [Estratégia de Testes](testing-strategy.md).

# Estrutura de Pastas

## 1. Objetivo do Documento
Documentar o estado real atual dos diretórios do projeto e especificar a estrutura planejada de código-fonte, assets estáticos e testes.

## 2. Estado Atual Real do Projeto
Neste momento, o repositório contém **apenas a documentação arquitetural**:

```text
jogo/
└── docs/
    ├── README.md
    └── architecture/
        ├── README.md
        ├── art-and-ui-direction.md
        ├── bestiary.md
        ├── character-progression.md
        ├── combat-system.md
        ├── data-models.md
        ├── development-roadmap.md
        ├── events-and-rewards.md
        ├── folder-structure.md
        ├── game-systems.md
        ├── map-and-exploration.md
        ├── myths-system.md
        ├── persistence.md
        ├── project-overview.md
        ├── state-management.md
        ├── system-architecture.md
        ├── technology-stack.md
        └── testing-strategy.md
```

## 3. Estrutura Planejada (Etapa 1 em Diante)

```text
jogo/
├── docs/
│   ├── README.md
│   └── architecture/          # Documentação arquitetural modular (existente)
├── public/
│   └── assets/                # Sprites PNG transparentes (Sombra núcleo + 4 frames das sombras, itens modulares, inimigos, relíquias)
├── src/
│   ├── core/                  # Motor puro de regras (zero dependência de React/DOM/localStorage)
│   │   ├── types/             # Contratos TypeScript (ver data-models.md)
│   │   ├── combat/            # Turnos, energia, resolveCardValue, status e hooks
│   │   ├── map/               # Carregamento/geração dos 10 hexágonos por mito + bypass de Relíquia
│   │   ├── divine/            # Seleção de 1 entre 4 Elementos Divinos (+2/+1 stats e item modular)
│   │   ├── events/            # Resolução de eventos, Preparação (Hex 9), Lojas e pool único de Relíquias
│   │   ├── rng/               # Gerador pseudoaleatório determinístico com seed
│   │   └── run/               # Máquina de estados global da partida (RunState / RunAction)
│   ├── data/                  # Conteúdo declarativo separado da lógica
│   │   ├── myths.ts           # Catálogo de mitos (Menor, Épico, Apocalíptico) e hexágonos
│   │   ├── races.ts           # Origens iniciais (MVP: A Sombra)
│   │   ├── divineElements.ts  # 4 Elementos Divinos / itens por mito (Mitos Menores e Épicos)
│   │   ├── cards.ts           # Cartas iniciais, de combate e recompensas escaláveis
│   │   ├── enemies.ts         # Inimigos básicos, elites e chefes por mito
│   │   ├── relics.ts          # Pool global de habilidades únicas + templates visuais por mito
│   │   └── events.ts          # Encontros narrativos mitológicos
│   ├── ui/                    # Camada visual em React + CSS Modules
│   │   ├── components/        # Componentes reutilizáveis (CardView, ShadowLayeredSprite, MapNode, StatBar, RelicList)
│   │   ├── screens/           # Telas principais (Start, Map, Combat, Reward, Shop, Preparation, DivineChoice, Event, EndRun)
│   │   ├── hooks/             # Hooks (useReducer + Context) e adaptador de localStorage
│   │   └── styles/            # tokens.css (paleta LIMBO 92/8) e estilos globais
│   ├── App.tsx                # Roteamento de telas baseado em RunPhase
│   └── main.tsx               # Ponto de entrada Vite
├── tests/
│   └── core/                  # Testes unitários Vitest (decisão oficial: pasta separada tests/core/)
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 4. Responsabilidades por Diretório Planejado
- **`docs/`:** Fonte oficial de decisões de design e arquitetura.
- **`public/assets/`:** Assets visuais (`PNG` transparentes — estáticos e camadas cíclicas das sombras do protagonista) referenciáveis de forma compatível com `base: './'`.
- **`src/core/`:** Único local autorizado a executar regras de jogo e produzir novas versões de `RunState`.
- **`src/data/`:** Definições estáticas; sem lógica de execução de combate ou UI.
- **`src/ui/`:** Apresentação visual, composição em camadas da Sombra e persistência local.
- **`tests/core/`:** Verificação de regressão das regras críticas e integridade de `src/data/`.

## 5. Relacionamento com Outros Sistemas
- Regras de dependência: [Arquitetura de Sistemas](system-architecture.md).
- Padrão de testes em `tests/core/`: [Estratégia de Testes](testing-strategy.md).

# Modelos de Dados

> **SSOT (Fonte Única de Verdade):** Este documento define os contratos e interfaces TypeScript planejados para `src/core/types/`.
>
> **Estado Atual:** **Especificação planejada (não implementada).** Nenhum arquivo `.ts` existe ainda no repositório.

## 1. Objetivo do Documento
Especificar todos os contratos de dados em TypeScript para representar origem jogável, atributos, cartas escaláveis, combate, Elementos Divinos, Relíquias híbridas, mitos, lojas, mapa e estado da jornada.

## 2. Diagrama Conceitual de Entidades

```mermaid
erDiagram
    RUN_STATE ||--|| CHARACTER_STATE : possui
    RUN_STATE ||--o{ MAP_NODE : percorre
    CHARACTER_STATE ||--|| STATS : tem
    CHARACTER_STATE ||--o{ DIVINE_ELEMENT : incorpora_ate_2
    CHARACTER_STATE ||--o{ RELIC_INSTANCE : equipa_de_elites
    RELIC_INSTANCE }o--|| RELIC_EFFECT : usa_habilidade_unica
    MYTH_DEFINITION ||--o{ DIVINE_ELEMENT : define_4_se_menor_ou_epico
    CARD_DEFINITION ||--|{ CARD_EFFECT : executa
```

## 3. Contratos TypeScript Planejados

### Atributos e Origem (`Stats`, `RaceDefinition`)
```ts
export type StatKey = 'strength' | 'agility' | 'intellect' | 'constitution';

export interface Stats {
  strength: number;      // Forca (inicia em 1)
  agility: number;       // Agilidade (inicia em 1)
  intellect: number;     // Intelecto (inicia em 1)
  constitution: number;  // Constituicao (inicia em 1; maxHp = constitution * 10)
}

export interface RaceDefinition {
  id: string;            // MVP: 'shadow'
  name: string;          // 'A Sombra'
  initialStats: Stats;   // { strength: 1, agility: 1, intellect: 1, constitution: 1 }
  initialGold: number;   // 0
  starterDeckIds: string[];
  baseSpritePath: string; // Ex: './assets/characters/shadow.png' (relativo para base: './')
}
```

### Cartas e Efeitos Escaláveis (`CardDefinition`, `CardEffect`)
```ts
export type StatusId = 'POISON' | 'BURN' | 'STRENGTH' | 'WEAK';

export type EffectType = 'DAMAGE' | 'BLOCK' | 'HEAL' | 'APPLY_STATUS' | 'DRAW' | 'GAIN_ENERGY';

export interface CardEffect {
  type: EffectType;
  baseValue: number;
  scaleStat?: StatKey;     // Valor = Math.ceil(baseValue + stats[scaleStat] * (scaleRatio ?? 1))
  scaleRatio?: number;
  hits?: number;           // Para ataques multiplos (padrao: 1)
  statusId?: StatusId;
  target?: 'SELF' | 'SINGLE_ENEMY' | 'ALL_ENEMIES';
}

export interface CardDefinition {
  id: string;
  name: string;
  cost: number;
  category: 'ATTACK' | 'SKILL' | 'POWER';
  rarity: 'STARTER' | 'COMMON' | 'RARE';
  mythId?: string;         // Opcional: cartas tematicas ligadas a um mito especifico
  tags: string[];          // Ex: ['starter'], ['consumable']
  effects: CardEffect[];
}
```

### Elementos Divinos e Relíquias Híbridas
```ts
export interface DivineElementDefinition {
  id: string;
  name: string;
  mythId: string;                 // Apenas mitos 'MINOR' e 'EPIC'
  deityName: string;
  primaryStat: StatKey;           // +2 no atributo principal, +1 nos demais 3
  itemSpriteLayerPath: string;    // PNG 384x384 transparente (sobreposto em camada)
  layerOrder: 'BACK' | 'FRONT';   // Ordem de composicao em relacao ao sprite base da Sombra
  iconPath: string;               // Icone para DivineChoiceScreen e HUD
}

export interface RelicVisualTemplate {
  id: string;                     // Ex: 'ariadne_thread', 'loki_shoes'
  name: string;
  mythId: string;
  iconPath: string;
}

export interface RelicEffectDefinition {
  id: string;                     // Pool global unico na run (sem repeticoes)
  description: string;
  hookType: 'COMBAT_HOOK' | 'MAP_BYPASS';
  maxUses?: number;               // Ex: 3 usos para ignorar rotas no mapa
}

export interface RelicInstance {
  instanceId: string;
  visualId: string;               // Nome e icone do mito
  name: string;
  iconPath: string;
  effectId: string;               // Habilidade unica sorteada do pool global
  usesRemaining?: number;
}
```

### Personagem (`CharacterState`)
```ts
export interface CharacterState {
  raceId: string;                 // MVP: 'shadow'
  hp: number;                     // Inicia em 10 (constitution * 10)
  maxHp: number;                  // Sempre recalculado como stats.constitution * 10
  gold: number;                   // Inicia em 0
  stats: Stats;
  deck: string[];                 // IDs de CardDefinition
  divineElementIds: string[];     // Ate 2 Elementos Divinos (Mito 1 e Mito 2)
  relics: RelicInstance[];        // Reliquias obtidas em Elites (habilidades unicas)
  mutationIds: string[];          // Reservado para futuras mutacoes
}
```

### Inimigos e Combate (`EnemyDefinition`, `CombatState`)
```ts
export interface EnemyIntent {
  type: 'ATTACK' | 'BLOCK' | 'APPLY_STATUS' | 'BUFF';
  value: number;
  hits?: number;                  // Ex: 3 acertos de Cila ou Ave de Bronze
  statusId?: StatusId;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  mythId: string;
  tier: 'BASIC' | 'ELITE' | 'BOSS';
  maxHp: number;
  agility: number;                // Comparada com player.agility a cada turno
  spritePath: string;             // 384x384 (BASIC/ELITE) ou 512x512 (BOSS)
  intents: EnemyIntent[];         // Padrao ciclico ou ponderado
}

export interface CombatCardInstance {
  instanceId: string;             // ID unico na luta para distinguir cartas repetidas na mao
  cardId: string;
}

export interface CombatEnemyState {
  instanceId: string;
  enemyId: string;
  hp: number;
  maxHp: number;
  agility: number;
  block: number;
  statuses: Partial<Record<StatusId, number>>;
  currentIntent: EnemyIntent;
  intentIndex: number;
}

export interface CombatState {
  turn: number;
  activeTurnOrder: 'PLAYER_FIRST' | 'ENEMY_FIRST';
  energy: number;
  maxEnergy: number;
  playerBlock: number;
  playerStatuses: Partial<Record<StatusId, number>>;
  drawPile: CombatCardInstance[];
  hand: CombatCardInstance[];
  discardPile: CombatCardInstance[];
  enemies: CombatEnemyState[];
}
```

### Mitos, Mapa, Lojas e Estado da Partida (`MythDefinition`, `MapNode`, `RunState`, `RunAction`)
```ts
export type MythCategory = 'MINOR' | 'EPIC' | 'APOCALYPTIC';

export interface FixedMythHex {
  layer: number;                  // 1 a 10
  type: NodeType;
  encounterId?: string;           // Inimigo/Elite/Boss/Evento especifico da lista do mito
}

export interface MythDefinition {
  id: string;
  name: string;
  category: MythCategory;
  hexSequence: FixedMythHex[];    // Lista exata dos 10 hexagonos para v0.1
  relicVisualPool: RelicVisualTemplate[];
  divineElementIds?: [string, string, string, string]; // Apenas MINOR e EPIC
}

export type NodeType = 'COMBAT' | 'ELITE' | 'EVENT' | 'SHOP' | 'PREPARATION' | 'BOSS';

export interface MapNode {
  id: string;
  layer: number;                  // 1 a 10 dentro do mito atual
  column: number;                 // 0 no modo linear v0.1; pronto para ramificacao futura
  type: NodeType;
  encounterId?: string;
  nextNodeIds: string[];          // Suporta ramificacao futura e atalho de Reliquia
  visited: boolean;
}

export type RunPhase =
  | 'START'
  | 'MAP'
  | 'COMBAT'
  | 'REWARD'
  | 'SHOP'
  | 'PREPARATION'
  | 'DIVINE_CHOICE'
  | 'EVENT'
  | 'VICTORY'
  | 'DEFEAT';

export interface PendingReward {
  gold: number;
  cardChoices: string[];          // 3 opcoes de carta
  relicOffer?: RelicInstance;     // Presente ao derrotar Elite
}

export interface ShopState {
  cardOffers: Array<{ cardId: string; price: number; sold: boolean }>;
  relicOffers: Array<{ relic: RelicInstance; price: number; sold: boolean }>;
  removeCardPrice: number;
  cardRemoved: boolean;
}

export interface PreparationState {
  gachaFeedback?: {
    resolved: true;
    wonCardId?: string;           // undefined representa a chance de 10% de nada
  };
}

export interface RunSummary {
  mythsCompleted: number;
  enemiesDefeated: number;
  causeOfDeath?: string;
}

export interface RunState {
  version: number;
  seed: string;
  rngState: number;
  phase: RunPhase;
  selectedMythIds: [string, string, string]; // 1 Menor, 1 Epico, 1 Apocaliptico
  currentMythIndex: 0 | 1 | 2;
  usedRelicEffectIds: string[];   // Garante que nenhuma habilidade de Reliquia se repita na run
  currentNodeId: string | null;
  character: CharacterState;
  map: MapNode[];
  combat?: CombatState;           // Presente apenas durante fase COMBAT (transitorio no save entre nos)
  pendingReward?: PendingReward;
  shopState?: ShopState;
  preparationState?: PreparationState;
  activeEventId?: string;
  summary: RunSummary;
}

export type RunAction =
  | { type: 'START_NEW_RUN'; seed?: string }
  | { type: 'LOAD_SAVED_RUN'; savedState: RunState }
  | { type: 'SELECT_NODE'; nodeId: string; useBypassRelic?: boolean }
  | { type: 'PLAY_CARD'; instanceId: string; targetEnemyId?: string }
  | { type: 'END_TURN' }
  | { type: 'CLAIM_REWARD_CARD'; cardId?: string } // undefined = pular carta
  | { type: 'CHOOSE_PREPARATION_HEAL' }
  | { type: 'CHOOSE_PREPARATION_GACHA'; discardCardIndex: number } // Requer deck.length > 0
  | { type: 'DISMISS_PREPARATION_FEEDBACK' }
  | { type: 'SHOP_BUY_CARD'; offerIndex: number }
  | { type: 'SHOP_BUY_RELIC'; offerIndex: number }
  | { type: 'SHOP_REMOVE_CARD'; deckIndex: number }
  | { type: 'LEAVE_SHOP' }
  | { type: 'RESOLVE_EVENT'; choiceIndex: number }
  | { type: 'CHOOSE_DIVINE_ELEMENT'; divineElementId: string }
  | { type: 'EXIT_END_RUN' };
```

### Eventos e Modificadores (`EventDefinition`, `ModifierDefinition`)
```ts
export interface EventChoiceOutcome {
  hpDelta?: number;               // Valor negativo ou positivo (limitado a maxHp)
  goldDelta?: number;
  addCardId?: string;
  applyStatusToNextCombat?: { statusId: StatusId; amount: number };
}

export interface EventChoice {
  label: string;
  description: string;
  requiresGold?: number;
  requiresMinHp?: number;
  outcome: EventChoiceOutcome;
}

export interface EventDefinition {
  id: string;
  mythId: string;
  title: string;
  narrative: string;
  choices: EventChoice[];
}

export interface ModifierDefinition {
  id: string;
  onCombatStart?: { block?: number; energy?: number; draw?: number };
  onTurnStart?: { block?: number; energy?: number; draw?: number };
  onAttackDamageBonus?: number;
  onHealBonus?: number;
  onCombatVictoryHeal?: number;
  shopDiscountPercent?: number;
  statusDamageReduction?: number;
  mapBypassUses?: number;
}
```

## 4. Responsabilidades e Regras
- **Zero `any`:** Todos os contratos permanecem estritamente tipados.
- **Serialização Segura:** Todos os objetos em `RunState` são JSON-serializáveis para persistência direta em `localStorage`.

## 5. Relacionamento com Outros Sistemas
- Regras de combate e status: [Sistema de Combate](combat-system.md).
- Regras de HP (`Constitution * 10`) e Elementos Divinos: [Progressão de Personagem](character-progression.md).
- Máquina de estados e despacho de `RunAction`: [Gerenciamento de Estado](state-management.md).
- Persistência e versionamento: [Persistência](persistence.md).

## 6. Estado Atual
- Contratos completos definidos para implementação em `src/core/types/` nas Etapas 1 e 2.

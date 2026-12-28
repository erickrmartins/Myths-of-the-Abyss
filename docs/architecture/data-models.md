# Modelos de Dados

> **SSOT (Fonte Única de Verdade):** Este documento reflete os contratos TypeScript reais implementados em `src/core/types/` (`stats.ts`, `cards.ts`, `relics.ts`, `combat.ts`, `map.ts`, `events.ts`, `run.ts`).
>
> **Estado Atual:** **Implementado (`v0.1`) e verificado com TypeScript `strict: true`.**

## 1. Objetivo do Documento
Especificar todos os contratos de dados em TypeScript para representar origem jogável, atributos, cartas escaláveis, combate, Elementos Divinos, Relíquias híbridas, mitos, lojas, mapa e estado da jornada.

## 2. Diagrama Conceitual de Entidades

```mermaid
erDiagram
    RUN_STATE ||--|| CHARACTER_STATE : possui
    RUN_STATE ||--o{ MAP_NODE : percorre
    CHARACTER_STATE ||--|| STATS : tem
    CHARACTER_STATE ||--o{ DIVINE_ELEMENT : incorpora_ate_2
    CHARACTER_STATE ||--o{ RELIC_INSTANCE : equipa
    RELIC_INSTANCE }o--|| RELIC_EFFECT : referencia
    MYTH_DEFINITION ||--o{ DIVINE_ELEMENT : define_4_se_menor_ou_epico
    CARD_DEFINITION ||--|{ CARD_EFFECT : executa
```

## 3. Contratos TypeScript Implementados (`src/core/types/`)

### Atributos, Origem e Modificadores (`src/core/types/stats.ts`)
```ts
export type StatKey = 'strength' | 'agility' | 'intellect' | 'constitution';

export interface Stats {
  strength: number;
  agility: number;
  intellect: number;
  constitution: number;
}

export interface RaceDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  initialStats: Stats;
  initialGold: number;
  starterDeckIds: string[];
  baseSpritePath: string;
  shadowWispFrames?: string[];
}

export interface ModifierDefinition {
  id: string;
  name: string;
  description: string;
  statModifiers?: Partial<Stats>;
  maxHpDelta?: number;
}
```

### Cartas e Efeitos Escaláveis (`src/core/types/cards.ts`)
```ts
export type StatusId = 'POISON' | 'BURN' | 'STRENGTH' | 'WEAK';

export type EffectType =
  | 'DAMAGE'
  | 'BLOCK'
  | 'HEAL'
  | 'APPLY_STATUS'
  | 'DRAW'
  | 'GAIN_ENERGY';

export type CardTarget = 'ENEMY' | 'ALL_ENEMIES' | 'SELF';

export interface CardEffect {
  type: EffectType;
  baseValue: number;
  scaleStat?: StatKey;
  scaleRatio?: number;
  statusId?: StatusId;
  target?: CardTarget;
  hits?: number;
}

export type CardKind = 'ATTACK' | 'SKILL' | 'POWER';

export interface CardDefinition {
  id: string;
  name: string;
  cost: number;
  type: CardKind;
  description: string;
  mythPoolId?: string;
  artworkPath?: string;
  price?: number;
  exhaust?: boolean;
  effects: CardEffect[];
  powerHooks?: PassiveHookDescriptor[];
  upgrade?: CardUpgradeDefinition;
}
```

### Elementos Divinos e Relíquias Híbridas (`src/core/types/relics.ts`)
```ts
export interface DivineElementDefinition {
  id: string;
  mythId: string;
  deityName: string;
  elementName: string;
  description: string;
  primaryStat: StatKey;
  layerOrder: 'BACK' | 'FRONT';
  itemSpriteLayerPath: string;
  iconPath: string;
}

export interface RelicVisualTemplate {
  id: string;
  mythId: string;
  name: string;
  loreText: string;
  iconPath: string;
}

export type RelicHookType = 'COMBAT_HOOK' | 'MAP_BYPASS';

export type RelicTrigger =
  | 'ON_COMBAT_START'
  | 'ON_TURN_START'
  | 'ON_TURN_END'
  | 'ON_ATTACK_PLAYED'
  | 'ON_SKILL_PLAYED'
  | 'ON_DAMAGE_TAKEN'
  | 'ON_ENEMY_KILLED'
  | 'ON_HEAL';

export type RelicEffectKind =
  | 'GAIN_BLOCK'
  | 'HEAL'
  | 'GAIN_ENERGY'
  | 'LOW_HP_ENERGY'
  | 'DRAW_CARDS'
  | 'RETAIN_BLOCK'
  | 'APPLY_SELF_STATUS'
  | 'APPLY_ALL_ENEMIES_STATUS'
  | 'RETALIATE_STATUS'
  | 'DAMAGE_ALL_ENEMIES'
  | 'BYPASS_MAP';

export interface RelicEffectDefinition {
  id: string;
  name: string;
  description: string;
  hookType: RelicHookType;
  trigger?: RelicTrigger;
  effectKind: RelicEffectKind;
  value?: number;
  statusId?: StatusId;
  secondaryStatusId?: StatusId;
  secondaryValue?: number;
  maxUses?: number;
}

export interface RelicInstance {
  id: string;
  effectId: string;
  visualId: string;
  name: string;
  description: string;
  loreText: string;
  iconPath: string;
  hookType: RelicHookType;
  remainingUses?: number;
}
```

### Personagem, Inimigos e Combate (`src/core/types/combat.ts`)
```ts
export interface CharacterState {
  raceId: string;
  hp: number;
  maxHp: number;
  gold: number;
  stats: Stats;
  deck: CardDefinition[];
  divineElementIds: string[];
  relics: RelicInstance[];
  mutationIds: string[];
}

export type EnemyCategory = 'BASIC' | 'ELITE' | 'BOSS';

export type EnemyIntentType = 'ATTACK' | 'DEFEND' | 'BUFF' | 'DEBUFF';

export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  hits?: number;
  statusId?: StatusId;
  blockValue?: number;
  description?: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  mythId: string;
  category: EnemyCategory;
  maxHp: number;
  agility: number;
  spritePath: string;
  loreText: string;
  intents: EnemyIntent[];
}

export interface CombatCardInstance {
  instanceId: string;
  definition: CardDefinition;
}

export interface CombatEnemyState {
  instanceId: string;
  definitionId: string;
  name: string;
  category: EnemyCategory;
  hp: number;
  maxHp: number;
  agility: number;
  block: number;
  spritePath: string;
  statuses: Record<StatusId, number>;
  intents: EnemyIntent[];
  currentIntentIndex: number;
}

export type TurnOrder = 'PLAYER_FIRST' | 'ENEMY_FIRST';

export type CombatOutcome = 'ONGOING' | 'VICTORY' | 'DEFEAT';

export interface OpeningAmbushInfo {
  attackers: string[];
  totalHpLost: number;
  playerAgility: number;
  highestEnemyAgility: number;
}

export interface CombatState {
  turn: number;
  activeTurnOrder: TurnOrder;
  energy: number;
  maxEnergy: number;
  playerBlock: number;
  retainedBlock?: number;
  playerStatuses: Record<StatusId, number>;
  drawPile: CombatCardInstance[];
  hand: CombatCardInstance[];
  discardPile: CombatCardInstance[];
  exhaustPile: CombatCardInstance[];
  activePowers?: CombatCardInstance[];
  enemies: CombatEnemyState[];
  isBossCombat: boolean;
  isEliteCombat: boolean;
  outcome: CombatOutcome;
  defeatedByEnemyInstanceId?: string;
  openingAmbush?: OpeningAmbushInfo;
  ambushActedEnemyIds?: string[];
  log: string[];
}
```

### Mitos e Mapa (`src/core/types/map.ts`)
```ts
export type MythCategory = 'MINOR' | 'EPIC' | 'APOCALYPTIC';

export type NodeType =
  | 'COMBAT'
  | 'ELITE'
  | 'EVENT'
  | 'SHOP'
  | 'PREPARATION'
  | 'BOSS';

export interface FixedMythHex {
  id?: string;
  hexNumber: number;
  lane?: number;
  type: NodeType;
  label: string;
  nextIds?: string[];
  enemyIds?: string[];
  eventId?: string;
  narrativeText?: string;
}

export interface MythDefinition {
  id: string;
  name: string;
  category: MythCategory;
  culture: string;
  description: string;
  paletteAccent: string;
  backdropPath: string;
  hexes: FixedMythHex[];
  basicEnemyIds: string[];
  eliteEnemyIds: string[];
  bossEnemyId: string;
  eventIds: string[];
  divineElementIds: string[];
  relicVisualIds: string[];
  cardPoolIds: string[];
}

export interface MapNode {
  id: string;
  mythId: string;
  hexNumber: number;
  lane?: number;
  type: NodeType;
  label: string;
  completed: boolean;
  unlocked: boolean;
  nextNodeIds: string[];
  enemyIds?: string[];
  eventId?: string;
  narrativeText?: string;
  bypassed?: boolean;
}
```

### Recompensas, Lojas, Preparação e Eventos (`src/core/types/events.ts`)
```ts
export interface PendingReward {
  gold: number;
  goldClaimed: boolean;
  cardChoices: CardDefinition[];
  cardClaimed: boolean;
  relicChoice?: RelicInstance;
  relicClaimed: boolean;
  isElite: boolean;
  isBoss: boolean;
  grantsDivineChoice: boolean;
}

export interface ShopOfferCard {
  offerId: string;
  card: CardDefinition;
  price: number;
  sold: boolean;
}

export interface ShopOfferRelic {
  offerId: string;
  relic: RelicInstance;
  price: number;
  sold: boolean;
}

export interface ShopState {
  cardOffers: ShopOfferCard[];
  relicOffers: ShopOfferRelic[];
  cardRemovalPrice: number;
  cardRemoved: boolean;
  rerollPrice?: number;
  rerolled?: boolean;
}

export interface GachaFeedback {
  resolved: true;
  wonCard?: CardDefinition;
  discardedCardName: string;
}

export interface PreparationState {
  healUsed: boolean;
  gachaUsed: boolean;
  gachaFeedback?: GachaFeedback;
}

export interface EventChoiceOutcome {
  id: string;
  description: string;
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  addCardId?: string;
  removeCard?: boolean;
  statModifiers?: Partial<Stats>;
  addRelic?: boolean;
  triggerCombatEnemyIds?: string[];
  applyModifierId?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  requiresGold?: number;
  requiresDeckCard?: boolean;
  outcome: EventChoiceOutcome;
}

export interface EventDefinition {
  id: string;
  mythId: string;
  title: string;
  narrative: string;
  artworkPath?: string;
  choices: EventChoice[];
}

export interface EventState {
  event: EventDefinition;
  selectedChoiceId?: string;
  outcomeText?: string;
  pendingCombatEnemyIds?: string[];
}
```

### Estado da Partida e Ações (`src/core/types/run.ts`)
```ts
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

export type ChallengePactId = 'PACT_ESCORT' | 'PACT_HASTE';

export interface RunDefeatContext {
  mythId?: string;
  enemyId?: string;
  enemyName?: string;
  eventId?: string;
  eventTitle?: string;
  source?: 'BOSS' | 'ENEMY' | 'EVENT';
}

export interface RunSummary {
  seed: number;
  mythsCleared: number;
  totalMyths: number;
  finalHp: number;
  maxHp: number;
  goldEarned: number;
  battlesWon: number;
  eliteWins: number;
  bossWins: number;
  divineElementsChosen: string[];
  deckSize: number;
  victory: boolean;
  mythOrder?: string[];
  clearedMythIds?: string[];
  challengePactIds?: ChallengePactId[];
  defeatContext?: RunDefeatContext;
}

export interface OpeningEchoDefinition {
  id: string;
  name: string;
  description: string;
  goldDelta?: number;
  hpDelta?: number;
  maxHpDelta?: number;
  statModifiers?: Partial<Stats>;
  removeCardIds?: string[];
  addCardIds?: string[];
  addRandomMythPoolCards?: number;
  grantRandomRelic?: boolean;
}

export interface RunState {
  seed: number;
  rng: RngState;
  phase: RunPhase;
  character: CharacterState;
  mythOrder: string[];
  currentMythIndex: number;
  currentMapNodes: MapNode[];
  currentNodeId: string | null;
  battlesInCurrentMyth: number;
  totalBattlesWon: number;
  eliteWins: number;
  bossWins: number;
  goldEarned: number;
  usedRelicEffectIds: string[];
  activeCombat: CombatState | null;
  pendingReward: PendingReward | null;
  shopState: ShopState | null;
  preparationState: PreparationState | null;
  eventState: EventState | null;
  divineChoices: DivineElementDefinition[];
  modifierIds: string[];
  nextCardUid?: number;
  preparedOfferingId?: string;
  challengePactIds?: ChallengePactId[];
  allowMutationEvents?: boolean;
  runSummary: RunSummary | null;
}

export interface GameCatalogs {
  races: Record<string, RaceDefinition>;
  cards: Record<string, CardDefinition>;
  tempCards?: Record<string, CardDefinition>;
  enemies: Record<string, EnemyDefinition>;
  myths: Record<string, MythDefinition>;
  divineElements: Record<string, DivineElementDefinition>;
  relicEffects: Record<string, RelicEffectDefinition>;
  relicVisuals: Record<string, RelicVisualTemplate>;
  events: Record<string, EventDefinition>;
  challengePacts?: Record<ChallengePactId, ChallengePactDefinition>;
  preparedOfferings?: Record<string, PreparedOfferingDefinition>;
  mutations?: Record<string, AbyssalMutationDefinition>;
  modifiers?: Record<string, ModifierDefinition>;
  openingEchoes?: Record<string, OpeningEchoDefinition>;
}

export type RunAction =
  | {
      type: 'START_RUN';
      raceId?: string;
      seed?: number;
      openingBonus?: 'NONE' | 'GOLD' | 'AGILITY';
      openingEchoId?: string;
      challengePactIds?: ChallengePactId[];
      mutationIds?: string[];
      enableMutationEvents?: boolean;
    }
  | { type: 'LOAD_SAVED_RUN'; savedState: RunState }
  | { type: 'SELECT_MAP_NODE'; nodeId: string; useBypass?: boolean }
  | { type: 'PLAY_CARD'; cardInstanceId: string; targetEnemyInstanceId?: string }
  | { type: 'USE_ANCESTRAL_KEY'; mode: 'SEAL' | 'RIFT' }
  | { type: 'END_PLAYER_TURN'; expectedTurn?: number }
  | { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }
  | { type: 'CLAIM_REWARD_GOLD' }
  | { type: 'CLAIM_REWARD_CARD'; cardId: string }
  | { type: 'CLAIM_REWARD_RELIC' }
  | { type: 'FINISH_REWARD' }
  | { type: 'BUY_SHOP_CARD'; offerId: string }
  | { type: 'BUY_SHOP_RELIC'; offerId: string }
  | { type: 'BUY_SHOP_OFFERING'; offerId: string }
  | { type: 'REMOVE_SHOP_CARD'; deckIndex?: number; cardUid?: string }
  | { type: 'UPGRADE_SHOP_CARD'; deckIndex?: number; cardUid?: string }
  | { type: 'REROLL_SHOP' }
  | { type: 'LEAVE_SHOP' }
  | { type: 'CHOOSE_PREPARATION_HEAL' }
  | { type: 'CHOOSE_PREPARATION_GACHA'; discardDeckIndex?: number; discardCardUid?: string }
  | { type: 'CHOOSE_PREPARATION_UPGRADE'; deckIndex?: number; cardUid?: string }
  | { type: 'DISMISS_PREPARATION_FEEDBACK' }
  | { type: 'CHOOSE_EVENT_OPTION'; choiceId: string; discardDeckIndex?: number; discardCardUid?: string }
  | { type: 'ACKNOWLEDGE_EVENT_OUTCOME' }
  | { type: 'CHOOSE_DIVINE_ELEMENT'; elementId: string }
  | { type: 'EXIT_END_RUN' };
```

## 4. Responsabilidades e Regras
- **Zero `any`:** Todos os contratos permanecem estritamente tipados em `tsconfig.json` e `tsconfig.app.json`.
- **Serialização Segura:** Todos os objetos em `RunState` são JSON-serializáveis para persistência direta em `localStorage`.

## 5. Relacionamento com Outros Sistemas
- Regras de combate e status: [Sistema de Combate](combat-system.md).
- Regras de HP (`Constitution * 10`) e Elementos Divinos: [Progressão de Personagem](character-progression.md).
- Máquina de estados e despacho de `RunAction`: [Gerenciamento de Estado](state-management.md).
- Persistência e crônica local: [Persistência](persistence.md).

## 6. Estado Atual
- Contratos implementados em `src/core/types/` e validados sob TypeScript strict (`tsconfig.app.json` + `tsconfig.json`).

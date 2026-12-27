import { endPlayerTurn, initCombat, playCard } from '../combat/combatEngine';
import { applyDivineElementChoice } from '../divine/divineEngine';
import { resolveEventChoice } from '../events/eventEngine';
import {
  applyPreparationGacha,
  applyPreparationHeal,
} from '../events/preparationEngine';
import { rollUniqueRelic } from '../events/relicPool';
import {
  buyShopCard,
  buyShopRelic,
  createShopState,
  removeShopCard,
  rerollShopCards,
} from '../events/shopEngine';
import {
  buildMythMapWithRng,
  canSelectMapNode,
  completeMapNode,
  consumeMapBypassUse,
} from '../map/mapEngine';
import type { RngState } from '../rng/seededRng';
import { createRng, nextInt, pickOne, shuffle } from '../rng/seededRng';
import type {
  CardDefinition,
  ChallengePactId,
  CharacterState,
  EnemyDefinition,
  GameCatalogs,
  MapNode,
  MythCategory,
  MythDefinition,
  PendingReward,
  RunAction,
  RunState,
  RunSummary,
} from '../types';

const MYTH_CATEGORY_ORDER: readonly MythCategory[] = [
  'MINOR',
  'EPIC',
  'APOCALYPTIC',
];

const BASIC_GOLD_MIN = 15;
const BASIC_GOLD_MAX = 25;
const ELITE_GOLD_MIN = 25;
const ELITE_GOLD_MAX = 35;
const BOSS_GOLD_REWARD = 35;
const MULTI_ENEMY_GOLD_BONUS = 6;
const MYTH_GOLD_BONUS: Record<MythCategory, number> = {
  MINOR: 0,
  EPIC: 8,
  APOCALYPTIC: 14,
};
const REWARD_CARD_CHOICES_COUNT = 3;

/**
 * Creates the idle initial RunState on the START screen.
 */
export function createInitialRunState(
  catalogs: GameCatalogs,
  raceId = 'shadow',
  seed = 1
): RunState {
  const race = catalogs.races[raceId] ?? Object.values(catalogs.races)[0];
  const initialStats = { ...race.initialStats };
  const maxHp = initialStats.constitution * 10;
  const starterDeck = race.starterDeckIds
    .map((id) => catalogs.cards[id])
    .filter((c): c is CardDefinition => Boolean(c));

  return {
    seed,
    rng: createRng(seed),
    phase: 'START',
    character: {
      raceId: race.id,
      hp: maxHp,
      maxHp,
      gold: race.initialGold,
      stats: initialStats,
      deck: starterDeck,
      divineElementIds: [],
      relics: [],
      mutationIds: [],
    },
    mythOrder: [],
    currentMythIndex: 0,
    currentMapNodes: [],
    currentNodeId: null,
    battlesInCurrentMyth: 0,
    totalBattlesWon: 0,
    eliteWins: 0,
    bossWins: 0,
    goldEarned: 0,
    usedRelicEffectIds: [],
    activeCombat: null,
    pendingReward: null,
    shopState: null,
    preparationState: null,
    eventState: null,
    divineChoices: [],
    modifierIds: [],
    challengePactIds: [],
    runSummary: null,
  };
}

function selectMythOrder(
  catalogs: GameCatalogs,
  rng: RngState
): { mythOrder: string[]; nextRng: RngState } {
  const allMyths = Object.values(catalogs.myths);
  let nextRng = rng;
  const order: string[] = [];

  for (const category of MYTH_CATEGORY_ORDER) {
    const candidates = allMyths.filter((m) => m.category === category);
    if (candidates.length === 0) {
      continue;
    }
    const pick = pickOne(candidates, nextRng);
    nextRng = pick.nextRng;
    order.push(pick.item.id);
  }

  return { mythOrder: order, nextRng };
}

function buildRunSummary(state: RunState, victory: boolean): RunSummary {
  const mythsCleared = victory
    ? state.mythOrder.length
    : state.bossWins;
  const clearedMythIds = victory
    ? [...state.mythOrder]
    : state.mythOrder.slice(0, Math.min(state.bossWins, state.mythOrder.length));

  let defeatContext: RunSummary['defeatContext'];
  if (!victory) {
    const mythId = state.mythOrder[state.currentMythIndex];
    const currentNode = state.currentMapNodes.find((n) => n.id === state.currentNodeId);
    const combat = state.activeCombat;
    if (!combat && (state.eventState || currentNode?.type === 'EVENT')) {
      defeatContext = {
        mythId,
        eventTitle: state.eventState?.event.title ?? currentNode?.label,
      };
    } else if (combat && combat.enemies.length > 0) {
      const killer =
        (combat.defeatedByEnemyInstanceId
          ? combat.enemies.find((e) => e.instanceId === combat.defeatedByEnemyInstanceId)
          : undefined) ??
        combat.enemies.find((e) => e.hp > 0) ??
        combat.enemies[0];
      defeatContext = {
        mythId,
        enemyId: killer.definitionId,
        enemyName: killer.name,
      };
    } else if (mythId || currentNode?.enemyIds?.[0]) {
      defeatContext = {
        mythId,
        enemyId: currentNode?.enemyIds?.[0],
      };
    }
  }

  return {
    seed: state.seed,
    mythsCleared,
    totalMyths: state.mythOrder.length,
    finalHp: Math.max(0, state.character.hp),
    maxHp: state.character.maxHp,
    goldEarned: state.goldEarned,
    battlesWon: state.totalBattlesWon,
    eliteWins: state.eliteWins,
    bossWins: state.bossWins,
    divineElementsChosen: [...state.character.divineElementIds],
    deckSize: state.character.deck.length,
    victory,
    mythOrder: [...state.mythOrder],
    clearedMythIds,
    challengePactIds: state.challengePactIds ? [...state.challengePactIds] : [],
    defeatContext,
  };
}

function resolveEnemiesForNode(
  node: MapNode,
  myth: MythDefinition,
  catalogs: GameCatalogs,
  rng: RngState
): { enemyDefs: EnemyDefinition[]; nextRng: RngState } {
  let nextRng = rng;

  if (node.enemyIds && node.enemyIds.length > 0) {
    const mapped = node.enemyIds
      .map((id) => catalogs.enemies[id])
      .filter((e): e is EnemyDefinition => Boolean(e));
    if (mapped.length > 0) {
      return { enemyDefs: mapped, nextRng };
    }
  }

  if (node.type === 'BOSS') {
    const boss = catalogs.enemies[myth.bossEnemyId];
    return { enemyDefs: boss ? [boss] : [], nextRng };
  }

  if (node.type === 'ELITE') {
    const pool = myth.eliteEnemyIds
      .map((id) => catalogs.enemies[id])
      .filter((e): e is EnemyDefinition => Boolean(e));
    if (pool.length === 0) {
      return { enemyDefs: [], nextRng };
    }
    const picked = pickOne(pool, nextRng);
    return { enemyDefs: [picked.item], nextRng: picked.nextRng };
  }

  const basicPool = myth.basicEnemyIds
    .map((id) => catalogs.enemies[id])
    .filter((e): e is EnemyDefinition => Boolean(e));
  if (basicPool.length === 0) {
    return { enemyDefs: [], nextRng };
  }
  const picked = pickOne(basicPool, nextRng);
  return { enemyDefs: [picked.item], nextRng: picked.nextRng };
}

function buildCombatReward(
  myth: MythDefinition,
  character: CharacterState,
  usedRelicEffectIds: readonly string[],
  isElite: boolean,
  isBoss: boolean,
  enemyCount: number,
  catalogs: GameCatalogs,
  rng: RngState
): { reward: PendingReward; nextRng: RngState } {
  let nextRng = rng;

  let gold = BOSS_GOLD_REWARD;
  if (!isBoss) {
    const goldRoll = isElite
      ? nextInt(nextRng, ELITE_GOLD_MIN, ELITE_GOLD_MAX)
      : nextInt(nextRng, BASIC_GOLD_MIN, BASIC_GOLD_MAX);
    gold = goldRoll.value;
    nextRng = goldRoll.nextRng;
  }
  gold += MYTH_GOLD_BONUS[myth.category] ?? 0;
  if (!isBoss && enemyCount > 1) {
    gold += MULTI_ENEMY_GOLD_BONUS;
  }

  const mythCards = myth.cardPoolIds
    .map((id) => catalogs.cards[id])
    .filter((c): c is CardDefinition => Boolean(c));
  const shuffledCards = shuffle(mythCards, nextRng);
  nextRng = shuffledCards.nextRng;
  const cardChoices = shuffledCards.items.slice(0, REWARD_CARD_CHOICES_COUNT);

  let relicChoice = undefined;
  if (isElite) {
    const rolled = rollUniqueRelic(
      myth,
      usedRelicEffectIds,
      character.relics.map((r) => r.visualId),
      catalogs,
      nextRng
    );
    if (rolled) {
      relicChoice = rolled.relic;
      nextRng = rolled.nextRng;
    }
  }

  return {
    reward: {
      gold,
      goldClaimed: false,
      cardChoices,
      cardClaimed: false,
      relicChoice,
      relicClaimed: !relicChoice,
      isElite,
      isBoss,
      grantsDivineChoice: isBoss,
    },
    nextRng,
  };
}

function startCombatForEnemyIds(
  state: RunState,
  enemyIds: readonly string[],
  isEliteCombat: boolean,
  isBossCombat: boolean,
  catalogs: GameCatalogs
): RunState {
  const enemyDefs = enemyIds
    .map((id) => catalogs.enemies[id])
    .filter((e): e is EnemyDefinition => Boolean(e));

  const combatCtx = initCombat(
    state.character,
    enemyDefs,
    state.rng,
    catalogs.relicEffects,
    {
      isBossCombat,
      isEliteCombat,
      challengePactIds: state.challengePactIds,
    }
  );

  if (combatCtx.combat.outcome === 'VICTORY') {
    return handleCombatOutcome(
      state,
      combatCtx.character,
      combatCtx.combat,
      combatCtx.rng,
      catalogs
    );
  }

  // Stay in COMBAT even on Turn-0 DEFEAT so CombatScreen displays the ambush animation and log (#46).
  return {
    ...state,
    rng: combatCtx.rng,
    character: combatCtx.character,
    activeCombat: combatCtx.combat,
    phase: 'COMBAT',
  };
}

function handleCombatOutcome(
  state: RunState,
  nextChar: CharacterState,
  nextCombat: NonNullable<RunState['activeCombat']>,
  nextRng: RngState,
  catalogs: GameCatalogs
): RunState {
  if (nextCombat.outcome === 'ONGOING') {
    if (
      nextChar === state.character &&
      nextCombat === state.activeCombat &&
      nextRng === state.rng
    ) {
      return state;
    }
    return {
      ...state,
      character: nextChar,
      activeCombat: nextCombat,
      rng: nextRng,
    };
  }

  if (nextCombat.outcome === 'DEFEAT') {
    const defeatedState: RunState = {
      ...state,
      character: nextChar,
      activeCombat: nextCombat,
      rng: nextRng,
      phase: 'DEFEAT',
    };
    return {
      ...defeatedState,
      runSummary: buildRunSummary(defeatedState, false),
    };
  }

  // Combat VICTORY
  const completedMapNodes = state.currentNodeId
    ? completeMapNode(state.currentMapNodes, state.currentNodeId)
    : state.currentMapNodes;

  const isFinalMythBoss =
    nextCombat.isBossCombat &&
    state.currentMythIndex >= state.mythOrder.length - 1;

  const nextTotalBattles = state.totalBattlesWon + 1;
  const nextMythBattles = state.battlesInCurrentMyth + 1;
  const nextEliteWins = state.eliteWins + (nextCombat.isEliteCombat ? 1 : 0);
  const nextBossWins = state.bossWins + (nextCombat.isBossCombat ? 1 : 0);

  if (isFinalMythBoss) {
    const victoriousState: RunState = {
      ...state,
      character: nextChar,
      activeCombat: null,
      currentMapNodes: completedMapNodes,
      totalBattlesWon: nextTotalBattles,
      battlesInCurrentMyth: nextMythBattles,
      eliteWins: nextEliteWins,
      bossWins: nextBossWins,
      rng: nextRng,
      phase: 'VICTORY',
    };
    return {
      ...victoriousState,
      runSummary: buildRunSummary(victoriousState, true),
    };
  }

  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const builtReward = buildCombatReward(
    currentMyth,
    nextChar,
    state.usedRelicEffectIds,
    nextCombat.isEliteCombat,
    nextCombat.isBossCombat,
    nextCombat.enemies.length,
    catalogs,
    nextRng
  );

  return {
    ...state,
    character: nextChar,
    activeCombat: null,
    currentMapNodes: completedMapNodes,
    totalBattlesWon: nextTotalBattles,
    battlesInCurrentMyth: nextMythBattles,
    eliteWins: nextEliteWins,
    bossWins: nextBossWins,
    pendingReward: builtReward.reward,
    rng: builtReward.nextRng,
    phase: 'REWARD',
  };
}

/**
 * Pure top-level state machine reducer for A Sombra — Ecos dos Mitos.
 * Enforces deterministic transitions across all 17 RunActions and 9 UI screens.
 */
export function runReducer(
  state: RunState,
  action: RunAction,
  catalogs: GameCatalogs
): RunState {
  switch (action.type) {
    case 'START_RUN': {
      const seed = action.seed ?? 1;
      const base = createInitialRunState(catalogs, action.raceId ?? 'shadow', seed);
      const selected = selectMythOrder(catalogs, base.rng);
      const firstMyth = catalogs.myths[selected.mythOrder[0]];
      const mapResult = firstMyth
        ? buildMythMapWithRng(firstMyth, selected.nextRng)
        : { nodes: [], nextRng: selected.nextRng };
      const bonus = action.openingBonus ?? 'NONE';
      const characterWithBonus =
        bonus === 'GOLD'
          ? { ...base.character, gold: base.character.gold + 15 }
          : bonus === 'AGILITY'
          ? {
              ...base.character,
              stats: {
                ...base.character.stats,
                agility: base.character.stats.agility + 1,
              },
            }
          : base.character;

      const validPacts: ChallengePactId[] = Array.from(
        new Set(
          (action.challengePactIds ?? []).filter(
            (id): id is ChallengePactId => id === 'PACT_ESCORT' || id === 'PACT_HASTE'
          )
        )
      );

      return {
        ...base,
        character: characterWithBonus,
        rng: mapResult.nextRng,
        mythOrder: selected.mythOrder,
        currentMythIndex: 0,
        currentMapNodes: mapResult.nodes,
        challengePactIds: validPacts,
        phase: 'MAP',
      };
    }

    case 'LOAD_SAVED_RUN': {
      return action.savedState;
    }

    case 'SELECT_MAP_NODE': {
      if (state.phase !== 'MAP') {
        return state;
      }
      const useBypass = Boolean(action.useBypass);
      if (
        !canSelectMapNode(
          state.currentMapNodes,
          action.nodeId,
          state.character,
          useBypass
        )
      ) {
        return state;
      }

      const targetNode = state.currentMapNodes.find(
        (node) => node.id === action.nodeId
      );
      if (!targetNode) {
        return state;
      }

      let nextChar = state.character;
      let nextNodes = state.currentMapNodes;

      if (useBypass) {
        nextChar = consumeMapBypassUse(nextChar);
        nextNodes = nextNodes.map((n) =>
          n.hexNumber < targetNode.hexNumber && !n.completed
            ? { ...n, bypassed: true, unlocked: false }
            : n
        );
      }

      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      const enteredState: RunState = {
        ...state,
        character: nextChar,
        currentMapNodes: nextNodes,
        currentNodeId: targetNode.id,
      };

      switch (targetNode.type) {
        case 'COMBAT':
        case 'ELITE':
        case 'BOSS': {
          const resolved = resolveEnemiesForNode(
            targetNode,
            currentMyth,
            catalogs,
            enteredState.rng
          );
          const combatState = { ...enteredState, rng: resolved.nextRng };
          let enemyIds = resolved.enemyDefs.map((e) => e.id);
          let bossEscortElite: string | undefined;
          if (targetNode.type === 'BOSS' && state.battlesInCurrentMyth < 5) {
            const eliteId = currentMyth.eliteEnemyIds[0];
            if (eliteId) {
              enemyIds = [...enemyIds, eliteId, eliteId];
              bossEscortElite = eliteId;
            }
          }
          const startedCombat = startCombatForEnemyIds(
            combatState,
            enemyIds,
            targetNode.type === 'ELITE',
            targetNode.type === 'BOSS',
            catalogs
          );
          if (bossEscortElite && startedCombat.activeCombat) {
            const eliteName = catalogs.enemies[bossEscortElite]?.name ?? 'guardas';
            return {
              ...startedCombat,
              activeCombat: {
                ...startedCombat.activeCombat,
                log: [
                  ...startedCombat.activeCombat.log,
                  `Você chegou ao Chefe com apenas ${state.battlesInCurrentMyth}/5 batalhas: duas cópias de ${eliteName} guardam a passagem.`,
                ],
              },
            };
          }
          return startedCombat;
        }

        case 'SHOP': {
          const shop = createShopState(
            currentMyth,
            nextChar,
            state.usedRelicEffectIds,
            catalogs,
            enteredState.rng
          );
          return {
            ...enteredState,
            rng: shop.nextRng,
            shopState: shop.shopState,
            phase: 'SHOP',
          };
        }

        case 'PREPARATION': {
          return {
            ...enteredState,
            preparationState: {
              healUsed: false,
              gachaUsed: false,
            },
            phase: 'PREPARATION',
          };
        }

        case 'EVENT': {
          const eventId =
            targetNode.eventId ?? currentMyth.eventIds[0];
          const eventDef = catalogs.events[eventId];
          if (!eventDef) {
            return {
              ...enteredState,
              currentMapNodes: completeMapNode(
                enteredState.currentMapNodes,
                targetNode.id
              ),
              phase: 'MAP',
            };
          }
          return {
            ...enteredState,
            eventState: { event: eventDef },
            phase: 'EVENT',
          };
        }
      }
    }

    case 'PLAY_CARD': {
      if (
        state.phase !== 'COMBAT' ||
        !state.activeCombat ||
        state.activeCombat.outcome !== 'ONGOING'
      ) {
        return state;
      }
      const res = playCard(
        {
          character: state.character,
          combat: state.activeCombat,
          rng: state.rng,
        },
        action.cardInstanceId,
        action.targetEnemyInstanceId,
        catalogs.relicEffects
      );
      return handleCombatOutcome(
        state,
        res.character,
        res.combat,
        res.rng,
        catalogs
      );
    }

    case 'END_PLAYER_TURN': {
      if (
        state.phase !== 'COMBAT' ||
        !state.activeCombat ||
        state.activeCombat.outcome !== 'ONGOING' ||
        (action.expectedTurn !== undefined &&
          action.expectedTurn !== state.activeCombat.turn)
      ) {
        return state;
      }
      const res = endPlayerTurn(
        {
          character: state.character,
          combat: state.activeCombat,
          rng: state.rng,
        },
        catalogs.relicEffects
      );
      return handleCombatOutcome(
        state,
        res.character,
        res.combat,
        res.rng,
        catalogs
      );
    }

    case 'ACKNOWLEDGE_COMBAT_DEFEAT': {
      if (
        state.phase !== 'COMBAT' ||
        !state.activeCombat ||
        state.activeCombat.outcome !== 'DEFEAT'
      ) {
        return state;
      }
      const defeatedState: RunState = {
        ...state,
        phase: 'DEFEAT',
      };
      return {
        ...defeatedState,
        runSummary: buildRunSummary(defeatedState, false),
      };
    }

    case 'CLAIM_REWARD_GOLD': {
      if (
        state.phase !== 'REWARD' ||
        !state.pendingReward ||
        state.pendingReward.goldClaimed
      ) {
        return state;
      }
      return {
        ...state,
        character: {
          ...state.character,
          gold: state.character.gold + state.pendingReward.gold,
        },
        goldEarned: state.goldEarned + state.pendingReward.gold,
        pendingReward: {
          ...state.pendingReward,
          goldClaimed: true,
        },
      };
    }

    case 'CLAIM_REWARD_CARD': {
      if (
        state.phase !== 'REWARD' ||
        !state.pendingReward ||
        state.pendingReward.cardClaimed
      ) {
        return state;
      }
      const chosen = state.pendingReward.cardChoices.find(
        (c) => c.id === action.cardId
      );
      if (!chosen) {
        return state;
      }
      return {
        ...state,
        character: {
          ...state.character,
          deck: [...state.character.deck, chosen],
        },
        pendingReward: {
          ...state.pendingReward,
          cardClaimed: true,
        },
      };
    }

    case 'CLAIM_REWARD_RELIC': {
      if (
        state.phase !== 'REWARD' ||
        !state.pendingReward ||
        state.pendingReward.relicClaimed ||
        !state.pendingReward.relicChoice
      ) {
        return state;
      }
      const relic = state.pendingReward.relicChoice;
      return {
        ...state,
        character: {
          ...state.character,
          relics: [...state.character.relics, relic],
        },
        usedRelicEffectIds: state.usedRelicEffectIds.includes(relic.effectId)
          ? state.usedRelicEffectIds
          : [...state.usedRelicEffectIds, relic.effectId],
        pendingReward: {
          ...state.pendingReward,
          relicClaimed: true,
        },
      };
    }

    case 'FINISH_REWARD': {
      if (state.phase !== 'REWARD' || !state.pendingReward) {
        return state;
      }
      const grantsDivine = state.pendingReward.grantsDivineChoice;

      if (grantsDivine && state.currentMythIndex < state.mythOrder.length - 1) {
        const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
        const choices = currentMyth.divineElementIds
          .map((id) => catalogs.divineElements[id])
          .filter((d): d is NonNullable<typeof d> => Boolean(d));

        return {
          ...state,
          pendingReward: null,
          divineChoices: choices,
          phase: 'DIVINE_CHOICE',
        };
      }

      return {
        ...state,
        pendingReward: null,
        phase: 'MAP',
      };
    }

    case 'BUY_SHOP_CARD': {
      if (state.phase !== 'SHOP' || !state.shopState) {
        return state;
      }
      const res = buyShopCard(state.character, state.shopState, action.offerId);
      if (!res) {
        return state;
      }
      return {
        ...state,
        character: res.character,
        shopState: res.shopState,
      };
    }

    case 'BUY_SHOP_RELIC': {
      if (state.phase !== 'SHOP' || !state.shopState) {
        return state;
      }
      const res = buyShopRelic(
        state.character,
        state.shopState,
        action.offerId,
        state.usedRelicEffectIds
      );
      if (!res) {
        return state;
      }
      return {
        ...state,
        character: res.character,
        shopState: res.shopState,
        usedRelicEffectIds: res.usedRelicEffectIds,
      };
    }

    case 'REMOVE_SHOP_CARD': {
      if (state.phase !== 'SHOP' || !state.shopState) {
        return state;
      }
      const res = removeShopCard(
        state.character,
        state.shopState,
        action.deckIndex
      );
      if (!res) {
        return state;
      }
      return {
        ...state,
        character: res.character,
        shopState: res.shopState,
      };
    }

    case 'REROLL_SHOP': {
      if (state.phase !== 'SHOP' || !state.shopState) {
        return state;
      }
      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      if (!currentMyth) {
        return state;
      }
      const res = rerollShopCards(
        currentMyth,
        state.character,
        state.shopState,
        catalogs,
        state.rng
      );
      if (!res) {
        return state;
      }
      return {
        ...state,
        character: res.character,
        shopState: res.shopState,
        rng: res.nextRng,
      };
    }

    case 'LEAVE_SHOP': {
      if (state.phase !== 'SHOP') {
        return state;
      }
      const nextMapNodes = state.currentNodeId
        ? completeMapNode(state.currentMapNodes, state.currentNodeId)
        : state.currentMapNodes;
      return {
        ...state,
        shopState: null,
        currentMapNodes: nextMapNodes,
        phase: 'MAP',
      };
    }

    case 'CHOOSE_PREPARATION_HEAL': {
      if (
        state.phase !== 'PREPARATION' ||
        !state.preparationState ||
        state.preparationState.healUsed ||
        state.preparationState.gachaUsed
      ) {
        return state;
      }
      const healed = applyPreparationHeal(state.character);
      const nextMapNodes = state.currentNodeId
        ? completeMapNode(state.currentMapNodes, state.currentNodeId)
        : state.currentMapNodes;

      return {
        ...state,
        character: healed.character,
        preparationState: null,
        currentMapNodes: nextMapNodes,
        phase: 'MAP',
      };
    }

    case 'CHOOSE_PREPARATION_GACHA': {
      if (
        state.phase !== 'PREPARATION' ||
        !state.preparationState ||
        state.preparationState.healUsed ||
        state.preparationState.gachaUsed ||
        state.character.deck.length <= 1
      ) {
        return state;
      }
      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      const gacha = applyPreparationGacha(
        state.character,
        action.discardDeckIndex,
        currentMyth,
        catalogs,
        state.rng
      );
      if (!gacha) {
        return state;
      }
      return {
        ...state,
        character: gacha.character,
        rng: gacha.nextRng,
        preparationState: {
          healUsed: false,
          gachaUsed: true,
          gachaFeedback: gacha.feedback,
        },
      };
    }

    case 'DISMISS_PREPARATION_FEEDBACK': {
      if (
        state.phase !== 'PREPARATION' ||
        !state.preparationState?.gachaFeedback?.resolved
      ) {
        return state;
      }
      const nextMapNodes = state.currentNodeId
        ? completeMapNode(state.currentMapNodes, state.currentNodeId)
        : state.currentMapNodes;
      return {
        ...state,
        preparationState: null,
        currentMapNodes: nextMapNodes,
        phase: 'MAP',
      };
    }

    case 'CHOOSE_EVENT_OPTION': {
      if (
        state.phase !== 'EVENT' ||
        !state.eventState ||
        state.eventState.selectedChoiceId
      ) {
        return state;
      }
      const choice = state.eventState.event.choices.find(
        (c) => c.id === action.choiceId
      );
      if (!choice) {
        return state;
      }
      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      const res = resolveEventChoice(
        state.character,
        choice,
        action.discardDeckIndex,
        currentMyth,
        state.usedRelicEffectIds,
        catalogs,
        state.rng
      );
      if (!res) {
        return state;
      }

      if (res.character.hp <= 0) {
        const defeatedState: RunState = {
          ...state,
          character: res.character,
          rng: res.nextRng,
          usedRelicEffectIds: res.usedRelicEffectIds,
          goldEarned: state.goldEarned + res.goldEarnedDelta,
          eventState: {
            ...state.eventState,
            selectedChoiceId: choice.id,
            outcomeText: res.outcomeText,
          },
          phase: 'DEFEAT',
        };
        return {
          ...defeatedState,
          runSummary: buildRunSummary(defeatedState, false),
        };
      }

      return {
        ...state,
        character: res.character,
        rng: res.nextRng,
        usedRelicEffectIds: res.usedRelicEffectIds,
        goldEarned: state.goldEarned + res.goldEarnedDelta,
        modifierIds: res.addedModifierId
          ? [...state.modifierIds, res.addedModifierId]
          : state.modifierIds,
        eventState: {
          ...state.eventState,
          selectedChoiceId: choice.id,
          outcomeText: res.outcomeText,
          pendingCombatEnemyIds: res.triggerCombatEnemyIds,
        },
      };
    }

    case 'ACKNOWLEDGE_EVENT_OUTCOME': {
      if (
        state.phase !== 'EVENT' ||
        !state.eventState ||
        !state.eventState.selectedChoiceId
      ) {
        return state;
      }
      const pendingEnemies = state.eventState.pendingCombatEnemyIds;
      if (pendingEnemies && pendingEnemies.length > 0) {
        return startCombatForEnemyIds(
          { ...state, eventState: null },
          pendingEnemies,
          false,
          false,
          catalogs
        );
      }
      const nextMapNodes = state.currentNodeId
        ? completeMapNode(state.currentMapNodes, state.currentNodeId)
        : state.currentMapNodes;
      return {
        ...state,
        eventState: null,
        currentMapNodes: nextMapNodes,
        phase: 'MAP',
      };
    }

    case 'CHOOSE_DIVINE_ELEMENT': {
      if (state.phase !== 'DIVINE_CHOICE') {
        return state;
      }
      const element = state.divineChoices.find((e) => e.id === action.elementId);
      if (!element) {
        return state;
      }
      const upgradedChar = applyDivineElementChoice(state.character, element);
      const nextMythIndex = state.currentMythIndex + 1;
      const nextMyth = catalogs.myths[state.mythOrder[nextMythIndex]];
      const mapResult = nextMyth
        ? buildMythMapWithRng(nextMyth, state.rng)
        : { nodes: [], nextRng: state.rng };

      return {
        ...state,
        rng: mapResult.nextRng,
        character: upgradedChar,
        currentMythIndex: nextMythIndex,
        currentMapNodes: mapResult.nodes,
        currentNodeId: null,
        battlesInCurrentMyth: 0,
        divineChoices: [],
        phase: 'MAP',
      };
    }

    case 'EXIT_END_RUN': {
      return createInitialRunState(catalogs, state.character.raceId, state.seed);
    }

    default:
      return state;
  }
}

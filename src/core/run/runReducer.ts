import { createStarterDeck } from '../deck/deckService';
import {
  createShopState,
  resolveShopPriceMultiplier,
} from '../events/shopEngine';
import {
  buildMythMapWithRng,
  canSelectMapNode,
  completeMapNode,
  consumeMapBypassUse,
} from '../map/mapEngine';
import { createRng } from '../rng/seededRng';
import type {
  ChallengePactId,
  GameCatalogs,
  RunAction,
  RunState,
} from '../types';
import { enterCombatMapNode, handleCombatAction } from './runCombatHandlers';
import {
  handleDivineChoice,
  handleEventAction,
  handlePreparationAction,
  handleShopAction,
} from './runNonCombatHandlers';
import { applyOpeningEcho } from './openingEchoes';
import { handleRewardAction, selectMythOrder } from './runRewardsAndSummary';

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
  const { deck: starterDeck, nextCardUid } = createStarterDeck(
    race.starterDeckIds,
    catalogs.cards,
    1
  );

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
      keyCharges: 1,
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
    nextCardUid,
    challengePactIds: [],
    allowMutationEvents: false,
    runSummary: null,
  };
}

/**
 * Pure top-level state machine reducer for Myths of the Abyss.
 * Delegates combat, reward, and non-combat domain flows to cohesive modules (#16).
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
      const enableMutationEvents = Boolean(action.enableMutationEvents);
      const selected = selectMythOrder(catalogs, base.rng);
      const firstMyth = catalogs.myths[selected.mythOrder[0]];
      const mapResult = firstMyth
        ? buildMythMapWithRng(firstMyth, selected.nextRng, catalogs, {
            enableMutationEvents,
          })
        : { nodes: [], nextRng: selected.nextRng };
      const validEchoId =
        action.openingEchoId &&
        catalogs.openingEchoes &&
        Object.prototype.hasOwnProperty.call(catalogs.openingEchoes, action.openingEchoId)
          ? action.openingEchoId
          : undefined;
      const bonus = action.openingBonus ?? 'NONE';
      const characterWithBonus = validEchoId
        ? base.character
        : bonus === 'GOLD'
        ? { ...base.character, gold: base.character.gold + 75 }
        : bonus === 'AGILITY'
        ? {
            ...base.character,
            stats: {
              ...base.character.stats,
              agility: base.character.stats.agility + 1,
            },
          }
        : base.character;

      const echoApplied = applyOpeningEcho(
        characterWithBonus,
        base.usedRelicEffectIds,
        validEchoId,
        firstMyth,
        seed,
        catalogs,
        base.nextCardUid
      );

      const validPacts: ChallengePactId[] = Array.from(
        new Set(
          (action.challengePactIds ?? []).filter(
            (id): id is ChallengePactId =>
              typeof id === 'string' &&
              Boolean(
                catalogs.challengePacts &&
                  Object.prototype.hasOwnProperty.call(catalogs.challengePacts, id)
              )
          )
        )
      );

      const validMutations = Array.from(
        new Set(
          (action.mutationIds ?? []).filter((id) => {
            const mut =
              catalogs.mutations &&
              Object.prototype.hasOwnProperty.call(catalogs.mutations, id)
                ? catalogs.mutations[id]
                : undefined;
            return Boolean(mut && mut.source === 'POST_VICTORY');
          })
        )
      ).slice(0, 2);

      return {
        ...base,
        character: {
          ...echoApplied.character,
          mutationIds: validMutations,
        },
        usedRelicEffectIds: echoApplied.usedRelicEffectIds,
        nextCardUid: echoApplied.nextCardUid,
        rng: mapResult.nextRng,
        mythOrder: selected.mythOrder,
        currentMythIndex: 0,
        currentMapNodes: mapResult.nodes,
        challengePactIds: validPacts,
        allowMutationEvents: enableMutationEvents,
        phase: 'MAP',
      };
    }

    case 'LOAD_SAVED_RUN':
      return action.savedState;

    case 'SELECT_MAP_NODE': {
      if (state.phase !== 'MAP') {
        return state;
      }
      const useBypass = Boolean(action.useBypass);
      if (!canSelectMapNode(state.currentMapNodes, action.nodeId, state.character, useBypass)) {
        return state;
      }

      const targetNode = state.currentMapNodes.find((node) => node.id === action.nodeId);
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
        case 'BOSS':
          return enterCombatMapNode(
            enteredState,
            targetNode,
            currentMyth,
            state.battlesInCurrentMyth,
            catalogs
          );

        case 'SHOP': {
          const shop = createShopState(
            currentMyth,
            nextChar,
            state.usedRelicEffectIds,
            catalogs,
            enteredState.rng,
            state.currentMythIndex >= 1,
            resolveShopPriceMultiplier(
              state.challengePactIds,
              catalogs,
              nextChar.mutationIds
            )
          );
          return {
            ...enteredState,
            rng: shop.nextRng,
            shopState: shop.shopState,
            phase: 'SHOP',
          };
        }

        case 'PREPARATION':
          return {
            ...enteredState,
            preparationState: {
              healUsed: false,
              gachaUsed: false,
              upgradeUsed: false,
            },
            phase: 'PREPARATION',
          };

        case 'EVENT': {
          const eventId = targetNode.eventId ?? currentMyth.eventIds[0];
          const eventDef = catalogs.events[eventId];
          if (!eventDef) {
            return {
              ...enteredState,
              currentMapNodes: completeMapNode(enteredState.currentMapNodes, targetNode.id),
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

    case 'PLAY_CARD':
    case 'USE_ANCESTRAL_KEY':
    case 'END_PLAYER_TURN':
    case 'ACKNOWLEDGE_COMBAT_DEFEAT':
      return handleCombatAction(state, action, catalogs);

    case 'CLAIM_REWARD_GOLD':
    case 'CLAIM_REWARD_CARD':
    case 'CLAIM_REWARD_RELIC':
    case 'FINISH_REWARD':
      return handleRewardAction(state, action, catalogs);

    case 'BUY_SHOP_CARD':
    case 'BUY_SHOP_RELIC':
    case 'BUY_SHOP_OFFERING':
    case 'REMOVE_SHOP_CARD':
    case 'UPGRADE_SHOP_CARD':
    case 'REROLL_SHOP':
    case 'LEAVE_SHOP':
      return handleShopAction(state, action, catalogs);

    case 'CHOOSE_PREPARATION_HEAL':
    case 'CHOOSE_PREPARATION_GACHA':
    case 'CHOOSE_PREPARATION_UPGRADE':
    case 'DISMISS_PREPARATION_FEEDBACK':
      return handlePreparationAction(state, action, catalogs);

    case 'CHOOSE_EVENT_OPTION':
    case 'ACKNOWLEDGE_EVENT_OUTCOME':
      return handleEventAction(state, action, catalogs);

    case 'CHOOSE_DIVINE_ELEMENT':
      return handleDivineChoice(state, action, catalogs);

    case 'EXIT_END_RUN':
      return createInitialRunState(catalogs, state.character.raceId, state.seed);

    default:
      return state;
  }
}

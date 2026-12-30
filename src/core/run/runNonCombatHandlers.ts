import { applyDivineElementChoice } from '../divine/divineEngine';
import { resolveEventChoice } from '../events/eventEngine';
import {
  applyPreparationGacha,
  applyPreparationHeal,
  applyPreparationUpgrade,
  resolvePreparationHealRatio,
} from '../events/preparationEngine';
import {
  buyShopCard,
  buyShopOffering,
  buyShopRelic,
  removeShopCard,
  rerollShopCards,
  resolveShopPriceMultiplier,
  upgradeShopCard,
} from '../events/shopEngine';
import { buildMythMapWithRng, completeMapNode } from '../map/mapEngine';
import type { GameCatalogs, RunAction, RunState } from '../types';
import { startCombatForEnemyIds } from './runCombatHandlers';
import { buildDefeatRunState } from './runRewardsAndSummary';

export function handleShopAction(
  state: RunState,
  action: Extract<
    RunAction,
    {
      type:
        | 'BUY_SHOP_CARD'
        | 'BUY_SHOP_RELIC'
        | 'BUY_SHOP_OFFERING'
        | 'REMOVE_SHOP_CARD'
        | 'UPGRADE_SHOP_CARD'
        | 'REROLL_SHOP'
        | 'LEAVE_SHOP';
    }
  >,
  catalogs: GameCatalogs
): RunState {
  if (state.phase !== 'SHOP') {
    return state;
  }

  if (action.type === 'LEAVE_SHOP') {
    const nextMapNodes = state.currentNodeId
      ? completeMapNode(state.currentMapNodes, state.currentNodeId)
      : state.currentMapNodes;
    return {
      ...state,
      shopState: null,
      currentMapNodes: nextMapNodes,
      metaTracker: state.metaTracker
        ? { ...state.metaTracker, shopVisitPurchases: 0 }
        : state.metaTracker,
      phase: 'MAP',
    };
  }

  if (!state.shopState) {
    return state;
  }

  const bumpShopPurchase = (next: RunState): RunState =>
    next.metaTracker
      ? {
          ...next,
          metaTracker: {
            ...next.metaTracker,
            shopVisitPurchases: next.metaTracker.shopVisitPurchases + 1,
          },
        }
      : next;

  switch (action.type) {
    case 'BUY_SHOP_CARD': {
      const res = buyShopCard(
        state.character,
        state.shopState,
        action.offerId,
        state.nextCardUid
      );
      return res
        ? bumpShopPurchase({
            ...state,
            character: res.character,
            shopState: res.shopState,
            nextCardUid: res.nextCardUid,
          })
        : state;
    }
    case 'BUY_SHOP_RELIC': {
      const res = buyShopRelic(
        state.character,
        state.shopState,
        action.offerId,
        state.usedRelicEffectIds
      );
      return res
        ? bumpShopPurchase({
            ...state,
            character: res.character,
            shopState: res.shopState,
            usedRelicEffectIds: res.usedRelicEffectIds,
          })
        : state;
    }
    case 'BUY_SHOP_OFFERING': {
      const res = buyShopOffering(
        state.character,
        state.shopState,
        action.offerId
      );
      return res
        ? bumpShopPurchase({
            ...state,
            character: res.character,
            shopState: res.shopState,
            preparedOfferingId: res.preparedOfferingId,
          })
        : state;
    }
    case 'REMOVE_SHOP_CARD': {
      const res = removeShopCard(state.character, state.shopState, {
        uid: action.cardUid,
        deckIndex: action.deckIndex,
      });
      return res
        ? bumpShopPurchase({
            ...state,
            character: res.character,
            shopState: res.shopState,
          })
        : state;
    }
    case 'UPGRADE_SHOP_CARD': {
      const res = upgradeShopCard(state.character, state.shopState, {
        uid: action.cardUid,
        deckIndex: action.deckIndex,
      });
      return res
        ? bumpShopPurchase({
            ...state,
            character: res.character,
            shopState: res.shopState,
          })
        : state;
    }
    case 'REROLL_SHOP': {
      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      if (!currentMyth) {
        return state;
      }
      const res = rerollShopCards(
        currentMyth,
        state.character,
        state.shopState,
        catalogs,
        state.rng,
        resolveShopPriceMultiplier(
          state.challengePactIds,
          catalogs,
          state.character.mutationIds
        )
      );
      return res
        ? {
            ...state,
            character: res.character,
            shopState: res.shopState,
            rng: res.nextRng,
          }
        : state;
    }
  }
}

export function handlePreparationAction(
  state: RunState,
  action: Extract<
    RunAction,
    {
      type:
        | 'CHOOSE_PREPARATION_HEAL'
        | 'CHOOSE_PREPARATION_GACHA'
        | 'CHOOSE_PREPARATION_UPGRADE'
        | 'DISMISS_PREPARATION_FEEDBACK';
    }
  >,
  catalogs: GameCatalogs
): RunState {
  if (state.phase !== 'PREPARATION' || !state.preparationState) {
    return state;
  }

  switch (action.type) {
    case 'CHOOSE_PREPARATION_HEAL': {
      if (
        state.preparationState.healUsed ||
        state.preparationState.gachaUsed ||
        state.preparationState.upgradeUsed
      ) {
        return state;
      }
      const healRatio = resolvePreparationHealRatio(
        state.challengePactIds,
        catalogs
      );
      const healed = applyPreparationHeal(state.character, healRatio);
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
        state.preparationState.healUsed ||
        state.preparationState.gachaUsed ||
        state.preparationState.upgradeUsed ||
        state.character.deck.length <= 1
      ) {
        return state;
      }
      const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
      const gacha = applyPreparationGacha(
        state.character,
        { uid: action.discardCardUid, deckIndex: action.discardDeckIndex },
        currentMyth,
        catalogs,
        state.rng,
        state.nextCardUid
      );
      if (!gacha) {
        return state;
      }
      return {
        ...state,
        character: gacha.character,
        nextCardUid: gacha.nextCardUid,
        rng: gacha.nextRng,
        metaTracker: state.metaTracker
          ? { ...state.metaTracker, usedPreparationAltarOrUpgrade: true }
          : state.metaTracker,
        preparationState: {
          ...state.preparationState,
          gachaUsed: true,
          gachaFeedback: gacha.feedback,
        },
      };
    }

    case 'CHOOSE_PREPARATION_UPGRADE': {
      if (
        state.preparationState.healUsed ||
        state.preparationState.gachaUsed ||
        state.preparationState.upgradeUsed
      ) {
        return state;
      }
      const upgraded = applyPreparationUpgrade(
        state.character,
        { uid: action.cardUid, deckIndex: action.deckIndex },
        catalogs
      );
      if (!upgraded) {
        return state;
      }
      return {
        ...state,
        character: upgraded.character,
        metaTracker: state.metaTracker
          ? { ...state.metaTracker, usedPreparationAltarOrUpgrade: true }
          : state.metaTracker,
        preparationState: {
          ...state.preparationState,
          upgradeUsed: true,
          upgradeFeedback: upgraded.feedback,
        },
      };
    }

    case 'DISMISS_PREPARATION_FEEDBACK': {
      if (
        !state.preparationState.gachaFeedback?.resolved &&
        !state.preparationState.upgradeFeedback?.resolved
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
  }
}

export function handleEventAction(
  state: RunState,
  action: Extract<
    RunAction,
    { type: 'CHOOSE_EVENT_OPTION' | 'ACKNOWLEDGE_EVENT_OUTCOME' }
  >,
  catalogs: GameCatalogs
): RunState {
  if (state.phase !== 'EVENT' || !state.eventState) {
    return state;
  }

  if (action.type === 'CHOOSE_EVENT_OPTION') {
    if (state.eventState.selectedChoiceId) {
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
      { uid: action.discardCardUid, deckIndex: action.discardDeckIndex },
      currentMyth,
      state.usedRelicEffectIds,
      catalogs,
      state.rng,
      state.nextCardUid
    );
    if (!res) {
      return state;
    }

    if (res.character.hp <= 0) {
      return buildDefeatRunState(state, {
        character: res.character,
        nextCardUid: res.nextCardUid,
        rng: res.nextRng,
        usedRelicEffectIds: res.usedRelicEffectIds,
        goldEarned: state.goldEarned + res.goldEarnedDelta,
        metaTracker: state.metaTracker
          ? { ...state.metaTracker, eventsResolved: state.metaTracker.eventsResolved + 1 }
          : state.metaTracker,
        eventState: {
          ...state.eventState,
          selectedChoiceId: choice.id,
          outcomeText: res.outcomeText,
        },
      });
    }

    return {
      ...state,
      character: res.character,
      nextCardUid: res.nextCardUid,
      rng: res.nextRng,
      usedRelicEffectIds: res.usedRelicEffectIds,
      goldEarned: state.goldEarned + res.goldEarnedDelta,
      metaTracker: state.metaTracker
        ? { ...state.metaTracker, eventsResolved: state.metaTracker.eventsResolved + 1 }
        : state.metaTracker,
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

  if (!state.eventState.selectedChoiceId) {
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

export function handleDivineChoice(
  state: RunState,
  action: Extract<RunAction, { type: 'CHOOSE_DIVINE_ELEMENT' }>,
  catalogs: GameCatalogs
): RunState {
  if (state.phase !== 'DIVINE_CHOICE') {
    return state;
  }
  const element = state.divineChoices.find((e) => e.id === action.elementId);
  if (!element) {
    return state;
  }
  const upgradedChar = {
    ...applyDivineElementChoice(state.character, element),
    keyCharges: 1,
  };
  const nextMythIndex = state.currentMythIndex + 1;
  const nextMyth = catalogs.myths[state.mythOrder[nextMythIndex]];
  const mapResult = nextMyth
    ? buildMythMapWithRng(nextMyth, state.rng, catalogs, {
        enableMutationEvents: Boolean(state.allowMutationEvents),
      })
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

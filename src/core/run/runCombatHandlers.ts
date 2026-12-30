import {
  endPlayerTurn,
  initCombat,
  playCard,
  useAncestralKey,
} from '../combat/combatEngine';
import type { HookCatalogs } from '../combat/hooks';
import {
  completeMapNode,
  resolveBossEscortEnemyIds,
  resolveMinBattlesForPureBoss,
} from '../map/mapEngine';
import type { RngState } from '../rng/seededRng';
import { pickOne } from '../rng/seededRng';
import type {
  CharacterState,
  EnemyDefinition,
  GameCatalogs,
  MapNode,
  MythDefinition,
  RunAction,
  RunState,
} from '../types';
import {
  buildCombatReward,
  buildDefeatRunState,
  buildRunSummary,
} from './runRewardsAndSummary';

function resolveEnemiesForNode(
  node: MapNode,
  myth: MythDefinition,
  catalogs: GameCatalogs,
  rng: RngState
): { enemyDefs: EnemyDefinition[]; nextRng: RngState } {
  const nextRng = rng;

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

const hookCatalogsCache = new WeakMap<
  GameCatalogs,
  Omit<HookCatalogs, 'relicEffects'>
>();

export function toHookCatalogs(
  catalogs: GameCatalogs
): Omit<HookCatalogs, 'relicEffects'> {
  const cached = hookCatalogsCache.get(catalogs);
  if (cached) {
    return cached;
  }
  const hookCatalogs: Omit<HookCatalogs, 'relicEffects'> = {
    divineElements: catalogs.divineElements,
    enemies: catalogs.enemies,
    challengePacts: catalogs.challengePacts,
    cards: catalogs.cards,
    tempCards: catalogs.tempCards,
    preparedOfferings: catalogs.preparedOfferings,
    mutations: catalogs.mutations,
  };
  hookCatalogsCache.set(catalogs, hookCatalogs);
  return hookCatalogs;
}

export function startCombatForEnemyIds(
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
      preparedOfferingId: state.preparedOfferingId,
      hookCatalogs: toHookCatalogs(catalogs),
    }
  );

  // Clear single-combat offering buffer once applied to CombatState (#112)
  const consumedState: RunState = state.preparedOfferingId
    ? { ...state, preparedOfferingId: undefined }
    : state;

  if (combatCtx.combat.outcome === 'VICTORY') {
    return handleCombatOutcome(
      consumedState,
      combatCtx.character,
      combatCtx.combat,
      combatCtx.rng,
      catalogs
    );
  }

  // Stay in COMBAT even on Turn-0 DEFEAT so CombatScreen displays the ambush animation and log (#46).
  return {
    ...consumedState,
    rng: combatCtx.rng,
    character: combatCtx.character,
    activeCombat: combatCtx.combat,
    phase: 'COMBAT',
  };
}

function mergeMetaTrackerStatuses(
  tracker: RunState['metaTracker'],
  combat: NonNullable<RunState['activeCombat']>
): RunState['metaTracker'] {
  if (!tracker) {
    return tracker;
  }
  const combatStatuses = combat.combatStats?.statusesUsedInCombat ?? [];
  if (combatStatuses.length === 0) {
    return tracker;
  }
  const merged = Array.from(
    new Set([...tracker.statusesUsedThisRun, ...combatStatuses])
  );
  if (merged.length === tracker.statusesUsedThisRun.length) {
    return tracker;
  }
  return {
    ...tracker,
    statusesUsedThisRun: merged,
  };
}

export function handleCombatOutcome(
  state: RunState,
  nextChar: CharacterState,
  nextCombat: NonNullable<RunState['activeCombat']>,
  nextRng: RngState,
  catalogs: GameCatalogs
): RunState {
  const syncedTracker = mergeMetaTrackerStatuses(state.metaTracker, nextCombat);

  if (nextCombat.outcome === 'ONGOING') {
    if (
      nextChar === state.character &&
      nextCombat === state.activeCombat &&
      nextRng === state.rng &&
      syncedTracker === state.metaTracker
    ) {
      return state;
    }
    return {
      ...state,
      character: nextChar,
      activeCombat: nextCombat,
      rng: nextRng,
      metaTracker: syncedTracker,
    };
  }

  if (nextCombat.outcome === 'DEFEAT') {
    return buildDefeatRunState(state, {
      character: nextChar,
      activeCombat: nextCombat,
      rng: nextRng,
      metaTracker: syncedTracker
        ? { ...syncedTracker, lastCombatStats: nextCombat.combatStats }
        : syncedTracker,
    });
  }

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
  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const finishedTracker = syncedTracker
    ? {
        ...syncedTracker,
        lastCombatStats: nextCombat.combatStats,
        bossCategoriesCleared:
          nextCombat.isBossCombat && currentMyth
            ? [...syncedTracker.bossCategoriesCleared, currentMyth.category]
            : syncedTracker.bossCategoriesCleared,
      }
    : syncedTracker;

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
      metaTracker: finishedTracker,
      phase: 'VICTORY',
    };
    return {
      ...victoriousState,
      runSummary: buildRunSummary(victoriousState, true),
    };
  }

  const fastWinHeal =
    !nextCombat.isBossCombat && nextCombat.turn <= 3
      ? Math.min(8, Math.max(0, nextChar.maxHp - nextChar.hp))
      : 0;
  const resolvedChar =
    fastWinHeal > 0 ? { ...nextChar, hp: nextChar.hp + fastWinHeal } : nextChar;

  const builtReward = buildCombatReward(
    currentMyth,
    resolvedChar,
    state.usedRelicEffectIds,
    nextCombat.isEliteCombat,
    nextCombat.isBossCombat,
    nextCombat.enemies.length,
    catalogs,
    nextRng
  );

  return {
    ...state,
    character: resolvedChar,
    activeCombat: null,
    currentMapNodes: completedMapNodes,
    totalBattlesWon: nextTotalBattles,
    battlesInCurrentMyth: nextMythBattles,
    eliteWins: nextEliteWins,
    bossWins: nextBossWins,
    pendingReward: builtReward.reward,
    rng: builtReward.nextRng,
    metaTracker: finishedTracker,
    phase: 'REWARD',
  };
}

export function enterCombatMapNode(
  enteredState: RunState,
  targetNode: MapNode,
  currentMyth: MythDefinition,
  battlesInCurrentMyth: number,
  catalogs: GameCatalogs
): RunState {
  const resolved = resolveEnemiesForNode(
    targetNode,
    currentMyth,
    catalogs,
    enteredState.rng
  );
  const combatState = { ...enteredState, rng: resolved.nextRng };
  let enemyIds = resolved.enemyDefs.map((e) => e.id);
  const minBattlesRequired = resolveMinBattlesForPureBoss(
    enteredState.challengePactIds,
    catalogs
  );
  const bossEscortIds =
    targetNode.type === 'BOSS'
      ? resolveBossEscortEnemyIds(
          currentMyth,
          battlesInCurrentMyth,
          enteredState.challengePactIds,
          catalogs
        )
      : [];
  if (bossEscortIds.length > 0) {
    enemyIds = [...enemyIds, ...bossEscortIds];
  }
  const combatStateWithEscortFlag = combatState.metaTracker
    ? {
        ...combatState,
        metaTracker: {
          ...combatState.metaTracker,
          currentBossHadEscort: bossEscortIds.length > 0,
          lastCombatStats: undefined,
        },
      }
    : combatState;

  const startedCombat = startCombatForEnemyIds(
    combatStateWithEscortFlag,
    enemyIds,
    targetNode.type === 'ELITE',
    targetNode.type === 'BOSS',
    catalogs
  );

  if (bossEscortIds.length > 0 && startedCombat.activeCombat) {
    const escortLabel = bossEscortIds
      .map((id) => catalogs.enemies[id]?.name ?? 'guarda')
      .join(' e ');
    return {
      ...startedCombat,
      activeCombat: {
        ...startedCombat.activeCombat,
        log: [
          ...startedCombat.activeCombat.log,
          `Você chegou ao Chefe com apenas ${battlesInCurrentMyth}/${minBattlesRequired} batalhas: ${escortLabel} guardam a passagem.`,
        ],
      },
    };
  }

  return startedCombat;
}

export function handleCombatAction(
  state: RunState,
  action: Extract<
    RunAction,
    {
      type:
        | 'PLAY_CARD'
        | 'USE_ANCESTRAL_KEY'
        | 'END_PLAYER_TURN'
        | 'ACKNOWLEDGE_COMBAT_DEFEAT';
    }
  >,
  catalogs: GameCatalogs
): RunState {
  switch (action.type) {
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
        catalogs.relicEffects,
        toHookCatalogs(catalogs)
      );
      return handleCombatOutcome(
        state,
        res.character,
        res.combat,
        res.rng,
        catalogs
      );
    }

    case 'USE_ANCESTRAL_KEY': {
      if (
        state.phase !== 'COMBAT' ||
        !state.activeCombat ||
        state.activeCombat.outcome !== 'ONGOING'
      ) {
        return state;
      }
      const res = useAncestralKey(
        {
          character: state.character,
          combat: state.activeCombat,
          rng: state.rng,
        },
        action.mode,
        catalogs.relicEffects,
        toHookCatalogs(catalogs)
      );
      const nextState =
        state.metaTracker && res.combat !== state.activeCombat
          ? {
              ...state,
              metaTracker: {
                ...state.metaTracker,
                keysUsedModes: state.metaTracker.keysUsedModes.includes(action.mode)
                  ? state.metaTracker.keysUsedModes
                  : [...state.metaTracker.keysUsedModes, action.mode],
              },
            }
          : state;
      return handleCombatOutcome(
        nextState,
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
        catalogs.relicEffects,
        toHookCatalogs(catalogs)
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
      return buildDefeatRunState(state);
    }
  }
}

import {
  endPlayerTurn,
  initCombat,
  playCard,
  useAncestralKey,
} from '../src/core/combat/combatEngine';
import { createRng } from '../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../src/core/run/runReducer';
import type {
  CharacterState,
  EnemyDefinition,
  GameCatalogs,
  RunState,
} from '../src/core/types';
import { chooseNextMapNode, decideCombatAction, decideNonCombatAction, type SimProfile } from './profiles';

export const MAX_COMBAT_TURNS = 60;
export const MAX_CAMPAIGN_STEPS = 4000;

export interface SingleCombatOutcome {
  won: boolean;
  stalemate: boolean;
  turns: number;
  remainingHp: number;
  maxHp: number;
  cardsPlayed: number;
  playerPoisonAtEnd: number;
  ambushHpLost: number;
  finalEnemyHps: number[];
}

/**
 * Executes a single isolated combat reusing exact `initCombat`, `playCard`, and `endPlayerTurn` rules.
 */
export function simulateSingleCombat(params: {
  character: CharacterState;
  enemies: readonly EnemyDefinition[];
  seed: number;
  profile: SimProfile;
  catalogs: GameCatalogs;
  isBossCombat?: boolean;
  isEliteCombat?: boolean;
  maxTurns?: number;
}): SingleCombatOutcome {
  const {
    character,
    enemies,
    seed,
    profile,
    catalogs,
    isBossCombat = enemies.some((e) => e.category === 'BOSS'),
    isEliteCombat = enemies.some((e) => e.category === 'ELITE'),
    maxTurns = MAX_COMBAT_TURNS,
  } = params;

  const combatRng = createRng(seed);
  let decisionRng = createRng((seed * 7919 + 17) >>> 0);

  const hookCatalogs = {
    divineElements: catalogs.divineElements,
    enemies: catalogs.enemies,
    challengePacts: catalogs.challengePacts,
    cards: catalogs.cards,
    tempCards: catalogs.tempCards,
    preparedOfferings: catalogs.preparedOfferings,
  };

  let ctx = initCombat(character, enemies, combatRng, catalogs.relicEffects, {
    isBossCombat,
    isEliteCombat,
    hookCatalogs,
  });

  const ambushHpLost = ctx.combat.openingAmbush?.totalHpLost ?? 0;
  let cardsPlayed = 0;
  let actionSteps = 0;

  while (
    ctx.combat.outcome === 'ONGOING' &&
    ctx.combat.turn <= maxTurns &&
    actionSteps < 1500
  ) {
    actionSteps += 1;
    const decision = decideCombatAction(ctx.combat, ctx.character, profile, decisionRng);
    decisionRng = decision.nextRng;

    if (decision.action.type === 'USE_ANCESTRAL_KEY') {
      const prevCtx = ctx;
      ctx = useAncestralKey(
        ctx,
        decision.action.mode,
        catalogs.relicEffects,
        hookCatalogs
      );
      if (ctx === prevCtx) {
        ctx = endPlayerTurn(ctx, catalogs.relicEffects, hookCatalogs);
      }
    } else if (decision.action.type === 'PLAY_CARD') {
      const prevCtx = ctx;
      ctx = playCard(
        ctx,
        decision.action.cardInstanceId,
        decision.action.targetEnemyInstanceId,
        catalogs.relicEffects,
        hookCatalogs
      );
      if (ctx !== prevCtx) {
        cardsPlayed += 1;
      } else {
        // Safety break if a chosen card could not be played
        ctx = endPlayerTurn(ctx, catalogs.relicEffects, hookCatalogs);
      }
    } else {
      ctx = endPlayerTurn(ctx, catalogs.relicEffects, hookCatalogs);
    }
  }

  const stalemate = ctx.combat.outcome === 'ONGOING';
  return {
    won: ctx.combat.outcome === 'VICTORY',
    stalemate,
    turns: ctx.combat.turn,
    remainingHp: Math.max(0, ctx.character.hp),
    maxHp: ctx.character.maxHp,
    cardsPlayed,
    playerPoisonAtEnd: ctx.combat.playerStatuses.POISON ?? 0,
    ambushHpLost,
    finalEnemyHps: ctx.combat.enemies.map((e) => e.hp),
  };
}

export interface CampaignSimulationOutcome {
  seed: number;
  profile: SimProfile;
  won: boolean;
  mythOrder: string[];
  mythsCleared: number;
  finalMythId: string;
  finalPhase: RunState['phase'];
  defeatedByName?: string;
  defeatedById?: string;
  defeatedBySource?: 'BOSS' | 'ENEMY' | 'EVENT';
  finalHp: number;
  finalMaxHp: number;
  finalStats: CharacterState['stats'];
  finalDeckSize: number;
  finalDeckCardIds: string[];
  relicCount: number;
  divineElementIds: string[];
  goldEarned: number;
  totalBattlesWon: number;
  eliteWins: number;
  bossWins: number;
  bossEscortsTriggered: number;
  totalTurnsInCombats: number;
  totalAmbushDamage: number;
  actSnapshots: {
    afterMyth1?: CharacterState;
    afterMyth2?: CharacterState;
  };
}

/**
 * Simulates a complete campaign from START to VICTORY or DEFEAT using real `runReducer` transitions.
 */
export function simulateCampaign(params: {
  seed: number;
  profile: SimProfile;
  catalogs: GameCatalogs;
  openingBonus?: 'NONE' | 'GOLD' | 'AGILITY';
}): CampaignSimulationOutcome {
  const { seed, profile, catalogs, openingBonus = 'NONE' } = params;
  let state = createInitialRunState(catalogs, 'shadow', seed);
  state = runReducer(
    state,
    { type: 'START_RUN', raceId: 'shadow', seed, openingBonus },
    catalogs
  );

  let decisionRng = createRng((seed * 104729 + 31) >>> 0);
  let steps = 0;
  let combatTurnGuard = 0;
  let totalTurnsInCombats = 0;
  let lastTrackedTurnKey = '';
  let lastTrackedAmbushKey = '';
  let totalAmbushDamage = 0;
  let bossEscortsTriggered = 0;
  let lastBossEscortKey = '';
  const actSnapshots: CampaignSimulationOutcome['actSnapshots'] = {};

  while (state.phase !== 'VICTORY' && state.phase !== 'DEFEAT' && steps < MAX_CAMPAIGN_STEPS) {
    steps += 1;

    if (state.currentMythIndex === 1 && !actSnapshots.afterMyth1) {
      actSnapshots.afterMyth1 = state.character;
    }
    if (state.currentMythIndex === 2 && !actSnapshots.afterMyth2) {
      actSnapshots.afterMyth2 = state.character;
    }

    if (state.phase === 'MAP') {
      combatTurnGuard = 0;
      const pick = chooseNextMapNode(state, profile, decisionRng);
      if (!pick) break;
      decisionRng = pick.nextRng;
      state = runReducer(state, { type: 'SELECT_MAP_NODE', nodeId: pick.nodeId }, catalogs);
      continue;
    }

    if (state.phase === 'COMBAT' && state.activeCombat) {
      if (state.activeCombat.outcome === 'DEFEAT') {
        const ambushKey = `${state.currentMythIndex}:${state.currentNodeId}`;
        if (state.activeCombat.openingAmbush && lastTrackedAmbushKey !== ambushKey) {
          lastTrackedAmbushKey = ambushKey;
          totalAmbushDamage += state.activeCombat.openingAmbush.totalHpLost;
        }
        state = runReducer(state, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, catalogs);
        continue;
      }
      const ambushKey = `${state.currentMythIndex}:${state.currentNodeId}`;
      if (state.activeCombat.openingAmbush && lastTrackedAmbushKey !== ambushKey) {
        lastTrackedAmbushKey = ambushKey;
        totalAmbushDamage += state.activeCombat.openingAmbush.totalHpLost;
      }
      if (
        state.activeCombat.isBossCombat &&
        state.activeCombat.enemies.length > 1 &&
        lastBossEscortKey !== ambushKey
      ) {
        lastBossEscortKey = ambushKey;
        bossEscortsTriggered += 1;
      }

      const turnKey = `${ambushKey}:${state.activeCombat.turn}`;
      if (lastTrackedTurnKey !== turnKey) {
        lastTrackedTurnKey = turnKey;
        totalTurnsInCombats += 1;
      }

      if (combatTurnGuard > 400) {
        // Stalemate escape
        break;
      }
      combatTurnGuard += 1;

      const decision = decideCombatAction(state.activeCombat, state.character, profile, decisionRng);
      decisionRng = decision.nextRng;
      const action =
        decision.action.type === 'PLAY_CARD' ||
        decision.action.type === 'USE_ANCESTRAL_KEY'
          ? decision.action
          : ({ type: 'END_PLAYER_TURN', expectedTurn: state.activeCombat.turn } as const);
      const nextState = runReducer(state, action, catalogs);
      if (nextState === state) {
        throw new Error(`No-op COMBAT action ${action.type} on seed=${seed} profile=${profile}`);
      }
      state = nextState;
      continue;
    }

    const nonCombat = decideNonCombatAction(state, catalogs, profile, decisionRng);
    decisionRng = nonCombat.nextRng;
    const nextState = runReducer(state, nonCombat.action, catalogs);
    if (nextState === state) {
      throw new Error(
        `No-op ${state.phase} action ${nonCombat.action.type} on seed=${seed} profile=${profile}`
      );
    }
    state = nextState;
  }

  const finalMythId = state.mythOrder[state.currentMythIndex] ?? state.mythOrder[0] ?? 'unknown';
  const defeatCtx = state.runSummary?.defeatContext;

  return {
    seed,
    profile,
    won: state.phase === 'VICTORY',
    mythOrder: [...state.mythOrder],
    mythsCleared: state.phase === 'VICTORY' ? 3 : state.currentMythIndex,
    finalMythId,
    finalPhase: state.phase,
    defeatedByName: defeatCtx?.enemyName ?? defeatCtx?.eventTitle,
    defeatedById: defeatCtx?.enemyId ?? defeatCtx?.eventId,
    defeatedBySource: defeatCtx?.source,
    finalHp: state.character.hp,
    finalMaxHp: state.character.maxHp,
    finalStats: { ...state.character.stats },
    finalDeckSize: state.character.deck.length,
    finalDeckCardIds: state.character.deck.map((c) => c.cardId),
    relicCount: state.character.relics.length,
    divineElementIds: [...state.character.divineElementIds],
    goldEarned: state.goldEarned,
    totalBattlesWon: state.totalBattlesWon,
    eliteWins: state.eliteWins,
    bossWins: state.bossWins,
    bossEscortsTriggered,
    totalTurnsInCombats,
    totalAmbushDamage,
    actSnapshots,
  };
}

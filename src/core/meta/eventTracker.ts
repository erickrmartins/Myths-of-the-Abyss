import type {
  GameCatalogs,
  GameDomainEvent,
  RunAction,
  RunState,
  StatusId,
} from '../types';
import { resolveRunTokenForState } from './metaEngine';

const ALL_COMBAT_STATUSES: readonly StatusId[] = [
  'STRENGTH',
  'POISON',
  'BURN',
  'WEAK',
];

function countUpgradedCards(state: RunState): number {
  let count = 0;
  for (const card of state.character.deck) {
    if (card.upgraded) {
      count += 1;
    }
  }
  return count;
}

/**
 * Pure domain event extractor comparing `(prevState, action, nextState)`.
 * Keeps achievement & currency evaluation completely decoupled from UI and core combat formulas.
 */
export function collectTransitionDomainEvents(
  prevState: RunState,
  action: RunAction,
  nextState: RunState,
  catalogs: GameCatalogs,
  options?: { wonMythIdsCount?: number }
): GameDomainEvent[] {
  const events: GameDomainEvent[] = [];
  const runToken = resolveRunTokenForState(nextState);
  const seq = nextState.metaTracker?.actionSeq ?? 0;
  const actionKey = `${runToken}:${seq}:${action.type}`;

  if (action.type === 'START_RUN' && nextState.phase === 'MAP') {
    events.push({
      type: 'RUN_STARTED',
      runToken,
      actionKey,
      seed: nextState.seed,
      customOrModified: Boolean(
        nextState.metaTracker?.customSeedOrModifier ||
          (action.openingBonus && action.openingBonus !== 'NONE') ||
          action.openingEchoId
      ),
    });
    return events;
  }

  if (action.type === 'SELECT_MAP_NODE') {
    if (action.useBypass && nextState !== prevState) {
      events.push({
        type: 'MAP_BYPASS_USED',
        runToken,
        actionKey: `${actionKey}:BYPASS`,
      });
    }
    if (nextState.phase === 'COMBAT' && nextState.activeCombat?.combatStats) {
      if (
        nextState.activeCombat.openingAmbush &&
        nextState.activeCombat.openingAmbush.attackers.length > 0 &&
        nextState.activeCombat.openingAmbush.totalHpLost === 0
      ) {
        events.push({
          type: 'COMBAT_OPENING_AMBUSH',
          runToken,
          actionKey: `${actionKey}:AMBUSH`,
          blockedCleanly: true,
        });
      }
      if (nextState.activeCombat.combatStats.totalDamageDealt > 0) {
        events.push({
          type: 'COMBAT_MILESTONES',
          runToken,
          actionKey: `${actionKey}:COMBAT_OPEN_DMG`,
          damageDealtDelta: nextState.activeCombat.combatStats.totalDamageDealt,
          maxSingleCardDamage: nextState.activeCombat.combatStats.maxSingleCardDamage,
          maxBlockReached: nextState.activeCombat.combatStats.maxBlockReached,
          maxStrengthReached: nextState.activeCombat.combatStats.maxStrengthReached,
          maxXCostSpent: nextState.activeCombat.combatStats.maxXCostSpent,
          maxPowersActive: nextState.activeCombat.combatStats.maxPowersActive,
          statusesAppliedDelta: {
            ...nextState.activeCombat.combatStats.statusesAppliedToEnemies,
          },
          statusesUsedThisRun:
            nextState.metaTracker?.statusesUsedThisRun ?? [],
          healedDelta: nextState.activeCombat.combatStats.totalHealingDone,
          keyModesUsed: nextState.metaTracker?.keysUsedModes ?? [],
          fafnirShieldBroken: nextState.activeCombat.combatStats.fafnirShieldBroken,
        });
      }
    }
  }

  const isCombatAction =
    action.type === 'PLAY_CARD' ||
    action.type === 'USE_ANCESTRAL_KEY' ||
    action.type === 'END_PLAYER_TURN';

  if (isCombatAction && prevState.phase === 'COMBAT' && prevState.activeCombat) {
    const prevStats = prevState.activeCombat.combatStats;
    const nextStats = nextState.activeCombat?.combatStats;

    if (nextState.phase === 'COMBAT' && nextStats) {
      const dmgDelta = Math.max(
        0,
        nextStats.totalDamageDealt - (prevStats?.totalDamageDealt ?? 0)
      );
      const healDelta = Math.max(
        0,
        nextStats.totalHealingDone - (prevStats?.totalHealingDone ?? 0)
      );
      const statusesDelta: Partial<Record<StatusId, number>> = {};
      for (const sid of ALL_COMBAT_STATUSES) {
        const d =
          (nextStats.statusesAppliedToEnemies[sid] ?? 0) -
          (prevStats?.statusesAppliedToEnemies[sid] ?? 0);
        if (d > 0) {
          statusesDelta[sid] = d;
        }
      }

      if (
        dmgDelta > 0 ||
        healDelta > 0 ||
        Object.keys(statusesDelta).length > 0 ||
        nextStats.maxSingleCardDamage >= 25 ||
        nextStats.maxBlockReached >= 25 ||
        nextStats.maxStrengthReached >= 10 ||
        nextStats.maxXCostSpent >= 4 ||
        nextStats.maxPowersActive >= 3 ||
        nextStats.fafnirShieldBroken ||
        (nextState.metaTracker?.keysUsedModes.length ?? 0) >
          (prevState.metaTracker?.keysUsedModes.length ?? 0) ||
        (nextState.metaTracker?.statusesUsedThisRun.length ?? 0) >
          (prevState.metaTracker?.statusesUsedThisRun.length ?? 0)
      ) {
        events.push({
          type: 'COMBAT_MILESTONES',
          runToken,
          actionKey: `${actionKey}:MILESTONE`,
          damageDealtDelta: dmgDelta,
          maxSingleCardDamage: nextStats.maxSingleCardDamage,
          maxBlockReached: nextStats.maxBlockReached,
          maxStrengthReached: nextStats.maxStrengthReached,
          maxXCostSpent: nextStats.maxXCostSpent,
          maxPowersActive: nextStats.maxPowersActive,
          statusesAppliedDelta: statusesDelta,
          statusesUsedThisRun: nextState.metaTracker?.statusesUsedThisRun ?? [],
          healedDelta: healDelta,
          keyModesUsed: nextState.metaTracker?.keysUsedModes ?? [],
          fafnirShieldBroken: nextStats.fafnirShieldBroken,
        });
      }
    }
  }

  // Detect combat victory transition (even when transitioning straight to REWARD or VICTORY!)
  if (
    prevState.phase === 'COMBAT' &&
    prevState.activeCombat &&
    nextState.totalBattlesWon > prevState.totalBattlesWon
  ) {
    const prevCombat = prevState.activeCombat;
    const isBoss = prevCombat.isBossCombat;
    const isElite = prevCombat.isEliteCombat;
    const isQuickVictory = !isBoss && prevCombat.turn <= 3;
    const quickHealDelta = isQuickVictory
      ? Math.max(0, nextState.character.hp - prevState.character.hp)
      : 0;
    const currentMythId = nextState.mythOrder[nextState.currentMythIndex];
    const currentMyth = currentMythId ? catalogs.myths[currentMythId] : undefined;
    const bossDefId = isBoss
      ? prevCombat.enemies.find((e) => e.category === 'BOSS')?.definitionId ??
        currentMyth?.bossEnemyId
      : undefined;

    // Emit any remaining damage/status/heal deltas from the winning blow cleanly using activeCombat or lastCombatStats snapshot
    const finalStats =
      nextState.activeCombat?.combatStats ??
      nextState.metaTracker?.lastCombatStats ??
      prevCombat.combatStats;
    const prevStats = prevCombat.combatStats;
    if (finalStats) {
      const finalDmgDelta = Math.max(
        0,
        finalStats.totalDamageDealt - (prevStats?.totalDamageDealt ?? 0)
      );
      const finalHealDelta = Math.max(
        0,
        finalStats.totalHealingDone - (prevStats?.totalHealingDone ?? 0)
      );
      const finalStatusesDelta: Partial<Record<StatusId, number>> = {};
      for (const sid of ALL_COMBAT_STATUSES) {
        const d =
          (finalStats.statusesAppliedToEnemies[sid] ?? 0) -
          (prevStats?.statusesAppliedToEnemies[sid] ?? 0);
        if (d > 0) {
          finalStatusesDelta[sid] = d;
        }
      }
      events.push({
        type: 'COMBAT_MILESTONES',
        runToken,
        actionKey: `${actionKey}:FINAL_COMBAT_MILESTONES`,
        damageDealtDelta: finalDmgDelta,
        maxSingleCardDamage: finalStats.maxSingleCardDamage,
        maxBlockReached: finalStats.maxBlockReached,
        maxStrengthReached: finalStats.maxStrengthReached,
        maxXCostSpent: finalStats.maxXCostSpent,
        maxPowersActive: finalStats.maxPowersActive,
        statusesAppliedDelta: finalStatusesDelta,
        statusesUsedThisRun: nextState.metaTracker?.statusesUsedThisRun ?? [],
        healedDelta: finalHealDelta,
        keyModesUsed: nextState.metaTracker?.keysUsedModes ?? [],
        fafnirShieldBroken: finalStats.fafnirShieldBroken,
      });
    }

    events.push({
      type: 'COMBAT_ENDED_VICTORY',
      runToken,
      actionKey: `${actionKey}:COMBAT_WIN_${nextState.totalBattlesWon}`,
      isElite,
      isBoss,
      isQuickVictory,
      enemyCountDefeated: prevCombat.enemies.length,
      defeatedEnemyIds: prevCombat.enemies.map((e) => e.definitionId),
      bossEnemyId: bossDefId,
      mythId: currentMythId,
      mythCategory: currentMyth?.category,
      combatHpLost: Math.max(
        0,
        finalStats?.playerHpLost ?? 0
      ),
      playerHpRemaining: nextState.character.hp,
      hadEscort: Boolean(
        isBoss && nextState.metaTracker?.currentBossHadEscort
      ),
      hasMutation: nextState.character.mutationIds.length > 0,
      healedDelta: quickHealDelta,
    });
  }

  if (
    action.type === 'CHOOSE_DIVINE_ELEMENT' &&
    prevState.phase === 'DIVINE_CHOICE' &&
    nextState.phase === 'MAP'
  ) {
    const nextMythId = nextState.mythOrder[nextState.currentMythIndex] ?? '';
    events.push({
      type: 'MYTH_ENTERED',
      runToken,
      actionKey,
      mythIndex: nextState.currentMythIndex,
      mythId: nextMythId,
      divineCount: nextState.character.divineElementIds.length,
    });
  }

  if (
    action.type === 'CHOOSE_EVENT_OPTION' &&
    prevState.phase === 'EVENT' &&
    nextState !== prevState
  ) {
    const healedDelta = Math.max(0, nextState.character.hp - prevState.character.hp);
    events.push({
      type: 'EVENT_RESOLVED',
      runToken,
      actionKey,
      healedDelta,
    });
  }

  if (
    (action.type === 'CHOOSE_PREPARATION_HEAL' ||
      action.type === 'CHOOSE_PREPARATION_GACHA' ||
      action.type === 'CHOOSE_PREPARATION_UPGRADE') &&
    prevState.phase === 'PREPARATION' &&
    nextState !== prevState
  ) {
    const mode =
      action.type === 'CHOOSE_PREPARATION_HEAL'
        ? 'HEAL'
        : action.type === 'CHOOSE_PREPARATION_GACHA'
        ? 'GACHA'
        : 'UPGRADE';
    const healedDelta = Math.max(0, nextState.character.hp - prevState.character.hp);
    events.push({
      type: 'PREPARATION_USED',
      runToken,
      actionKey,
      mode,
      healedDelta,
      upgradedCount: countUpgradedCards(nextState),
    });
  }

  if (
    (action.type === 'BUY_SHOP_CARD' ||
      action.type === 'BUY_SHOP_RELIC' ||
      action.type === 'BUY_SHOP_OFFERING' ||
      action.type === 'REMOVE_SHOP_CARD' ||
      action.type === 'UPGRADE_SHOP_CARD' ||
      action.type === 'REROLL_SHOP') &&
    prevState.phase === 'SHOP' &&
    nextState !== prevState
  ) {
    events.push({
      type: 'SHOP_ACTION_USED',
      runToken,
      actionKey,
      shopVisitPurchases: nextState.metaTracker?.shopVisitPurchases ?? 0,
      relicCount: nextState.character.relics.length,
      upgradedCount: countUpgradedCards(nextState),
    });
  }

  if (
    action.type === 'CLAIM_REWARD_RELIC' &&
    nextState.character.relics.length > prevState.character.relics.length
  ) {
    events.push({
      type: 'REWARD_COLLECTED',
      runToken,
      actionKey,
      relicCount: nextState.character.relics.length,
    });
  }

  if (
    (nextState.phase === 'VICTORY' || nextState.phase === 'DEFEAT') &&
    prevState.phase !== 'VICTORY' &&
    prevState.phase !== 'DEFEAT'
  ) {
    const prevWonCount = options?.wonMythIdsCount ?? 0;
    const newlyWonMyths =
      nextState.phase === 'VICTORY' ? nextState.mythOrder : [];
    events.push({
      type: 'RUN_COMPLETED',
      runToken,
      actionKey: `${runToken}:RUN_COMPLETED:${nextState.phase}`,
      victory: nextState.phase === 'VICTORY',
      deckSize: nextState.character.deck.length,
      relicCount: nextState.character.relics.length,
      pactCount: nextState.challengePactIds?.length ?? 0,
      mutationCount: nextState.character.mutationIds.length,
      wonMythIdsCount:
        newlyWonMyths.length > 0
          ? Math.max(prevWonCount, newlyWonMyths.length)
          : prevWonCount,
      defeatedByEvent: nextState.runSummary?.defeatContext?.source === 'EVENT',
    });
  }

  return events;
}

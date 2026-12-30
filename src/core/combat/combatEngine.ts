import { shuffle, type RngState } from '../rng/seededRng';
import type {
  AbyssalMutationDefinition,
  CardEffect,
  ChallengePactId,
  CharacterState,
  CombatCardInstance,
  CombatEnemyState,
  CombatMetaStats,
  CombatState,
  DivineElementDefinition,
  EnemyDefinition,
  RelicEffectDefinition,
  StatusId,
  TurnOrder,
} from '../types';
import { drawCards, MAX_HAND_SIZE } from './deckDraw';
import { resolveDeckCard } from '../deck/deckService';
import {
  applyDamageToEnemyWithBlock,
  dispatchCombatHooks,
  resolveCombatHealAmount,
  type HookCatalogs,
} from './hooks';
import {
  canPlayCardWithEnergy,
  resolveCardAttackDamage,
  resolveCardBaseValue,
  resolveCardEffectWithEnergy,
  resolveCardEnergySpent,
  resolveEnemyAttackDamage,
} from './resolveCardValue';
import { resolveCombatChallengePactModifiers } from '../run/challengePacts';
import {
  applyPlayerStatusWithCaps,
  applyStatus,
  createEmptyStatuses,
  tickTurnStatuses,
} from './statusEffects';

export const BASE_MAX_ENERGY = 3;
export const BASE_DRAW_COUNT = 5;
export { drawCards, MAX_HAND_SIZE };

/**
 * Computes effective player Agilidade in combat, factoring in any passive Divine Blessing bonuses
 * (e.g., Tsukuyomi Crescente Lunar #107) and Abyssal Mutation penalties (#113 Peso da Chave). Shared with map preview (#118).
 */
export function resolveCharacterCombatAgility(
  character: Pick<CharacterState, 'stats' | 'divineElementIds'> & {
    mutationIds?: readonly string[];
  },
  divineElements?: Record<string, DivineElementDefinition>,
  mutations?: Record<string, AbyssalMutationDefinition>
): number {
  let agility = character.stats.agility;
  if (divineElements) {
    for (const elementId of character.divineElementIds ?? []) {
      const el = Object.prototype.hasOwnProperty.call(divineElements, elementId)
        ? divineElements[elementId]
        : undefined;
      if (el?.combatAgilityBonus) {
        agility += el.combatAgilityBonus;
      }
    }
  }
  if (mutations) {
    for (const mutId of character.mutationIds ?? []) {
      const mut = Object.prototype.hasOwnProperty.call(mutations, mutId)
        ? mutations[mutId]
        : undefined;
      if (mut?.combatAgilityDelta) {
        agility += mut.combatAgilityDelta;
      }
    }
  }
  return Math.max(0, agility);
}

export interface CombatContext {
  character: CharacterState;
  combat: CombatState;
  rng: RngState;
}

function syncBossHpThresholdBuffs(
  enemies: CombatEnemyState[],
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>
): { enemies: CombatEnemyState[]; logs: string[] } {
  const enemiesMap = hookCatalogs?.enemies;
  if (!enemiesMap) {
    return { enemies, logs: [] };
  }

  let hasThresholdEnemy = false;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (enemy.hp <= 0 || enemy.maxHp <= 0) {
      continue;
    }
    const def = Object.prototype.hasOwnProperty.call(enemiesMap, enemy.definitionId)
      ? enemiesMap[enemy.definitionId]
      : undefined;
    const bossHooks = def?.bossHooks;
    if (!bossHooks) {
      continue;
    }
    for (let j = 0; j < bossHooks.length; j++) {
      const ratio = bossHooks[j].hpThresholdStepRatio;
      if (ratio !== undefined && ratio > 0) {
        hasThresholdEnemy = true;
        break;
      }
    }
    if (hasThresholdEnemy) {
      break;
    }
  }
  if (!hasThresholdEnemy) {
    return { enemies, logs: [] };
  }

  const logs: string[] = [];
  let updatedEnemies: CombatEnemyState[] | null = null;

  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    if (enemy.hp <= 0 || enemy.maxHp <= 0) {
      continue;
    }
    const def = Object.prototype.hasOwnProperty.call(
      enemiesMap,
      enemy.definitionId
    )
      ? enemiesMap[enemy.definitionId]
      : undefined;
    const bossHooks = def?.bossHooks;
    if (!bossHooks) {
      continue;
    }

    let nextEnemy = enemy;
    let enemyChanged = false;
    for (let j = 0; j < bossHooks.length; j++) {
      const hook = bossHooks[j];
      const step = hook.hpThresholdStepRatio;
      if (step === undefined || step <= 0) {
        continue;
      }
      const triggered = [...(nextEnemy.triggeredHpThresholds ?? [])];
      let nextStatuses = nextEnemy.statuses;
      let hitNewStep = false;

      for (let t = 1 - step; t > 0.001; t -= step) {
        const threshold = Number(t.toFixed(4));
        const thresholdHp = Math.floor(nextEnemy.maxHp * threshold);
        if (nextEnemy.hp <= thresholdHp && !triggered.includes(threshold)) {
          triggered.push(threshold);
          const statusId = hook.statusId ?? 'STRENGTH';
          const amount = hook.value ?? 3;
          nextStatuses = applyStatus(nextStatuses, statusId, amount);
          hitNewStep = true;
          logs.push(
            `${hook.name}: ${nextEnemy.name} caiu a ${Math.round(threshold * 100)}% de HP e recebeu +${amount} ${statusId}!`
          );
        }
      }

      if (hitNewStep) {
        enemyChanged = true;
        nextEnemy = {
          ...nextEnemy,
          statuses: nextStatuses,
          triggeredHpThresholds: triggered,
        };
      }
    }

    if (enemyChanged) {
      if (!updatedEnemies) {
        updatedEnemies = [...enemies];
      }
      updatedEnemies[i] = nextEnemy;
    }
  }

  return updatedEnemies ? { enemies: updatedEnemies, logs } : { enemies, logs: [] };
}

function triggerKillRelics(
  killCount: number,
  character: CharacterState,
  combat: CombatState,
  relicEffects: Record<string, RelicEffectDefinition>,
  rng?: RngState,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>,
  hookDepth = 0
): { character: CharacterState; combat: CombatState; rng?: RngState } {
  let nextChar = character;
  let nextCombat = combat;
  let nextRng = rng;

  for (let k = 0; k < killCount; k++) {
    const res = dispatchCombatHooks('ON_ENEMY_KILLED', {
      character: nextChar,
      combat: nextCombat,
      relicEffects,
      rng: nextRng,
      catalogs: hookCatalogs,
      hookDepth,
    });
    nextChar = res.character;
    nextCombat = res.combat;
    nextRng = res.rng;
  }

  return { character: nextChar, combat: nextCombat, rng: nextRng };
}

/**
 * Computes turn initiative strictly from Agilidade:
 * player.agility >= highest living enemy agility => PLAYER_FIRST, else ENEMY_FIRST.
 */
export function determineTurnOrder(
  playerAgility: number,
  enemies: readonly CombatEnemyState[]
): TurnOrder {
  const livingEnemies = enemies.filter((enemy) => enemy.hp > 0);
  if (livingEnemies.length === 0) {
    return 'PLAYER_FIRST';
  }
  const highestEnemyAgility = Math.max(...livingEnemies.map((e) => e.agility));
  return playerAgility >= highestEnemyAgility ? 'PLAYER_FIRST' : 'ENEMY_FIRST';
}

function applyDamageToPlayer(
  character: CharacterState,
  playerBlock: number,
  damage: number
): { character: CharacterState; playerBlock: number; hpLost: number } {
  if (damage <= 0) {
    return { character, playerBlock, hpLost: 0 };
  }
  const blocked = Math.min(playerBlock, damage);
  const remainingDamage = damage - blocked;
  const nextHp = Math.max(0, character.hp - remainingDamage);
  return {
    character: { ...character, hp: nextHp },
    playerBlock: playerBlock - blocked,
    hpLost: character.hp - nextHp,
  };
}

function updateCombatOutcome(
  character: CharacterState,
  combat: CombatState
): CombatState {
  if (character.hp <= 0) {
    return combat.outcome === 'DEFEAT' ? combat : { ...combat, outcome: 'DEFEAT' };
  }
  if (combat.enemies.every((enemy) => enemy.hp <= 0)) {
    return combat.outcome === 'VICTORY' ? combat : { ...combat, outcome: 'VICTORY' };
  }
  return combat.outcome === 'ONGOING' ? combat : { ...combat, outcome: 'ONGOING' };
}

function finalizeCombatOutcome(
  character: CharacterState,
  combat: CombatState,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>,
  rng?: RngState
): { character: CharacterState; combat: CombatState; rng?: RngState } {
  const prevOutcome = combat.outcome;
  const updated = updateCombatOutcome(character, combat);
  if (prevOutcome !== 'VICTORY' && updated.outcome === 'VICTORY') {
    const endCombatHook = dispatchCombatHooks('ON_COMBAT_END', {
      character,
      combat: updated,
      relicEffects,
      rng,
      catalogs: hookCatalogs,
    });
    return {
      character: endCombatHook.character,
      combat: endCombatHook.combat,
      rng: endCombatHook.rng,
    };
  }
  return { character, combat: updated, rng };
}

function runEnemyPhase(
  character: CharacterState,
  combat: CombatState,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>,
  preserveOpeningBlock = false
): { character: CharacterState; combat: CombatState; attackers: string[] } {
  let nextChar = character;
  let nextCombat = combat;

  if (nextCombat.enemies.some((e) => e.hp > 0)) {
    const enemyTurnHook = dispatchCombatHooks('ON_ENEMY_TURN_START', {
      character: nextChar,
      combat: nextCombat,
      relicEffects,
      catalogs: hookCatalogs,
    });
    nextChar = enemyTurnHook.character;
    nextCombat = enemyTurnHook.combat;
  }

  const nextEnemies = [...nextCombat.enemies];
  const attackers: string[] = [];

  for (let i = 0; i < nextEnemies.length; i++) {
    let enemy = nextEnemies[i];
    if (enemy.hp <= 0) {
      continue;
    }

    // Block resets at start of enemy's turn unless Fafnir's Gold Shield, Cila's permanent scale, or Turn-0 opening ambush preserves it (#110, #121)
    enemy = {
      ...enemy,
      block:
        preserveOpeningBlock
          ? Math.max(enemy.block, enemy.permanentBlockBonus ?? 0)
          : enemy.retainBlockUntilBroken && enemy.block > 0
            ? enemy.block
            : enemy.permanentBlockBonus ?? 0,
    };

    // Status tick (Poison persists, Burn triggers once then expires)
    const tick = tickTurnStatuses(enemy.hp, enemy.statuses, enemy.name);
    enemy = { ...enemy, hp: tick.hp, statuses: tick.statuses };
    if (tick.logs.length > 0) {
      nextCombat = { ...nextCombat, log: [...nextCombat.log, ...tick.logs] };
    }
    if (enemy.hp > 0) {
      nextEnemies[i] = enemy;
      const synced = syncBossHpThresholdBuffs(nextEnemies, hookCatalogs);
      if (synced.logs.length > 0) {
        enemy = synced.enemies[i];
        nextCombat = {
          ...nextCombat,
          enemies: synced.enemies,
          log: [...nextCombat.log, ...synced.logs],
        };
      }
    }

    if (enemy.hp <= 0) {
      nextEnemies[i] = enemy;
      nextCombat = {
        ...nextCombat,
        enemies: [...nextEnemies],
        log: [...nextCombat.log, `${enemy.name} sucumbiu aos efeitos de status.`],
      };
      const killRes = triggerKillRelics(
        1,
        nextChar,
        nextCombat,
        relicEffects,
        undefined,
        hookCatalogs,
        1
      );
      nextChar = killRes.character;
      nextCombat = killRes.combat;
      for (let idx = 0; idx < nextEnemies.length; idx++) {
        nextEnemies[idx] = nextCombat.enemies[idx];
      }
      continue;
    }

    const intent = enemy.intents[enemy.currentIntentIndex % enemy.intents.length];
    if (intent) {
      attackers.push(enemy.name);
      if (intent.type === 'ATTACK') {
        const hits = intent.hits ?? 1;
        const perHit = resolveEnemyAttackDamage(intent, enemy.statuses);
        let totalDealtToHp = 0;
        for (let h = 0; h < hits; h++) {
          const res = applyDamageToPlayer(nextChar, nextCombat.playerBlock, perHit);
          nextChar = res.character;
          nextCombat = { ...nextCombat, playerBlock: res.playerBlock };
          totalDealtToHp += res.hpLost;
        }
        nextCombat = {
          ...nextCombat,
          log: [
            ...nextCombat.log,
            `${enemy.name} atacou (${perHit}×${hits}) causando ${totalDealtToHp} de dano em HP.`,
          ],
        };
        if (totalDealtToHp > 0) {
          nextEnemies[i] = enemy;
          nextCombat = {
            ...nextCombat,
            enemies: [...nextEnemies],
          };
          const dmgHook = dispatchCombatHooks('ON_DAMAGE_TAKEN', {
            character: nextChar,
            combat: nextCombat,
            relicEffects,
            catalogs: hookCatalogs,
          });
          nextChar = dmgHook.character;
          nextCombat = dmgHook.combat;
          for (let idx = 0; idx < nextEnemies.length; idx++) {
            nextEnemies[idx] = nextCombat.enemies[idx];
          }
          enemy = nextEnemies[i];
          if (dmgHook.killsTriggered > 0) {
            const killRes = triggerKillRelics(
              dmgHook.killsTriggered,
              nextChar,
              nextCombat,
              relicEffects,
              undefined,
              hookCatalogs,
              1
            );
            nextChar = killRes.character;
            nextCombat = killRes.combat;
            for (let idx = 0; idx < nextEnemies.length; idx++) {
              nextEnemies[idx] = nextCombat.enemies[idx];
            }
            enemy = nextEnemies[i];
          }
        }
      } else if (intent.type === 'DEFEND') {
        enemy = { ...enemy, block: enemy.block + intent.value };
        nextCombat = {
          ...nextCombat,
          log: [...nextCombat.log, `${enemy.name} ganhou ${intent.value} de Defesa.`],
        };
      } else if (intent.type === 'BUFF') {
        const statusId = intent.statusId ?? 'STRENGTH';
        enemy = {
          ...enemy,
          statuses: applyStatus(enemy.statuses, statusId, intent.value),
          block: enemy.block + (intent.blockValue ?? 0),
        };
        nextCombat = {
          ...nextCombat,
          log: [
            ...nextCombat.log,
            `${enemy.name} recebeu +${intent.value} ${statusId}.`,
          ],
        };
      } else if (intent.type === 'DEBUFF') {
        const statusId = intent.statusId ?? 'WEAK';
        const updatedPlayerStatuses = applyPlayerStatusWithCaps(
          nextCombat.playerStatuses,
          statusId,
          intent.value,
          nextChar.maxHp
        );
        nextCombat = {
          ...nextCombat,
          playerStatuses: updatedPlayerStatuses,
          log: [
            ...nextCombat.log,
            `${enemy.name} aplicou ${intent.value} ${statusId} em A Sombra.`,
          ],
        };
      }
      enemy = {
        ...enemy,
        currentIntentIndex: (enemy.currentIntentIndex + 1) % enemy.intents.length,
      };
    }

    nextEnemies[i] = enemy;
    if (nextChar.hp <= 0) {
      nextCombat = {
        ...nextCombat,
        defeatedByEnemyInstanceId: enemy.instanceId,
      };
      break;
    }
  }

  nextCombat = updateCombatOutcome(nextChar, {
    ...nextCombat,
    enemies: nextEnemies,
  });

  return { character: nextChar, combat: nextCombat, attackers };
}

function beginPlayerTurn(
  character: CharacterState,
  combat: CombatState,
  rng: RngState,
  relicEffects: Record<string, RelicEffectDefinition>,
  options: {
    isFirstTurnStartOfCombat: boolean;
    preserveOpeningEnergy: boolean;
    drawNeeded: boolean;
    preEnemyStatuses?: Record<StatusId, number>;
    hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>;
  }
): CombatContext {
  let nextChar = character;
  const startingBlock = options.isFirstTurnStartOfCombat
    ? combat.playerBlock
    : combat.retainedBlock ?? 0;

  let nextCombat: CombatState = {
    ...combat,
    energy: options.preserveOpeningEnergy ? combat.energy : combat.maxEnergy,
    playerBlock: startingBlock,
    retainedBlock: 0,
    playerDirectEnemyDamageThisTurn: 0,
  };

  // Tick player statuses (Poison / Burn) at start of player turn.
  // Any Poison/Burn newly applied during a pre-turn ENEMY_FIRST action is visible first and ticks next turn (#72).
  if (options.preEnemyStatuses) {
    const pre = options.preEnemyStatuses;
    const tick = tickTurnStatuses(nextChar.hp, pre, 'A Sombra');
    const addedPoison = Math.max(0, nextCombat.playerStatuses.POISON - pre.POISON);
    const addedBurn = Math.max(0, nextCombat.playerStatuses.BURN - pre.BURN);
    nextChar = { ...nextChar, hp: tick.hp };
    nextCombat = {
      ...nextCombat,
      playerStatuses: {
        ...nextCombat.playerStatuses,
        POISON: tick.statuses.POISON + addedPoison,
        BURN: tick.statuses.BURN + addedBurn,
      },
      log: tick.logs.length > 0 ? [...nextCombat.log, ...tick.logs] : nextCombat.log,
    };
  } else {
    const tick = tickTurnStatuses(nextChar.hp, nextCombat.playerStatuses, 'A Sombra');
    nextChar = { ...nextChar, hp: tick.hp };
    nextCombat = {
      ...nextCombat,
      playerStatuses: tick.statuses,
      log: tick.logs.length > 0 ? [...nextCombat.log, ...tick.logs] : nextCombat.log,
    };
  }

  nextCombat = updateCombatOutcome(nextChar, nextCombat);
  if (nextCombat.outcome !== 'ONGOING') {
    return { character: nextChar, combat: nextCombat, rng };
  }

  const turnHook = dispatchCombatHooks('ON_TURN_START', {
    character: nextChar,
    combat: nextCombat,
    relicEffects,
    rng,
    catalogs: options.hookCatalogs,
  });
  nextChar = turnHook.character;
  nextCombat = turnHook.combat;
  let nextRng = turnHook.rng ?? rng;

  if (turnHook.killsTriggered > 0) {
    const killRes = triggerKillRelics(
      turnHook.killsTriggered,
      nextChar,
      nextCombat,
      relicEffects,
      nextRng,
      options.hookCatalogs,
      1
    );
    nextChar = killRes.character;
    nextCombat = killRes.combat;
    nextRng = killRes.rng ?? nextRng;
  }

  const outcomeRes = finalizeCombatOutcome(
    nextChar,
    nextCombat,
    relicEffects,
    options.hookCatalogs,
    nextRng
  );
  nextChar = outcomeRes.character;
  nextCombat = outcomeRes.combat;
  nextRng = outcomeRes.rng ?? nextRng;
  if (nextCombat.outcome !== 'ONGOING') {
    return { character: nextChar, combat: nextCombat, rng: nextRng };
  }

  if (options.drawNeeded) {
    const drawn = drawCards(nextCombat, BASE_DRAW_COUNT, nextRng);
    nextCombat = drawn.combat;
    nextRng = drawn.rng;
  }

  return { character: nextChar, combat: nextCombat, rng: nextRng };
}

function createEmptyCombatMetaStats(): CombatMetaStats {
  return {
    totalDamageDealt: 0,
    maxSingleCardDamage: 0,
    maxBlockReached: 0,
    maxStrengthReached: 0,
    maxXCostSpent: 0,
    maxPowersActive: 0,
    statusesAppliedToEnemies: createEmptyStatuses(),
    statusesUsedInCombat: [],
    playerHpLost: 0,
    ambushBlockedCleanly: false,
    fafnirHadRichShield: false,
    fafnirShieldBroken: false,
    totalHealingDone: 0,
  };
}

function mergeCombatMetaStats(
  prevCombat: CombatState,
  prevCharHp: number,
  nextChar: CharacterState,
  nextCombat: CombatState,
  options?: {
    trackEnemyStatusesIncrease?: boolean;
    singleCardDamageCheck?: boolean;
    xCostSpent?: number;
    ambushBlockedCleanly?: boolean;
    fafnirHadRichShield?: boolean;
  }
): CombatState {
  const prev = prevCombat.combatStats ?? createEmptyCombatMetaStats();
  const nextStatusesApplied: Record<StatusId, number> = {
    ...prev.statusesAppliedToEnemies,
  };
  const usedSet = new Set<StatusId>(prev.statusesUsedInCombat);

  let enemyHpLost = 0;
  let enemyTotalLostWithBlock = 0;

  for (let i = 0; i < nextCombat.enemies.length; i++) {
    const prevE = prevCombat.enemies[i];
    const nextE = nextCombat.enemies[i];
    if (!prevE || !nextE) continue;
    const hpDrop = Math.max(0, prevE.hp - nextE.hp);
    const blockDrop = Math.max(0, prevE.block - nextE.block);
    enemyHpLost += hpDrop;
    enemyTotalLostWithBlock += hpDrop + blockDrop;

    if (options?.trackEnemyStatusesIncrease) {
      for (const sid of ['POISON', 'BURN', 'WEAK'] as const) {
        const gained = Math.max(
          0,
          (nextE.statuses[sid] ?? 0) - (prevE.statuses[sid] ?? 0)
        );
        if (gained > 0) {
          nextStatusesApplied[sid] = (nextStatusesApplied[sid] ?? 0) + gained;
          usedSet.add(sid);
        }
      }
    }
  }

  const strengthActive =
    nextChar.stats.strength + (nextCombat.playerStatuses.STRENGTH ?? 0);
  if ((nextCombat.playerStatuses.STRENGTH ?? 0) > 0) {
    usedSet.add('STRENGTH');
  }

  const hpLostPlayer = Math.max(0, prevCharHp - nextChar.hp);
  const healedPlayer = Math.max(0, nextChar.hp - prevCharHp);

  const fafnir = nextCombat.enemies.find((e) => e.definitionId === 'fafnir');
  const hadRichFafnir =
    options?.fafnirHadRichShield !== undefined
      ? options.fafnirHadRichShield
      : prev.fafnirHadRichShield;
  const fafnirBrokenNow =
    prev.fafnirShieldBroken ||
    Boolean(
      hadRichFafnir &&
        fafnir &&
        fafnir.block <= 0 &&
        !fafnir.retainBlockUntilBroken
    );

  return {
    ...nextCombat,
    combatStats: {
      totalDamageDealt: prev.totalDamageDealt + enemyHpLost,
      maxSingleCardDamage: options?.singleCardDamageCheck
        ? Math.max(prev.maxSingleCardDamage, enemyTotalLostWithBlock)
        : prev.maxSingleCardDamage,
      maxBlockReached: Math.max(prev.maxBlockReached, nextCombat.playerBlock),
      maxStrengthReached: Math.max(prev.maxStrengthReached, strengthActive),
      maxXCostSpent:
        options?.xCostSpent !== undefined
          ? Math.max(prev.maxXCostSpent, options.xCostSpent)
          : prev.maxXCostSpent,
      maxPowersActive: Math.max(
        prev.maxPowersActive,
        nextCombat.activePowers?.length ?? 0
      ),
      statusesAppliedToEnemies: nextStatusesApplied,
      statusesUsedInCombat: Array.from(usedSet),
      playerHpLost: prev.playerHpLost + hpLostPlayer,
      ambushBlockedCleanly:
        prev.ambushBlockedCleanly || Boolean(options?.ambushBlockedCleanly),
      fafnirHadRichShield: hadRichFafnir,
      fafnirShieldBroken: fafnirBrokenNow,
      totalHealingDone: prev.totalHealingDone + healedPlayer,
    },
  };
}

/**
 * Starts a combat encounter, shuffles the deck deterministically, fires ON_COMBAT_START relics,
 * resolves Turn 1 Agilidade initiative, and prepares the player's first playable state.
 */
export function initCombat(
  character: CharacterState,
  enemyDefs: readonly EnemyDefinition[],
  rng: RngState,
  relicEffects: Record<string, RelicEffectDefinition>,
  flags: {
    isBossCombat: boolean;
    isEliteCombat: boolean;
    challengePactIds?: readonly ChallengePactId[];
    preparedOfferingId?: string;
    hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>;
  }
): CombatContext {
  const hookCatalogs = flags.hookCatalogs;
  const {
    pactList,
    bossHpMultiplier,
    bossStrengthBonus,
    enemyAgilityBonus,
    eliteStartBlock,
  } = resolveCombatChallengePactModifiers(
    flags.challengePactIds,
    hookCatalogs?.challengePacts,
    { isBossCombat: flags.isBossCombat, isEliteCombat: flags.isEliteCombat }
  );

  const enemies: CombatEnemyState[] = enemyDefs.map((def, index) => {
    const scaledMaxHp =
      bossHpMultiplier !== 1 ? Math.ceil(def.maxHp * bossHpMultiplier) : def.maxHp;
    const baseStatuses = createEmptyStatuses();
    if (bossStrengthBonus > 0) {
      baseStatuses.STRENGTH = bossStrengthBonus;
    }
    return {
      instanceId: `enemy-${index}-${def.id}`,
      definitionId: def.id,
      name: def.name,
      category: def.category,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      agility: def.agility + enemyAgilityBonus,
      block: def.category === 'ELITE' ? eliteStartBlock : 0,
      spritePath: def.spritePath,
      ...(def.traitTitle ? { traitTitle: def.traitTitle } : {}),
      ...(def.traitSummary ? { traitSummary: def.traitSummary } : {}),
      ...(def.retainBlockUntilBroken ? { retainBlockUntilBroken: true } : {}),
      statuses: baseStatuses,
      intents: def.intents,
      currentIntentIndex: 0,
    };
  });

  const cardsCatalog = hookCatalogs?.cards;
  const deckInstances: CombatCardInstance[] = character.deck
    .map<CombatCardInstance | null>((entry, idx) => {
      const resolvedDef = resolveDeckCard(entry, cardsCatalog);
      if (!resolvedDef) {
        return null;
      }
      return {
        instanceId: `card-${idx}-${resolvedDef.id}`,
        deckCardUid: entry.uid,
        ...(entry.upgraded ? { upgraded: true } : {}),
        definition: resolvedDef,
      };
    })
    .filter((item): item is CombatCardInstance => Boolean(item));

  const shuffled = shuffle(deckInstances, rng);
  const initialAgility = resolveCharacterCombatAgility(
    character,
    hookCatalogs?.divineElements,
    hookCatalogs?.mutations
  );
  const turnOrder = determineTurnOrder(initialAgility, enemies);

  let nextCombat: CombatState = {
    turn: 1,
    activeTurnOrder: turnOrder,
    energy: BASE_MAX_ENERGY,
    maxEnergy: BASE_MAX_ENERGY,
    baseMaxEnergy: BASE_MAX_ENERGY,
    playerBlock: 0,
    retainedBlock: 0,
    playerStatuses: createEmptyStatuses(),
    drawPile: shuffled.items,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    activePowers: [],
    ...(flags.preparedOfferingId
      ? { activeOfferingIds: [flags.preparedOfferingId] }
      : {}),
    firedHookKeysThisTurn: [],
    ...(pactList.length > 0 ? { activeChallengePactIds: pactList } : {}),
    enemies,
    isBossCombat: flags.isBossCombat,
    isEliteCombat: flags.isEliteCombat,
    outcome: 'ONGOING',
    log: ['Combate iniciado!'],
  };

  const preHooksCombat = {
    ...nextCombat,
    combatStats: createEmptyCombatMetaStats(),
  };

  let nextChar = character;
  let nextRng = shuffled.nextRng;

  const drawn = drawCards(preHooksCombat, BASE_DRAW_COUNT, nextRng);
  nextCombat = drawn.combat;
  nextRng = drawn.rng;

  const logCountBeforeStart = nextCombat.log.length;
  const startHook = dispatchCombatHooks('ON_COMBAT_START', {
    character: nextChar,
    combat: nextCombat,
    relicEffects,
    rng: nextRng,
    catalogs: hookCatalogs,
    isPlayerFirst: turnOrder === 'PLAYER_FIRST',
  });
  nextChar = startHook.character;
  nextCombat = startHook.combat;
  nextRng = startHook.rng ?? nextRng;

  const fafnirRichShieldActive =
    nextChar.gold >= 100 &&
    nextCombat.enemies.some(
      (e) =>
        e.definitionId === 'fafnir' &&
        Boolean(e.retainBlockUntilBroken) &&
        e.block >= 100
    );

  const openingEnemyDamages: Record<string, number> = {};
  let totalOpeningEnemyDamage = 0;
  for (let i = 0; i < enemies.length; i++) {
    const dmg = Math.max(0, enemies[i].hp - (nextCombat.enemies[i]?.hp ?? enemies[i].hp));
    if (dmg > 0) {
      openingEnemyDamages[enemies[i].instanceId] = dmg;
      totalOpeningEnemyDamage += dmg;
    }
  }
  if (totalOpeningEnemyDamage > 0) {
    const strikeLogs = nextCombat.log
      .slice(logCountBeforeStart)
      .filter((entry) => entry.includes('de dano') || entry.includes('causou'));
    nextCombat = {
      ...nextCombat,
      openingPlayerStrike: {
        totalDamage: totalOpeningEnemyDamage,
        enemyDamages: openingEnemyDamages,
        sources: strikeLogs,
      },
    };
  }

  if (startHook.killsTriggered > 0) {
    const killRes = triggerKillRelics(
      startHook.killsTriggered,
      nextChar,
      nextCombat,
      relicEffects,
      nextRng,
      hookCatalogs,
      1
    );
    nextChar = killRes.character;
    nextCombat = killRes.combat;
    nextRng = killRes.rng ?? nextRng;
  }

  const initOutcomeRes = finalizeCombatOutcome(
    nextChar,
    nextCombat,
    relicEffects,
    hookCatalogs,
    nextRng
  );
  nextChar = initOutcomeRes.character;
  nextCombat = initOutcomeRes.combat;
  nextRng = initOutcomeRes.rng ?? nextRng;

  if (nextCombat.outcome !== 'ONGOING') {
    const trackedDone = mergeCombatMetaStats(
      preHooksCombat,
      character.hp,
      nextChar,
      nextCombat,
      {
        trackEnemyStatusesIncrease: true,
        fafnirHadRichShield: fafnirRichShieldActive,
      }
    );
    return { character: nextChar, combat: trackedDone, rng: nextRng };
  }

  const effectiveAgility = resolveCharacterCombatAgility(
    nextChar,
    hookCatalogs?.divineElements,
    hookCatalogs?.mutations
  );
  const effectiveTurnOrder = determineTurnOrder(
    effectiveAgility,
    nextCombat.enemies
  );
  const livingHighestEnemyAgility = nextCombat.enemies.reduce(
    (max, e) => (e.hp > 0 ? Math.max(max, e.agility) : max),
    0
  );
  nextCombat = {
    ...nextCombat,
    activeTurnOrder: effectiveTurnOrder,
    log: [
      ...nextCombat.log,
      `Ordem no Turno 1: ${
        effectiveTurnOrder === 'PLAYER_FIRST'
          ? 'A Sombra age primeiro (Agilidade)'
          : 'Inimigo age primeiro (Agilidade)'
      }.`,
    ],
  };

  if (effectiveTurnOrder === 'ENEMY_FIRST') {
    const hpBeforeAmbush = nextChar.hp;
    const blockBeforeAmbush = nextCombat.playerBlock;
    const ambushGuard = Math.max(0, nextChar.stats.constitution);
    const statusesBeforeAmbush = nextCombat.playerStatuses;

    // Smooth Turn-0 ambush spikes: only the fastest living enemy ambushes before Turn 1 (#1),
    // and Constitution grants temporary reflex guard strictly during Turn-0 ambush (#5).
    const fastestIdx = nextCombat.enemies.reduce((best, e, idx, arr) => {
      if (e.hp <= 0) return best;
      if (best === -1 || e.agility > arr[best].agility) return idx;
      return best;
    }, -1);
    const fastestEnemy = fastestIdx >= 0 ? nextCombat.enemies[fastestIdx] : undefined;
    const ambushEnemies = nextCombat.enemies.map((e, idx) =>
      idx === fastestIdx ? e : { ...e, hp: 0 }
    );
    const enemyRes = runEnemyPhase(
      nextChar,
      {
        ...nextCombat,
        playerBlock: blockBeforeAmbush + ambushGuard,
        enemies: ambushEnemies,
      },
      relicEffects,
      hookCatalogs,
      true
    );
    const restoredEnemies = enemyRes.combat.enemies.map((e, idx) =>
      idx === fastestIdx ? e : nextCombat.enemies[idx]
    );
    nextChar = enemyRes.character;
    const ambushFinal = finalizeCombatOutcome(
      nextChar,
      {
        ...enemyRes.combat,
        playerBlock: Math.min(enemyRes.combat.playerBlock, blockBeforeAmbush),
        enemies: restoredEnemies,
        ambushActedEnemyIds: fastestEnemy ? [fastestEnemy.instanceId] : [],
        openingAmbush: {
          attackers: enemyRes.attackers,
          totalHpLost: Math.max(0, hpBeforeAmbush - nextChar.hp),
          playerAgility: effectiveAgility,
          highestEnemyAgility: livingHighestEnemyAgility,
        },
      },
      relicEffects,
      hookCatalogs,
      nextRng
    );
    nextChar = ambushFinal.character;
    nextCombat = ambushFinal.combat;
    nextRng = ambushFinal.rng ?? nextRng;
    if (nextCombat.outcome !== 'ONGOING') {
      const trackedAmbushEnd = mergeCombatMetaStats(
        preHooksCombat,
        character.hp,
        nextChar,
        nextCombat,
        {
          trackEnemyStatusesIncrease: true,
          ambushBlockedCleanly:
            Boolean(nextCombat.openingAmbush?.attackers.length) &&
            (nextCombat.openingAmbush?.totalHpLost ?? 1) === 0,
          fafnirHadRichShield: fafnirRichShieldActive,
        }
      );
      return { character: nextChar, combat: trackedAmbushEnd, rng: nextRng };
    }
    const turnOneCtx = beginPlayerTurn(nextChar, nextCombat, nextRng, relicEffects, {
      isFirstTurnStartOfCombat: true,
      preserveOpeningEnergy: true,
      drawNeeded: false,
      preEnemyStatuses: statusesBeforeAmbush,
      hookCatalogs,
    });
    return {
      ...turnOneCtx,
      combat: mergeCombatMetaStats(
        preHooksCombat,
        character.hp,
        turnOneCtx.character,
        turnOneCtx.combat,
        {
          trackEnemyStatusesIncrease: true,
          ambushBlockedCleanly:
            Boolean(nextCombat.openingAmbush?.attackers.length) &&
            (nextCombat.openingAmbush?.totalHpLost ?? 1) === 0,
          fafnirHadRichShield: fafnirRichShieldActive,
        }
      ),
    };
  }

  const firstTurnCtx = beginPlayerTurn(nextChar, nextCombat, nextRng, relicEffects, {
    isFirstTurnStartOfCombat: true,
    preserveOpeningEnergy: true,
    drawNeeded: false,
    hookCatalogs,
  });
  return {
    ...firstTurnCtx,
    combat: mergeCombatMetaStats(
      preHooksCombat,
      character.hp,
      firstTurnCtx.character,
      firstTurnCtx.combat,
      {
        trackEnemyStatusesIncrease: true,
        fafnirHadRichShield: fafnirRichShieldActive,
      }
    ),
  };
}

function resolveTargetEnemyIndex(
  enemies: readonly CombatEnemyState[],
  targetEnemyInstanceId: string | undefined,
  targetAll: boolean
): number {
  if (targetAll) {
    return -1;
  }
  const exactIdx = enemies.findIndex(
    (e) => e.instanceId === targetEnemyInstanceId && e.hp > 0
  );
  if (exactIdx !== -1) {
    return exactIdx;
  }
  return enemies.findIndex((e) => e.hp > 0);
}

function applySingleCardEffect(
  rawEffect: CardEffect,
  targetEnemyInstanceId: string | undefined,
  character: CharacterState,
  combat: CombatState,
  rng: RngState,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>,
  energySpent?: number
): CombatContext {
  const scaled = resolveCardEffectWithEnergy(rawEffect, energySpent);
  if (!scaled.active) {
    return { character, combat, rng };
  }
  const effect = scaled.effect;
  let nextChar = character;
  let nextCombat = combat;
  let nextRng = rng;
  const stats = nextChar.stats;

  switch (effect.type) {
    case 'DAMAGE': {
      const hits = effect.hits ?? 1;
      const dmg = resolveCardAttackDamage(effect, stats, nextCombat.playerStatuses, energySpent);
      const targetAll = effect.target === 'ALL_ENEMIES';
      const targetIdx = resolveTargetEnemyIndex(
        nextCombat.enemies,
        targetEnemyInstanceId,
        targetAll
      );

      const nextEnemies = [...nextCombat.enemies];
      let killCount = 0;
      let directHpDamage = 0;
      const attackedDefIds: string[] = [];

      for (let i = 0; i < nextEnemies.length; i++) {
        if (!targetAll && i !== targetIdx) {
          continue;
        }
        let enemy = nextEnemies[i];
        if (enemy.hp <= 0) {
          continue;
        }
        attackedDefIds.push(enemy.definitionId);
        for (let h = 0; h < hits; h++) {
          const hitRes = applyDamageToEnemyWithBlock(enemy, dmg);
          enemy = hitRes.enemy;
          directHpDamage += hitRes.hpLost;
          if (hitRes.killed) {
            killCount += 1;
          }
        }
        nextEnemies[i] = enemy;
      }

      const synced = syncBossHpThresholdBuffs(nextEnemies, hookCatalogs);
      nextCombat = {
        ...nextCombat,
        enemies: synced.enemies,
        playerDirectEnemyDamageThisTurn:
          (nextCombat.playerDirectEnemyDamageThisTurn ?? 0) + directHpDamage,
        log: [
          ...nextCombat.log,
          `Causou ${dmg}${hits > 1 ? `×${hits}` : ''} de dano${
            targetAll ? ' em todos os inimigos' : ''
          }.`,
          ...synced.logs,
        ],
      };

      if (attackedDefIds.length > 0) {
        const bossAtkHook = dispatchCombatHooks('ON_BOSS_ATTACKED', {
          character: nextChar,
          combat: nextCombat,
          relicEffects,
          rng: nextRng,
          catalogs: hookCatalogs,
          attackedEnemyDefinitionIds: attackedDefIds,
        });
        nextChar = bossAtkHook.character;
        nextCombat = bossAtkHook.combat;
        nextRng = bossAtkHook.rng ?? nextRng;
      }

      if (killCount > 0) {
        const killRes = triggerKillRelics(
          killCount,
          nextChar,
          nextCombat,
          relicEffects,
          nextRng,
          hookCatalogs,
          0
        );
        nextChar = killRes.character;
        nextCombat = killRes.combat;
        nextRng = killRes.rng ?? nextRng;
      }
      break;
    }

    case 'BLOCK': {
      const amount = resolveCardBaseValue(effect, stats, energySpent);
      nextCombat = {
        ...nextCombat,
        playerBlock: nextCombat.playerBlock + amount,
        log: [...nextCombat.log, `Ganhou ${amount} de Defesa.`],
      };
      break;
    }

    case 'HEAL': {
      const rawAmount = resolveCardBaseValue(effect, stats, energySpent);
      const amount = resolveCombatHealAmount(rawAmount, nextChar, hookCatalogs?.mutations);
      const nextHp = Math.min(nextChar.maxHp, nextChar.hp + amount);
      const healed = nextHp - nextChar.hp;
      nextChar = { ...nextChar, hp: nextHp };
      nextCombat = {
        ...nextCombat,
        log: [...nextCombat.log, `Recuperou ${healed} de HP.`],
      };
      if (healed > 0) {
        const healHook = dispatchCombatHooks('ON_HEAL', {
          character: nextChar,
          combat: nextCombat,
          relicEffects,
          rng: nextRng,
          catalogs: hookCatalogs,
        });
        nextChar = healHook.character;
        nextCombat = healHook.combat;
        nextRng = healHook.rng ?? nextRng;
      }
      break;
    }

    case 'APPLY_STATUS': {
      if (!effect.statusId) {
        break;
      }
      const statusId = effect.statusId;
      const amount = resolveCardBaseValue(effect, stats, energySpent);

      if (effect.target === 'SELF') {
        nextCombat = {
          ...nextCombat,
          playerStatuses: applyStatus(
            nextCombat.playerStatuses,
            statusId,
            amount
          ),
          log: [...nextCombat.log, `Recebeu ${amount} ${statusId}.`],
        };
      } else {
        const targetAll = effect.target === 'ALL_ENEMIES';
        const targetIdx = resolveTargetEnemyIndex(
          nextCombat.enemies,
          targetEnemyInstanceId,
          targetAll
        );
        const nextEnemies = nextCombat.enemies.map((enemy, idx) => {
          if (enemy.hp <= 0) {
            return enemy;
          }
          if (!targetAll && idx !== targetIdx) {
            return enemy;
          }
          return {
            ...enemy,
            statuses: applyStatus(enemy.statuses, statusId, amount),
          };
        });
        nextCombat = {
          ...nextCombat,
          enemies: nextEnemies,
          log: [...nextCombat.log, `Aplicou ${amount} ${statusId}.`],
        };
        if (amount > 0) {
          const statusHook = dispatchCombatHooks('ON_STATUS_APPLIED', {
            character: nextChar,
            combat: nextCombat,
            relicEffects,
            rng: nextRng,
            catalogs: hookCatalogs,
            appliedStatusId: statusId,
          });
          nextChar = statusHook.character;
          nextCombat = statusHook.combat;
          nextRng = statusHook.rng ?? nextRng;
        }
      }
      break;
    }

    case 'DRAW': {
      const amount = resolveCardBaseValue(effect, stats, energySpent);
      const drawn = drawCards(nextCombat, amount, nextRng);
      nextCombat = drawn.combat;
      nextRng = drawn.rng;
      break;
    }

    case 'GAIN_ENERGY': {
      const amount = resolveCardBaseValue(effect, stats, energySpent);
      nextCombat = {
        ...nextCombat,
        energy: nextCombat.energy + amount,
        log: [...nextCombat.log, `Ganhou +${amount} de Energia.`],
      };
      break;
    }
  }

  return { character: nextChar, combat: nextCombat, rng: nextRng };
}

/**
 * Plays a card from hand if energy is sufficient and combat is ONGOING.
 */
export function playCard(
  ctx: CombatContext,
  cardInstanceId: string,
  targetEnemyInstanceId: string | undefined,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>
): CombatContext {
  if (ctx.combat.outcome !== 'ONGOING') {
    return ctx;
  }

  const cardIdx = ctx.combat.hand.findIndex(
    (card) => card.instanceId === cardInstanceId
  );
  if (cardIdx === -1) {
    return ctx;
  }

  const card = ctx.combat.hand[cardIdx];
  if (!canPlayCardWithEnergy(card.definition, ctx.combat.energy)) {
    return ctx;
  }

  const isXCost = card.definition.costType === 'X';
  const energySpent = resolveCardEnergySpent(card.definition, ctx.combat.energy);

  // Hold played card outside piles while effects/hooks resolve so DRAW never reshuffles it into hand (#51).
  const nextHand = ctx.combat.hand.filter((_, i) => i !== cardIdx);
  const isPowerCard = card.definition.type === 'POWER';
  const sendsToExhaust = !isPowerCard && Boolean(card.definition.exhaust);
  let nextCombat: CombatState = {
    ...ctx.combat,
    energy: ctx.combat.energy - energySpent,
    hand: nextHand,
    log: [
      ...ctx.combat.log,
      `Jogou ${card.definition.name}${
        isXCost ? ` (X=${energySpent})` : ''
      }${
        isPowerCard ? ' (Poder ativo)' : sendsToExhaust ? ' (Exaurida)' : ''
      }.`,
    ],
  };

  let nextChar = ctx.character;
  let nextRng = ctx.rng;

  for (const effect of card.definition.effects) {
    const res = applySingleCardEffect(
      effect,
      targetEnemyInstanceId,
      nextChar,
      nextCombat,
      nextRng,
      relicEffects,
      hookCatalogs,
      isXCost ? energySpent : undefined
    );
    nextChar = res.character;
    nextCombat = res.combat;
    nextRng = res.rng;
  }

  if (card.definition.type === 'ATTACK') {
    const isMultiHitAttack = card.definition.effects.some(
      (ef) => ef.type === 'DAMAGE' && (ef.hits ?? 1) > 1
    );
    const atkHook = dispatchCombatHooks('ON_ATTACK_PLAYED', {
      character: nextChar,
      combat: nextCombat,
      relicEffects,
      rng: nextRng,
      catalogs: hookCatalogs,
      isMultiHitAttack,
    });
    nextChar = atkHook.character;
    nextCombat = atkHook.combat;
    nextRng = atkHook.rng ?? nextRng;
    if (atkHook.killsTriggered > 0) {
      const killRes = triggerKillRelics(
        atkHook.killsTriggered,
        nextChar,
        nextCombat,
        relicEffects,
        nextRng,
        hookCatalogs,
        1
      );
      nextChar = killRes.character;
      nextCombat = killRes.combat;
      nextRng = killRes.rng ?? nextRng;
    }
  } else if (card.definition.type === 'SKILL') {
    const skillHook = dispatchCombatHooks('ON_SKILL_PLAYED', {
      character: nextChar,
      combat: nextCombat,
      relicEffects,
      rng: nextRng,
      catalogs: hookCatalogs,
    });
    nextChar = skillHook.character;
    nextCombat = skillHook.combat;
    nextRng = skillHook.rng ?? nextRng;
  }

  nextCombat = {
    ...nextCombat,
    discardPile:
      isPowerCard || sendsToExhaust
        ? nextCombat.discardPile
        : [...nextCombat.discardPile, card],
    exhaustPile: sendsToExhaust
      ? [...(nextCombat.exhaustPile ?? []), card]
      : nextCombat.exhaustPile ?? [],
    activePowers: isPowerCard
      ? [...(nextCombat.activePowers ?? []), card]
      : nextCombat.activePowers ?? [],
  };

  const finalRes = finalizeCombatOutcome(
    nextChar,
    nextCombat,
    relicEffects,
    hookCatalogs,
    nextRng
  );
  nextChar = finalRes.character;
  nextCombat = finalRes.combat;
  nextRng = finalRes.rng ?? nextRng;

  const trackedCombat = mergeCombatMetaStats(
    ctx.combat,
    ctx.character.hp,
    nextChar,
    nextCombat,
    {
      trackEnemyStatusesIncrease: true,
      singleCardDamageCheck: true,
      xCostSpent: isXCost ? energySpent : undefined,
    }
  );

  return { character: nextChar, combat: trackedCombat, rng: nextRng };
}

function runUnactedAmbushEnemiesPhase(
  character: CharacterState,
  combat: CombatState,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>
): { character: CharacterState; combat: CombatState } {
  const actedSet = new Set(combat.ambushActedEnemyIds ?? []);
  const unactedLiving = combat.enemies.some(
    (enemy) => enemy.hp > 0 && !actedSet.has(enemy.instanceId)
  );
  if (!unactedLiving) {
    return { character, combat };
  }

  const savedHp = combat.enemies.map((e) => e.hp);
  const maskedEnemies = combat.enemies.map((e) =>
    actedSet.has(e.instanceId) ? { ...e, hp: 0 } : e
  );
  const res = runEnemyPhase(
    character,
    { ...combat, enemies: maskedEnemies },
    relicEffects,
    hookCatalogs
  );
  const restoredEnemies = res.combat.enemies.map((e, idx) =>
    actedSet.has(e.instanceId) ? { ...e, hp: savedHp[idx] } : e
  );
  const updatedCombat = updateCombatOutcome(res.character, {
    ...res.combat,
    enemies: restoredEnemies,
  });
  return { character: res.character, combat: updatedCombat };
}

/**
 * Ends the player's action phase, discards remaining hand, runs enemy turns cleanly across initiative
 * transitions, triggers ON_TURN_END strictly after enemy attacks, and begins the next turn.
 */
export function endPlayerTurn(
  ctx: CombatContext,
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>
): CombatContext {
  if (ctx.combat.outcome !== 'ONGOING') {
    return ctx;
  }

  let nextChar = ctx.character;
  let nextCombat: CombatState = {
    ...ctx.combat,
    discardPile: [...ctx.combat.discardPile, ...ctx.combat.hand],
    hand: [],
  };
  let nextRng = ctx.rng;

  // If current turn was PLAYER_FIRST, enemies act after player ends turn.
  if (nextCombat.activeTurnOrder === 'PLAYER_FIRST') {
    const enemyRes = runEnemyPhase(
      nextChar,
      nextCombat,
      relicEffects,
      hookCatalogs
    );
    const enemyOutcome = finalizeCombatOutcome(
      enemyRes.character,
      enemyRes.combat,
      relicEffects,
      hookCatalogs,
      nextRng
    );
    nextChar = enemyOutcome.character;
    nextCombat = enemyOutcome.combat;
    nextRng = enemyOutcome.rng ?? nextRng;
    if (nextCombat.outcome !== 'ONGOING') {
      return {
        character: nextChar,
        combat: mergeCombatMetaStats(ctx.combat, ctx.character.hp, nextChar, nextCombat),
        rng: nextRng,
      };
    }
  }

  const nextTurnNumber = nextCombat.turn + 1;
  const forcedFirst = Boolean(nextCombat.forceNextTurnPlayerFirst);
  const nextTurnOrder: TurnOrder = forcedFirst
    ? 'PLAYER_FIRST'
    : determineTurnOrder(
        resolveCharacterCombatAgility(
          nextChar,
          hookCatalogs?.divineElements,
          hookCatalogs?.mutations
        ),
        nextCombat.enemies
      );

  // On ENEMY_FIRST -> PLAYER_FIRST flip after Turn 1 ambush, let unacted slower allies take Turn 1 (#1).
  if (
    nextCombat.activeTurnOrder === 'ENEMY_FIRST' &&
    nextTurnOrder === 'PLAYER_FIRST' &&
    nextCombat.ambushActedEnemyIds &&
    nextCombat.turn === 1
  ) {
    const catchupRes = runUnactedAmbushEnemiesPhase(
      nextChar,
      nextCombat,
      relicEffects,
      hookCatalogs
    );
    const catchupOutcome = finalizeCombatOutcome(
      catchupRes.character,
      catchupRes.combat,
      relicEffects,
      hookCatalogs,
      nextRng
    );
    nextChar = catchupOutcome.character;
    nextCombat = catchupOutcome.combat;
    nextRng = catchupOutcome.rng ?? nextRng;
    if (nextCombat.outcome !== 'ONGOING') {
      return {
        character: nextChar,
        combat: mergeCombatMetaStats(ctx.combat, ctx.character.hp, nextChar, nextCombat),
        rng: nextRng,
      };
    }
  }

  // Revert Turn-1 temporary ON_COMBAT_START energy boost back to dynamic baseMaxEnergy from Turn 2 onward
  const nextBaseMaxEnergy = nextCombat.baseMaxEnergy ?? BASE_MAX_ENERGY;
  nextCombat = {
    ...nextCombat,
    turn: nextTurnNumber,
    maxEnergy: nextBaseMaxEnergy,
    firedHookKeysThisTurn: [],
    activeTurnOrder: nextTurnOrder,
    forceNextTurnPlayerFirst: false,
    ambushActedEnemyIds: undefined,
    log: [
      ...nextCombat.log,
      `--- Turno ${nextTurnNumber} (${
        nextTurnOrder === 'PLAYER_FIRST' ? 'A Sombra primeiro' : 'Inimigo primeiro'
      }) ---`,
    ],
  };

  let preEnemyStatusesForTurn: Record<StatusId, number> | undefined;
  if (nextTurnOrder === 'ENEMY_FIRST') {
    preEnemyStatusesForTurn = nextCombat.playerStatuses;
    const enemyRes = runEnemyPhase(
      nextChar,
      nextCombat,
      relicEffects,
      hookCatalogs
    );
    const enemyTurnOutcome = finalizeCombatOutcome(
      enemyRes.character,
      enemyRes.combat,
      relicEffects,
      hookCatalogs,
      nextRng
    );
    nextChar = enemyTurnOutcome.character;
    nextCombat = enemyTurnOutcome.combat;
    nextRng = enemyTurnOutcome.rng ?? nextRng;
    if (nextCombat.outcome !== 'ONGOING') {
      return {
        character: nextChar,
        combat: mergeCombatMetaStats(ctx.combat, ctx.character.hp, nextChar, nextCombat),
        rng: nextRng,
      };
    }
  }

  // Trigger ON_TURN_END hooks AFTER all enemy attacks against current playerBlock have resolved (#1).
  const endHook = dispatchCombatHooks('ON_TURN_END', {
    character: nextChar,
    combat: nextCombat,
    relicEffects,
    rng: nextRng,
    catalogs: hookCatalogs,
  });
  nextChar = endHook.character;
  nextCombat = endHook.combat;
  nextRng = endHook.rng ?? nextRng;

  const endHookOutcome = finalizeCombatOutcome(
    nextChar,
    nextCombat,
    relicEffects,
    hookCatalogs,
    nextRng
  );
  nextChar = endHookOutcome.character;
  nextCombat = endHookOutcome.combat;
  nextRng = endHookOutcome.rng ?? nextRng;
  if (nextCombat.outcome !== 'ONGOING') {
    return {
      character: nextChar,
      combat: mergeCombatMetaStats(ctx.combat, ctx.character.hp, nextChar, nextCombat),
      rng: nextRng,
    };
  }

  const nextTurnRes = beginPlayerTurn(nextChar, nextCombat, nextRng, relicEffects, {
    isFirstTurnStartOfCombat: false,
    preserveOpeningEnergy: false,
    drawNeeded: true,
    preEnemyStatuses: preEnemyStatusesForTurn,
    hookCatalogs,
  });
  return {
    ...nextTurnRes,
    combat: mergeCombatMetaStats(
      ctx.combat,
      ctx.character.hp,
      nextTurnRes.character,
      nextTurnRes.combat
    ),
  };
}

/**
 * Fires A Sombra's Ancestral Key tactical ability during player's combat turn without spending Energy (#104).
 * - SEAL ("Selo de Limiar"): cleanses up to 2 debuff stacks, gains +6 Block, and draws 2 cards.
 * - RIFT ("Fenda do Portal"): grants +2 Strength and forces PLAYER_FIRST initiative on next turn.
 */
export function useAncestralKey(
  ctx: CombatContext,
  mode: 'SEAL' | 'RIFT',
  relicEffects: Record<string, RelicEffectDefinition>,
  hookCatalogs?: Omit<HookCatalogs, 'relicEffects'>
): CombatContext {
  if (ctx.combat.outcome !== 'ONGOING') {
    return ctx;
  }
  const charges = ctx.character.keyCharges ?? 0;
  if (charges < 1) {
    return ctx;
  }

  let nextChar: CharacterState = {
    ...ctx.character,
    keyCharges: charges - 1,
  };
  let nextCombat: CombatState = ctx.combat;
  let nextRng: RngState = ctx.rng;

  if (mode === 'SEAL') {
    const nextStatuses = { ...nextCombat.playerStatuses };
    let cleanseRemaining = 2;
    for (const key of ['WEAK', 'POISON', 'BURN'] as const) {
      if (cleanseRemaining <= 0) break;
      const take = Math.min(nextStatuses[key] ?? 0, cleanseRemaining);
      if (take > 0) {
        nextStatuses[key] -= take;
        cleanseRemaining -= take;
      }
    }
    const cleansed = 2 - cleanseRemaining;
    nextCombat = {
      ...nextCombat,
      playerStatuses: nextStatuses,
      playerBlock: nextCombat.playerBlock + 6,
      log: [
        ...nextCombat.log,
        `Chave Ancestral (Selo de Limiar): purificou ${cleansed} efeito(s), +6 Defesa e comprou 2 cartas.`,
      ],
    };
    const drawn = drawCards(nextCombat, 2, nextRng);
    nextCombat = drawn.combat;
    nextRng = drawn.rng;
  } else {
    nextCombat = {
      ...nextCombat,
      playerStatuses: applyStatus(nextCombat.playerStatuses, 'STRENGTH', 2),
      forceNextTurnPlayerFirst: true,
      log: [
        ...nextCombat.log,
        'Chave Ancestral (Fenda do Portal): +2 Força e iniciativa garantida no próximo turno!',
      ],
    };
  }

  const finalRes = finalizeCombatOutcome(
    nextChar,
    nextCombat,
    relicEffects,
    hookCatalogs,
    nextRng
  );
  return {
    character: finalRes.character,
    combat: mergeCombatMetaStats(
      ctx.combat,
      ctx.character.hp,
      finalRes.character,
      finalRes.combat
    ),
    rng: finalRes.rng ?? nextRng,
  };
}

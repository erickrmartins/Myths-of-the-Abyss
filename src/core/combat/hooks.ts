import { shuffle, type RngState } from '../rng/seededRng';
import type {
  AbyssalMutationDefinition,
  CardDefinition,
  ChallengePactDefinition,
  CharacterState,
  CombatCardInstance,
  CombatEnemyState,
  CombatHookTrigger,
  CombatState,
  DivineElementDefinition,
  EnemyDefinition,
  PassiveHookDescriptor,
  PassiveHookSource,
  PreparedOfferingDefinition,
  RelicEffectDefinition,
  RelicTrigger,
  StatusId,
} from '../types';
import { drawCards } from './deckDraw';
import { applyPlayerStatusWithCaps, applyStatus } from './statusEffects';

export interface HookCatalogs {
  relicEffects: Record<string, RelicEffectDefinition>;
  divineElements?: Record<string, DivineElementDefinition>;
  enemies?: Record<string, EnemyDefinition>;
  challengePacts?: Record<string, ChallengePactDefinition>;
  cards?: Record<string, CardDefinition>;
  tempCards?: Record<string, CardDefinition>;
  preparedOfferings?: Record<string, PreparedOfferingDefinition>;
  mutations?: Record<string, AbyssalMutationDefinition>;
}

/**
 * Resolves effective in-combat healing after Abyssal Mutation penalties (e.g., Fenda Vazada -25%, min 1 HP).
 */
export function resolveCombatHealAmount(
  baseAmount: number,
  character: Pick<CharacterState, 'mutationIds'>,
  mutations?: Record<string, AbyssalMutationDefinition>
): number {
  if (baseAmount <= 0 || !mutations) {
    return Math.max(0, baseAmount);
  }
  let mult = 1;
  for (const id of character.mutationIds ?? []) {
    const mut = Object.prototype.hasOwnProperty.call(mutations, id)
      ? mutations[id]
      : undefined;
    if (mut?.healMultiplier !== undefined) {
      mult *= mut.healMultiplier;
    }
  }
  return mult === 1 ? baseAmount : Math.max(1, Math.floor(baseAmount * mult));
}

export interface HookContext {
  character: CharacterState;
  combat: CombatState;
  relicEffects: Record<string, RelicEffectDefinition>;
  rng?: RngState;
  catalogs?: Omit<HookCatalogs, 'relicEffects'>;
  hookDepth?: number;
  directPlayerDamageThisTurn?: number;
  appliedStatusId?: StatusId;
  attackedEnemyDefinitionIds?: readonly string[];
  isMultiHitAttack?: boolean;
  isPlayerFirst?: boolean;
}

export interface HookResult {
  character: CharacterState;
  combat: CombatState;
  rng?: RngState;
  killsTriggered: number;
}

const HOOK_SOURCE_ORDER: readonly PassiveHookSource[] = [
  'CHALLENGE_PACTS',
  'BOSS_TRAITS',
  'MUTATIONS',
  'DIVINE_PASSIVES',
  'RELICS',
  'ACTIVE_POWERS',
  'PREPARED_OFFERING',
];

const MAX_HOOK_REENTRY_DEPTH = 2;

/**
 * Shared enemy damage helper honoring enemy Block and reporting kill transition.
 */
export function applyDamageToEnemyWithBlock(
  enemy: CombatEnemyState,
  damage: number
): { enemy: CombatEnemyState; hpLost: number; killed: boolean } {
  if (enemy.hp <= 0 || damage <= 0) {
    return { enemy, hpLost: 0, killed: false };
  }
  const blocked = Math.min(enemy.block, damage);
  const remainingDamage = damage - blocked;
  const nextHp = Math.max(0, enemy.hp - remainingDamage);
  const nextBlock = enemy.block - blocked;
  return {
    enemy: {
      ...enemy,
      block: nextBlock,
      ...(enemy.retainBlockUntilBroken && nextBlock <= 0
        ? { retainBlockUntilBroken: false }
        : {}),
      hp: nextHp,
    },
    hpLost: enemy.hp - nextHp,
    killed: enemy.hp > 0 && nextHp === 0,
  };
}

interface ResolvedHookEntry {
  source: PassiveHookSource;
  descriptor: PassiveHookDescriptor;
}

function collectSourceDescriptors(
  source: PassiveHookSource,
  trigger: CombatHookTrigger,
  ctx: HookContext,
  character: CharacterState,
  combat: CombatState
): ResolvedHookEntry[] {
  const entries: ResolvedHookEntry[] = [];
  const pushIfMatch = (descriptor: PassiveHookDescriptor) => {
    if (descriptor.trigger === trigger) {
      entries.push({ source, descriptor });
    }
  };

  switch (source) {
    case 'CHALLENGE_PACTS': {
      const pactsMap = ctx.catalogs?.challengePacts;
      if (!pactsMap || !combat.activeChallengePactIds) break;
      for (const pactId of combat.activeChallengePactIds) {
        const pact = Object.prototype.hasOwnProperty.call(pactsMap, pactId)
          ? pactsMap[pactId]
          : undefined;
        if (!pact?.combatHooks) continue;
        for (const hook of pact.combatHooks) {
          pushIfMatch(hook);
        }
      }
      break;
    }
    case 'BOSS_TRAITS': {
      const enemiesMap = ctx.catalogs?.enemies;
      if (!enemiesMap) break;
      for (const enemy of combat.enemies) {
        if (enemy.hp <= 0) continue;
        if (
          trigger === 'ON_BOSS_ATTACKED' &&
          ctx.attackedEnemyDefinitionIds &&
          !ctx.attackedEnemyDefinitionIds.includes(enemy.definitionId)
        ) {
          continue;
        }
        const enemyDef = Object.prototype.hasOwnProperty.call(
          enemiesMap,
          enemy.definitionId
        )
          ? enemiesMap[enemy.definitionId]
          : undefined;
        if (!enemyDef?.bossHooks) continue;
        for (const hook of enemyDef.bossHooks) {
          if (hook.hpThresholdStepRatio !== undefined) {
            continue;
          }
          pushIfMatch(hook);
        }
      }
      break;
    }
    case 'MUTATIONS': {
      const mutationsMap = ctx.catalogs?.mutations;
      if (!mutationsMap || !character.mutationIds) break;
      for (const mutationId of character.mutationIds) {
        const mut = Object.prototype.hasOwnProperty.call(mutationsMap, mutationId)
          ? mutationsMap[mutationId]
          : undefined;
        if (!mut?.combatHooks) continue;
        for (const hook of mut.combatHooks) {
          pushIfMatch(hook);
        }
      }
      break;
    }
    case 'DIVINE_PASSIVES': {
      const divineMap = ctx.catalogs?.divineElements;
      if (!divineMap || !character.divineElementIds) break;
      for (const elementId of character.divineElementIds) {
        const divine = Object.prototype.hasOwnProperty.call(divineMap, elementId)
          ? divineMap[elementId]
          : undefined;
        if (!divine?.passiveHooks) continue;
        for (const hook of divine.passiveHooks) {
          pushIfMatch(hook);
        }
      }
      break;
    }
    case 'RELICS': {
      for (const relic of character.relics) {
        if (relic.hookType !== 'COMBAT_HOOK') {
          continue;
        }
        const effectDef = Object.prototype.hasOwnProperty.call(
          ctx.relicEffects,
          relic.effectId
        )
          ? ctx.relicEffects[relic.effectId]
          : undefined;
        if (!effectDef || effectDef.trigger !== trigger) {
          continue;
        }
        entries.push({
          source,
          descriptor: {
            id: relic.id,
            name: relic.name,
            trigger,
            effectKind: effectDef.effectKind,
            value: effectDef.value,
            statusId: effectDef.statusId,
            secondaryStatusId: effectDef.secondaryStatusId,
            secondaryValue: effectDef.secondaryValue,
          },
        });
      }
      break;
    }
    case 'ACTIVE_POWERS': {
      if (!combat.activePowers) break;
      const cardsMap = ctx.catalogs?.cards;
      for (const activePower of combat.activePowers) {
        const hooks =
          activePower.definition.powerHooks ??
          (cardsMap && Object.prototype.hasOwnProperty.call(cardsMap, activePower.definition.id)
            ? cardsMap[activePower.definition.id]?.powerHooks
            : undefined);
        if (!hooks) continue;
        for (const hook of hooks) {
          pushIfMatch(hook);
        }
      }
      break;
    }
    case 'PREPARED_OFFERING': {
      const offeringsMap = ctx.catalogs?.preparedOfferings;
      if (!offeringsMap || !combat.activeOfferingIds) break;
      for (const offeringId of combat.activeOfferingIds) {
        const offering = Object.prototype.hasOwnProperty.call(offeringsMap, offeringId)
          ? offeringsMap[offeringId]
          : undefined;
        if (!offering?.combatHooks) continue;
        for (const hook of offering.combatHooks) {
          pushIfMatch(hook);
        }
      }
      break;
    }
  }

  return entries;
}

function shouldExecuteDescriptor(
  source: PassiveHookSource,
  desc: PassiveHookDescriptor,
  trigger: CombatHookTrigger,
  combat: CombatState,
  firedKeysSet: Set<string> | null,
  ctx: HookContext
): string | null {
  if (desc.onlyOnTurnOne && combat.turn !== 1) {
    return null;
  }
  if (desc.turnParity === 'ODD' && combat.turn % 2 !== 1) {
    return null;
  }
  if (desc.turnParity === 'EVEN' && combat.turn % 2 !== 0) {
    return null;
  }
  if (
    desc.requiresMinBlock !== undefined &&
    combat.playerBlock < desc.requiresMinBlock
  ) {
    return null;
  }
  const effectiveDirectDmg =
    ctx.directPlayerDamageThisTurn ?? combat.playerDirectEnemyDamageThisTurn ?? 0;
  if (
    desc.requiresZeroPlayerDirectDamage &&
    effectiveDirectDmg > 0
  ) {
    return null;
  }
  if (desc.requiresPlayerFirst && ctx.isPlayerFirst !== true) {
    return null;
  }
  if (desc.onlyIfMultiHit && ctx.isMultiHitAttack !== true) {
    return null;
  }
  if (
    desc.filterStatusIds &&
    (!ctx.appliedStatusId || !desc.filterStatusIds.includes(ctx.appliedStatusId))
  ) {
    return null;
  }
  if (desc.oncePerTurn) {
    const key = `${source}:${desc.id}:${trigger}`;
    if (firedKeysSet?.has(key)) {
      return null;
    }
    return key;
  }
  return '';
}

/**
 * Unified declarative combat passive dispatcher enforcing deterministic precedence:
 * CHALLENGE_PACTS -> BOSS_TRAITS -> MUTATIONS -> DIVINE_PASSIVES -> RELICS -> ACTIVE_POWERS -> PREPARED_OFFERING.
 */
export function dispatchCombatHooks(
  trigger: CombatHookTrigger,
  ctx: HookContext
): HookResult {
  const depth = ctx.hookDepth ?? 0;
  if (depth >= MAX_HOOK_REENTRY_DEPTH) {
    return {
      character: ctx.character,
      combat: ctx.combat,
      rng: ctx.rng,
      killsTriggered: 0,
    };
  }

  let character = ctx.character;
  let combat = ctx.combat;
  let nextRng = ctx.rng;
  let killsTriggered = 0;

  const existingFired = combat.firedHookKeysThisTurn;
  let firedList: string[] | null = null;
  let firedSet: Set<string> | null = null;
  let firedMutated = false;
  const addedLogs: string[] = [];

  for (const source of HOOK_SOURCE_ORDER) {
    switch (source) {
      case 'CHALLENGE_PACTS':
        if (!ctx.catalogs?.challengePacts || !combat.activeChallengePactIds?.length) continue;
        break;
      case 'BOSS_TRAITS':
        if (!ctx.catalogs?.enemies || combat.enemies.length === 0) continue;
        break;
      case 'MUTATIONS':
        if (!ctx.catalogs?.mutations || !character.mutationIds?.length) continue;
        break;
      case 'DIVINE_PASSIVES':
        if (!ctx.catalogs?.divineElements || !character.divineElementIds?.length) continue;
        break;
      case 'RELICS':
        if (character.relics.length === 0) continue;
        break;
      case 'ACTIVE_POWERS':
        if (!combat.activePowers?.length) continue;
        break;
      case 'PREPARED_OFFERING':
        if (!ctx.catalogs?.preparedOfferings || !combat.activeOfferingIds?.length) continue;
        break;
    }

    const entries = collectSourceDescriptors(source, trigger, ctx, character, combat);
    if (entries.length === 0) {
      continue;
    }

    for (const { descriptor: desc } of entries) {
      if (desc.oncePerTurn && !firedSet && existingFired && existingFired.length > 0) {
        firedSet = new Set(existingFired);
      }
      const fireKey = shouldExecuteDescriptor(
        source,
        desc,
        trigger,
        combat,
        firedSet,
        ctx
      );
      if (fireKey === null) {
        continue;
      }

      if (desc.oncePerTurn) {
        if (!firedList) {
          firedList = existingFired ? [...existingFired] : [];
        }
        if (!firedSet) {
          firedSet = new Set(firedList);
        }
        firedSet.add(fireKey);
        firedList.push(fireKey);
        firedMutated = true;
      }

      const scaledExtra = desc.scaleStat
        ? Math.round(character.stats[desc.scaleStat] * (desc.scaleRatio ?? 1))
        : 0;
      const amount = (desc.value ?? 0) + scaledExtra;

      switch (desc.effectKind) {
        case 'GAIN_BLOCK': {
          combat = {
            ...combat,
            playerBlock: combat.playerBlock + amount,
          };
          addedLogs.push(`${desc.name}: +${amount} de Defesa.`);
          break;
        }
        case 'HEAL': {
          const adjustedHeal = resolveCombatHealAmount(
            amount,
            character,
            ctx.catalogs?.mutations
          );
          const nextHp = Math.min(character.maxHp, character.hp + adjustedHeal);
          const healed = nextHp - character.hp;
          character = { ...character, hp: nextHp };
          addedLogs.push(`${desc.name}: recuperou ${healed} de HP.`);
          break;
        }
        case 'GAIN_ENERGY': {
          const bumpMax = trigger === 'ON_COMBAT_START';
          combat = {
            ...combat,
            energy: combat.energy + amount,
            maxEnergy: bumpMax ? combat.maxEnergy + amount : combat.maxEnergy,
          };
          addedLogs.push(`${desc.name}: +${amount} de Energia.`);
          break;
        }
        case 'ADD_MAX_ENERGY_THIS_COMBAT': {
          const baseCeiling = combat.baseMaxEnergy ?? combat.maxEnergy;
          const nextBase = Math.max(0, baseCeiling + amount);
          combat = {
            ...combat,
            baseMaxEnergy: nextBase,
            maxEnergy: Math.max(0, combat.maxEnergy + amount),
            energy: Math.max(0, combat.energy + amount),
          };
          addedLogs.push(`${desc.name}: +${amount} de Energia máxima neste combate.`);
          break;
        }
        case 'LOW_HP_ENERGY': {
          const threshold = Math.ceil(character.maxHp * 0.5);
          if (character.hp <= threshold) {
            combat = {
              ...combat,
              energy: combat.energy + amount,
            };
            addedLogs.push(`${desc.name}: HP <= 50% concedeu +${amount} de Energia.`);
          }
          break;
        }
        case 'DRAW_CARDS': {
          if (nextRng && amount > 0) {
            const prevLog = combat.log;
            const drawn = drawCards(combat, amount, nextRng);
            if (drawn.combat.log !== prevLog) {
              for (let i = prevLog.length; i < drawn.combat.log.length; i++) {
                addedLogs.push(drawn.combat.log[i]);
              }
              combat = { ...drawn.combat, log: prevLog };
            } else {
              combat = drawn.combat;
            }
            addedLogs.push(`${desc.name}: comprou +${amount} cartas.`);
            nextRng = drawn.rng;
          }
          break;
        }
        case 'RETAIN_BLOCK': {
          if (combat.playerBlock > 0 && amount > 0) {
            const retained = Math.min(combat.playerBlock, amount);
            combat = {
              ...combat,
              retainedBlock: Math.max(combat.retainedBlock ?? 0, retained),
            };
            addedLogs.push(
              `${desc.name}: conservou ${retained} de Defesa para o próximo turno.`
            );
          }
          break;
        }
        case 'APPLY_SELF_STATUS': {
          if (desc.statusId) {
            combat = {
              ...combat,
              playerStatuses: applyStatus(
                combat.playerStatuses,
                desc.statusId,
                amount
              ),
            };
            addedLogs.push(`${desc.name}: +${amount} ${desc.statusId}.`);
          }
          break;
        }
        case 'APPLY_PLAYER_STATUS': {
          if (desc.statusId && amount > 0) {
            combat = {
              ...combat,
              playerStatuses: applyPlayerStatusWithCaps(
                combat.playerStatuses,
                desc.statusId,
                amount,
                character.maxHp
              ),
            };
            addedLogs.push(
              `${desc.name}: aplicou ${amount} ${desc.statusId} em A Sombra.`
            );
          }
          break;
        }
        case 'CLEANSE_PLAYER_STATUS': {
          if (desc.statusId && amount > 0) {
            const cur = combat.playerStatuses[desc.statusId] ?? 0;
            if (cur > 0) {
              const removed = Math.min(cur, amount);
              combat = {
                ...combat,
                playerStatuses: {
                  ...combat.playerStatuses,
                  [desc.statusId]: cur - removed,
                },
              };
              addedLogs.push(`${desc.name}: purificou ${removed} ${desc.statusId}.`);
            }
          }
          break;
        }
        case 'APPLY_ALL_ENEMIES_STATUS': {
          if (desc.statusId) {
            const statusId = desc.statusId;
            const updatedEnemies = combat.enemies.map((enemy) =>
              enemy.hp > 0
                ? { ...enemy, statuses: applyStatus(enemy.statuses, statusId, amount) }
                : enemy
            );
            combat = {
              ...combat,
              enemies: updatedEnemies,
            };
            addedLogs.push(
              `${desc.name}: aplicou ${amount} ${statusId} nos inimigos.`
            );
          }
          break;
        }
        case 'APPLY_FASTEST_ENEMY_STATUS': {
          if (desc.statusId && amount > 0) {
            let fastestIdx = -1;
            for (let i = 0; i < combat.enemies.length; i++) {
              const e = combat.enemies[i];
              if (e.hp > 0 && (fastestIdx === -1 || e.agility > combat.enemies[fastestIdx].agility)) {
                fastestIdx = i;
              }
            }
            if (fastestIdx !== -1) {
              const target = combat.enemies[fastestIdx];
              const updatedEnemies = combat.enemies.map((enemy, i) =>
                i === fastestIdx
                  ? { ...enemy, statuses: applyStatus(enemy.statuses, desc.statusId!, amount) }
                  : enemy
              );
              combat = {
                ...combat,
                enemies: updatedEnemies,
              };
              addedLogs.push(
                `${desc.name}: aplicou ${amount} ${desc.statusId} em ${target.name}.`
              );
            }
          }
          break;
        }
        case 'RETALIATE_STATUS': {
          const primary = desc.statusId;
          const secondary = desc.secondaryStatusId;
          const secVal = desc.secondaryValue ?? 0;
          const updatedEnemies = combat.enemies.map((enemy) => {
            if (enemy.hp <= 0) {
              return enemy;
            }
            let nextStatuses = enemy.statuses;
            if (primary && amount > 0) {
              nextStatuses = applyStatus(nextStatuses, primary, amount);
            }
            if (secondary && secVal > 0) {
              nextStatuses = applyStatus(nextStatuses, secondary, secVal);
            }
            return { ...enemy, statuses: nextStatuses };
          });
          combat = {
            ...combat,
            enemies: updatedEnemies,
          };
          addedLogs.push(
            `${desc.name}: retaliou aplicando ${amount} ${primary ?? ''}${
              secondary ? ` e ${secVal} ${secondary}` : ''
            }.`
          );
          break;
        }
        case 'DAMAGE_ALL_ENEMIES': {
          let localKills = 0;
          const updatedEnemies = combat.enemies.map((enemy) => {
            const res = applyDamageToEnemyWithBlock(enemy, amount);
            if (res.killed) {
              localKills += 1;
            }
            return res.enemy;
          });
          killsTriggered += localKills;
          combat = {
            ...combat,
            enemies: updatedEnemies,
          };
          addedLogs.push(`${desc.name}: causou ${amount} de dano aos inimigos.`);
          break;
        }
        case 'DAMAGE_WEAKEST_ENEMY': {
          let weakestIdx = -1;
          for (let i = 0; i < combat.enemies.length; i++) {
            const e = combat.enemies[i];
            if (e.hp > 0 && (weakestIdx === -1 || e.hp < combat.enemies[weakestIdx].hp)) {
              weakestIdx = i;
            }
          }
          if (weakestIdx !== -1 && amount > 0) {
            const target = combat.enemies[weakestIdx];
            const res = applyDamageToEnemyWithBlock(target, amount);
            if (res.killed) killsTriggered += 1;
            combat = {
              ...combat,
              enemies: combat.enemies.map((e, i) => (i === weakestIdx ? res.enemy : e)),
            };
            addedLogs.push(`${desc.name}: causou ${amount} de dano em ${target.name}.`);
          }
          break;
        }
        case 'DAMAGE_WEAKENED_ENEMIES': {
          if (amount > 0) {
            let localKills = 0;
            let hitAny = false;
            const updatedEnemies = combat.enemies.map((enemy) => {
              if (enemy.hp > 0 && (enemy.statuses.WEAK ?? 0) > 0) {
                hitAny = true;
                const res = applyDamageToEnemyWithBlock(enemy, amount);
                if (res.killed) localKills += 1;
                return res.enemy;
              }
              return enemy;
            });
            if (hitAny) {
              killsTriggered += localKills;
              combat = {
                ...combat,
                enemies: updatedEnemies,
              };
              addedLogs.push(
                `${desc.name}: causou ${amount} de dano gélido aos inimigos enfraquecidos.`
              );
            }
          }
          break;
        }
        case 'DAMAGE_SELF': {
          if (amount > 0) {
            const nextHp = Math.max(0, character.hp - amount);
            const lost = character.hp - nextHp;
            character = { ...character, hp: nextHp };
            addedLogs.push(`${desc.name}: causou ${lost} de dano à Sombra.`);
          }
          break;
        }
        case 'ENEMY_GAIN_BLOCK': {
          if (amount > 0) {
            const updatedEnemies = combat.enemies.map((enemy) =>
              enemy.hp > 0 ? { ...enemy, block: enemy.block + amount } : enemy
            );
            combat = {
              ...combat,
              enemies: updatedEnemies,
            };
            addedLogs.push(`${desc.name}: inimigos ganharam ${amount} de Defesa.`);
          }
          break;
        }
        case 'ENEMY_GOLD_SHIELD': {
          const shieldAmount = Math.max(0, character.gold);
          if (shieldAmount > 0) {
            const updatedEnemies = combat.enemies.map((enemy) =>
              enemy.hp > 0 && enemy.category === 'BOSS'
                ? {
                    ...enemy,
                    block: enemy.block + shieldAmount,
                    retainBlockUntilBroken: true,
                  }
                : enemy
            );
            combat = {
              ...combat,
              enemies: updatedEnemies,
            };
            addedLogs.push(
              `${desc.name}: escudou com ${shieldAmount} de Defesa igual ao Ouro da Sombra.`
            );
          }
          break;
        }
        case 'BOSS_PERMANENT_BLOCK_STEP': {
          if (amount > 0) {
            let nextBossBlock = 0;
            const updatedEnemies = combat.enemies.map((enemy) => {
              if (enemy.hp <= 0 || enemy.category !== 'BOSS') {
                return enemy;
              }
              const nextPermanent = (enemy.permanentBlockBonus ?? 0) + amount;
              nextBossBlock = nextPermanent;
              return {
                ...enemy,
                permanentBlockBonus: nextPermanent,
                block:
                  trigger === 'ON_COMBAT_START'
                    ? Math.max(enemy.block, nextPermanent)
                    : nextPermanent,
              };
            });
            if (nextBossBlock > 0) {
              combat = {
                ...combat,
                enemies: updatedEnemies,
              };
              addedLogs.push(
                `${desc.name}: +${amount} Defesa permanente (atual: ${nextBossBlock}).`
              );
            }
          }
          break;
        }
        case 'ENEMY_APPLY_SELF_STATUS': {
          if (desc.statusId && amount > 0) {
            const statusId = desc.statusId;
            const updatedEnemies = combat.enemies.map((enemy) =>
              enemy.hp > 0
                ? { ...enemy, statuses: applyStatus(enemy.statuses, statusId, amount) }
                : enemy
            );
            combat = {
              ...combat,
              enemies: updatedEnemies,
            };
            addedLogs.push(`${desc.name}: +${amount} ${statusId} no inimigo.`);
          }
          break;
        }
        case 'ADD_TEMP_CARD_TO_DRAW': {
          const tempMap = ctx.catalogs?.tempCards;
          const cardsMap = ctx.catalogs?.cards;
          const cardDef =
            desc.cardId &&
            tempMap &&
            Object.prototype.hasOwnProperty.call(tempMap, desc.cardId)
              ? tempMap[desc.cardId]
              : desc.cardId &&
                cardsMap &&
                Object.prototype.hasOwnProperty.call(cardsMap, desc.cardId)
              ? cardsMap[desc.cardId]
              : undefined;
          if (cardDef && amount > 0) {
            const added: CombatCardInstance[] = Array.from(
              { length: amount },
              (_, idx) => ({
                instanceId: `hook-temp-${combat.turn}-${desc.id}-${combat.drawPile.length + idx}-${cardDef.id}`,
                definition: cardDef,
              })
            );
            let nextDrawPile = [...added, ...combat.drawPile];
            if (nextRng) {
              const shuffled = shuffle([...combat.drawPile, ...added], nextRng);
              nextDrawPile = shuffled.items;
              nextRng = shuffled.nextRng;
            }
            combat = {
              ...combat,
              drawPile: nextDrawPile,
            };
            addedLogs.push(
              `${desc.name}: inseriu ${amount}× ${cardDef.name} no baralho de compras.`
            );
          }
          break;
        }
        case 'BYPASS_MAP':
        default:
          break;
      }
    }
  }

  if (firedMutated || addedLogs.length > 0) {
    combat = {
      ...combat,
      ...(firedMutated ? { firedHookKeysThisTurn: firedList! } : {}),
      ...(addedLogs.length > 0 ? { log: [...combat.log, ...addedLogs] } : {}),
    };
  }

  return { character, combat, rng: nextRng, killsTriggered };
}

/**
 * Backward-compatible wrapper preserving relic hook signature across existing callers and tests.
 */
export function applyRelicHooks(
  trigger: RelicTrigger,
  ctx: HookContext
): HookResult {
  return dispatchCombatHooks(trigger, ctx);
}

import type { RngState } from '../rng/seededRng';
import { shuffle } from '../rng/seededRng';
import type {
  CharacterState,
  CombatEnemyState,
  CombatState,
  RelicEffectDefinition,
  RelicTrigger,
} from '../types';
import { applyStatus } from './statusEffects';

export const MAX_HAND_SIZE_LIMIT = 10;

export interface HookContext {
  character: CharacterState;
  combat: CombatState;
  relicEffects: Record<string, RelicEffectDefinition>;
  rng?: RngState;
}

export interface HookResult {
  character: CharacterState;
  combat: CombatState;
  rng?: RngState;
  killsTriggered: number;
}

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
  return {
    enemy: {
      ...enemy,
      block: enemy.block - blocked,
      hp: nextHp,
    },
    hpLost: enemy.hp - nextHp,
    killed: enemy.hp > 0 && nextHp === 0,
  };
}

/**
 * Draws cards cleanly inside hooks when `rng` is supplied (used by start-of-combat draw relics).
 */
function drawHookCards(
  combat: CombatState,
  count: number,
  rng: RngState
): { combat: CombatState; rng: RngState } {
  let drawPile = [...combat.drawPile];
  let hand = [...combat.hand];
  let discardPile = [...combat.discardPile];
  let currentRng = rng;
  const extraLogs: string[] = [];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) {
        break;
      }
      const reshuffled = shuffle(discardPile, currentRng);
      drawPile = reshuffled.items;
      discardPile = [];
      currentRng = reshuffled.nextRng;
      extraLogs.push('Descarte reembaralhado na pilha de compra.');
    }

    const nextCard = drawPile.shift();
    if (!nextCard) {
      break;
    }

    if (hand.length >= MAX_HAND_SIZE_LIMIT) {
      discardPile.push(nextCard);
    } else {
      hand.push(nextCard);
    }
  }

  return {
    combat: {
      ...combat,
      drawPile,
      hand,
      discardPile,
      log: extraLogs.length > 0 ? [...combat.log, ...extraLogs] : combat.log,
    },
    rng: currentRng,
  };
}

/**
 * Runs all active passive COMBAT_HOOK relics matching the given trigger.
 * Keeps combat engine modular so relics never require hardcoded conditional branches.
 */
export function applyRelicHooks(
  trigger: RelicTrigger,
  ctx: HookContext
): HookResult {
  let character = ctx.character;
  let combat = ctx.combat;
  let nextRng = ctx.rng;
  let killsTriggered = 0;

  for (const relic of character.relics) {
    if (relic.hookType !== 'COMBAT_HOOK') {
      continue;
    }
    const effectDef = ctx.relicEffects[relic.effectId];
    if (!effectDef || effectDef.trigger !== trigger) {
      continue;
    }

    const amount = effectDef.value ?? 0;

    switch (effectDef.effectKind) {
      case 'GAIN_BLOCK': {
        combat = {
          ...combat,
          playerBlock: combat.playerBlock + amount,
          log: [...combat.log, `${relic.name}: +${amount} de Defesa.`],
        };
        break;
      }
      case 'HEAL': {
        const nextHp = Math.min(character.maxHp, character.hp + amount);
        const healed = nextHp - character.hp;
        character = { ...character, hp: nextHp };
        combat = {
          ...combat,
          log: [
            ...combat.log,
            `${relic.name}: recuperou ${healed} de HP.`,
          ],
        };
        break;
      }
      case 'GAIN_ENERGY': {
        const bumpMax = trigger === 'ON_COMBAT_START';
        combat = {
          ...combat,
          energy: combat.energy + amount,
          maxEnergy: bumpMax ? combat.maxEnergy + amount : combat.maxEnergy,
          log: [...combat.log, `${relic.name}: +${amount} de Energia.`],
        };
        break;
      }
      case 'LOW_HP_ENERGY': {
        const threshold = Math.ceil(character.maxHp * 0.5);
        if (character.hp <= threshold) {
          combat = {
            ...combat,
            energy: combat.energy + amount,
            log: [
              ...combat.log,
              `${relic.name}: HP <= 50% concedeu +${amount} de Energia.`,
            ],
          };
        }
        break;
      }
      case 'DRAW_CARDS': {
        if (nextRng && amount > 0) {
          const drawn = drawHookCards(combat, amount, nextRng);
          combat = {
            ...drawn.combat,
            log: [...drawn.combat.log, `${relic.name}: comprou +${amount} cartas.`],
          };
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
            log: [
              ...combat.log,
              `${relic.name}: conservou ${retained} de Defesa para o próximo turno.`,
            ],
          };
        }
        break;
      }
      case 'APPLY_SELF_STATUS': {
        if (effectDef.statusId) {
          combat = {
            ...combat,
            playerStatuses: applyStatus(
              combat.playerStatuses,
              effectDef.statusId,
              amount
            ),
            log: [
              ...combat.log,
              `${relic.name}: +${amount} ${effectDef.statusId}.`,
            ],
          };
        }
        break;
      }
      case 'APPLY_ALL_ENEMIES_STATUS': {
        if (effectDef.statusId) {
          const statusId = effectDef.statusId;
          const updatedEnemies = combat.enemies.map((enemy) =>
            enemy.hp > 0
              ? { ...enemy, statuses: applyStatus(enemy.statuses, statusId, amount) }
              : enemy
          );
          combat = {
            ...combat,
            enemies: updatedEnemies,
            log: [
              ...combat.log,
              `${relic.name}: aplicou ${amount} ${statusId} nos inimigos.`,
            ],
          };
        }
        break;
      }
      case 'RETALIATE_STATUS': {
        const primary = effectDef.statusId;
        const secondary = effectDef.secondaryStatusId;
        const secVal = effectDef.secondaryValue ?? 0;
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
          log: [
            ...combat.log,
            `${relic.name}: retaliou aplicando ${amount} ${primary ?? ''}${
              secondary ? ` e ${secVal} ${secondary}` : ''
            }.`,
          ],
        };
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
          log: [
            ...combat.log,
            `${relic.name}: causou ${amount} de dano aos inimigos.`,
          ],
        };
        break;
      }
      case 'BYPASS_MAP':
      default:
        break;
    }
  }

  return { character, combat, rng: nextRng, killsTriggered };
}

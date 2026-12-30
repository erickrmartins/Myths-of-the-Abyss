import {
  canPlayCardWithEnergy,
  computeTotalEnemyThreat,
  previewCardDamageOnEnemy,
  resolveCardBaseValue,
  resolveEnemyAttackDamage,
} from '../src/core/combat/resolveCardValue';
import {
  meetsEventCondition,
  previewEventOutcomeHpAndStats,
} from '../src/core/events/eventEngine';
import { canSelectMapNode } from '../src/core/map/mapEngine';
import { type RngState, nextInt } from '../src/core/rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  CombatCardInstance,
  CombatEnemyState,
  CombatState,
  DivineElementDefinition,
  EventChoice,
  GameCatalogs,
  MapNode,
  RunAction,
  RunState,
} from '../src/core/types';

export type SimProfile = 'aleatorio' | 'agressivo' | 'defensivo';

export type CombatDecision =
  | { type: 'PLAY_CARD'; cardInstanceId: string; targetEnemyInstanceId?: string }
  | { type: 'USE_ANCESTRAL_KEY'; mode: 'SEAL' | 'RIFT' }
  | { type: 'END_PLAYER_TURN' };

function pickUniform<T>(items: readonly T[], rng: RngState): { item: T; nextRng: RngState } {
  const rolled = nextInt(rng, 0, items.length - 1);
  return { item: items[rolled.value], nextRng: rolled.nextRng };
}

function getLivingEnemies(combat: CombatState): CombatEnemyState[] {
  return combat.enemies.filter((e) => e.hp > 0);
}

function getEnemyThreatValue(enemy: CombatEnemyState): number {
  if (enemy.hp <= 0 || enemy.intents.length === 0) return 0;
  const intent = enemy.intents[enemy.currentIntentIndex % enemy.intents.length];
  if (!intent) return 0;
  if (intent.type === 'ATTACK') {
    return resolveEnemyAttackDamage(intent, enemy.statuses) * (intent.hits ?? 1);
  }
  if (intent.type === 'DEBUFF' && intent.statusId === 'POISON') {
    return intent.value * 4;
  }
  if (intent.type === 'BUFF' && intent.statusId === 'STRENGTH') {
    return intent.value * 2;
  }
  return 1;
}

function chooseTargetEnemy(
  card: CardDefinition,
  combat: CombatState,
  character: CharacterState,
  profile: SimProfile,
  rng: RngState,
  living: readonly CombatEnemyState[]
): { targetId: string | undefined; nextRng: RngState } {
  if (living.length === 0) return { targetId: undefined, nextRng: rng };

  const needsSingleTarget = card.effects.some((ef) => ef.target === 'ENEMY');
  if (!needsSingleTarget) {
    return { targetId: living[0].instanceId, nextRng: rng };
  }

  if (profile === 'aleatorio') {
    const picked = pickUniform(living, rng);
    return { targetId: picked.item.instanceId, nextRng: picked.nextRng };
  }

  let bestEnemy = living[0];
  let bestScore = -Infinity;

  if (profile === 'agressivo') {
    for (const enemy of living) {
      const preview = previewCardDamageOnEnemy(
        card,
        enemy,
        true,
        character.stats,
        combat.playerStatuses
      );
      const kills = preview.totalHpDamage >= enemy.hp ? 1000 : 0;
      const poisonPenalty = enemy.intents.some((i) => i.statusId === 'POISON') ? 35 : 0;
      const ehp = enemy.hp + enemy.block;
      const score = kills + poisonPenalty + getEnemyThreatValue(enemy) * 1.5 - ehp * 0.6;
      if (score > bestScore) {
        bestScore = score;
        bestEnemy = enemy;
      }
    }
    return { targetId: bestEnemy.instanceId, nextRng: rng };
  }

  // defensivo: prioritize eliminating highest threat or poison applier first
  for (const enemy of living) {
    const preview = previewCardDamageOnEnemy(
      card,
      enemy,
      true,
      character.stats,
      combat.playerStatuses
    );
    const kills = preview.totalHpDamage >= enemy.hp ? 1200 : 0;
    const poisonDanger = enemy.intents.some((i) => i.statusId === 'POISON') ? 60 : 0;
    const threat = getEnemyThreatValue(enemy) * 4;
    const ehpPenalty = (enemy.hp + enemy.block) * 0.25;
    const score = kills + poisonDanger + threat - ehpPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestEnemy = enemy;
    }
  }
  return { targetId: bestEnemy.instanceId, nextRng: rng };
}

function estimateCardPlayValue(
  instance: CombatCardInstance,
  combat: CombatState,
  character: CharacterState,
  profile: 'agressivo' | 'defensivo',
  living: readonly CombatEnemyState[],
  netHpLoss: number
): number {
  const card = instance.definition;
  if (card.costType === 'X' && combat.energy <= 0) {
    return -999;
  }
  const energySpent = card.costType === 'X' ? combat.energy : undefined;
  const missingHp = Math.max(0, character.maxHp - character.hp);
  let score = 0;

  let blockVal = 0;
  let healVal = 0;
  let weakVal = 0;
  let burnVal = 0;
  let poisonVal = 0;
  let strVal = 0;
  let drawVal = 0;
  let energyVal = 0;
  let hasSingleDamage = false;
  let hasAoeDamage = false;
  let allHeal = true;

  for (const ef of card.effects) {
    if (ef.type !== 'HEAL') allHeal = false;
    if (ef.type === 'DAMAGE') {
      if (ef.target === 'ALL_ENEMIES') hasAoeDamage = true;
      else if (ef.target === 'ENEMY') hasSingleDamage = true;
      continue;
    }
    const val = resolveCardBaseValue(ef, character.stats, energySpent);
    if (ef.type === 'BLOCK') blockVal += val;
    else if (ef.type === 'HEAL') healVal += Math.min(missingHp, val);
    else if (ef.type === 'DRAW') drawVal += val;
    else if (ef.type === 'GAIN_ENERGY') energyVal += val;
    else if (ef.type === 'APPLY_STATUS') {
      const mult = ef.target === 'ALL_ENEMIES' ? living.length : 1;
      if (ef.statusId === 'WEAK') weakVal += val * mult;
      else if (ef.statusId === 'BURN') burnVal += val * mult;
      else if (ef.statusId === 'POISON') poisonVal += val * mult;
      else if (ef.statusId === 'STRENGTH') strVal += val;
    }
  }

  // Cost efficiency normalization (prefer 0-cost cantrips early, penalize wasted heal-only at full HP)
  if (allHeal && missingHp === 0) {
    return -100;
  }

  let bestDmg = 0;
  let aoeDmgSum = 0;
  let canKillNow = false;
  if (hasAoeDamage || hasSingleDamage) {
    for (const enemy of living) {
      const prev = previewCardDamageOnEnemy(
        card,
        enemy,
        true,
        character.stats,
        combat.playerStatuses,
        combat.energy
      );
      if (prev.totalHpDamage > bestDmg) bestDmg = prev.totalHpDamage;
      if (prev.totalHpDamage >= enemy.hp) canKillNow = true;
      if (hasAoeDamage) {
        if (!hasSingleDamage) {
          aoeDmgSum += prev.totalHpDamage;
        } else {
          aoeDmgSum += previewCardDamageOnEnemy(
            card,
            enemy,
            false,
            character.stats,
            combat.playerStatuses,
            combat.energy
          ).totalHpDamage;
        }
      }
    }
  }

  const aoeMult = hasAoeDamage ? Math.max(1, living.length) : 1;
  const totalDamageImpact = hasAoeDamage ? aoeDmgSum : bestDmg;

  const isLethalThreat = netHpLoss >= character.hp && living.length > 0;
  const effectiveBlockNeeded = Math.max(0, netHpLoss);
  const usefulBlock = Math.min(effectiveBlockNeeded, blockVal);

  if (profile === 'agressivo') {
    score += totalDamageImpact * 3.0;
    if (canKillNow) score += 80;
    score += poisonVal * 3.8 + burnVal * 1.4 + strVal * 7.5;
    score += energyVal * 14 + drawVal * 5.5;
    // Play lethal save defense or leftover defense, avoid empty heal when full HP
    if (isLethalThreat && effectiveBlockNeeded > 0) {
      score += usefulBlock * 5.0 + weakVal * 6.0;
    } else {
      score += usefulBlock * 0.8 + blockVal * 0.15 + weakVal * 0.8;
    }
    score += missingHp > 0 && healVal >= 4 && character.hp <= character.maxHp * 0.45 ? healVal * 2.2 : 0;
    if (aoeMult > 1 && totalDamageImpact > 0) score += 4;
  } else {
    // defensivo: mitigate incoming threat before damage; kill lethal enemies too
    if (canKillNow) score += 95;
    if (effectiveBlockNeeded > 0) {
      score += usefulBlock * 5.5 + (blockVal - usefulBlock) * 0.4;
      score += weakVal * (isLethalThreat ? 9.0 : 4.2);
    } else {
      score += blockVal * 0.25 + weakVal * 1.2;
    }
    if (healVal > 0 && (character.hp <= character.maxHp * 0.7 || netHpLoss >= character.hp * 0.5)) {
      score += healVal * 4.5;
    }
    score += totalDamageImpact * 2.1 + poisonVal * 3.0 + burnVal * 1.2 + strVal * 5.0;
    score += energyVal * 13 + drawVal * 5.0;
  }

  const costDiv =
    card.costType === 'X'
      ? Math.max(1, combat.energy)
      : card.cost === 0
      ? 0.5
      : card.cost;
  return score / costDiv + (card.type === 'POWER' ? 6 : 0);
}

/**
 * Decides the next card or END_PLAYER_TURN strictly from visible combat state.
 */
export function decideCombatAction(
  combat: CombatState,
  character: CharacterState,
  profile: SimProfile,
  rng: RngState
): { action: CombatDecision; nextRng: RngState } {
  const living = getLivingEnemies(combat);
  if (living.length === 0) {
    return { action: { type: 'END_PLAYER_TURN' }, nextRng: rng };
  }

  if (profile === 'aleatorio') {
    const playable = combat.hand.filter((card) =>
      canPlayCardWithEnergy(card.definition, combat.energy)
    );
    if (playable.length === 0) {
      return { action: { type: 'END_PLAYER_TURN' }, nextRng: rng };
    }
    const pickedCard = pickUniform(playable, rng);
    const targetRes = chooseTargetEnemy(
      pickedCard.item.definition,
      combat,
      character,
      profile,
      pickedCard.nextRng,
      living
    );
    return {
      action: {
        type: 'PLAY_CARD',
        cardInstanceId: pickedCard.item.instanceId,
        targetEnemyInstanceId: targetRes.targetId,
      },
      nextRng: targetRes.nextRng,
    };
  }

  const { netHpLoss } = computeTotalEnemyThreat(living, combat.playerBlock);

  // Ancestral Key signature mechanic (#104): tactical emergency valve (1 charge per Myth)
  if ((character.keyCharges ?? 1) > 0) {
    const debuffStacks =
      (combat.playerStatuses.POISON ?? 0) +
      (combat.playerStatuses.BURN ?? 0) +
      (combat.playerStatuses.WEAK ?? 0);
    if (profile === 'defensivo') {
      if (netHpLoss >= character.hp || (debuffStacks >= 4 && character.hp <= character.maxHp * 0.65)) {
        return { action: { type: 'USE_ANCESTRAL_KEY', mode: 'SEAL' }, nextRng: rng };
      }
    } else if (profile === 'agressivo') {
      if (netHpLoss >= character.hp && combat.energy === 0) {
        return { action: { type: 'USE_ANCESTRAL_KEY', mode: 'SEAL' }, nextRng: rng };
      }
      if (combat.isBossCombat && combat.turn === 1 && !combat.forceNextTurnPlayerFirst) {
        return { action: { type: 'USE_ANCESTRAL_KEY', mode: 'RIFT' }, nextRng: rng };
      }
    }
  }

  const playable = combat.hand.filter((card) => canPlayCardWithEnergy(card.definition, combat.energy));
  if (playable.length === 0) {
    return { action: { type: 'END_PLAYER_TURN' }, nextRng: rng };
  }

  let best = playable[0];
  let bestScore = -Infinity;
  for (const card of playable) {
    const sc = estimateCardPlayValue(card, combat, character, profile, living, netHpLoss);
    if (sc > bestScore) {
      bestScore = sc;
      best = card;
    }
  }

  // Skip healing at full HP if only futile card remains
  if (bestScore < 0) {
    return { action: { type: 'END_PLAYER_TURN' }, nextRng: rng };
  }

  const targetRes = chooseTargetEnemy(best.definition, combat, character, profile, rng, living);
  return {
    action: {
      type: 'PLAY_CARD',
      cardInstanceId: best.instanceId,
      targetEnemyInstanceId: targetRes.targetId,
    },
    nextRng: targetRes.nextRng,
  };
}

function createMaxCombatsRemainingResolver(
  nodes: readonly MapNode[]
): (nodeId: string) => number {
  const byId = new Map<string, MapNode>();
  for (const n of nodes) {
    byId.set(n.id, n);
  }
  const memo = new Map<string, number>();

  const dfs = (id: string): number => {
    const hit = memo.get(id);
    if (hit !== undefined) return hit;
    const node = byId.get(id);
    if (!node || node.type === 'BOSS') return 0;
    const selfCount = node.type === 'COMBAT' || node.type === 'ELITE' ? 1 : 0;
    let bestChild = 0;
    for (const nid of node.nextNodeIds) {
      const childVal = dfs(nid);
      if (childVal > bestChild) bestChild = childVal;
    }
    const ans = selfCount + bestChild;
    memo.set(id, ans);
    return ans;
  };

  return dfs;
}

/**
 * Decides the next unlocked map node during MAP phase.
 */
export function chooseNextMapNode(
  state: RunState,
  profile: SimProfile,
  rng: RngState
): { nodeId: string; nextRng: RngState } | null {
  const reachable = state.currentMapNodes.filter((n) =>
    canSelectMapNode(state.currentMapNodes, n.id, state.character, false)
  );
  if (reachable.length === 0) return null;

  if (profile === 'aleatorio') {
    const picked = pickUniform(reachable, rng);
    return { nodeId: picked.item.id, nextRng: picked.nextRng };
  }

  if (reachable.length === 1) {
    return { nodeId: reachable[0].id, nextRng: rng };
  }

  // Prefer nodes keeping >= 5 total battles reachable before the Boss
  const maxCombatsRemainingFrom = createMaxCombatsRemainingResolver(state.currentMapNodes);
  const safeQuotaNodes = reachable.filter(
    (n) => state.battlesInCurrentMyth + maxCombatsRemainingFrom(n.id) >= 5
  );
  const pool = safeQuotaNodes.length > 0 ? safeQuotaNodes : reachable;

  let bestNode = pool[0];
  let bestScore = -Infinity;
  for (const node of pool) {
    let score = 0;
    if (profile === 'agressivo') {
      if (node.type === 'ELITE') score += state.character.hp >= state.character.maxHp * 0.55 ? 24 : 2;
      if (node.type === 'COMBAT') score += 18;
      if (node.type === 'SHOP') score += state.character.gold >= 38 ? 16 : 4;
      if (node.type === 'EVENT') score += 12;
      if (node.type === 'PREPARATION') score += state.character.hp < state.character.maxHp * 0.6 ? 15 : 8;
    } else {
      if (node.type === 'SHOP') score += state.character.gold >= 38 ? 24 : 6;
      if (node.type === 'PREPARATION') score += state.character.hp < state.character.maxHp * 0.75 ? 26 : 10;
      if (node.type === 'COMBAT') score += 17;
      if (node.type === 'EVENT') score += 13;
      if (node.type === 'ELITE') {
        score += state.character.hp >= state.character.maxHp * 0.8 && state.character.deck.length >= 9 ? 20 : -5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
    }
  }
  return { nodeId: bestNode.id, nextRng: rng };
}

function scoreCardForDeck(
  card: CardDefinition,
  character: CharacterState,
  profile: 'agressivo' | 'defensivo'
): number {
  let base = 0;
  const energySpent = card.costType === 'X' ? 2 : undefined;
  for (const ef of card.effects) {
    const val = resolveCardBaseValue(ef, character.stats, energySpent);
    if (ef.type === 'DAMAGE') {
      base += val * (ef.hits ?? 1) * (ef.scaleByEnergy === 'HITS' && energySpent ? energySpent : 1) * (ef.target === 'ALL_ENEMIES' ? 1.5 : 1) * (profile === 'agressivo' ? 1.6 : 1.1);
    }
    if (ef.type === 'BLOCK') {
      base += val * (profile === 'defensivo' ? 1.6 : 0.8);
    }
    if (ef.type === 'HEAL') base += val * (profile === 'defensivo' ? 1.5 : 0.9);
    if (ef.type === 'APPLY_STATUS') {
      if (ef.statusId === 'POISON') base += val * 2.5;
      if (ef.statusId === 'STRENGTH') base += val * 4.5;
      if (ef.statusId === 'WEAK') base += val * (profile === 'defensivo' ? 3.5 : 1.5);
      if (ef.statusId === 'BURN') base += val * 1.1;
    }
    if (ef.type === 'DRAW') base += val * 4.0;
    if (ef.type === 'GAIN_ENERGY') base += val * 8.0;
  }
  if (card.type === 'POWER') base += 6;
  return base / (card.costType === 'X' ? 2 : Math.max(0.6, card.cost));
}

function pickBestUpgradeCandidate(
  character: CharacterState,
  catalogs: GameCatalogs,
  profile: 'agressivo' | 'defensivo'
): { entry: CharacterState['deck'][number]; index: number } | null {
  let bestEntry: CharacterState['deck'][number] | null = null;
  let bestIndex = -1;
  let bestScore = -Infinity;

  for (let index = 0; index < character.deck.length; index++) {
    const entry = character.deck[index];
    if (entry.upgraded) continue;
    const def = catalogs.cards[entry.cardId];
    if (!def?.upgrade) continue;
    const score = scoreCardForDeck(def, character, profile);
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
      bestIndex = index;
    }
  }

  return bestEntry ? { entry: bestEntry, index: bestIndex } : null;
}

/**
 * Picks next non-combat RunAction cleanly until RunState exits the non-combat phase.
 */
export function decideNonCombatAction(
  state: RunState,
  catalogs: GameCatalogs,
  profile: SimProfile,
  rng: RngState
): { action: RunAction; nextRng: RngState } {
  switch (state.phase) {
    case 'REWARD': {
      const reward = state.pendingReward!;
      if (!reward.goldClaimed && reward.gold > 0) {
        return { action: { type: 'CLAIM_REWARD_GOLD' }, nextRng: rng };
      }
      if (reward.relicChoice && !reward.relicClaimed) {
        return { action: { type: 'CLAIM_REWARD_RELIC' }, nextRng: rng };
      }
      if (!reward.cardClaimed && reward.cardChoices.length > 0) {
        if (profile === 'aleatorio') {
          const skipRoll = nextInt(rng, 0, 3);
          if (skipRoll.value === 0) {
            return { action: { type: 'FINISH_REWARD' }, nextRng: skipRoll.nextRng };
          }
          const pick = pickUniform(reward.cardChoices, skipRoll.nextRng);
          return {
            action: { type: 'CLAIM_REWARD_CARD', cardId: pick.item.id },
            nextRng: pick.nextRng,
          };
        }
        const deckCap = profile === 'defensivo' ? 15 : 17;
        const ranked = [...reward.cardChoices]
          .map((c) => ({ c, s: scoreCardForDeck(c, state.character, profile) }))
          .sort((a, b) => b.s - a.s);
        if (state.character.deck.length < deckCap || ranked[0].s >= 14) {
          return { action: { type: 'CLAIM_REWARD_CARD', cardId: ranked[0].c.id }, nextRng: rng };
        }
      }
      return { action: { type: 'FINISH_REWARD' }, nextRng: rng };
    }

    case 'DIVINE_CHOICE': {
      if (profile === 'aleatorio') {
        const picked = pickUniform(state.divineChoices, rng);
        return {
          action: { type: 'CHOOSE_DIVINE_ELEMENT', elementId: picked.item.id },
          nextRng: picked.nextRng,
        };
      }
      const order: readonly DivineElementDefinition['primaryStat'][] =
        profile === 'agressivo'
          ? ['strength', 'intellect', 'agility', 'constitution']
          : state.character.stats.agility < 3
          ? ['agility', 'constitution', 'intellect', 'strength']
          : ['constitution', 'agility', 'intellect', 'strength'];
      const sorted = [...state.divineChoices].sort(
        (a, b) => order.indexOf(a.primaryStat) - order.indexOf(b.primaryStat)
      );
      return {
        action: { type: 'CHOOSE_DIVINE_ELEMENT', elementId: sorted[0].id },
        nextRng: rng,
      };
    }

    case 'PREPARATION': {
      const prep = state.preparationState!;
      if (prep.gachaFeedback?.resolved || prep.upgradeFeedback?.resolved) {
        return { action: { type: 'DISMISS_PREPARATION_FEEDBACK' }, nextRng: rng };
      }
      if (profile === 'aleatorio') {
        const roll = nextInt(rng, 0, 1);
        if (roll.value === 0 || state.character.deck.length <= 1) {
          return { action: { type: 'CHOOSE_PREPARATION_HEAL' }, nextRng: roll.nextRng };
        }
        const idx = nextInt(roll.nextRng, 0, state.character.deck.length - 1);
        return {
          action: { type: 'CHOOSE_PREPARATION_GACHA', discardDeckIndex: idx.value },
          nextRng: idx.nextRng,
        };
      }
      const healThreshold = profile === 'defensivo' ? 0.72 : 0.55;
      if (state.character.hp < state.character.maxHp * healThreshold || state.character.deck.length <= 1) {
        return { action: { type: 'CHOOSE_PREPARATION_HEAL' }, nextRng: rng };
      }
      // Prefer Temperar na Névoa (+) (#105) on high-impact non-upgraded cards when HP is healthy
      const bestUp = pickBestUpgradeCandidate(state.character, catalogs, profile);
      if (bestUp) {
        return {
          action: {
            type: 'CHOOSE_PREPARATION_UPGRADE',
            cardUid: bestUp.entry.uid,
            deckIndex: bestUp.index,
          },
          nextRng: rng,
        };
      }
      const starterIdx = state.character.deck.findIndex((c) =>
        profile === 'agressivo'
          ? c.cardId === 'starter_defend'
          : c.cardId === 'starter_strike'
      );
      const fallbackIdx = state.character.deck.findIndex((c) =>
        c.cardId.startsWith('starter_')
      );
      const idx = starterIdx >= 0 ? starterIdx : fallbackIdx >= 0 ? fallbackIdx : 0;
      const targetCard = state.character.deck[idx];
      return {
        action: {
          type: 'CHOOSE_PREPARATION_GACHA',
          discardCardUid: targetCard?.uid,
          discardDeckIndex: idx,
        },
        nextRng: rng,
      };
    }

    case 'SHOP': {
      const shop = state.shopState!;
      if (profile === 'aleatorio') {
        const roll = nextInt(rng, 0, 3);
        const affordableRelic = shop.relicOffers.find(
          (r) => !r.sold && r.price <= state.character.gold
        );
        if (roll.value === 0 && affordableRelic) {
          return {
            action: { type: 'BUY_SHOP_RELIC', offerId: affordableRelic.offerId },
            nextRng: roll.nextRng,
          };
        }
        const affordableCard = shop.cardOffers.find(
          (c) => !c.sold && c.price <= state.character.gold
        );
        if (roll.value <= 1 && affordableCard) {
          return {
            action: { type: 'BUY_SHOP_CARD', offerId: affordableCard.offerId },
            nextRng: roll.nextRng,
          };
        }
        return { action: { type: 'LEAVE_SHOP' }, nextRng: roll.nextRng };
      }

      const affordableRelics = shop.relicOffers.filter(
        (r) => !r.sold && r.price <= state.character.gold
      );
      if (affordableRelics.length > 0) {
        return {
          action: { type: 'BUY_SHOP_RELIC', offerId: affordableRelics[0].offerId },
          nextRng: rng,
        };
      }
      if (
        shop.offeringOffer &&
        !shop.offeringOffer.sold &&
        !state.preparedOfferingId &&
        state.character.gold >= shop.offeringOffer.price &&
        state.currentMythIndex >= 1
      ) {
        return {
          action: {
            type: 'BUY_SHOP_OFFERING',
            offerId: shop.offeringOffer.offerId,
          },
          nextRng: rng,
        };
      }
      const upgradePrice = shop.cardUpgradePrice ?? 60;
      if (
        state.currentMythIndex >= 1 &&
        !shop.cardUpgraded &&
        state.character.gold >= upgradePrice
      ) {
        const upgradeCandidate = pickBestUpgradeCandidate(state.character, catalogs, profile);
        if (upgradeCandidate) {
          return {
            action: {
              type: 'UPGRADE_SHOP_CARD',
              cardUid: upgradeCandidate.entry.uid,
              deckIndex: upgradeCandidate.index,
            },
            nextRng: rng,
          };
        }
      }
      if (
        !shop.cardRemoved &&
        state.character.gold >= shop.cardRemovalPrice &&
        state.character.deck.length > 8
      ) {
        const purgeIdx = state.character.deck.findIndex((c) =>
          profile === 'agressivo'
            ? c.cardId === 'starter_defend'
            : c.cardId === 'starter_strike'
        );
        if (purgeIdx >= 0) {
          return {
            action: {
              type: 'REMOVE_SHOP_CARD',
              cardUid: state.character.deck[purgeIdx].uid,
              deckIndex: purgeIdx,
            },
            nextRng: rng,
          };
        }
      }
      const affordableCards = shop.cardOffers
        .filter((c) => !c.sold && c.price <= state.character.gold)
        .map((c) => ({ offer: c, s: scoreCardForDeck(c.card, state.character, profile) }))
        .sort((a, b) => b.s - a.s);
      if (affordableCards.length > 0 && state.character.deck.length < 18) {
        return {
          action: { type: 'BUY_SHOP_CARD', offerId: affordableCards[0].offer.offerId },
          nextRng: rng,
        };
      }
      return { action: { type: 'LEAVE_SHOP' }, nextRng: rng };
    }

    case 'EVENT': {
      const ev = state.eventState!;
      if (ev.selectedChoiceId) {
        return { action: { type: 'ACKNOWLEDGE_EVENT_OUTCOME' }, nextRng: rng };
      }
      const validChoices: EventChoice[] = ev.event.choices.filter(
        (c) =>
          (c.requiresGold === undefined || state.character.gold >= c.requiresGold) &&
          meetsEventCondition(state.character, c.requiresCondition) &&
          ((!c.requiresDeckCard && !c.outcome.removeCard) || state.character.deck.length > 1)
      );
      if (profile === 'aleatorio') {
        const picked = pickUniform(validChoices, rng);
        const discardIdx =
          (picked.item.requiresDeckCard || picked.item.outcome.removeCard) &&
          state.character.deck.length > 0
            ? 0
            : undefined;
        return {
          action: {
            type: 'CHOOSE_EVENT_OPTION',
            choiceId: picked.item.id,
            discardDeckIndex: discardIdx,
          },
          nextRng: picked.nextRng,
        };
      }

      const scored = validChoices
        .map((choice) => {
          const prev = previewEventOutcomeHpAndStats(
            state.character,
            choice.outcome,
            catalogs.modifiers ?? {}
          );
          if (prev.hp <= 0) return { choice, score: -9999 };
          let score = 0;
          score += (prev.hp - state.character.hp) * 1.4;
          score += (prev.maxHp - state.character.maxHp) * 0.8;
          score += (choice.outcome.goldDelta ?? 0) * 0.5;
          if (choice.outcome.addRelic) score += 26;
          if (choice.outcome.addCardId) score += 12;
          if (choice.outcome.statModifiers) {
            score += (choice.outcome.statModifiers.strength ?? 0) * 16;
            score += (choice.outcome.statModifiers.agility ?? 0) * 14;
            score += (choice.outcome.statModifiers.intellect ?? 0) * 10;
            score += (choice.outcome.statModifiers.constitution ?? 0) * 6;
          }
          if (choice.outcome.applyModifierId) score += 24;
          if (choice.outcome.triggerCombatEnemyIds?.length) score += profile === 'agressivo' ? 6 : -8;
          return { choice, score };
        })
        .sort((a, b) => b.score - a.score);
      const chosen = scored[0].choice;
      const starterDiscard = state.character.deck.findIndex((c) =>
        c.cardId.startsWith('starter_')
      );
      const discardIdx =
        chosen.requiresDeckCard || chosen.outcome.removeCard
          ? starterDiscard >= 0
            ? starterDiscard
            : 0
          : undefined;
      return {
        action: {
          type: 'CHOOSE_EVENT_OPTION',
          choiceId: chosen.id,
          discardDeckIndex: discardIdx,
          ...(discardIdx !== undefined
            ? { discardCardUid: state.character.deck[discardIdx]?.uid }
            : {}),
        },
        nextRng: rng,
      };
    }

    default:
      return { action: { type: 'EXIT_END_RUN' }, nextRng: rng };
  }
}

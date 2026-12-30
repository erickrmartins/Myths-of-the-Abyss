import { addCardToDeck } from '../deck/deckService';
import { rollUniqueRelic } from '../events/relicPool';
import type { RngState } from '../rng/seededRng';
import { nextInt, pickOne, shuffle } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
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

export function selectMythOrder(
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

export function buildRunSummary(state: RunState, victory: boolean): RunSummary {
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
        eventId: state.eventState?.event.id ?? currentNode?.eventId,
        eventTitle: state.eventState?.event.title ?? currentNode?.label,
        source: 'EVENT',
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
        source:
          combat.isBossCombat || killer.category === 'BOSS' || currentNode?.type === 'BOSS'
            ? 'BOSS'
            : 'ENEMY',
      };
    } else if (mythId || currentNode?.enemyIds?.[0]) {
      defeatContext = {
        mythId,
        enemyId: currentNode?.enemyIds?.[0],
        source: combat?.isBossCombat || currentNode?.type === 'BOSS' ? 'BOSS' : 'ENEMY',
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
    mutationIds: [...state.character.mutationIds],
    defeatContext,
  };
}

/**
 * Transitions a RunState into DEFEAT and computes its RunSummary cleanly.
 */
export function buildDefeatRunState(
  state: RunState,
  overrides: Partial<Omit<RunState, 'phase' | 'runSummary'>> = {}
): RunState {
  const defeatedState: RunState = {
    ...state,
    ...overrides,
    phase: 'DEFEAT',
  };
  return {
    ...defeatedState,
    runSummary: buildRunSummary(defeatedState, false),
  };
}

export function buildCombatReward(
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

export function handleRewardAction(
  state: RunState,
  action: Extract<
    RunAction,
    { type: 'CLAIM_REWARD_GOLD' | 'CLAIM_REWARD_CARD' | 'CLAIM_REWARD_RELIC' | 'FINISH_REWARD' }
  >,
  catalogs: GameCatalogs
): RunState {
  if (state.phase !== 'REWARD' || !state.pendingReward) {
    return state;
  }

  switch (action.type) {
    case 'CLAIM_REWARD_GOLD': {
      if (state.pendingReward.goldClaimed) {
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
      if (state.pendingReward.cardClaimed) {
        return state;
      }
      const chosen = state.pendingReward.cardChoices.find(
        (c) => c.id === action.cardId
      );
      if (!chosen) {
        return state;
      }
      const added = addCardToDeck(
        state.character.deck,
        chosen.id,
        state.nextCardUid
      );
      return {
        ...state,
        character: {
          ...state.character,
          deck: added.deck,
        },
        nextCardUid: added.nextCardUid,
        pendingReward: {
          ...state.pendingReward,
          cardClaimed: true,
        },
      };
    }

    case 'CLAIM_REWARD_RELIC': {
      if (state.pendingReward.relicClaimed || !state.pendingReward.relicChoice) {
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
  }
}

import {
  addCardToDeck,
  computeNextCardUid,
  removeCardFromDeck,
} from '../deck/deckService';
import { rollUniqueRelic } from '../events/relicPool';
import { createRng, pickOne, shuffle } from '../rng/seededRng';
import type {
  CardDefinition,
  CharacterState,
  GameCatalogs,
  MythDefinition,
  OpeningEchoDefinition,
  StatKey,
  Stats,
} from '../types';

const STAT_KEYS: readonly StatKey[] = [
  'strength',
  'agility',
  'intellect',
  'constitution',
];

const ECHO_CHOICE_SALT = 0x9e3779b9;
const ECHO_EFFECT_SALT = 0x85ebca6b;

export interface AppliedOpeningEchoResult {
  character: CharacterState;
  usedRelicEffectIds: string[];
  nextCardUid: number;
}

/**
 * Deterministically draws `count` distinct Opening Echoes for a given seed using
 * an isolated PRNG stream so base run RNG (mythOrder / map generation) is untouched (#108).
 */
export function rollOpeningEchoChoices(
  seed: number,
  catalogs: GameCatalogs,
  count = 2
): OpeningEchoDefinition[] {
  if (!catalogs.openingEchoes || count <= 0) {
    return [];
  }
  const pool = Object.values(catalogs.openingEchoes);
  if (pool.length === 0) {
    return [];
  }
  const echoRng = createRng(((seed >>> 0) ^ ECHO_CHOICE_SALT) >>> 0);
  const { items } = shuffle(pool, echoRng);
  return items.slice(0, Math.min(count, items.length));
}

/**
 * Applies an Opening Echo immediately onto CharacterState at START_RUN (#108),
 * using an isolated derived PRNG stream and enforcing all character invariants.
 */
export function applyOpeningEcho(
  character: CharacterState,
  usedRelicEffectIds: readonly string[],
  echoId: string | undefined,
  firstMyth: MythDefinition | undefined,
  seed: number,
  catalogs: GameCatalogs,
  nextCardUid?: number
): AppliedOpeningEchoResult {
  let updatedCardUid = computeNextCardUid(character.deck, nextCardUid);
  if (
    !echoId ||
    !catalogs.openingEchoes ||
    !Object.prototype.hasOwnProperty.call(catalogs.openingEchoes, echoId)
  ) {
    return {
      character,
      usedRelicEffectIds: [...usedRelicEffectIds],
      nextCardUid: updatedCardUid,
    };
  }
  const echo = catalogs.openingEchoes[echoId];
  if (!echo) {
    return {
      character,
      usedRelicEffectIds: [...usedRelicEffectIds],
      nextCardUid: updatedCardUid,
    };
  }

  let echoRng = createRng(((seed >>> 0) ^ ECHO_EFFECT_SALT) >>> 0);
  let nextDeck = [...character.deck];
  const nextStats: Stats = { ...character.stats };
  let nextMaxHp = character.maxHp;
  let nextHp = character.hp;
  let nextGold = character.gold;
  let nextRelics = [...character.relics];
  const nextUsedRelicEffectIds = [...usedRelicEffectIds];

  if (echo.removeCardIds) {
    for (const cardId of echo.removeCardIds) {
      if (nextDeck.length <= 1) {
        break;
      }
      const target = nextDeck.find((entry) => entry.cardId === cardId);
      if (target) {
        const removed = removeCardFromDeck(nextDeck, { uid: target.uid });
        if (removed) {
          nextDeck = removed.deck;
        }
      }
    }
  }

  if (echo.addCardIds) {
    for (const cardId of echo.addCardIds) {
      const cardDef = catalogs.cards[cardId];
      if (cardDef) {
        const added = addCardToDeck(nextDeck, cardDef.id, updatedCardUid);
        nextDeck = added.deck;
        updatedCardUid = added.nextCardUid;
      }
    }
  }

  if (echo.addRandomMythPoolCards && echo.addRandomMythPoolCards > 0 && firstMyth) {
    const mythPoolCards = firstMyth.cardPoolIds
      .map((cardId) => catalogs.cards[cardId])
      .filter((card): card is CardDefinition => Boolean(card));

    if (mythPoolCards.length > 0) {
      for (let i = 0; i < echo.addRandomMythPoolCards; i++) {
        const pick = pickOne(mythPoolCards, echoRng);
        echoRng = pick.nextRng;
        const added = addCardToDeck(nextDeck, pick.item.id, updatedCardUid);
        nextDeck = added.deck;
        updatedCardUid = added.nextCardUid;
      }
    }
  }

  if (echo.statModifiers) {
    const prevCon = nextStats.constitution;
    for (const key of STAT_KEYS) {
      const delta = echo.statModifiers[key];
      if (delta !== undefined) {
        nextStats[key] = Math.max(1, nextStats[key] + delta);
      }
    }
    const conDiff = nextStats.constitution - prevCon;
    if (conDiff !== 0) {
      nextMaxHp = Math.max(1, nextMaxHp + conDiff * 10);
      nextHp = Math.min(nextMaxHp, Math.max(1, nextHp + conDiff * 10));
    }
  }

  if (echo.maxHpDelta !== undefined) {
    nextMaxHp = Math.max(1, nextMaxHp + echo.maxHpDelta);
    nextHp = Math.min(nextMaxHp, nextHp);
  }

  if (echo.hpDelta !== undefined) {
    nextHp = Math.min(nextMaxHp, Math.max(1, nextHp + echo.hpDelta));
  }

  nextMaxHp = Math.max(1, nextMaxHp);
  nextHp = Math.min(nextMaxHp, Math.max(1, nextHp));

  if (echo.goldDelta !== undefined) {
    nextGold = Math.max(0, nextGold + echo.goldDelta);
  }

  if (echo.grantRandomRelic && firstMyth) {
    const rolled = rollUniqueRelic(
      firstMyth,
      nextUsedRelicEffectIds,
      nextRelics.map((relic) => relic.visualId),
      catalogs,
      echoRng
    );
    if (rolled) {
      echoRng = rolled.nextRng;
      nextRelics = [...nextRelics, rolled.relic];
      if (!nextUsedRelicEffectIds.includes(rolled.relic.effectId)) {
        nextUsedRelicEffectIds.push(rolled.relic.effectId);
      }
    }
  }

  return {
    character: {
      ...character,
      hp: nextHp,
      maxHp: nextMaxHp,
      gold: nextGold,
      stats: nextStats,
      deck: nextDeck,
      relics: nextRelics,
    },
    usedRelicEffectIds: nextUsedRelicEffectIds,
    nextCardUid: updatedCardUid,
  };
}

import { shuffle, type RngState } from '../rng/seededRng';
import type { CombatState } from '../types';

export const MAX_HAND_SIZE = 10;

/**
 * Draws up to `count` cards deterministically, reshuffling discardPile into drawPile when empty.
 * Excess cards beyond MAX_HAND_SIZE (10) move directly to discardPile.
 */
export function drawCards(
  combat: CombatState,
  count: number,
  rng: RngState
): { combat: CombatState; rng: RngState } {
  if (count <= 0) {
    return { combat, rng };
  }
  let drawSource = combat.drawPile;
  let drawCursor = 0;
  const hand = [...combat.hand];
  let discardPile = [...combat.discardPile];
  let currentRng = rng;
  const extraLogs: string[] = [];

  for (let i = 0; i < count; i++) {
    if (drawCursor >= drawSource.length) {
      if (discardPile.length === 0) {
        break;
      }
      const reshuffled = shuffle(discardPile, currentRng);
      drawSource = reshuffled.items;
      drawCursor = 0;
      discardPile = [];
      currentRng = reshuffled.nextRng;
      extraLogs.push('Descarte reembaralhado na pilha de compra.');
    }

    const nextCard = drawSource[drawCursor++];
    if (!nextCard) {
      break;
    }

    if (hand.length >= MAX_HAND_SIZE) {
      discardPile.push(nextCard);
      extraLogs.push(`Mão cheia (${MAX_HAND_SIZE}): ${nextCard.definition.name} foi descartada.`);
    } else {
      hand.push(nextCard);
    }
  }

  return {
    combat: {
      ...combat,
      drawPile: drawSource.slice(drawCursor),
      hand,
      discardPile,
      log: extraLogs.length > 0 ? [...combat.log, ...extraLogs] : combat.log,
    },
    rng: currentRng,
  };
}

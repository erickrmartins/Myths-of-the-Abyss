/**
 * Seeded deterministic PRNG (Mulberry32) for reproducible runs, shuffles, and gacha rolls.
 * Zero dependency on Math.random() inside src/core/.
 */
export interface RngState {
  state: number;
}

/**
 * Normalizes a numeric seed into an unsigned 32-bit integer state.
 */
export function createRng(seed: number): RngState {
  const normalized = (Math.floor(seed) >>> 0) || 0x6d2b79f5;
  return { state: normalized };
}

/**
 * Generates the next float in [0, 1) and returns both the value and next RngState.
 */
export function nextFloat(rng: RngState): { value: number; nextRng: RngState } {
  let t = (rng.state + 0x6d2b79f5) >>> 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextRng: { state: nextState } };
}

/**
 * Generates an integer in [min, max] inclusive.
 */
export function nextInt(
  rng: RngState,
  min: number,
  max: number
): { value: number; nextRng: RngState } {
  if (max <= min) {
    return { value: min, nextRng: rng };
  }
  const { value, nextRng } = nextFloat(rng);
  const span = max - min + 1;
  return { value: min + Math.floor(value * span), nextRng };
}

/**
 * Deterministically shuffles an array using Fisher-Yates without mutating input.
 */
export function shuffle<T>(
  items: readonly T[],
  rng: RngState
): { items: T[]; nextRng: RngState } {
  const result = [...items];
  let currentRng = rng;
  for (let i = result.length - 1; i > 0; i--) {
    const pick = nextInt(currentRng, 0, i);
    currentRng = pick.nextRng;
    const j = pick.value;
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return { items: result, nextRng: currentRng };
}

/**
 * Picks one element from a non-empty array deterministically.
 */
export function pickOne<T>(
  items: readonly T[],
  rng: RngState
): { item: T; nextRng: RngState } {
  if (items.length === 0) {
    throw new Error('Cannot pickOne from an empty array.');
  }
  const { value, nextRng } = nextInt(rng, 0, items.length - 1);
  return { item: items[value], nextRng };
}

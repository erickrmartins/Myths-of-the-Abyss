import { describe, expect, it } from 'vitest';
import {
  createRng,
  nextFloat,
  nextInt,
  pickOne,
  shuffle,
} from '../../src/core/rng/seededRng';

describe('seededRng', () => {
  it('produces identical sequences for the same seed', () => {
    let r1 = createRng(42);
    let r2 = createRng(42);
    const seq1: number[] = [];
    const seq2: number[] = [];

    for (let i = 0; i < 10; i++) {
      const a = nextFloat(r1);
      const b = nextFloat(r2);
      seq1.push(a.value);
      seq2.push(b.value);
      r1 = a.nextRng;
      r2 = b.nextRng;
    }

    expect(seq1).toEqual(seq2);
  });

  it('produces bounded integers with nextInt and respects array immutability on shuffle', () => {
    const rng = createRng(99);
    const orig = [1, 2, 3, 4, 5, 6];
    const res = shuffle(orig, rng);

    expect(orig).toEqual([1, 2, 3, 4, 5, 6]);
    expect(res.items.sort()).toEqual([1, 2, 3, 4, 5, 6]);

    let r = res.nextRng;
    for (let i = 0; i < 20; i++) {
      const pick = nextInt(r, 15, 25);
      expect(pick.value).toBeGreaterThanOrEqual(15);
      expect(pick.value).toBeLessThanOrEqual(25);
      r = pick.nextRng;
    }

    const chosen = pickOne(['a', 'b', 'c'], r);
    expect(['a', 'b', 'c']).toContain(chosen.item);
  });
});

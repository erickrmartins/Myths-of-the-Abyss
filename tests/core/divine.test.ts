import { describe, expect, it } from 'vitest';
import { applyDivineElementChoice } from '../../src/core/divine/divineEngine';
import type { CharacterState } from '../../src/core/types';
import { DIVINE_ELEMENTS } from '../../src/data';

describe('divineEngine', () => {
  it('applies +2 primaryStat, +1 others, recalculates maxHp = constitution*10, and heals 100%', () => {
    const injuredChar: CharacterState = {
      raceId: 'shadow',
      hp: 3,
      maxHp: 10,
      gold: 25,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 1 },
      deck: [],
      divineElementIds: [],
      relics: [],
      mutationIds: [],
    };

    // Choosing Minos (+2 Constitution, +1 others)
    const afterMinos = applyDivineElementChoice(
      injuredChar,
      DIVINE_ELEMENTS.deity_minos
    );
    expect(afterMinos.stats).toEqual({
      strength: 2,
      agility: 2,
      intellect: 2,
      constitution: 3,
    });
    expect(afterMinos.maxHp).toBe(30);
    expect(afterMinos.hp).toBe(30); // 100% healed on myth transition!
    expect(afterMinos.divineElementIds).toEqual(['deity_minos']);

    // Stacking Zeus (+2 Agility, +1 others) after taking damage
    const afterZeus = applyDivineElementChoice(
      { ...afterMinos, hp: 11 },
      DIVINE_ELEMENTS.deity_zeus
    );
    expect(afterZeus.stats).toEqual({
      strength: 3,
      agility: 4,
      intellect: 3,
      constitution: 4,
    });
    expect(afterZeus.maxHp).toBe(40);
    expect(afterZeus.hp).toBe(40);
    expect(afterZeus.divineElementIds).toEqual(['deity_minos', 'deity_zeus']);
  });

  it('preserves permanent Event maxHpDelta modifiers across Divine transitions (#52)', () => {
    const cursedChar: CharacterState = {
      raceId: 'shadow',
      hp: 8,
      maxHp: 15, // e.g. con=2 (20 baseline) after Andvaranaut -5 permanent maxHpDelta
      gold: 0,
      stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
      deck: [],
      divineElementIds: [],
      relics: [],
      mutationIds: [],
    };

    // Choosing Zeus (+1 Constitution -> con=3) adds +10 maxHp cleanly: 15 + 10 = 25 (NOT 30!)
    const afterZeus = applyDivineElementChoice(cursedChar, DIVINE_ELEMENTS.deity_zeus);
    expect(afterZeus.stats.constitution).toBe(3);
    expect(afterZeus.maxHp).toBe(25);
    expect(afterZeus.hp).toBe(25);

    // Choosing Minos (+2 Constitution -> con=5) adds +20 maxHp cleanly: 25 + 20 = 45
    const afterMinos = applyDivineElementChoice(
      { ...afterZeus, hp: 10 },
      DIVINE_ELEMENTS.deity_minos
    );
    expect(afterMinos.stats.constitution).toBe(5);
    expect(afterMinos.maxHp).toBe(45);
    expect(afterMinos.hp).toBe(45);
  });
});

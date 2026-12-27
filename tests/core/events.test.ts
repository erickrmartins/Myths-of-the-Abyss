import { describe, expect, it } from 'vitest';
import { resolveEventChoice } from '../../src/core/events/eventEngine';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, EventChoice } from '../../src/core/types';
import { CARDS, EVENTS, GAME_CATALOGS, MYTHS } from '../../src/data';

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 20,
    maxHp: 20,
    gold: 25,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: [CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_potion],
    divineElementIds: [],
    relics: [],
    mutationIds: [],
    ...overrides,
  };
}

describe('eventEngine', () => {
  it('validates gold, deck-card, and removeCard requirements before resolving', () => {
    const goldGatedChoice: EventChoice = {
      id: 'gold_gate',
      label: 'Pagar 50 Ouro',
      description: 'Teste',
      requiresGold: 50,
      outcome: { id: 'o1', description: 'Pago', goldDelta: -50 },
    };
    expect(
      resolveEventChoice(
        makeChar({ gold: 20 }),
        goldGatedChoice,
        undefined,
        MYTHS.myth_daedalus,
        [],
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    const emptyDeckChar = makeChar({ deck: [] });
    const purify = EVENTS.event_circe_moly.choices[2];
    expect(
      resolveEventChoice(
        emptyDeckChar,
        purify,
        0,
        MYTHS.myth_odyssey,
        [],
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    expect(
      resolveEventChoice(
        makeChar(),
        purify,
        99,
        MYTHS.myth_odyssey,
        [],
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();

    // #53: Minimum 1 card floor prevents removing the sole remaining card
    const oneCardChar = makeChar({ deck: [CARDS.starter_strike] });
    expect(
      resolveEventChoice(
        oneCardChar,
        purify,
        0,
        MYTHS.myth_odyssey,
        [],
        GAME_CATALOGS,
        createRng(1)
      )
    ).toBeNull();
  });

  it('applies addCardId, statModifiers, applyModifierId, goldDelta, and removeCard accurately', () => {
    // 1. Add card + gold
    const threadChoice = EVENTS.event_fio_ariadne.choices[0];
    const r1 = resolveEventChoice(
      makeChar({ gold: 10 }),
      threadChoice,
      undefined,
      MYTHS.myth_daedalus,
      [],
      GAME_CATALOGS,
      createRng(5)
    )!;
    expect(r1.character.deck.length).toBe(4);
    expect(r1.character.deck[3].id).toBe('daedalus_thread_pull');
    expect(r1.character.gold).toBe(20);
    expect(r1.goldEarnedDelta).toBe(10);

    // 2. applyModifierId with +1 CON (+10 maxHp, +10 hp)
    const endureCoil = EVENTS.event_jormungandr.choices[1];
    const r2 = resolveEventChoice(
      makeChar({ hp: 12, maxHp: 20 }),
      endureCoil,
      undefined,
      MYTHS.myth_ragnarok,
      [],
      GAME_CATALOGS,
      createRng(6)
    )!;
    expect(r2.addedModifierId).toBe('mod_jormungandr_pact');
    expect(r2.character.stats.constitution).toBe(3);
    expect(r2.character.maxHp).toBe(30);
    expect(r2.character.hp).toBe(22);

    // 3. Remove card
    const purify = EVENTS.event_circe_moly.choices[2];
    const r3 = resolveEventChoice(
      makeChar(),
      purify,
      1,
      MYTHS.myth_odyssey,
      [],
      GAME_CATALOGS,
      createRng(7)
    )!;
    expect(r3.character.deck.map((c) => c.id)).toEqual(['starter_strike', 'starter_potion']);
  });

  it('handles addRelic + negative maxHpDelta clamping, lethal hpDelta, and pending combat triggers', () => {
    const circeCup = EVENTS.event_circe_moly.choices[1];
    const rRelic = resolveEventChoice(
      makeChar({ hp: 20, maxHp: 20 }),
      circeCup,
      undefined,
      MYTHS.myth_odyssey,
      ['relic_effect_start_block'],
      GAME_CATALOGS,
      createRng(9)
    )!;
    expect(rRelic.character.relics.length).toBe(1);
    expect(rRelic.usedRelicEffectIds).not.toEqual(['relic_effect_start_block']);
    expect(rRelic.usedRelicEffectIds.length).toBe(2);
    expect(rRelic.character.maxHp).toBe(16);
    expect(rRelic.character.hp).toBe(16);
    expect(rRelic.outcomeText).toContain('Relíquia obtida:');

    const serpentPact = EVENTS.event_jormungandr.choices[0];
    const rLethal = resolveEventChoice(
      makeChar({ hp: 4, maxHp: 20 }),
      serpentPact,
      undefined,
      MYTHS.myth_ragnarok,
      [],
      GAME_CATALOGS,
      createRng(10)
    )!;
    expect(rLethal.character.hp).toBe(0);

    const combatChoice = EVENTS.event_jormungandr.choices[2];
    const rCombat = resolveEventChoice(
      makeChar(),
      combatChoice,
      undefined,
      MYTHS.myth_ragnarok,
      [],
      GAME_CATALOGS,
      createRng(11)
    )!;
    expect(rCombat.triggerCombatEnemyIds).toEqual(['vargr_jarnvidr']);
  });
});

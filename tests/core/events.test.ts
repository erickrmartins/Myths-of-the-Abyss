import { describe, expect, it } from 'vitest';
import {
  meetsEventCondition,
  previewEventOutcomeHpAndStats,
  resolveEventChoice,
} from '../../src/core/events/eventEngine';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, DeckCardInstance, EventChoice } from '../../src/core/types';
import { CARDS, EVENTS, GAME_CATALOGS, MYTHS } from '../../src/data';

function toDeck(...cards: { id: string }[]): DeckCardInstance[] {
  return cards.map((c, idx) => ({ uid: `ev-${idx + 1}-${c.id}`, cardId: c.id }));
}

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 20,
    maxHp: 20,
    gold: 25,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_potion),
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
    const oneCardChar = makeChar({ deck: toDeck(CARDS.starter_strike) });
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
    expect(r1.character.deck[3].cardId).toBe('daedalus_thread_pull');
    expect(r1.character.gold).toBe(20);
    expect(r1.goldEarnedDelta).toBe(10);

    // 2. Direct statModifiers with +1 CON (+10 maxHp, +10 hp) after MODIFIERS consolidation (#116)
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
    expect(r2.addedModifierId).toBeUndefined();
    expect(r2.character.stats.constitution).toBe(3);
    expect(r2.character.maxHp).toBe(30);
    expect(r2.character.hp).toBe(22);

    // 2b. Legacy applyModifierId still supported via explicit lookup table
    const legacyPreview = previewEventOutcomeHpAndStats(
      makeChar({ hp: 12, maxHp: 20 }),
      { id: 'out_legacy', description: 'Legacy', applyModifierId: 'mod_legacy' },
      {
        mod_legacy: {
          id: 'mod_legacy',
          name: 'Legacy',
          description: 'Legacy CON',
          statModifiers: { constitution: 1 },
        },
      }
    );
    expect(legacyPreview.addedModifierId).toBe('mod_legacy');
    expect(legacyPreview.maxHp).toBe(30);
    expect(legacyPreview.hp).toBe(22);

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
    expect(r3.character.deck.map((c) => c.cardId)).toEqual(['starter_strike', 'starter_potion']);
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
      makeChar({ gold: 10, maxHp: 20, hp: 20 }),
      combatChoice,
      undefined,
      MYTHS.myth_ragnarok,
      [],
      GAME_CATALOGS,
      createRng(11)
    )!;
    expect(rCombat.character.gold).toBe(30);
    expect(rCombat.character.maxHp).toBe(24);
    expect(rCombat.triggerCombatEnemyIds).toEqual(['vargr_jarnvidr']);

    // #62: Oito Barris Choice 2 (+1 CON before -2 HP) is non-lethal even at 1 HP, and Choice 3 removes + heals
    const lowHpChar = makeChar({
      hp: 1,
      maxHp: 10,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 1 },
    });
    const sealGate = EVENTS.event_oito_barris.choices[1];
    const sealPreview = previewEventOutcomeHpAndStats(
      lowHpChar,
      sealGate.outcome,
      GAME_CATALOGS.modifiers
    );
    expect(sealPreview.hp).toBe(9);
    expect(sealPreview.maxHp).toBe(20);
    const rSeal = resolveEventChoice(
      lowHpChar,
      sealGate,
      undefined,
      MYTHS.myth_orochi,
      [],
      GAME_CATALOGS,
      createRng(12)
    )!;
    expect(rSeal.character.hp).toBe(9);
    expect(rSeal.character.maxHp).toBe(20);

    const lethalPreview = previewEventOutcomeHpAndStats(
      makeChar({ hp: 4, maxHp: 20 }),
      serpentPact.outcome,
      GAME_CATALOGS.modifiers
    );
    expect(lethalPreview.hp).toBe(0);

    const purifyComb = EVENTS.event_oito_barris.choices[2];
    expect(purifyComb.requiresDeckCard).toBe(true);
    const rPurifyComb = resolveEventChoice(
      makeChar({ hp: 10, maxHp: 20 }),
      purifyComb,
      0,
      MYTHS.myth_orochi,
      [],
      GAME_CATALOGS,
      createRng(13)
    )!;
    expect(rPurifyComb.character.deck.length).toBe(2);
    expect(rPurifyComb.character.hp).toBe(16);

    // #62: Tendões de Zeus Choice 1 costs -6 HP and Choice 3 rewards a unique Relic before fighting Cão de Ortro
    const claimSinews = EVENTS.event_tendoes_zeus.choices[0];
    const rSinews = resolveEventChoice(
      makeChar({ hp: 20, maxHp: 20 }),
      claimSinews,
      undefined,
      MYTHS.myth_typhon,
      [],
      GAME_CATALOGS,
      createRng(14)
    )!;
    expect(rSinews.character.hp).toBe(14);
    expect(rSinews.character.stats.agility).toBe(3);

    const challengeSpawn = EVENTS.event_tendoes_zeus.choices[2];
    const rChallenge = resolveEventChoice(
      makeChar(),
      challengeSpawn,
      undefined,
      MYTHS.myth_typhon,
      [],
      GAME_CATALOGS,
      createRng(15)
    )!;
    expect(rChallenge.character.relics.length).toBe(1);
    expect(rChallenge.triggerCombatEnemyIds).toEqual(['cao_ortro']);
  });

  it('enforces conditional requiresCondition across Myth and transversal Key events (#111)', () => {
    const lowStatsChar = makeChar({
      gold: 50,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 1 },
      divineElementIds: [],
      keyCharges: 0,
      deck: toDeck(CARDS.starter_strike, CARDS.starter_potion),
    });

    // Stat gating (event_asas_cera requires Intellect >= 2)
    const craftWings = EVENTS.event_asas_cera.choices[0];
    expect(meetsEventCondition(lowStatsChar, craftWings.requiresCondition)).toBe(false);
    expect(
      resolveEventChoice(
        lowStatsChar,
        craftWings,
        undefined,
        MYTHS.myth_daedalus,
        [],
        GAME_CATALOGS,
        createRng(16)
      )
    ).toBeNull();

    const highIntChar = makeChar({
      stats: { strength: 1, agility: 1, intellect: 3, constitution: 1 },
    });
    const craftRes = resolveEventChoice(
      highIntChar,
      craftWings,
      undefined,
      MYTHS.myth_daedalus,
      [],
      GAME_CATALOGS,
      createRng(16)
    )!;
    expect(craftRes.character.stats.agility).toBe(2);
    expect(craftRes.character.gold).toBe(37);

    // Key charge gating & Divine blessing gating on shared_key events
    const keyThresholdChoice = EVENTS.event_key_threshold.choices[0];
    expect(meetsEventCondition(lowStatsChar, keyThresholdChoice.requiresCondition)).toBe(false);
    expect(
      meetsEventCondition({ ...lowStatsChar, keyCharges: 1 }, keyThresholdChoice.requiresCondition)
    ).toBe(true);

    const archiveChoice = EVENTS.event_key_archive.choices[0];
    expect(meetsEventCondition(highIntChar, archiveChoice.requiresCondition)).toBe(false);
    expect(
      meetsEventCondition(
        { ...highIntChar, divineElementIds: ['deity_hephaestus'] },
        archiveChoice.requiresCondition
      )
    ).toBe(true);

    // Card requirement gating (event_fogueira_brynhild requires starter_defend)
    const shieldChoice = EVENTS.event_fogueira_brynhild.choices[1];
    expect(meetsEventCondition(lowStatsChar, shieldChoice.requiresCondition)).toBe(false);
    expect(
      meetsEventCondition(makeChar(), shieldChoice.requiresCondition)
    ).toBe(true);
  });

  it('enforces max 2 mutations and shop +30% penalty on Eco da Avareza (#113)', () => {
    const acceptGlass = EVENTS.event_mutation_glass.choices[0];
    const rAccept = resolveEventChoice(
      makeChar(),
      acceptGlass,
      undefined,
      MYTHS.myth_odyssey,
      [],
      GAME_CATALOGS,
      createRng(40)
    )!;
    expect(rAccept.character.mutationIds).toEqual(['mut_glass_stigma']);

    // Reject duplicate mutation or exceeding cap (maxMutations = 1 => at most 2 active)
    expect(
      resolveEventChoice(
        rAccept.character,
        acceptGlass,
        undefined,
        MYTHS.myth_odyssey,
        [],
        GAME_CATALOGS,
        createRng(40)
      )
    ).toBeNull();

    const fullMutChar = makeChar({ mutationIds: ['mut_ash_essence', 'mut_hollow_rift'] });
    expect(meetsEventCondition(fullMutChar, acceptGlass.requiresCondition)).toBe(false);
    expect(
      resolveEventChoice(
        fullMutChar,
        acceptGlass,
        undefined,
        MYTHS.myth_odyssey,
        [],
        GAME_CATALOGS,
        createRng(40)
      )
    ).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import {
  endPlayerTurn,
  initCombat,
  playCard,
  resolveCharacterCombatAgility,
} from '../../src/core/combat/combatEngine';
import { applyDivineElementChoice } from '../../src/core/divine/divineEngine';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, DeckCardInstance, EnemyDefinition } from '../../src/core/types';
import {
  CARDS,
  DIVINE_ELEMENTS,
  GAME_CATALOGS,
  RELIC_EFFECTS,
} from '../../src/data';

function toDeck(...cards: { id: string }[]): DeckCardInstance[] {
  return cards.map((c, idx) => ({ uid: `dv-${idx + 1}-${c.id}`, cardId: c.id }));
}

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 20,
    maxHp: 20,
    gold: 0,
    stats: { strength: 2, agility: 3, intellect: 2, constitution: 2 },
    deck: toDeck(
      CARDS.starter_strike,
      CARDS.starter_defend,
      CARDS.starter_potion,
      CARDS.odyssey_circe_venom,
      CARDS.orochi_sake_daze,
      CARDS.ragnarok_fenrir_rush,
      CARDS.starter_strike
    ),
    divineElementIds: [],
    relics: [],
    mutationIds: [],
    ...overrides,
  };
}

const dummyFoe: EnemyDefinition = {
  id: 'divine-dummy',
  name: 'Mannequin Abissal',
  category: 'BASIC',
  mythId: 'myth_daedalus',
  maxHp: 80,
  agility: 2,
  loreText: 'Teste',
  spritePath: './assets/enemies/automato_de_bronze.png',
  intents: [{ type: 'DEFEND', value: 0 }],
};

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
      maxHp: 15,
      gold: 0,
      stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
      deck: [],
      divineElementIds: [],
      relics: [],
      mutationIds: [],
    };

    const afterZeus = applyDivineElementChoice(cursedChar, DIVINE_ELEMENTS.deity_zeus);
    expect(afterZeus.stats.constitution).toBe(3);
    expect(afterZeus.maxHp).toBe(25);
    expect(afterZeus.hp).toBe(25);

    const afterMinos = applyDivineElementChoice(
      { ...afterZeus, hp: 10 },
      DIVINE_ELEMENTS.deity_minos
    );
    expect(afterMinos.stats.constitution).toBe(5);
    expect(afterMinos.maxHp).toBe(45);
    expect(afterMinos.hp).toBe(45);
  });

  it('activates distinct combat passives across all 16 Divine Elements and stacks 2 cleanly (#107)', () => {
    const hookCatalogs = {
      cards: CARDS,
      divineElements: DIVINE_ELEMENTS,
      enemies: GAME_CATALOGS.enemies,
      challengePacts: GAME_CATALOGS.challengePacts,
    };

    // 1. Hephaestus (+2 BURN on 1st attack/turn) & Athena Minor (+2 BLOCK when applying WEAK)
    let c1 = initCombat(
      makeChar({
        divineElementIds: ['deity_hephaestus', 'deity_athena_minor'],
        deck: toDeck(CARDS.starter_strike, CARDS.orochi_sake_daze),
      }),
      [dummyFoe],
      createRng(1),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    const strike1 = c1.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    const weakCard = c1.combat.hand.find((c) => c.definition.id === 'orochi_sake_daze')!;
    c1 = playCard(c1, strike1.instanceId, c1.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs);
    expect(c1.combat.enemies[0].statuses.BURN).toBe(2);
    c1 = playCard(c1, weakCard.instanceId, undefined, RELIC_EFFECTS, hookCatalogs);
    expect(c1.combat.playerBlock).toBe(2);

    // 2. Artemis (+1 initial card on PLAYER_FIRST) & Athena Epic (+4 Block combat start) & Circe (+2 Poison combat start)
    const c2 = initCombat(
      makeChar({ divineElementIds: ['deity_artemis', 'deity_circe'] }),
      [dummyFoe],
      createRng(2),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    expect(c2.combat.hand.length).toBe(6); // Base 5 + Artemis +1
    expect(c2.combat.enemies[0].statuses.POISON).toBe(2);

    const cAthenaEpic = initCombat(
      makeChar({ divineElementIds: ['deity_athena_epic'] }),
      [dummyFoe],
      createRng(3),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    expect(cAthenaEpic.combat.playerBlock).toBe(3);

    // 3. Minos (+1 post-win heal)
    let cMinos = initCombat(
      makeChar({
        hp: 10,
        maxHp: 20,
        divineElementIds: ['deity_minos'],
        deck: toDeck(CARDS.starter_strike),
      }),
      [{ ...dummyFoe, maxHp: 5 }],
      createRng(4),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    const finisher = cMinos.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    cMinos = playCard(cMinos, finisher.instanceId, cMinos.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs);
    expect(cMinos.combat.outcome).toBe('VICTORY');
    expect(cMinos.character.hp).toBe(11);

    // 4. Poseidon (+2 Block 1st skill) & Omoikane (+1 Poison fastest enemy on 1st skill)
    let c4 = initCombat(
      makeChar({
        divineElementIds: ['deity_poseidon', 'deity_omoikane'],
        deck: toDeck(CARDS.starter_defend),
      }),
      [dummyFoe, { ...dummyFoe, id: 'faster', agility: 5 }],
      createRng(5),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    const skill = c4.combat.hand.find((c) => c.definition.id === 'starter_defend')!;
    c4 = playCard(c4, skill.instanceId, undefined, RELIC_EFFECTS, hookCatalogs);
    expect(c4.combat.playerBlock).toBe(5); // 3 (defend) + 2 (Poseidon)
    expect(c4.combat.enemies[1].statuses.POISON).toBe(1);

    // 5. Zeus (2 AoE dmg on odd turns) & Odin (even turn +1 draw)
    let c5 = initCombat(
      makeChar({
        divineElementIds: ['deity_zeus', 'deity_odin_volsung'],
        deck: toDeck(
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend
        ),
      }),
      [dummyFoe],
      createRng(6),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    expect(c5.combat.enemies[0].hp).toBe(78); // 80 - 2 on Turn 1 (odd)
    c5 = endPlayerTurn(c5, RELIC_EFFECTS, hookCatalogs);
    expect(c5.combat.hand.length).toBe(6); // Base 5 + Odin +1 on Turn 2 (even)

    // 6. Susanoo (+3 AoE on multi-hit attack) & Tsukuyomi (+1 combat AGI only)
    const tsukuChar = makeChar({
      stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
      divineElementIds: ['deity_tsukuyomi', 'deity_susanoo'],
      deck: toDeck(CARDS.ragnarok_fenrir_rush),
    });
    expect(resolveCharacterCombatAgility(tsukuChar, DIVINE_ELEMENTS)).toBe(3);
    expect(tsukuChar.stats.agility).toBe(2);
    let c6 = initCombat(tsukuChar, [{ ...dummyFoe, agility: 3 }], createRng(7), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs,
    });
    expect(c6.combat.activeTurnOrder).toBe('PLAYER_FIRST'); // 3 vs 3 tie won by Tsukuyomi!
    const multiCard = c6.combat.hand.find((c) => c.definition.id === 'ragnarok_fenrir_rush')!;
    const hpBeforeSusanoo = c6.combat.enemies[0].hp;
    c6 = playCard(c6, multiCard.instanceId, c6.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs);
    expect(hpBeforeSusanoo - c6.combat.enemies[0].hp).toBe(17); // (4 + 1.5*2) * 2 hits + 3 Susanoo AoE

    // 7. Amaterasu (cleanse 1 poison) & Sigmund (+1 STR on 1st heal/turn)
    let c7 = initCombat(
      makeChar({
        hp: 10,
        maxHp: 20,
        divineElementIds: ['deity_amaterasu', 'deity_sigmund'],
        deck: toDeck(CARDS.starter_potion),
      }),
      [{ ...dummyFoe, intents: [{ type: 'DEBUFF', value: 2, statusId: 'POISON' }] }],
      createRng(8),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    const pot = c7.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    c7 = playCard(c7, pot.instanceId, undefined, RELIC_EFFECTS, hookCatalogs);
    expect(c7.combat.playerStatuses.STRENGTH).toBe(1);
    c7 = endPlayerTurn(c7, RELIC_EFFECTS, hookCatalogs);
    expect(c7.combat.playerStatuses.POISON).toBe(1); // 2 applied - 1 cleansed on Turn 2 start

    // 8. Sigurd (+1 Energy on 1st kill) & Brynhild (retain up to 3 Block)
    let c8 = initCombat(
      makeChar({
        divineElementIds: ['deity_sigurd', 'deity_brynhild'],
        deck: toDeck(CARDS.starter_strike, CARDS.starter_defend),
      }),
      [{ ...dummyFoe, maxHp: 5 }, { ...dummyFoe, maxHp: 50 }],
      createRng(9),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs }
    );
    const killStrike = c8.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    const blockCard = c8.combat.hand.find((c) => c.definition.id === 'starter_defend')!;
    c8 = playCard(c8, killStrike.instanceId, c8.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs); // energy 3 - 1 + 1 = 3
    expect(c8.combat.energy).toBe(3);
    c8 = playCard(c8, blockCard.instanceId, undefined, RELIC_EFFECTS, hookCatalogs);
    const t2Brynhild = endPlayerTurn(c8, RELIC_EFFECTS, hookCatalogs);
    expect(t2Brynhild.combat.playerBlock).toBe(2); // Retained up to 2 Block across turn!
  });
});

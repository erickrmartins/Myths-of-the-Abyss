import { describe, expect, it } from 'vitest';
import {
  drawCards,
  endPlayerTurn,
  initCombat,
  MAX_HAND_SIZE,
  playCard,
} from '../../src/core/combat/combatEngine';
import {
  computeTotalEnemyThreat,
  previewCardDamageOnEnemy,
  resolveCardAttackDamage,
  resolveCardBaseValue,
} from '../../src/core/combat/resolveCardValue';
import { createEmptyStatuses } from '../../src/core/combat/statusEffects';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, EnemyDefinition } from '../../src/core/types';
import {
  CARDS,
  ENEMIES,
  RELIC_EFFECTS,
  RELIC_VISUALS,
} from '../../src/data';

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 20,
    maxHp: 20,
    gold: 0,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: [
      CARDS.starter_strike,
      CARDS.starter_strike,
      CARDS.starter_defend,
      CARDS.starter_potion,
      CARDS.starter_arcane_bolt,
    ],
    divineElementIds: [],
    relics: [],
    mutationIds: [],
    ...overrides,
  };
}

function makeDummy(overrides?: Partial<EnemyDefinition>): EnemyDefinition {
  return {
    id: 'dummy',
    name: 'Manequim',
    mythId: 'myth_daedalus',
    category: 'BASIC',
    maxHp: 50,
    agility: 1,
    spritePath: './assets/enemies/tributo_perdido.svg',
    loreText: 'Teste',
    intents: [{ type: 'ATTACK', value: 4 }],
    ...overrides,
  };
}

describe('combatEngine & card scaling', () => {
  it('scales values with Math.ceil(base + stat * ratio) including Poção de Vida', () => {
    const stats = { strength: 3, agility: 2, intellect: 4, constitution: 3 };
    // Poção de Vida = 5 + constitution (3) = 8
    expect(resolveCardBaseValue(CARDS.starter_potion.effects[0], stats)).toBe(8);
    // Lâmina de Bronze = Math.ceil(4 + 3 * 1.5) = Math.ceil(8.5) = 9
    expect(
      resolveCardBaseValue(CARDS.daedalus_bronze_slash.effects[0], stats)
    ).toBe(9);

    const statuses = { ...createEmptyStatuses(), STRENGTH: 2, WEAK: 1 };
    expect(
      resolveCardAttackDamage(
        CARDS.daedalus_bronze_slash.effects[0],
        stats,
        statuses
      )
    ).toBe(10);
  });

  it('orders Turn 1 by Agilidade: faster enemy attacks BEFORE player plays cards', () => {
    const slowPlayer = makeChar({
      hp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
    });
    const fastEnemy = makeDummy({ agility: 4, intents: [{ type: 'ATTACK', value: 6 }] });

    const ctx = initCombat(
      slowPlayer,
      [fastEnemy],
      createRng(10),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false }
    );

    expect(ctx.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(ctx.character.hp).toBe(14); // Took 6 damage at Turn 1 start!
    expect(ctx.combat.openingAmbush?.totalHpLost).toBe(6);
    expect(ctx.combat.hand.length).toBe(5);
  });

  it('grants 4/4 energy on Turn 1 for start-energy relics (e.g., Ramo de Ítaca) even when ENEMY_FIRST and reverts to 3/3 on Turn 2', () => {
    const relic = {
      id: 'r-start-energy',
      effectId: 'relic_effect_start_energy',
      visualId: 'visual_olive_twig',
      name: RELIC_VISUALS.visual_olive_twig.name,
      description: RELIC_EFFECTS.relic_effect_start_energy.description,
      loreText: RELIC_VISUALS.visual_olive_twig.loreText,
      iconPath: RELIC_VISUALS.visual_olive_twig.iconPath,
      hookType: RELIC_EFFECTS.relic_effect_start_energy.hookType,
    };

    const playerFirst = makeChar({ relics: [relic] });
    const slowEnemy = makeDummy({ agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });
    let ctx = initCombat(playerFirst, [slowEnemy], createRng(1), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctx.combat.energy).toBe(4);
    expect(ctx.combat.maxEnergy).toBe(4);

    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.energy).toBe(3);
    expect(ctx.combat.maxEnergy).toBe(3);

    const fastEnemy = makeDummy({ agility: 5, intents: [{ type: 'ATTACK', value: 2 }] });
    const ambushCtx = initCombat(playerFirst, [fastEnemy], createRng(2), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ambushCtx.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(ambushCtx.combat.energy).toBe(4);
    expect(ambushCtx.combat.maxEnergy).toBe(4);
  });

  it('exhausts starter_potion after one combat use without removing it from permanent deck and verifies extended relic hooks', () => {
    const makeRelic = (effectId: keyof typeof RELIC_EFFECTS) => ({
      id: `test-${effectId}`,
      effectId,
      visualId: 'visual_daedalus_gear',
      name: RELIC_EFFECTS[effectId].name,
      description: RELIC_EFFECTS[effectId].description,
      loreText: 'Teste',
      iconPath: './assets/relics/daedalus_gear.svg',
      hookType: RELIC_EFFECTS[effectId].hookType,
    });

    const char = makeChar({
      hp: 8,
      maxHp: 20, // <= 50% triggers LOW_HP_ENERGY
      deck: [
        CARDS.starter_potion,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
      ],
      relics: [
        makeRelic('relic_effect_start_draw'), // +2 cards -> 7 card opening hand
        makeRelic('relic_effect_skill_block'), // +2 Block per skill
        makeRelic('relic_effect_retain_block'), // retain up to 5 Block after enemy turn
        makeRelic('relic_effect_low_hp_energy'), // +1 Energy while <= 50% HP
        makeRelic('relic_effect_attack_thorns'), // +2 AoE damage per Attack -> kills 2-HP enemy
        makeRelic('relic_effect_kill_heal'), // +3 HP on kill (including relic kill)
      ],
    });

    const tinyEnemy = makeDummy({ id: 'tiny', maxHp: 2, agility: 1, intents: [{ type: 'ATTACK', value: 1 }] });
    const survivorEnemy = makeDummy({ id: 'big', maxHp: 30, agility: 1, intents: [{ type: 'ATTACK', value: 2 }] });

    let ctx = initCombat(char, [tinyEnemy, survivorEnemy], createRng(11), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });

    expect(ctx.combat.hand.length).toBe(7);
    expect(ctx.combat.energy).toBe(4); // LOW_HP_ENERGY (+1 when 8 <= 10)

    const potion = ctx.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    const defend = ctx.combat.hand.find((c) => c.definition.id === 'starter_defend')!;
    const strike = ctx.combat.hand.find((c) => c.definition.id === 'starter_strike')!;

    ctx = playCard(ctx, potion.instanceId, undefined, RELIC_EFFECTS);
    expect(ctx.combat.exhaustPile.map((c) => c.definition.id)).toContain('starter_potion');
    expect(ctx.combat.discardPile.map((c) => c.definition.id)).not.toContain('starter_potion');
    expect(ctx.character.deck.length).toBe(7); // permanent deck untouched
    expect(ctx.combat.playerBlock).toBe(2); // ON_SKILL_PLAYED (+2 Block)

    ctx = playCard(ctx, defend.instanceId, undefined, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBe(9); // +5 (3+Con2) + 2 (skill relic)

    const hpBeforeKill = ctx.character.hp;
    // Strike targets survivorEnemy, while ON_ATTACK_PLAYED (+2 AoE) finishes 2-HP tinyEnemy -> triggers kill heal (+3 HP)!
    ctx = playCard(ctx, strike.instanceId, ctx.combat.enemies[1].instanceId, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(0);
    expect(ctx.character.hp).toBe(hpBeforeKill + 3);

    // Enemy hits for 2 -> playerBlock stays 7 -> RETAIN_BLOCK keeps 5 Block into Turn 2!
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBe(5);
  });

  it('treats POISON as permanent per-turn HP loss and BURN as one-time expiring HP loss', () => {
    const player = makeChar({
      deck: [
        CARDS.daedalus_serpent_bite, // 3+Agi dmg + 2 Poison
        CARDS.daedalus_oil_flask, // 5+1.5*Int Burn AoE
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend,
      ],
    });
    const enemy = makeDummy({ maxHp: 40, agility: 1, intents: [{ type: 'DEFEND', value: 5 }] });

    let ctx = initCombat(player, [enemy], createRng(7), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });

    const serpent = ctx.combat.hand.find((c) => c.definition.id === 'daedalus_serpent_bite')!;
    const oil = ctx.combat.hand.find((c) => c.definition.id === 'daedalus_oil_flask')!;

    ctx = playCard(ctx, serpent.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);
    ctx = playCard(ctx, oil.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);

    // Enemy has 40 - 5 (3+Agi 2) = 35 HP; Poison 2, Burn 8 (5+1.5*Int 2)
    expect(ctx.combat.enemies[0].hp).toBe(35);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(2);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(8);

    // End turn 1 -> enemy ticks Poison (2) + Burn (8) = 10 HP => 25 HP, Burn resets to 0, Poison stays 2
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(25);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(2);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(0);

    // End turn 2 -> enemy ticks Poison (2) again => 23 HP
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(23);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(2);
  });

  it('caps hand size at 10 cards sending overflow draws to discardPile and resets block each turn', () => {
    const bigDeck = Array.from({ length: 14 }, () => CARDS.starter_defend);
    const char = makeChar({ deck: bigDeck });
    const enemy = makeDummy({ agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });

    let ctx = initCombat(char, [enemy], createRng(15), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctx.combat.hand.length).toBe(5);

    const card = ctx.combat.hand[0];
    ctx = playCard(ctx, card.instanceId, undefined, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBeGreaterThan(0);

    // Force drawing 8 more cards while 4 in hand => caps at 10, sends excess to discard
    const drawn = drawCards(ctx.combat, 8, ctx.rng);
    expect(drawn.combat.hand.length).toBe(MAX_HAND_SIZE);
    expect(drawn.combat.discardPile.length).toBeGreaterThan(1);

    // Ending turn resets player block at start of next player turn
    ctx = endPlayerTurn({ ...ctx, combat: drawn.combat, rng: drawn.rng }, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBe(0);
  });

  it('activates POWER cards once without discarding or exhausting them and verifies Fafnir attacks by Turn 2 (#63)', () => {
    const player = makeChar({
      stats: { strength: 2, agility: 3, intellect: 2, constitution: 2 },
      deck: [
        CARDS.volsung_dragon_blood, // type: POWER (draw 2 + 2 STR)
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
      ],
    });
    let ctx = initCombat(player, [ENEMIES.fafnir], createRng(33), RELIC_EFFECTS, {
      isBossCombat: true,
      isEliteCombat: false,
    });

    const powerCard = ctx.combat.hand.find((c) => c.definition.id === 'volsung_dragon_blood')!;
    expect(powerCard).toBeDefined();
    ctx = playCard(ctx, powerCard.instanceId, undefined, RELIC_EFFECTS);

    expect(ctx.combat.playerStatuses.STRENGTH).toBe(2);
    expect(ctx.combat.activePowers?.map((c) => c.definition.id)).toEqual(['volsung_dragon_blood']);
    expect(ctx.combat.discardPile.map((c) => c.definition.id)).not.toContain('volsung_dragon_blood');
    expect(ctx.combat.exhaustPile.map((c) => c.definition.id)).not.toContain('volsung_dragon_blood');

    // Fafnir Turn 1 BUFF, then Turn 2 ATTACK intent
    expect(ENEMIES.fafnir.intents[0].type).toBe('BUFF');
    expect(ENEMIES.fafnir.intents[1].type).toBe('ATTACK');
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].currentIntentIndex).toBe(1);
  });

  it('previews post-block multi-hit / AoE card damage and total enemy threat accurately (#21)', () => {
    const stats = { strength: 2, agility: 2, intellect: 2, constitution: 2 };
    const statuses = { ...createEmptyStatuses(), STRENGTH: 1 };
    // starter_strike = 3 + floor/ceil(2 * 1) => 5 base + 1 STR = 6 damage
    const selectedBlockPreview = previewCardDamageOnEnemy(
      CARDS.starter_strike,
      { hp: 15, block: 4 },
      true,
      stats,
      statuses
    );
    expect(selectedBlockPreview).toEqual({
      totalHpDamage: 2,
      totalBlocked: 4,
      totalRawDamage: 6,
    });

    // Unselected enemy takes 0 from single-target card, but full AoE damage
    const unselectedSingle = previewCardDamageOnEnemy(
      CARDS.starter_strike,
      { hp: 15, block: 0 },
      false,
      stats,
      statuses
    );
    expect(unselectedSingle.totalRawDamage).toBe(0);

    const aoeStrike = previewCardDamageOnEnemy(
      CARDS.daedalus_automaton_spark, // ALL_ENEMIES: 3 + INT(2) + STR(1) = 6
      { hp: 15, block: 2 },
      false,
      stats,
      statuses
    );
    expect(aoeStrike).toEqual({
      totalHpDamage: 4,
      totalBlocked: 2,
      totalRawDamage: 6,
    });

    // Multi-hit vs partial block (typhon_orthrus_bite: 5 + ceil(2 * 1.5)=8 + STR 1 = 9 x 2 = 18; 10 block -> 8 HP)
    const multiHit = previewCardDamageOnEnemy(
      CARDS.typhon_orthrus_bite,
      { hp: 30, block: 10 },
      true,
      stats,
      statuses
    );
    expect(multiHit).toEqual({
      totalHpDamage: 8,
      totalBlocked: 10,
      totalRawDamage: 18,
    });

    // Threat sums only living attackers including multi-hit intents and enemy STRENGTH/WEAK
    const threat = computeTotalEnemyThreat(
      [
        {
          hp: 20,
          intents: [{ type: 'ATTACK', value: 4, hits: 2 }],
          currentIntentIndex: 0,
          statuses: { ...createEmptyStatuses(), STRENGTH: 1 }, // 5 x 2 = 10
        },
        {
          hp: 0, // dead enemy ignored
          intents: [{ type: 'ATTACK', value: 12 }],
          currentIntentIndex: 0,
          statuses: createEmptyStatuses(),
        },
        {
          hp: 15,
          intents: [{ type: 'DEFEND', value: 6 }],
          currentIntentIndex: 0,
          statuses: createEmptyStatuses(),
        },
        {
          hp: 18,
          intents: [{ type: 'ATTACK', value: 7 }],
          currentIntentIndex: 0,
          statuses: { ...createEmptyStatuses(), WEAK: 2 }, // 5
        },
      ],
      9
    );
    expect(threat).toEqual({ totalThreat: 15, netHpLoss: 6 });
  });
});

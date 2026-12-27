import { describe, expect, it } from 'vitest';
import {
  drawCards,
  endPlayerTurn,
  initCombat,
  MAX_HAND_SIZE,
  playCard,
} from '../../src/core/combat/combatEngine';
import {
  resolveCardAttackDamage,
  resolveCardBaseValue,
} from '../../src/core/combat/resolveCardValue';
import { createEmptyStatuses } from '../../src/core/combat/statusEffects';
import { createRng } from '../../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type { CharacterState, EnemyDefinition } from '../../src/core/types';
import {
  CARDS,
  ENEMIES,
  GAME_CATALOGS,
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
    expect(ctx.character.hp).toBe(16); // Took 6 - Con(2) = 4 damage at Turn-0 ambush (#5/#72)
    expect(ctx.combat.openingAmbush?.totalHpLost).toBe(4);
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

  it('prevents playCard from redrawing itself on empty drawPile (#51)', () => {
    const player = makeChar({
      deck: [
        CARDS.daedalus_thread_pull, // Fio Guia: 0 cost, DRAW 1
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_potion,
      ],
    });
    const enemy = makeDummy({ agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });
    let ctx = initCombat(player, [enemy], createRng(51), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });

    // Empty drawPile into discardPile except leave hand with Fio Guia
    const threadCard =
      ctx.combat.hand.find((c) => c.definition.id === 'daedalus_thread_pull') ??
      ctx.combat.drawPile.find((c) => c.definition.id === 'daedalus_thread_pull')!;
    ctx = {
      ...ctx,
      combat: {
        ...ctx.combat,
        hand: [threadCard],
        drawPile: [],
        discardPile: [
          {
            instanceId: 'older-strike',
            definition: CARDS.starter_strike,
          },
        ],
      },
    };

    ctx = playCard(ctx, threadCard.instanceId, undefined, RELIC_EFFECTS);
    expect(ctx.combat.hand.map((c) => c.instanceId)).toEqual(['older-strike']);
    expect(ctx.combat.discardPile.map((c) => c.instanceId)).toEqual([threadCard.instanceId]);
  });

  it('preserves 1-stack WEAK across turn boundaries and applies ON_DAMAGE_TAKEN Espinhos da Sombra cleanly (#15, #14)', () => {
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

    const player = makeChar({
      hp: 30,
      maxHp: 30,
      stats: { strength: 1, agility: 5, intellect: 1, constitution: 3 },
      relics: [makeRelic('relic_effect_retaliate_status')],
    });
    const attacker1 = makeDummy({ id: 'e1', agility: 1, intents: [{ type: 'ATTACK', value: 4 }] });
    const attacker2 = makeDummy({ id: 'e2', agility: 1, intents: [{ type: 'ATTACK', value: 4 }] });

    let ctx = initCombat(player, [attacker1, attacker2], createRng(14), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    // Pre-apply 1 WEAK onto attacker1; it must reduce Turn 1 attack from 4 to 3 and persist (#15)
    ctx = {
      ...ctx,
      combat: {
        ...ctx.combat,
        enemies: ctx.combat.enemies.map((e, idx) =>
          idx === 0 ? { ...e, statuses: { ...e.statuses, WEAK: 1 } } : e
        ),
      },
    };

    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    // attacker1 dealt 3 (4 - 1 WEAK); its hit triggered Espinhos (+1 WEAK onto all enemies), so attacker2 also dealt 3 => 24 HP left
    expect(ctx.character.hp).toBe(24);
    // Both enemies keep WEAK/BURN from ON_DAMAGE_TAKEN (attacker1 wasn't overwritten; attacker2 burned for 2 before its own attack and got fresh BURN from its hit!)
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(3);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(4);
    expect(ctx.combat.enemies[1].hp).toBe(48);
    expect(ctx.combat.enemies[1].statuses.WEAK).toBe(2);
    expect(ctx.combat.enemies[1].statuses.BURN).toBe(2);
  });

  it('resolves ON_TURN_END after enemy phase in ENEMY_FIRST and runs unacted slow allies on initiative flip (#1)', () => {
    const bastion = {
      id: 'rel-bastion',
      effectId: 'relic_effect_retain_block',
      visualId: 'visual_daedalus_gear',
      name: RELIC_EFFECTS.relic_effect_retain_block.name,
      description: 'Retem até 5',
      loreText: 'Teste',
      iconPath: './assets/relics/daedalus_gear.svg',
      hookType: RELIC_EFFECTS.relic_effect_retain_block.hookType,
    };

    // Part A: ENEMY_FIRST Turn 1 -> ENEMY_FIRST Turn 2 breaks Block BEFORE Bastião Etéreo retains
    const slowPlayer = makeChar({
      hp: 30,
      maxHp: 30,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 3 },
      relics: [bastion],
    });
    const fastHeavy = makeDummy({
      id: 'fast_heavy',
      agility: 4,
      intents: [{ type: 'DEFEND', value: 0 }, { type: 'ATTACK', value: 6 }],
    });

    let ctxA = initCombat(slowPlayer, [fastHeavy], createRng(1), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxA.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    ctxA = {
      ...ctxA,
      combat: { ...ctxA.combat, playerBlock: 5 },
    };
    ctxA = endPlayerTurn(ctxA, RELIC_EFFECTS);
    // Turn 2 enemy attacked for 6 against 5 block => 0 block left => Bastião retains 0 (not 5!)
    expect(ctxA.character.hp).toBe(29);
    expect(ctxA.combat.playerBlock).toBe(0);

    // Part B: 2 enemies (Fast AGI 3 attacks for 2, Slow AGI 1 attacks for 5); killing Fast flips ENEMY_FIRST -> PLAYER_FIRST
    const fastWeak = makeDummy({
      id: 'fast',
      maxHp: 3,
      agility: 3,
      intents: [{ type: 'ATTACK', value: 2 }],
    });
    const slowBrute = makeDummy({
      id: 'slow',
      maxHp: 30,
      agility: 1,
      intents: [{ type: 'ATTACK', value: 5 }, { type: 'DEFEND', value: 4 }],
    });
    const charB = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 3, agility: 1, intellect: 1, constitution: 2 },
      deck: [CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike],
    });

    let ctxB = initCombat(charB, [fastWeak, slowBrute], createRng(2), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxB.character.hp).toBe(20); // Turn-0 ambush (2 dmg) fully blocked by Con(2) reflex guard
    expect(ctxB.combat.ambushActedEnemyIds).toEqual([ctxB.combat.enemies[0].instanceId]);

    const strike = ctxB.combat.hand[0];
    ctxB = playCard(ctxB, strike.instanceId, ctxB.combat.enemies[0].instanceId, RELIC_EFFECTS);
    expect(ctxB.combat.enemies[0].hp).toBe(0);

    ctxB = endPlayerTurn(ctxB, RELIC_EFFECTS);
    // Slow brute (unacted in Turn 0) executed its Turn-1 attack (-5 HP -> 15 HP) cleanly and Turn 2 is now PLAYER_FIRST
    expect(ctxB.character.hp).toBe(15);
    expect(ctxB.combat.activeTurnOrder).toBe('PLAYER_FIRST');
    expect(ctxB.combat.enemies[1].currentIntentIndex).toBe(1);
  });

  it('does not declare false VICTORY when fast enemy dies during ON_COMBAT_START or Turn-0 ambush with slow ally alive (#51/#1)', () => {
    const makeRelic = (effectId: keyof typeof RELIC_EFFECTS) => ({
      id: `rel-${effectId}`,
      effectId,
      visualId: 'visual_daedalus_gear',
      name: RELIC_EFFECTS[effectId].name,
      description: RELIC_EFFECTS[effectId].description,
      loreText: 'Teste',
      iconPath: './assets/relics/daedalus_gear.svg',
      hookType: RELIC_EFFECTS[effectId].hookType,
    });

    // Case 1: Lâmina Oculta kills fast enemy at ON_COMBAT_START leaving slow enemy alive => ONGOING & PLAYER_FIRST
    const bladePlayer = makeChar({
      hp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      relics: [makeRelic('relic_effect_ambush_damage')],
    });
    const fragileFast = makeDummy({ id: 'ff', maxHp: 4, agility: 4, intents: [{ type: 'ATTACK', value: 8 }] });
    const tankSlow = makeDummy({ id: 'ts', maxHp: 30, agility: 1, intents: [{ type: 'ATTACK', value: 5 }] });

    const ctx1 = initCombat(bladePlayer, [fragileFast, tankSlow], createRng(10), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctx1.combat.outcome).toBe('ONGOING');
    expect(ctx1.combat.activeTurnOrder).toBe('PLAYER_FIRST');
    expect(ctx1.combat.enemies[0].hp).toBe(0);
    expect(ctx1.combat.enemies[1].hp).toBe(22);
    expect(ctx1.character.hp).toBe(20); // No phantom ambush by dead enemy!

    // Case 2: Cinza Viva burns fast ambusher to 0 HP on Turn 0 while slow ally survives => ONGOING (not VICTORY!), then slow ally catches up at endPlayerTurn
    const burnPlayer = makeChar({
      hp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      relics: [makeRelic('relic_effect_start_burn')],
    });
    let ctx2 = initCombat(burnPlayer, [fragileFast, tankSlow], createRng(11), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctx2.combat.outcome).toBe('ONGOING');
    expect(ctx2.combat.enemies[0].hp).toBe(0);
    expect(ctx2.combat.enemies[1].hp).toBe(30); // Did not take Turn-0 burn or attack yet!
    ctx2 = endPlayerTurn(ctx2, RELIC_EFFECTS);
    expect(ctx2.combat.enemies[1].hp).toBe(22); // Cinza Viva (8 Burn #61) ticked at end of Turn 1 and slow ally attacked once
    expect(ctx2.character.hp).toBe(15);
    expect(ctx2.combat.activeTurnOrder).toBe('PLAYER_FIRST');
  });

  it('ignores stale END_PLAYER_TURN expectedTurn dispatches to prevent double-tap turn skips (#41)', () => {
    const start = createInitialRunState(GAME_CATALOGS, 'shadow', 77);
    const started = runReducer(
      start,
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    const firstNode = started.currentMapNodes.find((n) => n.unlocked)!;
    const combatState = runReducer(
      started,
      { type: 'SELECT_MAP_NODE', nodeId: firstNode.id },
      GAME_CATALOGS
    );
    expect(combatState.phase).toBe('COMBAT');
    const turn1 = combatState.activeCombat!.turn;

    const afterTurn1 = runReducer(
      combatState,
      { type: 'END_PLAYER_TURN', expectedTurn: turn1 },
      GAME_CATALOGS
    );
    if (afterTurn1.phase === 'COMBAT' && afterTurn1.activeCombat?.outcome === 'ONGOING') {
      expect(afterTurn1.activeCombat.turn).toBe(turn1 + 1);
      // Stale duplicate click carrying expectedTurn: turn1 is cleanly ignored
      const staleClick = runReducer(
        afterTurn1,
        { type: 'END_PLAYER_TURN', expectedTurn: turn1 },
        GAME_CATALOGS
      );
      expect(staleClick).toBe(afterTurn1);
    }
  });

  it('grants Turn-0 Constitution reflex block and avoids instant Burn/Poison cascade tick on ENEMY_FIRST (#5/#72)', () => {
    const burner = makeDummy({
      id: 'ambush_burner',
      maxHp: 30,
      agility: 4,
      intents: [
        { type: 'DEBUFF', value: 5, statusId: 'BURN' },
        { type: 'ATTACK', value: 10 },
      ],
    });
    const striker = makeDummy({
      id: 'ambush_striker',
      maxHp: 30,
      agility: 4,
      intents: [{ type: 'ATTACK', value: 8 }],
    });

    // Case 1: Turn-0 BURN ambush leaves BURN 5 visible cleanly on Turn 1 without instant -5 HP cascade
    const char1 = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
    });
    let ctxBurn = initCombat(char1, [burner], createRng(5), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxBurn.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(ctxBurn.character.hp).toBe(20);
    expect(ctxBurn.combat.playerStatuses.BURN).toBe(5);
    expect(ctxBurn.combat.playerBlock).toBe(0); // Unspent Turn-0 reflex guard expires before Turn 1

    // When Turn 1 ends -> BURN 5 ticks once cleanly at Turn 2 start
    ctxBurn = endPlayerTurn(ctxBurn, RELIC_EFFECTS);
    // enemy attacks for 10 (-2 wait: no ambush guard in Turn 2!) + Burn 5 -> 20 - 10 - 5 = 5 HP, Burn decayed to 0
    expect(ctxBurn.combat.playerStatuses.BURN).toBe(0);
    expect(ctxBurn.character.hp).toBe(5);

    // Case 2: Turn-0 ATTACK 8 is mitigated by Constitution (2) reflex guard -> only 6 HP lost
    const ctxHit = initCombat(char1, [striker], createRng(6), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxHit.character.hp).toBe(14);
    expect(ctxHit.combat.playerBlock).toBe(0);

    // Case 3: Pele Petrificada (+10 ON_COMBAT_START) + Con(2) reflex guard on Turn-0 ambush caps leftover at <= 10 (#5/#72)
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

    const peleChar = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      relics: [makeRelic('relic_effect_start_block')],
    });
    const ctxPeleHit = initCombat(peleChar, [striker], createRng(7), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxPeleHit.character.hp).toBe(20);
    // 10 (Pele) + 2 (Con reflex) - 8 (hit) = 4 remaining Block (not 2, Pele absorbed 6 after reflex)
    expect(ctxPeleHit.combat.playerBlock).toBe(4);

    const ctxPeleNonAttack = initCombat(peleChar, [burner], createRng(8), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    // Non-attacking ambush caps leftover Block at Pele's 10 (never leaks +2 reflex guard to Turn 1)
    expect(ctxPeleNonAttack.combat.playerBlock).toBe(10);

    // Case 4: Turn >= 2 ENEMY_FIRST adds POISON/BURN without double-ticking the newly added stacks (#72)
    const multiStatusFoe = makeDummy({
      id: 'multi_status_foe',
      maxHp: 40,
      agility: 4,
      intents: [
        { type: 'DEBUFF', value: 2, statusId: 'POISON' },
        { type: 'DEBUFF', value: 3, statusId: 'POISON' },
        { type: 'DEBUFF', value: 4, statusId: 'BURN' },
      ],
    });
    let ctxMulti = initCombat(char1, [multiStatusFoe], createRng(9), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });
    expect(ctxMulti.character.hp).toBe(20); // Turn-0 Poison 2 visible, not ticked yet
    expect(ctxMulti.combat.playerStatuses.POISON).toBe(2);

    // End Turn 1 -> Turn 2 starts ENEMY_FIRST: pre-existing Poison 2 ticks (-2 -> 18 HP), enemy adds +3 Poison (visible 5)
    ctxMulti = endPlayerTurn(ctxMulti, RELIC_EFFECTS);
    expect(ctxMulti.character.hp).toBe(18);
    expect(ctxMulti.combat.playerStatuses.POISON).toBe(5);

    // End Turn 2 -> Turn 3 starts ENEMY_FIRST: Poison 5 ticks (-5 -> 13 HP), enemy adds BURN 4 (visible 4, not ticked yet)
    ctxMulti = endPlayerTurn(ctxMulti, RELIC_EFFECTS);
    expect(ctxMulti.character.hp).toBe(13);
    expect(ctxMulti.combat.playerStatuses.BURN).toBe(4);
  });
});

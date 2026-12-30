import { describe, expect, it } from 'vitest';
import {
  drawCards,
  endPlayerTurn,
  initCombat,
  MAX_HAND_SIZE,
  playCard,
  resolveCharacterCombatAgility,
  useAncestralKey,
} from '../../src/core/combat/combatEngine';
import {
  computeTotalEnemyThreat,
  previewCardDamageOnEnemy,
  resolveCardAttackDamage,
  resolveCardBaseValue,
} from '../../src/core/combat/resolveCardValue';
import { createEmptyStatuses } from '../../src/core/combat/statusEffects';
import { resolveDeckCard } from '../../src/core/deck/deckService';
import { createRng } from '../../src/core/rng/seededRng';
import type { CharacterState, DeckCardInstance, EnemyDefinition } from '../../src/core/types';
import {
  CARDS,
  ENEMIES,
  GAME_CATALOGS,
  RELIC_EFFECTS,
  RELIC_VISUALS,
} from '../../src/data';

function toDeck(...cards: { id: string }[]): DeckCardInstance[] {
  return cards.map((c, idx) => ({ uid: `cb-${idx + 1}-${c.id}`, cardId: c.id }));
}

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 20,
    maxHp: 20,
    gold: 0,
    stats: { strength: 2, agility: 2, intellect: 2, constitution: 2 },
    deck: toDeck(
      CARDS.starter_strike,
      CARDS.starter_strike,
      CARDS.starter_defend,
      CARDS.starter_potion,
      CARDS.starter_arcane_bolt
    ),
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
    spritePath: './assets/enemies/tributo_perdido.png',
    loreText: 'Teste',
    intents: [{ type: 'ATTACK', value: 4 }],
    ...overrides,
  };
}

describe('combatEngine & card scaling', () => {
  it('scales values with Math.ceil(base + stat * ratio) including Poção de Vida', () => {
    const stats = { strength: 3, agility: 2, intellect: 4, constitution: 3 };
    // Poção de Vida = Math.ceil(3 + constitution (3) * 0.5) = 5
    expect(resolveCardBaseValue(CARDS.starter_potion.effects[0], stats)).toBe(5);
    // Lâmina de Bronze = Math.ceil(6 + 3 * 1.5) = Math.ceil(10.5) = 11
    expect(
      resolveCardBaseValue(CARDS.daedalus_bronze_slash.effects[0], stats)
    ).toBe(11);

    const statuses = { ...createEmptyStatuses(), STRENGTH: 2, WEAK: 1 };
    // (11 + 2 STR = 13) with proportional WEAK 1 (-10% => floor(13 * 0.9) = 11)
    expect(
      resolveCardAttackDamage(
        CARDS.daedalus_bronze_slash.effects[0],
        stats,
        statuses
      )
    ).toBe(11);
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
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );

    expect(ctx.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(ctx.character.hp).toBe(16); // Took 6 - Con(2) = 4 damage at Turn-0 ambush (#5)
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
      hookCatalogs: { cards: CARDS },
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
      hookCatalogs: { cards: CARDS },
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
      deck: toDeck(
        CARDS.starter_potion,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend
      ),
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
      hookCatalogs: { cards: CARDS },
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
    expect(ctx.combat.playerBlock).toBe(7); // +3 (2+Con2*0.5) + 2 (skill relic) + 2 (potion skill relic)

    const hpBeforeKill = ctx.character.hp;
    // Strike targets survivorEnemy, while ON_ATTACK_PLAYED (+2 AoE) finishes 2-HP tinyEnemy -> triggers kill heal (+3 HP)!
    ctx = playCard(ctx, strike.instanceId, ctx.combat.enemies[1].instanceId, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(0);
    expect(ctx.character.hp).toBe(hpBeforeKill + 3);

    // Enemy hits for 2 -> playerBlock becomes 5 -> RETAIN_BLOCK keeps 5 Block into Turn 2!
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBe(5);
  });

  it('treats POISON as permanent per-turn HP loss and BURN as one-time expiring HP loss', () => {
    const player = makeChar({
      deck: toDeck(
        CARDS.daedalus_serpent_bite, // 3+Agi dmg + 2 Poison
        CARDS.daedalus_oil_flask, // 5+1.5*Int Burn AoE
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend
      ),
    });
    const enemy = makeDummy({ maxHp: 40, agility: 1, intents: [{ type: 'DEFEND', value: 5 }] });

    let ctx = initCombat(player, [enemy], createRng(7), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });

    const serpent = ctx.combat.hand.find((c) => c.definition.id === 'daedalus_serpent_bite')!;
    const oil = ctx.combat.hand.find((c) => c.definition.id === 'daedalus_oil_flask')!;

    ctx = playCard(ctx, serpent.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);
    ctx = playCard(ctx, oil.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);

    // Enemy has 40 - 7 (5+Agi 2) = 33 HP; Poison 3, Burn 6 (4+1*Int 2)
    expect(ctx.combat.enemies[0].hp).toBe(33);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(3);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(6);

    // End turn 1 -> enemy ticks Poison (3) + Burn (6) = 9 HP => 24 HP, Burn resets to 0, Poison stays 3
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(24);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(3);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(0);

    // End turn 2 -> enemy ticks Poison (3) again => 21 HP
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.enemies[0].hp).toBe(21);
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(3);
  });

  it('caps hand size at 10 cards sending overflow draws to discardPile and resets block each turn', () => {
    const bigDeck = toDeck(...Array.from({ length: 14 }, () => CARDS.starter_defend));
    const char = makeChar({ deck: bigDeck });
    const enemy = makeDummy({ agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });

    let ctx = initCombat(char, [enemy], createRng(15), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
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
      deck: toDeck(
        CARDS.volsung_dragon_blood, // type: POWER (draw 2 + 2 STR)
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike
      ),
    });
    let ctx = initCombat(player, [ENEMIES.fafnir], createRng(33), RELIC_EFFECTS, {
      isBossCombat: true,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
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

  it('triggers ON_TURN_END after enemy phase in ENEMY_FIRST and does not skip slower ally on initiative flip (#1)', () => {
    const bastion = {
      id: 'rel-bastion',
      effectId: 'relic_effect_retain_block',
      visualId: 'visual_daedalus_gear',
      name: RELIC_EFFECTS.relic_effect_retain_block.name,
      description: RELIC_EFFECTS.relic_effect_retain_block.description,
      loreText: 'Teste',
      iconPath: './assets/relics/daedalus_gear.svg',
      hookType: RELIC_EFFECTS.relic_effect_retain_block.hookType,
    };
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
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxA.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    ctxA = {
      ...ctxA,
      combat: { ...ctxA.combat, playerBlock: 5 },
    };
    ctxA = endPlayerTurn(ctxA, RELIC_EFFECTS);
    expect(ctxA.character.hp).toBe(29);
    expect(ctxA.combat.playerBlock).toBe(0);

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
      deck: toDeck(CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike, CARDS.starter_strike),
    });

    let ctxB = initCombat(charB, [fastWeak, slowBrute], createRng(2), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxB.character.hp).toBe(20); // Turn-0 ambush (2 dmg) absorbed by Con(2) reflex guard
    expect(ctxB.combat.ambushActedEnemyIds).toEqual([ctxB.combat.enemies[0].instanceId]);

    const strike = ctxB.combat.hand[0];
    ctxB = playCard(ctxB, strike.instanceId, ctxB.combat.enemies[0].instanceId, RELIC_EFFECTS);
    expect(ctxB.combat.enemies[0].hp).toBe(0);

    ctxB = endPlayerTurn(ctxB, RELIC_EFFECTS);
    expect(ctxB.character.hp).toBe(15);
    expect(ctxB.combat.activeTurnOrder).toBe('PLAYER_FIRST');
    expect(ctxB.combat.enemies[1].currentIntentIndex).toBe(1);
  });

  it('recomputes turn order after ON_COMBAT_START kills fast enemy while slower enemy survives (#1)', () => {
    const bladePlayer = makeChar({
      hp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      relics: [
        {
          id: 'rel-blade',
          effectId: 'relic_effect_ambush_damage',
          visualId: 'visual_daedalus_gear',
          name: RELIC_EFFECTS.relic_effect_ambush_damage.name,
          description: RELIC_EFFECTS.relic_effect_ambush_damage.description,
          loreText: 'Teste',
          iconPath: './assets/relics/daedalus_gear.svg',
          hookType: RELIC_EFFECTS.relic_effect_ambush_damage.hookType,
        },
      ],
    });
    const fragileFast = makeDummy({ id: 'ff', maxHp: 4, agility: 4, intents: [{ type: 'ATTACK', value: 8 }] });
    const tankSlow = makeDummy({ id: 'ts', maxHp: 30, agility: 1, intents: [{ type: 'ATTACK', value: 5 }] });

    const ctx1 = initCombat(bladePlayer, [fragileFast, tankSlow], createRng(10), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctx1.combat.outcome).toBe('ONGOING');
    expect(ctx1.combat.activeTurnOrder).toBe('PLAYER_FIRST');
    expect(ctx1.combat.enemies[0].hp).toBe(0);
    expect(ctx1.combat.enemies[1].hp).toBe(22);
    expect(ctx1.character.hp).toBe(20);
  });

  it('prevents playCard from redrawing itself on empty drawPile (#51)', () => {
    const player = makeChar({
      deck: toDeck(
        CARDS.daedalus_thread_pull,
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_potion
      ),
    });
    const enemy = makeDummy({ agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });
    let ctx = initCombat(player, [enemy], createRng(51), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });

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

  it('grants Turn-0 Constitution reflex block without leaking leftover guard into Turn 1 (#5)', () => {
    const striker = makeDummy({
      id: 'ambush_striker',
      maxHp: 30,
      agility: 4,
      intents: [{ type: 'ATTACK', value: 8 }],
    });
    const passive = makeDummy({
      id: 'ambush_passive',
      maxHp: 30,
      agility: 4,
      intents: [{ type: 'DEFEND', value: 4 }],
    });
    const char1 = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
    });

    const ctxHit = initCombat(char1, [striker], createRng(6), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxHit.character.hp).toBe(14); // 8 - 2 reflex = 6 HP lost
    expect(ctxHit.combat.playerBlock).toBe(0);

    const ctxNoHit = initCombat(char1, [passive], createRng(7), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxNoHit.combat.playerBlock).toBe(0); // Unconsumed reflex does not leak into Turn 1

    const peleChar = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      relics: [
        {
          id: 'test-start-block',
          effectId: 'relic_effect_start_block',
          visualId: 'visual_daedalus_gear',
          name: RELIC_EFFECTS.relic_effect_start_block.name,
          description: RELIC_EFFECTS.relic_effect_start_block.description,
          loreText: 'Teste',
          iconPath: './assets/relics/daedalus_gear.svg',
          hookType: RELIC_EFFECTS.relic_effect_start_block.hookType,
        },
      ],
    });
    const ctxPelePassive = initCombat(peleChar, [passive], createRng(8), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxPelePassive.combat.playerBlock).toBe(10); // Clamped to Pele Petrificada value (10 after #61)
  });

  it('preserves 1-stack WEAK across turn boundaries without start-of-turn decay (#15)', () => {
    const player = makeChar({
      hp: 30,
      maxHp: 30,
      stats: { strength: 1, agility: 5, intellect: 1, constitution: 3 },
    });
    const enemy = makeDummy({ id: 'weak-target', agility: 1, intents: [{ type: 'ATTACK', value: 4 }] });

    let ctx = initCombat(player, [enemy], createRng(15), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    ctx = {
      ...ctx,
      combat: {
        ...ctx.combat,
        enemies: ctx.combat.enemies.map((e) => ({
          ...e,
          statuses: { ...e.statuses, WEAK: 1 },
        })),
      },
    };

    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.character.hp).toBe(27); // 4 - 1 WEAK = 3 damage (1-stack WEAK not nullified!)
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(1);
  });

  it('syncs ON_DAMAGE_TAKEN (Espinhos da Sombra) mutations across 2 attackers in runEnemyPhase (#14)', () => {
    const player = makeChar({
      hp: 30,
      maxHp: 30,
      stats: { strength: 1, agility: 5, intellect: 1, constitution: 3 },
      relics: [
        {
          id: 'test-retaliate',
          effectId: 'relic_effect_retaliate_status',
          visualId: 'visual_daedalus_gear',
          name: RELIC_EFFECTS.relic_effect_retaliate_status.name,
          description: RELIC_EFFECTS.relic_effect_retaliate_status.description,
          loreText: 'Teste',
          iconPath: './assets/relics/daedalus_gear.svg',
          hookType: RELIC_EFFECTS.relic_effect_retaliate_status.hookType,
        },
      ],
    });
    const attacker1 = makeDummy({ id: 'e1', agility: 1, intents: [{ type: 'ATTACK', value: 4 }] });
    const attacker2 = makeDummy({ id: 'e2', agility: 1, intents: [{ type: 'ATTACK', value: 4 }] });

    let ctx = initCombat(player, [attacker1, attacker2], createRng(14), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);

    // attacker1 deals 4 (retaliate puts +1 WEAK, +2 BURN onto ALL); attacker2 burns 2 -> 48 HP and deals 3 (4 - 1 WEAK), triggering 2nd retaliate!
    expect(ctx.character.hp).toBe(23);
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(2);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(4);
    expect(ctx.combat.enemies[1].hp).toBe(48);
    expect(ctx.combat.enemies[1].statuses.WEAK).toBe(2);
    expect(ctx.combat.enemies[1].statuses.BURN).toBe(2);
  });

  it('prevents instant Burn/Poison cascade tick on ENEMY_FIRST pre-turn actions (#72)', () => {
    const burner = makeDummy({
      id: 'ambush_burner',
      maxHp: 30,
      agility: 4,
      intents: [
        { type: 'DEBUFF', value: 5, statusId: 'BURN' },
        { type: 'ATTACK', value: 10 },
      ],
    });
    const char1 = makeChar({
      hp: 20,
      maxHp: 20,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
    });

    // Turn-0 BURN ambush leaves BURN 5 visible on Turn 1 without instant -5 HP cascade
    let ctxBurn = initCombat(char1, [burner], createRng(5), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxBurn.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(ctxBurn.character.hp).toBe(20);
    expect(ctxBurn.combat.playerStatuses.BURN).toBe(5);
    expect(ctxBurn.combat.playerBlock).toBe(0);

    // When Turn 1 ends -> BURN 5 ticks once cleanly at Turn 2 start
    ctxBurn = endPlayerTurn(ctxBurn, RELIC_EFFECTS);
    expect(ctxBurn.combat.playerStatuses.BURN).toBe(0);
    expect(ctxBurn.character.hp).toBe(5); // 20 - 10 attack - 5 burn

    // Turn >= 2 ENEMY_FIRST adds POISON/BURN without double-ticking the newly added stacks (#72)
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
    // Use maxHp 30 (Poison cap 6) so cascade 2+3=5 is preserved independently of player cap (#72/#71)
    const charMulti = makeChar({ hp: 20, maxHp: 30 });
    let ctxMulti = initCombat(charMulti, [multiStatusFoe], createRng(9), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctxMulti.character.hp).toBe(20);
    expect(ctxMulti.combat.playerStatuses.POISON).toBe(2);

    ctxMulti = endPlayerTurn(ctxMulti, RELIC_EFFECTS);
    expect(ctxMulti.character.hp).toBe(18);
    expect(ctxMulti.combat.playerStatuses.POISON).toBe(5);

    ctxMulti = endPlayerTurn(ctxMulti, RELIC_EFFECTS);
    expect(ctxMulti.character.hp).toBe(13);
    expect(ctxMulti.combat.playerStatuses.BURN).toBe(4);
  });

  it('previews post-block multi-hit / AoE card damage and total enemy threat accurately (#21)', () => {
    const stats = { strength: 2, agility: 2, intellect: 2, constitution: 2 };
    const statuses = { ...createEmptyStatuses(), STRENGTH: 1 };
    const selectedBlockPreview = previewCardDamageOnEnemy(
      CARDS.starter_strike,
      { hp: 15, block: 4 },
      true,
      stats,
      statuses
    );
    expect(selectedBlockPreview).toEqual({
      totalHpDamage: 4,
      totalBlocked: 4,
      totalRawDamage: 8,
    });

    const unselectedSingle = previewCardDamageOnEnemy(
      CARDS.starter_strike,
      { hp: 15, block: 0 },
      false,
      stats,
      statuses
    );
    expect(unselectedSingle.totalRawDamage).toBe(0);

    const aoeStrike = previewCardDamageOnEnemy(
      CARDS.daedalus_automaton_spark,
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

    const threat = computeTotalEnemyThreat(
      [
        {
          hp: 20,
          intents: [{ type: 'ATTACK', value: 4, hits: 2 }],
          currentIntentIndex: 0,
          statuses: { ...createEmptyStatuses(), STRENGTH: 1 },
        },
        {
          hp: 0,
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
          statuses: { ...createEmptyStatuses(), WEAK: 2 },
        },
      ],
      9
    );
    // Attacker1 deals 5x2=10; Weak-2 enemy (7 * 0.8 = 5.6 -> 5) => totalThreat=15, net=6
    expect(threat).toEqual({ totalThreat: 15, netHpLoss: 6 });
  });

  it('applies proportional WEAK (-10%/stack, max -40%, min 1) without zeroing low multi-hits and caps player POISON (#71)', () => {
    const lowStats = { strength: 0, agility: 1, intellect: 1, constitution: 1 };
    const multiHitEffect = {
      type: 'DAMAGE' as const,
      baseValue: 2,
      target: 'ENEMY' as const,
      hits: 3,
    };
    expect(
      resolveCardAttackDamage(multiHitEffect, lowStats, {
        ...createEmptyStatuses(),
        WEAK: 1,
      })
    ).toBe(1);
    expect(
      resolveCardAttackDamage(multiHitEffect, lowStats, {
        ...createEmptyStatuses(),
        WEAK: 4,
      })
    ).toBe(1); // Capped at -40% with minimum 1 damage per positive hit

    const heavyEffect = {
      type: 'DAMAGE' as const,
      baseValue: 20,
      target: 'ENEMY' as const,
    };
    expect(
      resolveCardAttackDamage(heavyEffect, lowStats, {
        ...createEmptyStatuses(),
        WEAK: 1,
      })
    ).toBe(18); // -10%
    expect(
      resolveCardAttackDamage(heavyEffect, lowStats, {
        ...createEmptyStatuses(),
        WEAK: 2,
      })
    ).toBe(16); // -20% (WEAK 2 no longer drops 4+ dmg on mid hits)
    expect(
      resolveCardAttackDamage(heavyEffect, lowStats, {
        ...createEmptyStatuses(),
        WEAK: 5,
      })
    ).toBe(12); // Capped at -40%

    // Player POISON caps at max(3, floor(maxHp * 0.2)), preventing runaway stacks in long Act 1-2 fights
    const smallChar = makeChar({
      hp: 10,
      maxHp: 10,
      stats: { strength: 1, agility: 5, intellect: 1, constitution: 1 },
    });
    const poisoner = makeDummy({
      id: 'poison-cap-tester',
      maxHp: 40,
      agility: 1,
      intents: [{ type: 'DEBUFF', value: 3, statusId: 'POISON' }],
    });
    let ctx = initCombat(smallChar, [poisoner], createRng(71), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.playerStatuses.POISON).toBe(3); // 3 <= cap(3)
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.playerStatuses.POISON).toBe(3); // Re-application capped at 3 instead of stacking to 6
  });

  it('executes Ancestral Key SEAL and RIFT at 0 Energy and consumes 1/1 charge per Myth (#104)', () => {
    const startChar = makeChar({
      hp: 20,
      maxHp: 20,
      keyCharges: 1,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 2 },
      deck: toDeck(
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike
      ),
    });
    const fastEnemy = makeDummy({
      id: 'fast-key-foe',
      maxHp: 40,
      agility: 4,
      intents: [{ type: 'DEFEND', value: 4 }],
    });

    // RIFT works even with 0 Energy remaining, grants +2 STR, and overrides Turn 2 to PLAYER_FIRST
    let ctxRift = initCombat(startChar, [fastEnemy], createRng(104), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    ctxRift = {
      ...ctxRift,
      combat: { ...ctxRift.combat, energy: 0 },
    };
    ctxRift = useAncestralKey(ctxRift, 'RIFT', RELIC_EFFECTS, { cards: CARDS });
    expect(ctxRift.character.keyCharges).toBe(0);
    expect(ctxRift.combat.playerStatuses.STRENGTH).toBe(2);
    expect(ctxRift.combat.forceNextTurnPlayerFirst).toBe(true);

    // 2nd activation blocked while keyCharges === 0
    const blockedSecond = useAncestralKey(ctxRift, 'SEAL', RELIC_EFFECTS, { cards: CARDS });
    expect(blockedSecond).toBe(ctxRift);

    // Turn 2 becomes PLAYER_FIRST despite enemy AGI 4 > Shadow AGI 1, then Turn 3 reverts
    const turn2 = endPlayerTurn(ctxRift, RELIC_EFFECTS, { cards: CARDS });
    expect(turn2.combat.turn).toBe(2);
    expect(turn2.combat.activeTurnOrder).toBe('PLAYER_FIRST');
    expect(turn2.combat.forceNextTurnPlayerFirst).toBe(false);
    const turn3 = endPlayerTurn(turn2, RELIC_EFFECTS, { cards: CARDS });
    expect(turn3.combat.turn).toBe(3);
    expect(turn3.combat.activeTurnOrder).toBe('ENEMY_FIRST');

    // SEAL cleanses up to 2 debuffs, grants +6 Block, and draws 2 cards
    let ctxSeal = initCombat(startChar, [fastEnemy], createRng(204), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    const handBefore = ctxSeal.combat.hand.length;
    ctxSeal = {
      ...ctxSeal,
      combat: {
        ...ctxSeal.combat,
        playerStatuses: { POISON: 1, BURN: 2, WEAK: 1, STRENGTH: 0 },
      },
    };
    ctxSeal = useAncestralKey(ctxSeal, 'SEAL', RELIC_EFFECTS, { cards: CARDS });
    expect(ctxSeal.character.keyCharges).toBe(0);
    expect(ctxSeal.combat.playerBlock).toBe(6);
    expect(ctxSeal.combat.hand.length).toBe(handBefore + 2);
    // Cleanse priority order WEAK -> POISON -> BURN (total 2 cleansed: 1 WEAK + 1 POISON)
    expect(ctxSeal.combat.playerStatuses.WEAK).toBe(0);
    expect(ctxSeal.combat.playerStatuses.POISON).toBe(0);
    expect(ctxSeal.combat.playerStatuses.BURN).toBe(2);
    expect(resolveCharacterCombatAgility(startChar)).toBe(1);
  });

  it('activates continuous POWER hooks across all 6 myth powers (#106)', () => {
    const baseStats = { strength: 1, agility: 3, intellect: 2, constitution: 2 };
    const sturdyDummy = makeDummy({
      id: 'power-dummy',
      maxHp: 80,
      agility: 1,
      intents: [{ type: 'DEFEND', value: 0 }],
    });

    // 1. daedalus_echoing_focus: ON_TURN_END requires playerBlock >= 5 -> damages weakest enemy by 3 + INT (5)
    let c1 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.daedalus_echoing_focus,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_strike,
          CARDS.starter_strike
        ),
      }),
      [
        makeDummy({ id: 'e-strong', maxHp: 50, agility: 1, intents: [{ type: 'DEFEND', value: 0 }] }),
        makeDummy({ id: 'e-weak', maxHp: 20, agility: 1, intents: [{ type: 'DEFEND', value: 0 }] }),
      ],
      createRng(11),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    const focusCard = c1.combat.hand.find((c) => c.definition.id === 'daedalus_echoing_focus')!;
    const defCard = c1.combat.hand.find((c) => c.definition.id === 'starter_defend')!;
    c1 = playCard(c1, focusCard.instanceId, undefined, RELIC_EFFECTS, { cards: CARDS }); // +5 block (3 + INT 2)
    c1 = playCard(c1, defCard.instanceId, undefined, RELIC_EFFECTS, { cards: CARDS });
    const afterFocusTurn = endPlayerTurn(c1, RELIC_EFFECTS, { cards: CARDS });
    expect(afterFocusTurn.combat.enemies[1].hp).toBe(15); // 20 - (3 + 2)
    expect(afterFocusTurn.combat.enemies[0].hp).toBe(50);

    // 2. orochi_oni_stance: ON_STATUS_APPLIED(POISON) applies +1 extra POISON to ALL enemies
    let c2 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.orochi_oni_stance,
          CARDS.odyssey_circe_venom,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_strike
        ),
      }),
      [sturdyDummy],
      createRng(12),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    c2 = playCard(
      c2,
      c2.combat.hand.find((c) => c.definition.id === 'orochi_oni_stance')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    c2 = playCard(
      c2,
      c2.combat.hand.find((c) => c.definition.id === 'odyssey_circe_venom')!.instanceId,
      c2.combat.enemies[0].instanceId,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    expect(c2.combat.enemies[0].statuses.POISON).toBe(10); // 6 + 1.5*INT(2) = 9, plus Oni Stance +1 = 10

    // 3. odyssey_nectar_draft: ON_SKILL_PLAYED (oncePerTurn) grants +3 Block
    let c3 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.odyssey_nectar_draft,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_strike,
          CARDS.starter_strike
        ),
      }),
      [sturdyDummy],
      createRng(13),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    c3 = playCard(
      c3,
      c3.combat.hand.find((c) => c.definition.id === 'odyssey_nectar_draft')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    c3 = playCard(
      c3,
      c3.combat.hand.find((c) => c.definition.id === 'starter_defend')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    expect(c3.combat.playerBlock).toBe(6); // 3 (defend base 2 + 1) + 3 (Nectar Power)

    // 4. volsung_dragon_blood: Turn Start on EVEN turns grants +1 STRENGTH
    let c4 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.volsung_dragon_blood,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_defend,
          CARDS.starter_defend
        ),
      }),
      [sturdyDummy],
      createRng(14),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    c4 = playCard(
      c4,
      c4.combat.hand.find((c) => c.definition.id === 'volsung_dragon_blood')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    const turn2Volsung = endPlayerTurn(c4, RELIC_EFFECTS, { cards: CARDS });
    expect(turn2Volsung.combat.playerStatuses.STRENGTH).toBe(3); // +2 initial + 1 Even Turn

    // 5. ragnarok_helheim_shroud: ON_TURN_END deals 4 dmg to WEAKened enemies
    let c5 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.ragnarok_helheim_shroud,
          CARDS.starter_strike,
          CARDS.starter_strike,
          CARDS.starter_defend,
          CARDS.starter_defend
        ),
      }),
      [sturdyDummy],
      createRng(15),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    c5 = playCard(
      c5,
      c5.combat.hand.find((c) => c.definition.id === 'ragnarok_helheim_shroud')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    const turn2Helheim = endPlayerTurn(c5, RELIC_EFFECTS, { cards: CARDS });
    expect(turn2Helheim.combat.enemies[0].hp).toBe(76); // 80 - 4

    // 6. typhon_echidna_coil: ON_STATUS_APPLIED(BURN/POISON) grants +2 Block
    let c6 = initCombat(
      makeChar({
        stats: baseStats,
        deck: toDeck(
          CARDS.typhon_echidna_coil,
          CARDS.daedalus_oil_flask,
          CARDS.starter_strike,
          CARDS.starter_defend,
          CARDS.starter_defend
        ),
      }),
      [sturdyDummy],
      createRng(16),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: CARDS } }
    );
    c6 = playCard(
      c6,
      c6.combat.hand.find((c) => c.definition.id === 'typhon_echidna_coil')!.instanceId,
      undefined,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    c6 = playCard(
      c6,
      c6.combat.hand.find((c) => c.definition.id === 'daedalus_oil_flask')!.instanceId,
      c6.combat.enemies[0].instanceId,
      RELIC_EFFECTS,
      { cards: CARDS }
    );
    expect(c6.combat.playerBlock).toBe(2);
  });

  it('enforces all 6 Boss signature traits deterministically (#110)', () => {
    const hookCatalogs = {
      cards: CARDS,
      tempCards: GAME_CATALOGS.tempCards,
      enemies: ENEMIES,
    };

    // 1. Minotauro: +3 STR per 25% HP lost (<=75%, <=50%, <=25%)
    const bigHitCard = {
      ...CARDS.starter_strike,
      id: 'test_minotaur_hit',
      effects: [{ type: 'DAMAGE' as const, baseValue: 35, target: 'ENEMY' as const }],
    };
    let cMin = initCombat(
      makeChar({
        hp: 30,
        maxHp: 30,
        stats: { strength: 0, agility: 5, intellect: 1, constitution: 3 },
        deck: toDeck(bigHitCard, bigHitCard, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.minotauro],
      createRng(1101),
      RELIC_EFFECTS,
      {
        isBossCombat: true,
        isEliteCombat: false,
        hookCatalogs: { ...hookCatalogs, cards: { ...CARDS, test_minotaur_hit: bigHitCard } },
      }
    );
    const minCard1 = cMin.combat.hand.find((c) => c.definition.id === 'test_minotaur_hit')!;
    cMin = playCard(cMin, minCard1.instanceId, cMin.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs);
    // 65 - 35 = 30 HP (crossed 75% (48) and 50% (32) thresholds -> +6 STR!)
    expect(cMin.combat.enemies[0].statuses.STRENGTH).toBe(6);

    // 2. Yamata no Orochi: stays 66 HP and returns POISON whenever attacked
    let cOro = initCombat(
      makeChar({
        hp: 30,
        maxHp: 30,
        stats: { strength: 1, agility: 5, intellect: 1, constitution: 3 },
        deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.yamata_no_orochi],
      createRng(1102),
      RELIC_EFFECTS,
      { isBossCombat: true, isEliteCombat: false, hookCatalogs }
    );
    expect(cOro.combat.enemies[0].maxHp).toBe(66);
    const oroAtk = cOro.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    cOro = playCard(cOro, oroAtk.instanceId, cOro.combat.enemies[0].instanceId, RELIC_EFFECTS, hookCatalogs);
    expect(cOro.combat.playerStatuses.POISON).toBe(1);

    // 3. Cila: +5 permanent Block every round + +5 additional if 0 direct HP dmg that round
    let cCila = initCombat(
      makeChar({
        hp: 60,
        maxHp: 60,
        stats: { strength: 1, agility: 5, intellect: 1, constitution: 6 },
        deck: toDeck(CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.cila],
      createRng(1103),
      RELIC_EFFECTS,
      { isBossCombat: true, isEliteCombat: false, hookCatalogs }
    );
    expect(cCila.combat.enemies[0].block).toBe(5);
    cCila = endPlayerTurn(cCila, RELIC_EFFECTS, hookCatalogs);
    // 0 direct dmg in Turn 1 -> +5 base + 5 penalty = 15 Block in Turn 2!
    expect(cCila.combat.enemies[0].block).toBe(15);

    // 4. Fafnir: Round 1 shield equals held gold, kept across rounds until broken, zero DEFEND intents
    expect(
      ENEMIES.fafnir.intents.every((i) => i.type !== 'DEFEND' && !i.blockValue)
    ).toBe(true);
    let cFaf = initCombat(
      makeChar({
        hp: 60,
        maxHp: 60,
        gold: 45,
        stats: { strength: 2, agility: 5, intellect: 1, constitution: 6 },
        deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.fafnir],
      createRng(1104),
      RELIC_EFFECTS,
      { isBossCombat: true, isEliteCombat: false, hookCatalogs }
    );
    expect(cFaf.combat.enemies[0].block).toBe(45);
    cFaf = playCard(
      cFaf,
      cFaf.combat.hand.find((c) => c.definition.id === 'starter_strike')!.instanceId,
      cFaf.combat.enemies[0].instanceId,
      RELIC_EFFECTS,
      hookCatalogs
    );
    const remainingGoldShield = cFaf.combat.enemies[0].block;
    expect(remainingGoldShield).toBeLessThan(45);
    cFaf = endPlayerTurn(cFaf, RELIC_EFFECTS, hookCatalogs);
    expect(cFaf.combat.enemies[0].block).toBe(remainingGoldShield);

    // 5. Loki: inserts 2 temp Ilusão (cost 1, exhaust) cards/turn into combat piles without mutating deck
    const lokiHero = makeChar({
      hp: 60,
      maxHp: 60,
      stats: { strength: 2, agility: 5, intellect: 2, constitution: 6 },
      deck: toDeck(
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend
      ),
    });
    let cLoki = initCombat(
      lokiHero,
      [ENEMIES.loki],
      createRng(1105),
      RELIC_EFFECTS,
      { isBossCombat: true, isEliteCombat: false, hookCatalogs }
    );
    const t1TempCount = [...cLoki.combat.drawPile, ...cLoki.combat.hand, ...cLoki.combat.discardPile]
      .filter((c) => c.definition.id === 'temp_loki_illusion').length;
    expect(t1TempCount).toBe(2);
    cLoki = endPlayerTurn(cLoki, RELIC_EFFECTS, hookCatalogs);
    const t2TempCount = [...cLoki.combat.drawPile, ...cLoki.combat.hand, ...cLoki.combat.discardPile]
      .filter((c) => c.definition.id === 'temp_loki_illusion').length;
    expect(t2TempCount).toBe(4);
    expect(cLoki.character.deck.some((c) => c.cardId === 'temp_loki_illusion')).toBe(false);

    // 6. Tífon: odd turns apply WEAK, even turns apply BURN on A Sombra
    let cTif = initCombat(
      makeChar({
        hp: 60,
        maxHp: 60,
        stats: { strength: 2, agility: 5, intellect: 2, constitution: 6 },
        deck: toDeck(CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.tifon],
      createRng(1106),
      RELIC_EFFECTS,
      { isBossCombat: true, isEliteCombat: false, hookCatalogs }
    );
    expect(cTif.combat.playerStatuses.WEAK).toBe(1);
    cTif = endPlayerTurn(cTif, RELIC_EFFECTS, hookCatalogs);
    expect(cTif.combat.playerStatuses.BURN).toBeGreaterThanOrEqual(3);
  });

  it('enforces all 6 Dual Abyssal Mutations without Turn-0 involuntary death (#113)', () => {
    const mutCatalogs = {
      cards: CARDS,
      tempCards: GAME_CATALOGS.tempCards,
      enemies: ENEMIES,
      divineElements: GAME_CATALOGS.divineElements,
      mutations: GAME_CATALOGS.mutations,
    };

    // 1. Essência de Cinza: Turn-1 self Burn without Turn-0 kill + attacks inflict BURN 2 AoE
    let cAsh = initCombat(
      makeChar({
        hp: 2,
        maxHp: 20,
        stats: { strength: 2, agility: 5, intellect: 1, constitution: 2 },
        mutationIds: ['mut_ash_essence'],
        deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.tributo_perdido],
      createRng(1131),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: mutCatalogs }
    );
    expect(cAsh.combat.outcome).toBe('ONGOING');
    expect(cAsh.character.hp).toBe(2);
    expect(cAsh.combat.playerStatuses.BURN).toBe(2);
    const strike = cAsh.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    cAsh = playCard(cAsh, strike.instanceId, cAsh.combat.enemies[0].instanceId, RELIC_EFFECTS, mutCatalogs);
    expect(cAsh.combat.enemies[0].statuses.BURN).toBeGreaterThanOrEqual(2);

    // 2. Fenda Vazada: permanent 4/4 maxEnergy into Turn 2+ AND -25% combat heal (min 1 HP)
    let cRift = initCombat(
      makeChar({
        hp: 5,
        maxHp: 20,
        stats: { strength: 1, agility: 5, intellect: 1, constitution: 2 },
        mutationIds: ['mut_hollow_rift'],
        deck: toDeck(
          CARDS.starter_potion,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend,
          CARDS.starter_defend
        ),
      }),
      [ENEMIES.tributo_perdido],
      createRng(1132),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: mutCatalogs }
    );
    expect(cRift.combat.maxEnergy).toBe(4);
    const potion = cRift.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    cRift = playCard(cRift, potion.instanceId, undefined, RELIC_EFFECTS, mutCatalogs);
    // Potion base heal = ceil(3 + 2*0.5) = 4 -> Fenda Vazada 75% = floor(3) = 3 HP (5 + 3 = 8)
    expect(cRift.character.hp).toBe(8);
    cRift = endPlayerTurn(cRift, RELIC_EFFECTS, mutCatalogs);
    expect(cRift.combat.maxEnergy).toBe(4);
    expect(cRift.combat.energy).toBe(4);

    // 3. Peso da Chave: +2 Draw Turn 1 + +1 STR AND -1 combat agility clamped >= 0
    const weightedChar = makeChar({
      hp: 30,
      maxHp: 30,
      stats: { strength: 1, agility: 1, intellect: 1, constitution: 3 },
      mutationIds: ['mut_key_weight'],
      deck: toDeck(
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend,
        CARDS.starter_defend
      ),
    });
    expect(
      resolveCharacterCombatAgility(weightedChar, mutCatalogs.divineElements, mutCatalogs.mutations)
    ).toBe(0);
    const cWeight = initCombat(
      weightedChar,
      [ENEMIES.tributo_perdido],
      createRng(1133),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: mutCatalogs }
    );
    expect(cWeight.combat.activeTurnOrder).toBe('ENEMY_FIRST');
    expect(cWeight.combat.hand.length).toBe(7);
    expect(cWeight.combat.playerStatuses.STRENGTH).toBe(1);

    // 4-6. Option A Event Mutations: Estigma de Vidro, Veia Abissal, Eco da Avareza
    let cGlass = initCombat(
      makeChar({
        hp: 30,
        maxHp: 30,
        stats: { strength: 1, agility: 5, intellect: 1, constitution: 3 },
        mutationIds: ['mut_glass_stigma', 'mut_abyssal_vein'],
        deck: toDeck(CARDS.starter_strike, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend, CARDS.starter_defend),
      }),
      [ENEMIES.guarda_cretense],
      createRng(1134),
      RELIC_EFFECTS,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: mutCatalogs }
    );
    expect(cGlass.combat.playerStatuses.WEAK).toBe(1);
    const atkCard = cGlass.combat.hand.find((c) => c.definition.type === 'ATTACK')!;
    cGlass = playCard(cGlass, atkCard.instanceId, cGlass.combat.enemies[0].instanceId, RELIC_EFFECTS, mutCatalogs);
    expect(cGlass.combat.playerBlock).toBeGreaterThanOrEqual(3);
    const hpBeforeSkill = cGlass.combat.enemies[0].hp;
    const skillCard = cGlass.combat.hand.find((c) => c.definition.type === 'SKILL')!;
    cGlass = playCard(cGlass, skillCard.instanceId, cGlass.combat.enemies[0].instanceId, RELIC_EFFECTS, mutCatalogs);
    expect(cGlass.combat.enemies[0].hp).toBe(hpBeforeSkill - 3);
    cGlass = endPlayerTurn(cGlass, RELIC_EFFECTS, mutCatalogs);
    expect(cGlass.combat.playerStatuses.POISON).toBe(1);
  });

  it('spends all available energy on X-cost cards, scales HITS/MULTIPLY effects, and records Turn-1 openingPlayerStrike', () => {
    const enemy = makeDummy({ maxHp: 50, agility: 1, intents: [{ type: 'DEFEND', value: 0 }] });
    const player = makeChar({
      stats: { strength: 2, agility: 1, intellect: 1, constitution: 2 },
      relics: [
        {
          id: 'rel-lamina',
          effectId: 'relic_effect_ambush_damage',
          visualId: 'visual_daedalus_gear',
          name: RELIC_EFFECTS.relic_effect_ambush_damage.name,
          description: RELIC_EFFECTS.relic_effect_ambush_damage.description,
          loreText: 'Teste',
          iconPath: './assets/relics/daedalus_gear.svg',
          hookType: 'COMBAT_HOOK',
        },
      ],
      deck: toDeck(
        CARDS.daedalus_gear_surge,
        CARDS.odyssey_scylla_vortex,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_strike
      ),
    });

    let ctx = initCombat(player, [enemy], createRng(99), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });

    // Turn-1 relic Lâmina Oculta deals 8 opening damage and surfaces structured metadata for CombatScreen popups
    expect(ctx.combat.enemies[0].hp).toBe(42);
    expect(ctx.combat.openingPlayerStrike?.totalDamage).toBe(8);
    expect(ctx.combat.openingPlayerStrike?.enemyDamages[ctx.combat.enemies[0].instanceId]).toBe(8);

    // X-cost attack at 3 Energy: daedalus_gear_surge deals (4 + floor(2 * 1.5) = 7) = 7 dmg × 3 hits = 21 dmg (42 -> 21) & spends all 3 Energy
    const surgeCard = ctx.combat.hand.find((c) => c.definition.id === 'daedalus_gear_surge')!;
    const preview = previewCardDamageOnEnemy(
      surgeCard.definition,
      ctx.combat.enemies[0],
      true,
      ctx.character.stats,
      ctx.combat.playerStatuses,
      ctx.combat.energy
    );
    expect(preview.totalRawDamage).toBe(21);

    ctx = playCard(ctx, surgeCard.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS, {
      cards: CARDS,
    });
    expect(ctx.combat.energy).toBe(0);
    expect(ctx.combat.enemies[0].hp).toBe(21);

    // Playable at 0 Energy cleanly deals 0 effects without soft-locking
    const vortexCard = ctx.combat.hand.find((c) => c.definition.id === 'odyssey_scylla_vortex')!;
    ctx = playCard(ctx, vortexCard.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS, {
      cards: CARDS,
    });
    expect(ctx.combat.energy).toBe(0);
    expect(ctx.combat.playerBlock).toBe(0);

    // Next turn with 3 Energy, odyssey_scylla_vortex grants (5 + CON 2*0.5 = 6) * 3 = 18 Block + 3 Weak
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS, { cards: CARDS });
    const nextVortex =
      ctx.combat.hand.find((c) => c.definition.id === 'odyssey_scylla_vortex') ??
      { instanceId: 'v-forced', definition: CARDS.odyssey_scylla_vortex };
    if (!ctx.combat.hand.some((c) => c.definition.id === 'odyssey_scylla_vortex')) {
      ctx = { ...ctx, combat: { ...ctx.combat, hand: [nextVortex, ...ctx.combat.hand] } };
    }
    ctx = playCard(ctx, nextVortex.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS, {
      cards: CARDS,
    });
    expect(ctx.combat.energy).toBe(0);
    expect(ctx.combat.playerBlock).toBe(18);
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(3);

    // Upgraded X-cost card preserves costType: 'X'
    const upgradedSurge = resolveDeckCard(
      { uid: 'u-x', cardId: 'daedalus_gear_surge', upgraded: true },
      CARDS
    );
    expect(upgradedSurge?.costType).toBe('X');
  });
});

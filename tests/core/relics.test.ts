import { describe, expect, it } from 'vitest';
import {
  drawCards,
  endPlayerTurn,
  initCombat,
  playCard,
} from '../../src/core/combat/combatEngine';
import { applyRelicHooks, dispatchCombatHooks } from '../../src/core/combat/hooks';
import {
  hasRelicAffinityMatch,
  rollUniqueRelic,
} from '../../src/core/events/relicPool';
import { createRng } from '../../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type {
  CharacterState,
  DeckCardInstance,
  EnemyDefinition,
  RelicEffectDefinition,
  RelicInstance,
} from '../../src/core/types';
import {
  CARDS,
  GAME_CATALOGS,
  MYTHS,
  RELIC_EFFECTS,
  RELIC_VISUALS,
} from '../../src/data';

function makeRelic(effectId: keyof typeof RELIC_EFFECTS): RelicInstance {
  const def = RELIC_EFFECTS[effectId];
  return {
    id: `inst-${effectId}`,
    effectId: def.id,
    visualId: 'visual_daedalus_gear',
    name: def.name,
    description: def.description,
    loreText: 'Teste',
    iconPath: './assets/relics/daedalus_gear.svg',
    hookType: def.hookType,
    remainingUses: def.maxUses,
  };
}

function toDeck(...cards: { id: string }[]): DeckCardInstance[] {
  return cards.map((c, idx) => ({ uid: `rel-${idx + 1}-${c.id}`, cardId: c.id }));
}

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 25,
    maxHp: 30,
    gold: 0,
    stats: { strength: 2, agility: 3, intellect: 2, constitution: 3 },
    deck: toDeck(
      CARDS.starter_strike,
      CARDS.starter_defend,
      CARDS.starter_potion,
      CARDS.daedalus_thread_pull,
      CARDS.starter_strike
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
    maxHp: 40,
    agility: 1,
    spritePath: './assets/enemies/tributo_perdido.png',
    loreText: 'Teste',
    intents: [{ type: 'ATTACK', value: 4 }],
    ...overrides,
  };
}

describe('relics complete coverage & deck reshuffle', () => {
  it('triggers all ON_COMBAT_START, ON_TURN_START, ON_ATTACK_PLAYED, ON_ENEMY_KILLED, and ON_HEAL relics (and skips ON_HEAL when full HP)', () => {
    const char = makeChar({
      hp: 25,
      maxHp: 30,
      relics: [
        makeRelic('relic_effect_start_block'),
        makeRelic('relic_effect_start_strength'),
        makeRelic('relic_effect_start_poison'),
        makeRelic('relic_effect_start_burn'),
        makeRelic('relic_effect_start_weak'),
        makeRelic('relic_effect_ambush_damage'),
        makeRelic('relic_effect_turn_block'),
        makeRelic('relic_effect_attack_burn'),
        makeRelic('relic_effect_kill_heal'),
        makeRelic('relic_effect_kill_energy'),
      ],
    });

    const minion = makeDummy({ id: 'minion', maxHp: 10 });
    const tank = makeDummy({ id: 'tank', maxHp: 50 });

    let ctx = initCombat(char, [minion, tank], createRng(14), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });

    // ON_COMBAT_START (+10 Pele Petrificada) + ON_TURN_START (+3 Guarda Persistente)
    expect(ctx.combat.playerBlock).toBe(13);
    expect(ctx.combat.playerStatuses.STRENGTH).toBe(1);
    expect(ctx.combat.enemies[0].hp).toBe(2); // 10 - 8 Lâmina Oculta ambush damage
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(3);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(8);
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(2);

    // Play Attack on minion -> kills minion (ON_ENEMY_KILLED -> +3 HP capped at 28) & applies attack_burn (+2 BURN AoE #61)
    const strike = ctx.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    const tankBurnBefore = ctx.combat.enemies[1].statuses.BURN;
    ctx = playCard(ctx, strike.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);

    expect(ctx.combat.enemies[0].hp).toBe(0);
    expect(ctx.character.hp).toBe(28);
    expect(ctx.combat.enemies[1].statuses.BURN).toBe(tankBurnBefore + 2);

    // Play starter_potion while damaged (28/30 -> 30/30, healed = 2 > 0) -> triggers Adrenalina Abissal (+1 Energy #61)
    const potion = ctx.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    const energyBeforeHeal = ctx.combat.energy;
    ctx = playCard(ctx, potion.instanceId, undefined, RELIC_EFFECTS);
    expect(ctx.character.hp).toBe(30);
    expect(ctx.combat.energy).toBe(energyBeforeHeal); // 1 cost - 1 + ON_HEAL (+1) = same energy!

    // Playing a HEAL card at full HP (30/30 -> healed === 0) must NOT grant free Energy (#61)
    const fullChar = makeChar({
      hp: 30,
      maxHp: 30,
      relics: [makeRelic('relic_effect_kill_energy')],
    });
    let fullCtx = initCombat(fullChar, [tank], createRng(19), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    const fullPotion = fullCtx.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    const fullEnergyBefore = fullCtx.combat.energy;
    fullCtx = playCard(fullCtx, fullPotion.instanceId, undefined, RELIC_EFFECTS);
    expect(fullCtx.combat.energy).toBe(fullEnergyBefore - fullPotion.definition.cost);

    // Next player turn re-applies turn_block (+3)
    ctx = endPlayerTurn(ctx, RELIC_EFFECTS);
    expect(ctx.combat.playerBlock).toBe(3);
  });

  it('evaluates ON_DAMAGE_TAKEN (RETALIATE_STATUS) and synthetic ON_HEAL hooks plus real combat reshuffle', () => {
    const customEffects: Record<string, RelicEffectDefinition> = {
      ...RELIC_EFFECTS,
      relic_effect_test_heal_hook: {
        id: 'relic_effect_test_heal_hook',
        name: 'Fonte Sombria',
        description: 'Ganha Defesa ao curar.',
        hookType: 'COMBAT_HOOK',
        trigger: 'ON_HEAL',
        effectKind: 'GAIN_BLOCK',
        value: 4,
      },
    };
    const char = makeChar({
      hp: 15,
      maxHp: 30,
      deck: toDeck(
        CARDS.starter_potion,
        CARDS.daedalus_thread_pull,
        CARDS.starter_strike,
        CARDS.starter_defend
      ),
      relics: [
        makeRelic('relic_effect_retaliate_status'),
        {
          id: 'inst-heal-hook',
          effectId: 'relic_effect_test_heal_hook',
          visualId: 'visual_olive_twig',
          name: 'Fonte Sombria',
          description: '+4 Def ao curar',
          loreText: 'Teste',
          iconPath: './assets/relics/olive_twig.svg',
          hookType: 'COMBAT_HOOK',
        },
      ],
    });

    let ctx = initCombat(char, [makeDummy({ maxHp: 40 })], createRng(21), customEffects, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });

    // Trigger ON_HEAL via starter_potion
    const potion = ctx.combat.hand.find((c) => c.definition.id === 'starter_potion')!;
    ctx = playCard(ctx, potion.instanceId, undefined, customEffects);
    expect(ctx.combat.playerBlock).toBe(4);

    // Direct ON_DAMAGE_TAKEN hook verification (RETALIATE_STATUS)
    const hookRes = applyRelicHooks('ON_DAMAGE_TAKEN', {
      character: ctx.character,
      combat: ctx.combat,
      relicEffects: customEffects,
    });
    expect(hookRes.combat.enemies[0].statuses.BURN).toBe(2);
    expect(hookRes.combat.enemies[0].statuses.WEAK).toBe(1);

    // Reshuffle discardPile -> drawPile when drawing beyond empty drawPile
    const forcedEmptyDraw = {
      ...ctx.combat,
      drawPile: [],
      discardPile: [
        { instanceId: 'd1', definition: CARDS.starter_strike },
        { instanceId: 'd2', definition: CARDS.starter_defend },
      ],
    };
    const redrawn = drawCards(forcedEmptyDraw, 2, ctx.rng);
    expect(redrawn.combat.drawPile.length).toBe(0);
    expect(redrawn.combat.discardPile.length).toBe(0);
    expect(redrawn.combat.hand.length).toBe(ctx.combat.hand.length + 2);
    expect(redrawn.combat.log.some((l) => l.includes('Descarte reembaralhado'))).toBe(true);
  });

  it('prefers matching thematic affinity visuals/effects without ever locking out global abilities (#73)', () => {
    const usedIds: string[] = [];
    const ownedVisuals: string[] = [];
    let rng = createRng(101);

    // Must still drain all 18 global effects across any myth without returning null prematurely
    for (let i = 0; i < 18; i++) {
      const rolled = rollUniqueRelic(
        MYTHS.myth_odyssey,
        usedIds,
        ownedVisuals,
        GAME_CATALOGS,
        rng
      );
      expect(rolled).not.toBeNull();
      usedIds.push(rolled!.relic.effectId);
      ownedVisuals.push(rolled!.relic.visualId);
      rng = rolled!.nextRng;
    }
    expect(new Set(usedIds).size).toBe(18);
    expect(
      rollUniqueRelic(MYTHS.myth_odyssey, usedIds, ownedVisuals, GAME_CATALOGS, rng)
    ).toBeNull();

    // Affinity weighting increases thematic pair frequency significantly over 200 rolls
    let affinityMatches = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rolled = rollUniqueRelic(
        MYTHS.myth_typhon,
        [],
        [],
        GAME_CATALOGS,
        createRng(seed)
      )!;
      const vis = RELIC_VISUALS[rolled.relic.visualId];
      const eff = RELIC_EFFECTS[rolled.relic.effectId];
      if (hasRelicAffinityMatch(vis, eff)) {
        affinityMatches += 1;
      }
    }
    expect(affinityMatches).toBeGreaterThan(100);
  });

  it('uses shared drawCards in relic hooks and emits overflow discard logs identically (#16)', () => {
    const fullHandDeck = toDeck(
      ...Array.from({ length: 12 }, () => CARDS.starter_strike)
    );
    const char = makeChar({
      deck: fullHandDeck,
      relics: [makeRelic('relic_effect_start_draw')],
    });
    const ctx = initCombat(char, [makeDummy()], createRng(15), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: CARDS },
    });
    expect(ctx.combat.hand.length).toBe(7);

    // Trigger ON_COMBAT_START hook when hand already holds 9 cards so +2 overflows MAX_HAND_SIZE (10)
    const hookWithNine = applyRelicHooks('ON_COMBAT_START', {
      character: char,
      combat: {
        ...ctx.combat,
        hand: Array.from({ length: 9 }, (_, i) => ({
          instanceId: `h-${i}`,
          definition: CARDS.starter_strike,
        })),
        drawPile: [
          { instanceId: 'd-1', definition: CARDS.starter_strike },
          { instanceId: 'd-2', definition: CARDS.starter_defend },
        ],
        log: [],
      },
      relicEffects: RELIC_EFFECTS,
      rng: ctx.rng,
    });
    expect(hookWithNine.combat.hand.length).toBe(10);
    expect(
      hookWithNine.combat.log.some((entry) => entry.includes('Mão cheia (10):'))
    ).toBe(true);
  });

  it('dispatches unified combat hooks in deterministic precedence with oncePerTurn, turnParity, and dynamic maxEnergy ceiling (#116)', () => {
    const baseEnemy: EnemyDefinition = {
      ...makeDummy({ id: 'test_boss', category: 'BOSS', maxHp: 50 }),
      bossHooks: [
        {
          id: 'boss_odd_debuff',
          name: 'Traço Ímpar',
          trigger: 'ON_TURN_START',
          effectKind: 'APPLY_PLAYER_STATUS',
          statusId: 'WEAK',
          value: 1,
          turnParity: 'ODD',
        },
      ],
    };

    const customPowerCard = {
      ...CARDS.starter_strike,
      id: 'test_power_card',
      name: 'Poder do Abismo',
      type: 'POWER' as const,
      powerHooks: [
        {
          id: 'power_turn_block',
          name: 'Égide Contínua',
          trigger: 'ON_TURN_START' as const,
          effectKind: 'GAIN_BLOCK' as const,
          value: 2,
        },
        {
          id: 'power_once_guard',
          name: 'Pulso Único',
          trigger: 'ON_ATTACK_PLAYED' as const,
          effectKind: 'GAIN_BLOCK' as const,
          value: 3,
          oncePerTurn: true,
        },
      ],
    };

    const divineId = 'deity_test_hook';
    const customCatalogs = {
      challengePacts: {
        PACT_TEST_HOOK: {
          id: 'PACT_TEST_HOOK',
          name: 'Pacto do Pulso',
          description: 'Teste',
          combatHooks: [
            {
              id: 'pact_turn_dmg',
              name: 'Pacto Afiado',
              trigger: 'ON_TURN_START' as const,
              effectKind: 'GAIN_BLOCK' as const,
              value: 1,
            },
          ],
        },
      },
      enemies: {
        test_boss: baseEnemy,
      },
      divineElements: {
        [divineId]: {
          ...Object.values(GAME_CATALOGS.divineElements)[0],
          id: divineId,
          passiveHooks: [
            {
              id: 'divine_ceiling',
              name: 'Centelha Permanente',
              trigger: 'ON_COMBAT_START' as const,
              effectKind: 'ADD_MAX_ENERGY_THIS_COMBAT' as const,
              value: 1,
            },
          ],
        },
      },
      cards: {
        ...GAME_CATALOGS.cards,
        test_power_card: customPowerCard,
      },
    };

    const char = makeChar({
      divineElementIds: [divineId],
      relics: [makeRelic('relic_effect_turn_block')],
      deck: toDeck(
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_strike,
        CARDS.starter_strike
      ),
    });

    let ctx = initCombat(char, [baseEnemy], createRng(77), RELIC_EFFECTS, {
      isBossCombat: true,
      isEliteCombat: false,
      challengePactIds: ['PACT_TEST_HOOK'],
      hookCatalogs: customCatalogs,
    });

    // Turn 1: DIVINE_PASSIVES ADD_MAX_ENERGY_THIS_COMBAT bumps maxEnergy 3 -> 4
    expect(ctx.combat.maxEnergy).toBe(4);
    expect(ctx.combat.baseMaxEnergy).toBe(4);
    expect(ctx.combat.playerStatuses.WEAK).toBe(1); // turnParity: 'ODD' fired on Turn 1

    // Add an active power manually and verify precedence order on ON_TURN_START
    ctx = {
      ...ctx,
      combat: {
        ...ctx.combat,
        activePowers: [
          { instanceId: 'pwr-1', definition: customPowerCard },
        ],
      },
    };

    const turnHook = dispatchCombatHooks('ON_TURN_START', {
      character: ctx.character,
      combat: ctx.combat,
      relicEffects: RELIC_EFFECTS,
      catalogs: customCatalogs,
      rng: ctx.rng,
    });
    const turnLogs = turnHook.combat.log.slice(ctx.combat.log.length);
    // Strict precedence: CHALLENGE_PACTS -> BOSS_TRAITS -> DIVINE_PASSIVES -> RELICS -> ACTIVE_POWERS
    expect(turnLogs[0]).toContain('Pacto Afiado');
    expect(turnLogs[1]).toContain('Traço Ímpar');
    expect(turnLogs[2]).toContain(RELIC_EFFECTS.relic_effect_turn_block.name);
    expect(turnLogs[3]).toContain('Égide Contínua');

    // Verify oncePerTurn on ON_ATTACK_PLAYED fires only once per turn
    const atk1 = dispatchCombatHooks('ON_ATTACK_PLAYED', {
      character: turnHook.character,
      combat: turnHook.combat,
      relicEffects: RELIC_EFFECTS,
      catalogs: customCatalogs,
    });
    const blockAfterAtk1 = atk1.combat.playerBlock;
    const atk2 = dispatchCombatHooks('ON_ATTACK_PLAYED', {
      character: atk1.character,
      combat: atk1.combat,
      relicEffects: RELIC_EFFECTS,
      catalogs: customCatalogs,
    });
    expect(atk2.combat.playerBlock).toBe(blockAfterAtk1);

    // Depth guard blocks recursive dispatch beyond MAX_HOOK_REENTRY_DEPTH
    const blockedDepth = dispatchCombatHooks('ON_TURN_START', {
      character: atk2.character,
      combat: atk2.combat,
      relicEffects: RELIC_EFFECTS,
      catalogs: customCatalogs,
      hookDepth: 2,
    });
    expect(blockedDepth.combat.playerBlock).toBe(atk2.combat.playerBlock);

    // Turn 2 preserves permanent ADD_MAX_ENERGY_THIS_COMBAT (4/4), resets firedHookKeysThisTurn, skips ODD turnParity
    const turn2 = endPlayerTurn(ctx, RELIC_EFFECTS, customCatalogs);
    expect(turn2.combat.turn).toBe(2);
    expect(turn2.combat.maxEnergy).toBe(4);
    expect(turn2.combat.energy).toBe(4);
    expect(turn2.combat.firedHookKeysThisTurn).toEqual([]);
  });

  it('activates all 3 Shop Offerings on combat start and consumes preparedOfferingId cleanly (#112)', () => {
    const enemy = GAME_CATALOGS.enemies.tributo_perdido;
    const baseChar = makeChar({
      deck: toDeck(
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_strike,
        CARDS.starter_defend,
        CARDS.starter_defend
      ),
    });

    // 1. Incenso Turvo: applies 2 WEAK to fastest living enemy on combat start
    const slowFoe = { ...enemy, id: 'slow-foe', agility: 1 };
    const fastFoe = { ...enemy, id: 'fast-foe', agility: 5 };
    const incCtx = initCombat(baseChar, [slowFoe, fastFoe], createRng(10), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      preparedOfferingId: 'offering_turbid_incense',
      hookCatalogs: {
        cards: CARDS,
        preparedOfferings: GAME_CATALOGS.preparedOfferings,
      },
    });
    expect(incCtx.combat.enemies[0].statuses.WEAK).toBe(0);
    expect(incCtx.combat.enemies[1].statuses.WEAK).toBe(2);

    // 2. Cinza Protetora: starts combat with +8 Block
    const ashCtx = initCombat(baseChar, [slowFoe], createRng(11), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      preparedOfferingId: 'offering_protective_ash',
      hookCatalogs: {
        cards: CARDS,
        preparedOfferings: GAME_CATALOGS.preparedOfferings,
      },
    });
    expect(ashCtx.combat.playerBlock).toBe(8);

    // 3. Óleo de Ícaro: grants +1 Turn-1 Energy (4/4) without bleeding permanently to Turn 2
    const oilCtx = initCombat(baseChar, [slowFoe], createRng(12), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
      preparedOfferingId: 'offering_icarus_oil',
      hookCatalogs: {
        cards: CARDS,
        preparedOfferings: GAME_CATALOGS.preparedOfferings,
      },
    });
    expect(oilCtx.combat.energy).toBe(4);
    expect(oilCtx.combat.maxEnergy).toBe(4);
    expect(oilCtx.combat.baseMaxEnergy).toBe(3);

    // Single-combat RunState lifecycle: preparedOfferingId consumed entering combat -> absent on Victory
    let runState = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    const combatNode = runState.currentMapNodes.find((n) => n.unlocked && n.type === 'COMBAT')!;
    runState = {
      ...runState,
      preparedOfferingId: 'offering_protective_ash',
    };
    const inCombat = runReducer(
      runState,
      { type: 'SELECT_MAP_NODE', nodeId: combatNode.id },
      GAME_CATALOGS
    );
    expect(inCombat.preparedOfferingId).toBeUndefined();
    expect(inCombat.activeCombat?.playerBlock).toBe(8);
  });
});

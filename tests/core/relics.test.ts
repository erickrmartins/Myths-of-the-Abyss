import { describe, expect, it } from 'vitest';
import {
  drawCards,
  endPlayerTurn,
  initCombat,
  playCard,
} from '../../src/core/combat/combatEngine';
import { applyRelicHooks } from '../../src/core/combat/hooks';
import { createRng } from '../../src/core/rng/seededRng';
import type {
  CharacterState,
  EnemyDefinition,
  RelicEffectDefinition,
  RelicInstance,
} from '../../src/core/types';
import { CARDS, RELIC_EFFECTS } from '../../src/data';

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

function makeChar(overrides?: Partial<CharacterState>): CharacterState {
  return {
    raceId: 'shadow',
    hp: 25,
    maxHp: 30,
    gold: 0,
    stats: { strength: 2, agility: 3, intellect: 2, constitution: 3 },
    deck: [
      CARDS.starter_strike,
      CARDS.starter_defend,
      CARDS.starter_potion,
      CARDS.daedalus_thread_pull,
      CARDS.starter_strike,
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
    maxHp: 40,
    agility: 1,
    spritePath: './assets/enemies/tributo_perdido.png',
    loreText: 'Teste',
    intents: [{ type: 'ATTACK', value: 4 }],
    ...overrides,
  };
}

describe('relics complete coverage & deck reshuffle', () => {
  it('triggers all ON_COMBAT_START, ON_TURN_START, ON_ATTACK_PLAYED, and ON_ENEMY_KILLED relics', () => {
    const char = makeChar({
      relics: [
        makeRelic('relic_effect_start_block'),
        makeRelic('relic_effect_start_strength'),
        makeRelic('relic_effect_start_poison'),
        makeRelic('relic_effect_start_burn'),
        makeRelic('relic_effect_start_weak'),
        makeRelic('relic_effect_ambush_damage'),
        makeRelic('relic_effect_turn_block'),
        makeRelic('relic_effect_attack_burn'),
        makeRelic('relic_effect_kill_energy'),
      ],
    });

    const minion = makeDummy({ id: 'minion', maxHp: 7 });
    const tank = makeDummy({ id: 'tank', maxHp: 50 });

    let ctx = initCombat(char, [minion, tank], createRng(14), RELIC_EFFECTS, {
      isBossCombat: false,
      isEliteCombat: false,
    });

    // ON_COMBAT_START (+6) + ON_TURN_START (+3)
    expect(ctx.combat.playerBlock).toBe(9);
    expect(ctx.combat.playerStatuses.STRENGTH).toBe(1);
    expect(ctx.combat.enemies[0].hp).toBe(2); // 7 - 5 ambush damage
    expect(ctx.combat.enemies[0].statuses.POISON).toBe(3);
    expect(ctx.combat.enemies[0].statuses.BURN).toBe(5);
    expect(ctx.combat.enemies[0].statuses.WEAK).toBe(2);

    // Play Attack on minion -> kills minion (triggers kill_energy +1) & applies attack_burn (+1 BURN AoE)
    const strike = ctx.combat.hand.find((c) => c.definition.id === 'starter_strike')!;
    const energyBefore = ctx.combat.energy;
    const tankBurnBefore = ctx.combat.enemies[1].statuses.BURN;
    ctx = playCard(ctx, strike.instanceId, ctx.combat.enemies[0].instanceId, RELIC_EFFECTS);

    expect(ctx.combat.enemies[0].hp).toBe(0);
    // cost 1 - 1 + kill_energy (+1) = same energy
    expect(ctx.combat.energy).toBe(energyBefore);
    expect(ctx.combat.enemies[1].statuses.BURN).toBe(tankBurnBefore + 1);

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
      deck: [CARDS.starter_potion, CARDS.daedalus_thread_pull, CARDS.starter_strike, CARDS.starter_defend],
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
});

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ABYSSAL_MUTATIONS,
  CARDS,
  CHALLENGE_PACTS,
  DIVINE_ELEMENTS,
  ENEMIES,
  EVENTS,
  GAME_CATALOGS,
  MYTHS,
  OPENING_ECHOES,
  PREPARED_OFFERINGS,
  RACES,
  RELIC_EFFECTS,
  RELIC_VISUALS,
  TEMP_COMBAT_CARDS,
} from '../../src/data';
import { EVENT_ART_ASSETS } from '../../src/ui/components/EventArtwork';
import { HUD_UI_ASSETS } from '../../src/ui/components/GameIcons';

describe('GAME_CATALOGS integrity', () => {
  it('enforces starter invariants and 60 additional cards across 6 myths', () => {
    const shadow = RACES.shadow;
    expect(shadow.initialStats).toEqual({
      strength: 1,
      agility: 1,
      intellect: 1,
      constitution: 1,
    });
    expect(shadow.initialGold).toBe(0);
    expect(shadow.starterDeckIds.length).toBe(8);

    const nonStarterCards = Object.values(CARDS).filter((c) => c.mythPoolId);
    expect(nonStarterCards.length).toBe(66);
    expect(Object.keys(RELIC_EFFECTS).length).toBe(18);
    expect(Object.keys(DIVINE_ELEMENTS).length).toBe(16);

    // #2: 0-cost cards with GAIN_ENERGY or scaling/multi-card DRAW must exhaust
    for (const card of Object.values(CARDS)) {
      if (card.cost === 0) {
        const grantsEnergy = card.effects.some((ef) => ef.type === 'GAIN_ENERGY');
        const heavyDraw = card.effects.some(
          (ef) =>
            ef.type === 'DRAW' &&
            (ef.baseValue >= 2 || (ef.scaleStat !== undefined && (ef.scaleRatio ?? 1) > 0))
        );
        if (grantsEnergy || heavyDraw) {
          expect(card.exhaust, `0-cost card ${card.id} must have exhaust: true`).toBe(true);
        }
      }
    }
  });

  it('validates all 6 myths have 10 floors, >=5 battle nodes before Prep, Prep at 9, Boss at 10, and at most 1 Event', () => {
    const mythList = Object.values(MYTHS);
    expect(mythList.length).toBe(6);

    for (const myth of mythList) {
      const floors = new Set(myth.hexes.map((h) => h.hexNumber));
      expect(floors.size).toBe(10);
      expect(myth.cardPoolIds.length).toBe(11);

      const battlesBeforePrep = myth.hexes.filter(
        (h) => h.hexNumber <= 8 && (h.type === 'COMBAT' || h.type === 'ELITE')
      );
      expect(battlesBeforePrep.length).toBeGreaterThanOrEqual(5);

      // Verify static graph reachability from Hex 1 to Hex 10 with at least one >=5-battle route
      const hexById = new Map(myth.hexes.map((h) => [h.id ?? `hex-${h.hexNumber}`, h]));
      const startHex = myth.hexes.find((h) => h.hexNumber === 1)!;
      const startId = startHex.id ?? 'hex-1';
      let maxPathBattles = 0;
      let reachesBoss = false;
      const dfs = (id: string, battles: number) => {
        const node = hexById.get(id);
        if (!node) return;
        const nextBattles =
          battles + (node.type === 'COMBAT' || node.type === 'ELITE' ? 1 : 0);
        if (node.type === 'BOSS') {
          reachesBoss = true;
          maxPathBattles = Math.max(maxPathBattles, nextBattles);
          return;
        }
        for (const nid of node.nextIds ?? []) {
          dfs(nid, nextBattles);
        }
      };
      dfs(startId, 0);
      expect(reachesBoss).toBe(true);
      expect(maxPathBattles).toBeGreaterThanOrEqual(5);
      expect(myth.hexes.find((h) => h.hexNumber === 9)?.type).toBe('PREPARATION');
      expect(myth.hexes.filter((h) => h.type === 'PREPARATION')).toHaveLength(1);
      expect(myth.hexes.find((h) => h.hexNumber === 10)?.type).toBe('BOSS');
      const eventNodes = myth.hexes.filter((h) => h.type === 'EVENT');
      expect(eventNodes.length).toBeLessThanOrEqual(1);

      if (myth.category === 'MINOR') {
        const doubleEncounters = myth.hexes.filter((h) => (h.enemyIds?.length ?? 0) > 1);
        expect(doubleEncounters.length, `${myth.id} double encounters`).toBeLessThanOrEqual(2);
      }

      for (const eid of [...myth.basicEnemyIds, ...myth.eliteEnemyIds, myth.bossEnemyId]) {
        expect(ENEMIES[eid]).toBeDefined();
      }
      for (const cid of myth.cardPoolIds) {
        expect(CARDS[cid]).toBeDefined();
      }
      for (const evId of myth.eventIds) {
        expect(EVENTS[evId]).toBeDefined();
      }
      for (const rvId of myth.relicVisualIds) {
        expect(RELIC_VISUALS[rvId]).toBeDefined();
      }
      for (const deId of myth.divineElementIds) {
        expect(DIVINE_ELEMENTS[deId]).toBeDefined();
      }
    }

    expect(MYTHS.myth_daedalus.divineElementIds.length).toBe(4);
    expect(MYTHS.myth_odyssey.divineElementIds.length).toBe(4);
    expect(MYTHS.myth_ragnarok.divineElementIds.length).toBe(0);
    expect(MYTHS.myth_orochi.divineElementIds.length).toBe(4);
    expect(MYTHS.myth_volsung.divineElementIds.length).toBe(4);
    expect(MYTHS.myth_typhon.divineElementIds.length).toBe(0);

    // #59: MINOR Turn-0 ambushes (AGI >= 2) must deal <= 5 damage (50% of starter 10 HP)
    for (const enemy of Object.values(ENEMIES)) {
      const myth = MYTHS[enemy.mythId];
      if (myth?.category === 'MINOR' && enemy.agility >= 2) {
        const opener = enemy.intents[0];
        const openerDmg =
          opener.type === 'ATTACK'
            ? opener.value * (opener.hits ?? 1)
            : opener.type === 'DEBUFF' && (opener.statusId === 'BURN' || opener.statusId === 'POISON')
            ? opener.value
            : 0;
        expect(openerDmg, `${enemy.id} Turn-0 ambush <= 5`).toBeLessThanOrEqual(5);
      }
    }

    // #59: myth_orochi vs myth_daedalus ATTACK power per Energy at base 1/1/1/1 within ±15%
    const starterStats = { strength: 1, agility: 1, intellect: 1, constitution: 1 };
    const avgAttackPerEnergy = (poolId: string) => {
      const atkCards = Object.values(CARDS).filter(
        (c) => c.mythPoolId === poolId && c.type === 'ATTACK'
      );
      const totalPerEnergy = atkCards.reduce((sum, card) => {
        const dmgEff = card.effects.find((ef) => ef.type === 'DAMAGE');
        if (!dmgEff) return sum;
        const statVal = dmgEff.scaleStat ? starterStats[dmgEff.scaleStat] : 0;
        const raw = Math.ceil(dmgEff.baseValue + statVal * (dmgEff.scaleRatio ?? 1));
        return sum + (raw * (dmgEff.hits ?? 1)) / Math.max(1, card.cost);
      }, 0);
      return totalPerEnergy / atkCards.length;
    };
    const daedalusAvg = avgAttackPerEnergy('myth_daedalus');
    const orochiAvg = avgAttackPerEnergy('myth_orochi');
    expect(Math.abs(orochiAvg - daedalusAvg) / daedalusAvg).toBeLessThanOrEqual(0.15);

    // #4: Every card with a HEAL effect must exhaust to avoid infinite combat healing stalls
    for (const card of Object.values(CARDS)) {
      if (card.effects.some((ef) => ef.type === 'HEAL')) {
        expect(card.exhaust, `${card.id} HEAL card must exhaust (#4)`).toBe(true);
      }
      if (card.price !== undefined) {
        expect(card.price, `${card.id} price >= 25 (#60)`).toBeGreaterThanOrEqual(25);
        expect(card.price, `${card.id} price <= 55 (#60)`).toBeLessThanOrEqual(55);
      }
    }

    // #73: 100% of 18 relic effects and 30 relic visuals must carry valid affinity tags
    const validTags = new Set(['FIRE', 'POISON', 'DEFENSE', 'OFFENSE', 'UTILITY']);
    expect(Object.keys(RELIC_EFFECTS).length).toBe(18);
    expect(Object.keys(RELIC_VISUALS).length).toBe(30);
    for (const eff of Object.values(RELIC_EFFECTS)) {
      expect(eff.affinityTags && eff.affinityTags.length > 0, `${eff.id} affinityTags`).toBe(true);
      for (const tag of eff.affinityTags ?? []) {
        expect(validTags.has(tag)).toBe(true);
      }
    }
    for (const vis of Object.values(RELIC_VISUALS)) {
      expect(vis.affinityTags && vis.affinityTags.length > 0, `${vis.id} affinityTags`).toBe(true);
      for (const tag of vis.affinityTags ?? []) {
        expect(validTags.has(tag)).toBe(true);
      }
    }

    // #30: All 6 myths populate atmospheric narrativeText on entry, Elite, Preparation, and Boss hexes
    for (const myth of Object.values(MYTHS)) {
      expect(myth.hexes.some((h) => h.hexNumber === 1 && Boolean(h.narrativeText))).toBe(true);
      expect(myth.hexes.some((h) => h.type === 'ELITE' && Boolean(h.narrativeText))).toBe(true);
      expect(myth.hexes.some((h) => h.type === 'PREPARATION' && Boolean(h.narrativeText))).toBe(true);
      expect(myth.hexes.some((h) => h.type === 'BOSS' && Boolean(h.narrativeText))).toBe(true);
    }
  });

  it('ensures every catalog and UI asset exists under public/', () => {
    const assetPaths = new Set<string>();
    assetPaths.add(GAME_CATALOGS.races.shadow.baseSpritePath);
    (GAME_CATALOGS.races.shadow.shadowWispFrames ?? []).forEach((frame) =>
      assetPaths.add(frame)
    );
    Object.values(ENEMIES).forEach((e) => {
      expect(e.spritePath.endsWith('.png'), `${e.id} must use PNG sprite`).toBe(true);
      assetPaths.add(e.spritePath);
    });
    Object.values(CARDS).forEach((c) => {
      expect(Boolean(c.artworkPath), `${c.id} must define artworkPath`).toBe(true);
      expect(c.artworkPath, `${c.id} artworkPath`).toBe(`./assets/cards/${c.id}.jpg`);
      if (c.artworkPath) {
        assetPaths.add(c.artworkPath);
      }
    });
    Object.values(TEMP_COMBAT_CARDS).forEach((c) => {
      expect(Boolean(c.artworkPath), `${c.id} must define artworkPath`).toBe(true);
      if (c.artworkPath) {
        assetPaths.add(c.artworkPath);
      }
    });
    Object.values(DIVINE_ELEMENTS).forEach((d) => {
      assetPaths.add(d.iconPath);
      assetPaths.add(d.itemSpriteLayerPath);
    });
    Object.values(RELIC_VISUALS).forEach((r) => assetPaths.add(r.iconPath));
    Object.values(MYTHS).forEach((m) => assetPaths.add(m.backdropPath));
    Object.values(HUD_UI_ASSETS).forEach((uiPath) => assetPaths.add(uiPath));
    Object.values(EVENT_ART_ASSETS).forEach((evPath) => assetPaths.add(evPath));
    assetPaths.add('./assets/ui/title_screen.jpg');
    assetPaths.add('./assets/ui/history-1.jpg');

    for (const rel of assetPaths) {
      const normalized = rel.replace(/^\.\//, '');
      const fullPath = path.resolve('public', normalized);
      expect(fs.existsSync(fullPath), `Missing asset: ${fullPath}`).toBe(true);
    }
  });

  it('ensures majority of Act 2-3 BASIC enemies have at least 3 distinct intents (#100)', () => {
    const act23BasicIds = Object.values(MYTHS)
      .filter((m) => m.category !== 'MINOR')
      .flatMap((m) => m.basicEnemyIds);
    expect(act23BasicIds.length).toBe(16);
    const twoIntentCount = act23BasicIds.filter((id) => ENEMIES[id].intents.length <= 2).length;
    expect(twoIntentCount).toBeLessThan(8);
  });

  it('validates OPENING_ECHOES catalog with 8 entries, required fields, and valid referenced cards (#108)', () => {
    const expectedIds = [
      'echo_domain_fragment',
      'echo_fractured_oath',
      'echo_ancient_eye',
      'echo_berserk_spark',
      'echo_mist_scholar',
      'echo_ferryman_toll',
      'echo_vital_anchor',
      'echo_whispering_blade',
    ];

    expect(GAME_CATALOGS.openingEchoes).toBe(OPENING_ECHOES);
    expect(Object.keys(OPENING_ECHOES)).toHaveLength(8);
    expect(Object.keys(OPENING_ECHOES).sort()).toEqual([...expectedIds].sort());

    for (const [key, echo] of Object.entries(OPENING_ECHOES)) {
      expect(echo.id).toBe(key);
      expect(echo.name.trim().length).toBeGreaterThan(0);
      expect(echo.description.trim().length).toBeGreaterThan(0);

      for (const cardId of echo.removeCardIds ?? []) {
        expect(CARDS[cardId], `${echo.id} removeCardIds references missing card ${cardId}`).toBeDefined();
      }
      for (const cardId of echo.addCardIds ?? []) {
        expect(CARDS[cardId], `${echo.id} addCardIds references missing card ${cardId}`).toBeDefined();
      }

      const hasAnyEffect =
        echo.goldDelta !== undefined ||
        echo.hpDelta !== undefined ||
        echo.maxHpDelta !== undefined ||
        echo.statModifiers !== undefined ||
        (echo.removeCardIds?.length ?? 0) > 0 ||
        (echo.addCardIds?.length ?? 0) > 0 ||
        (echo.addRandomMythPoolCards ?? 0) > 0 ||
        Boolean(echo.grantRandomRelic);
      expect(hasAnyEffect, `${echo.id} must declare at least one opening effect`).toBe(true);
    }
  });

  it('validates catalog contracts: 70 cards (6 X-cost), capped HEAL exhaust cards, 6 continuous POWERS, 16 divine passives, 3 offerings (#105-#112)', () => {
    expect(Object.keys(CARDS)).toHaveLength(70);
    const healCards = Object.values(CARDS).filter((c) =>
      c.effects.some((e) => e.type === 'HEAL')
    );
    expect(healCards.length).toBeLessThanOrEqual(4);

    const xCostCards = Object.values(CARDS).filter((c) => c.costType === 'X');
    expect(xCostCards).toHaveLength(6);
    for (const myth of Object.values(MYTHS)) {
      expect(
        myth.cardPoolIds.some((id) => CARDS[id]?.costType === 'X'),
        `${myth.id} must include an X-cost card`
      ).toBe(true);
    }

    for (const card of Object.values(CARDS)) {
      expect(card.upgrade, `${card.id} must define CardUpgradeDefinition`).toBeDefined();
      expect(card.upgrade!.name?.endsWith('+'), `${card.id} upgrade name ends with '+'`).toBe(true);
      expect((card.upgrade!.description ?? '').trim().length).toBeGreaterThan(0);
      expect((card.upgrade!.effects ?? []).length).toBeGreaterThan(0);
      if (card.effects.some((e) => e.type === 'HEAL')) {
        expect(card.upgrade!.exhaust ?? card.exhaust).toBe(true);
      }
    }

    // #106: All 6 myths include >= 1 continuous POWER card with powerHooks
    for (const myth of Object.values(MYTHS)) {
      const mythPowers = myth.cardPoolIds
        .map((id) => CARDS[id])
        .filter((c) => c?.type === 'POWER' && (c.powerHooks?.length ?? 0) > 0);
      expect(mythPowers.length, `${myth.id} must have >=1 continuous POWER card`).toBeGreaterThanOrEqual(1);
    }

    // #107: All 16 Divine Elements define passiveSummary + mechanical passive
    for (const divine of Object.values(DIVINE_ELEMENTS)) {
      expect((divine.passiveSummary ?? '').trim().length, `${divine.id} passiveSummary`).toBeGreaterThan(0);
      const hasPassive =
        (divine.passiveHooks?.length ?? 0) > 0 || (divine.combatAgilityBonus ?? 0) > 0;
      expect(hasPassive, `${divine.id} must have passiveHooks or combatAgilityBonus`).toBe(true);
    }

    // #112: 3 Shop Offerings wired with bounded prices
    expect(Object.keys(PREPARED_OFFERINGS).sort()).toEqual([
      'offering_icarus_oil',
      'offering_protective_ash',
      'offering_turbid_incense',
    ]);
    expect(GAME_CATALOGS.preparedOfferings).toBe(PREPARED_OFFERINGS);
    for (const off of Object.values(PREPARED_OFFERINGS)) {
      expect(off.price).toBeGreaterThanOrEqual(20);
      expect(off.price).toBeLessThanOrEqual(40);
      expect(off.combatHooks.length).toBeGreaterThan(0);
    }
  });

  it('validates Wave 3 contracts: 6 Boss traits (#110), 16 Events + SVG art (#111), and 7 Challenge Pacts (#121)', () => {
    // #110: All 6 Bosses define visible traitTitle/traitSummary + bossHooks, and Fafnir never defends
    const bosses = Object.values(ENEMIES).filter((e) => e.category === 'BOSS');
    expect(bosses).toHaveLength(6);
    for (const boss of bosses) {
      expect((boss.traitTitle ?? '').trim().length, `${boss.id} traitTitle`).toBeGreaterThan(0);
      expect((boss.traitSummary ?? '').trim().length, `${boss.id} traitSummary`).toBeGreaterThan(0);
      expect((boss.bossHooks?.length ?? 0), `${boss.id} bossHooks`).toBeGreaterThan(0);
    }
    expect(ENEMIES.fafnir.intents.every((i) => i.type !== 'DEFEND' && !i.blockValue)).toBe(true);

    // #111 & #113: 16 standard/shared_key events + 3 exclusive Option A Mutation Events = 19 total events
    const baseEvents = Object.values(EVENTS).filter((ev) => !ev.isMutationEvent);
    const mutationEvents = Object.values(EVENTS).filter((ev) => ev.isMutationEvent);
    expect(baseEvents).toHaveLength(16);
    expect(mutationEvents).toHaveLength(3);
    expect(Object.keys(EVENTS)).toHaveLength(19);
    for (const myth of Object.values(MYTHS)) {
      expect(myth.eventIds.length, `${myth.id} >= 2 events`).toBeGreaterThanOrEqual(2);
    }
    const keyEvents = Object.values(EVENTS).filter((ev) => ev.mythId === 'shared_key');
    expect(keyEvents).toHaveLength(3);
    for (const evId of Object.keys(EVENTS)) {
      expect(EVENT_ART_ASSETS[evId as keyof typeof EVENT_ART_ASSETS]).toBeDefined();
    }

    // #121: 7 opt-in Challenge Pacts registered in GAME_CATALOGS.challengePacts
    expect(Object.keys(CHALLENGE_PACTS)).toHaveLength(7);
    expect(GAME_CATALOGS.challengePacts).toBe(CHALLENGE_PACTS);

    // #113: 6 Dual Abyssal Mutations partitioned strictly into Option B (POST_VICTORY) & Option A (EVENT)
    const mutList = Object.values(ABYSSAL_MUTATIONS);
    expect(mutList).toHaveLength(6);
    expect(GAME_CATALOGS.mutations).toBe(ABYSSAL_MUTATIONS);
    const postVictoryMuts = mutList.filter((m) => m.source === 'POST_VICTORY');
    const eventMuts = mutList.filter((m) => m.source === 'EVENT');
    expect(postVictoryMuts).toHaveLength(3);
    expect(eventMuts).toHaveLength(3);
    const grantedEventMutationIds = mutationEvents.flatMap((ev) =>
      ev.choices.map((c) => c.outcome.addMutationId).filter((id): id is string => Boolean(id))
    );
    expect(new Set(grantedEventMutationIds)).toEqual(new Set(eventMuts.map((m) => m.id)));
  });
});

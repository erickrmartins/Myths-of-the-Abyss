import { describe, expect, it } from 'vitest';
import { rollUniqueRelic } from '../../src/core/events/relicPool';
import { rollOpeningEchoChoices } from '../../src/core/run/openingEchoes';
import { createRng } from '../../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { buildRunSummary } from '../../src/core/run/runRewardsAndSummary';
import type { RunState } from '../../src/core/types';
import { GAME_CATALOGS } from '../../src/data';

function winActiveCombat(state: RunState): RunState {
  // Deterministic helper for flow integration tests: drain living enemies via high-damage state check or play cards;
  // here we drive PLAY_CARD & END_PLAYER_TURN or validate boss kill directly via buffed test state.
  let cur = state;
  let guard = 0;
  while (cur.phase === 'COMBAT' && cur.activeCombat && guard < 30) {
    guard++;
    for (const card of [...cur.activeCombat.hand]) {
      if (cur.phase !== 'COMBAT' || !cur.activeCombat) break;
      const target = cur.activeCombat.enemies.find((e) => e.hp > 0);
      cur = runReducer(
        cur,
        {
          type: 'PLAY_CARD',
          cardInstanceId: card.instanceId,
          targetEnemyInstanceId: target?.instanceId,
        },
        GAME_CATALOGS
      );
    }
    if (cur.phase === 'COMBAT') {
      cur = runReducer(cur, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
    }
  }
  return cur;
}

describe('runReducer full lifecycle', () => {
  it('progresses from START -> Myth 1 Boss -> DIVINE_CHOICE -> Myth 2 -> Myth 3 Loki -> VICTORY', () => {
    const initial = createInitialRunState(GAME_CATALOGS, 'shadow', 42);
    expect(initial.phase).toBe('START');
    expect(initial.character.maxHp).toBe(10);
    expect(initial.character.gold).toBe(0);

    let state = runReducer(
      initial,
      { type: 'START_RUN', raceId: 'shadow', seed: 42 },
      GAME_CATALOGS
    );
    expect(state.phase).toBe('MAP');
    expect(state.mythOrder.length).toBe(3);
    expect(GAME_CATALOGS.myths[state.mythOrder[0]].category).toBe('MINOR');
    expect(GAME_CATALOGS.myths[state.mythOrder[1]].category).toBe('EPIC');
    expect(GAME_CATALOGS.myths[state.mythOrder[2]].category).toBe('APOCALYPTIC');

    // Super-buff test runner character so deterministic Boss fights finish within 1-2 turns
    state = {
      ...state,
      character: {
        ...state.character,
        hp: 200,
        maxHp: 200,
        stats: { strength: 50, agility: 10, intellect: 50, constitution: 20 },
      },
    };

    // Walk Myth 1 all 10 hexes linearly
    for (let hex = 1; hex <= 10; hex++) {
      expect(state.phase).toBe('MAP');
      const node = state.currentMapNodes.find((n) => n.unlocked)!;
      state = runReducer(
        state,
        { type: 'SELECT_MAP_NODE', nodeId: node.id },
        GAME_CATALOGS
      );

      if (state.phase === 'COMBAT') {
        state = winActiveCombat(state);
        expect(state.phase).toBe('REWARD');
        state = runReducer(state, { type: 'CLAIM_REWARD_GOLD' }, GAME_CATALOGS);
        state = runReducer(state, { type: 'FINISH_REWARD' }, GAME_CATALOGS);
      } else if (state.phase === 'EVENT') {
        const firstChoice = state.eventState!.event.choices[2]; // Torch rest (+4 HP)
        state = runReducer(
          state,
          { type: 'CHOOSE_EVENT_OPTION', choiceId: firstChoice.id },
          GAME_CATALOGS
        );
        state = runReducer(
          state,
          { type: 'ACKNOWLEDGE_EVENT_OUTCOME' },
          GAME_CATALOGS
        );
      } else if (state.phase === 'SHOP') {
        state = runReducer(state, { type: 'LEAVE_SHOP' }, GAME_CATALOGS);
      } else if (state.phase === 'PREPARATION') {
        state = runReducer(
          state,
          { type: 'CHOOSE_PREPARATION_HEAL' },
          GAME_CATALOGS
        );
      }
    }

    // After Myth 1 Boss, REWARD Finish transitions into DIVINE_CHOICE!
    expect(state.phase).toBe('DIVINE_CHOICE');
    expect(state.divineChoices.length).toBe(4);
    state = runReducer(
      state,
      { type: 'CHOOSE_DIVINE_ELEMENT', elementId: state.divineChoices[0].id },
      GAME_CATALOGS
    );

    expect(state.phase).toBe('MAP');
    expect(state.currentMythIndex).toBe(1);
    expect(state.character.hp).toBe(state.character.maxHp);

    // Jump straight to Myth 2 Boss (simulate clearing to Hex 10)
    const myth2Boss = state.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const myth2UnlockedNodes = state.currentMapNodes.map((n) => ({
      ...n,
      unlocked: n.id === myth2Boss.id,
      completed: n.hexNumber < 10,
    }));
    state = {
      ...state,
      currentMapNodes: myth2UnlockedNodes,
      character: {
        ...state.character,
        stats: { strength: 80, agility: 10, intellect: 80, constitution: 21 },
        hp: 210,
        maxHp: 210,
      },
    };
    state = runReducer(
      state,
      { type: 'SELECT_MAP_NODE', nodeId: myth2Boss.id },
      GAME_CATALOGS
    );
    state = winActiveCombat(state);
    expect(state.phase).toBe('REWARD');
    state = runReducer(state, { type: 'FINISH_REWARD' }, GAME_CATALOGS);
    expect(state.phase).toBe('DIVINE_CHOICE');

    state = runReducer(
      state,
      { type: 'CHOOSE_DIVINE_ELEMENT', elementId: state.divineChoices[1].id },
      GAME_CATALOGS
    );
    expect(state.phase).toBe('MAP');
    expect(state.currentMythIndex).toBe(2);

    // Jump straight to Myth 3 Final Boss -> immediate VICTORY, NO DIVINE_CHOICE!
    const myth3Boss = state.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const myth3UnlockedNodes = state.currentMapNodes.map((n) => ({
      ...n,
      unlocked: n.id === myth3Boss.id,
      completed: n.hexNumber < 10,
    }));
    state = {
      ...state,
      currentMapNodes: myth3UnlockedNodes,
      character: {
        ...state.character,
        stats: { strength: 150, agility: 12, intellect: 150, constitution: 22 },
        hp: 220,
        maxHp: 220,
      },
    };
    state = runReducer(
      state,
      { type: 'SELECT_MAP_NODE', nodeId: myth3Boss.id },
      GAME_CATALOGS
    );
    state = winActiveCombat(state);

    expect(state.phase).toBe('VICTORY');
    expect(state.runSummary?.victory).toBe(true);
    expect(state.runSummary?.mythsCleared).toBe(3);

    // Exiting EndRun returns cleanly to START
    state = runReducer(state, { type: 'EXIT_END_RUN' }, GAME_CATALOGS);
    expect(state.phase).toBe('START');
  });

  it('keeps Turn-0 fatal ENEMY_FIRST ambush in COMBAT for review until ACKNOWLEDGE_COMBAT_DEFEAT (#46)', () => {
    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77, openingBonus: 'NONE' },
      GAME_CATALOGS
    );
    const bossNode = state.currentMapNodes.find((n) => n.type === 'BOSS')!;
    // Low HP + low AGI facing fast high-damage Boss -> Turn-0 fatal ambush
    state = {
      ...state,
      character: {
        ...state.character,
        hp: 3,
        stats: { strength: 1, agility: 1, intellect: 1, constitution: 1 },
      },
      currentMapNodes: state.currentMapNodes.map((n) => ({
        ...n,
        unlocked: n.id === bossNode.id,
      })),
    };

    const ambushed = runReducer(
      state,
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(ambushed.phase).toBe('COMBAT');
    expect(ambushed.activeCombat?.outcome).toBe('DEFEAT');
    expect(ambushed.activeCombat?.openingAmbush?.totalHpLost).toBeGreaterThan(0);

    // Cards cannot be played while defeated
    const afterCardAttempt = runReducer(
      ambushed,
      {
        type: 'PLAY_CARD',
        cardInstanceId: ambushed.activeCombat!.hand[0].instanceId,
      },
      GAME_CATALOGS
    );
    expect(afterCardAttempt.phase).toBe('COMBAT');

    // Explicit acknowledgement finishes the run to DEFEAT with runSummary
    const ended = runReducer(
      ambushed,
      { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' },
      GAME_CATALOGS
    );
    expect(ended.phase).toBe('DEFEAT');
    expect(ended.runSummary?.victory).toBe(false);
  });

  it('covers openingBonus, Shop actions, Preparation Gacha, and MAP_BYPASS in runReducer', () => {
    const startGold = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 99),
      { type: 'START_RUN', raceId: 'shadow', seed: 99, openingBonus: 'GOLD' },
      GAME_CATALOGS
    );
    expect(startGold.character.gold).toBe(75);

    const startAgi = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 99),
      { type: 'START_RUN', raceId: 'shadow', seed: 99, openingBonus: 'AGILITY' },
      GAME_CATALOGS
    );
    expect(startAgi.character.stats.agility).toBe(2);

    // Rich state to test Shop + Gacha + MAP_BYPASS
    const shopNode = startAgi.currentMapNodes.find((n) => n.type === 'SHOP')!;
    const bypassRelic = {
      id: 'rel-bypass',
      effectId: 'relic_effect_map_bypass',
      visualId: 'visual_loki_boots',
      name: 'Atalho',
      description: 'Bypass',
      loreText: 'Teste',
      iconPath: './assets/relics/loki_boots.svg',
      hookType: 'MAP_BYPASS' as const,
      remainingUses: 2,
    };
    let s: RunState = {
      ...startAgi,
      character: {
        ...startAgi.character,
        gold: 300,
        relics: [bypassRelic],
      },
    };
    s = runReducer(
      s,
      { type: 'SELECT_MAP_NODE', nodeId: shopNode.id, useBypass: true },
      GAME_CATALOGS
    );
    expect(s.phase).toBe('SHOP');
    expect(s.character.relics[0].remainingUses).toBe(1);

    const cardOffer = s.shopState!.cardOffers[0];
    s = runReducer(s, { type: 'BUY_SHOP_CARD', offerId: cardOffer.offerId }, GAME_CATALOGS);
    expect(s.shopState!.cardOffers[0].sold).toBe(true);

    const relicOffer = s.shopState!.relicOffers[0];
    s = runReducer(s, { type: 'BUY_SHOP_RELIC', offerId: relicOffer.offerId }, GAME_CATALOGS);
    expect(s.shopState!.relicOffers[0].sold).toBe(true);

    const deckBeforeRemove = s.character.deck.length;
    s = runReducer(s, { type: 'REMOVE_SHOP_CARD', deckIndex: 0 }, GAME_CATALOGS);
    expect(s.character.deck.length).toBe(deckBeforeRemove - 1);
    s = runReducer(s, { type: 'LEAVE_SHOP' }, GAME_CATALOGS);
    expect(s.phase).toBe('MAP');

    // Enter Preparation Gacha via bypass
    const prepNode = s.currentMapNodes.find((n) => n.type === 'PREPARATION')!;
    s = runReducer(
      s,
      { type: 'SELECT_MAP_NODE', nodeId: prepNode.id, useBypass: true },
      GAME_CATALOGS
    );
    expect(s.phase).toBe('PREPARATION');
    s = runReducer(s, { type: 'CHOOSE_PREPARATION_GACHA', discardDeckIndex: 0 }, GAME_CATALOGS);
    expect(s.preparationState?.gachaFeedback?.resolved).toBe(true);
    s = runReducer(s, { type: 'DISMISS_PREPARATION_FEEDBACK' }, GAME_CATALOGS);
    expect(s.phase).toBe('MAP');
  });

  it('tracks clearedMythIds and applies optional post-victory challengePacts without passive buffs (#36)', () => {
    const startWithPacts = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 105),
      {
        type: 'START_RUN',
        raceId: 'shadow',
        seed: 105,
        challengePactIds: ['PACT_ESCORT', 'PACT_HASTE'],
      },
      GAME_CATALOGS
    );
    expect(startWithPacts.challengePactIds).toEqual(['PACT_ESCORT', 'PACT_HASTE']);
    // No permanent player stat inflation
    expect(startWithPacts.character.stats).toEqual({
      strength: 1,
      agility: 1,
      intellect: 1,
      constitution: 1,
    });
    expect(startWithPacts.character.maxHp).toBe(10);

    const bossNode = startWithPacts.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const bossDef = GAME_CATALOGS.enemies[GAME_CATALOGS.myths[startWithPacts.mythOrder[0]].bossEnemyId];
    const unlockedBoss = {
      ...startWithPacts,
      battlesInCurrentMyth: 5,
      currentMapNodes: startWithPacts.currentMapNodes.map((n) => ({
        ...n,
        unlocked: n.id === bossNode.id,
      })),
    };
    const inBoss = runReducer(unlockedBoss, { type: 'SELECT_MAP_NODE', nodeId: bossNode.id }, GAME_CATALOGS);
    const enemy = inBoss.activeCombat!.enemies[0];
    expect(enemy.maxHp).toBe(Math.ceil(bossDef.maxHp * 1.25));
    expect(enemy.statuses.STRENGTH).toBe(1);
    expect(enemy.agility).toBe(bossDef.agility + 1);
    expect(
      inBoss.activeCombat!.log.some((entry) => entry.includes('guardam a passagem'))
    ).toBe(false);

    // #31 & #99: Entering Boss with < 5 battles spawns 1 Elite + 1 Basic escort and logs diegetic narrative
    const unlockedEscortBoss = { ...unlockedBoss, battlesInCurrentMyth: 2 };
    const inEscortBoss = runReducer(
      unlockedEscortBoss,
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(inEscortBoss.activeCombat!.enemies.length).toBe(3);
    expect(
      inEscortBoss.activeCombat!.log.some(
        (entry) =>
          entry.includes('2/5 batalhas') && entry.includes('guardam a passagem')
      )
    ).toBe(true);

    // #22: Defeat RunSummary stores actual culprit defeatContext instead of always defaulting to Boss
    const ackDefeat = runReducer(
      {
        ...inEscortBoss,
        activeCombat: {
          ...inEscortBoss.activeCombat!,
          outcome: 'DEFEAT',
          defeatedByEnemyInstanceId: inEscortBoss.activeCombat!.enemies[1].instanceId,
        },
      },
      { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' },
      GAME_CATALOGS
    );
    expect(ackDefeat.phase).toBe('DEFEAT');
    expect(ackDefeat.runSummary?.defeatContext?.enemyId).toBe(
      inEscortBoss.activeCombat!.enemies[1].definitionId
    );
    expect(ackDefeat.runSummary?.defeatContext?.mythId).toBeTruthy();
  });

  it('transitions directly to REWARD when ON_COMBAT_START defeats all enemies on Turn 0 (#51)', () => {
    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );
    const bladeRelic = {
      id: 'rel-blade',
      effectId: 'relic_effect_ambush_damage',
      visualId: 'visual_daedalus_gear',
      name: 'Lâmina Oculta',
      description: '5 AoE start',
      loreText: 'Teste',
      iconPath: './assets/relics/daedalus_gear.svg',
      hookType: 'COMBAT_HOOK' as const,
    };
    const hex1 = state.currentMapNodes.find((n) => n.hexNumber === 1)!;
    state = {
      ...state,
      character: {
        ...state.character,
        relics: [
          bladeRelic,
          { ...bladeRelic, id: 'rel-blade-2' },
          { ...bladeRelic, id: 'rel-blade-3' },
          { ...bladeRelic, id: 'rel-blade-4' },
          { ...bladeRelic, id: 'rel-blade-5' },
        ],
      },
      currentMapNodes: state.currentMapNodes.map((n) =>
        n.id === hex1.id ? { ...n, enemyIds: ['tributo_perdido'] } : n
      ),
    };

    const entered = runReducer(
      state,
      { type: 'SELECT_MAP_NODE', nodeId: hex1.id },
      GAME_CATALOGS
    );
    expect(entered.phase).toBe('REWARD');
    expect(entered.pendingReward).not.toBeNull();
    expect(entered.totalBattlesWon).toBe(1);
  });

  it('tracks defeatedByEnemyInstanceId on non-boss combat defeat and preserves eventState on lethal events (#47)', () => {
    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 42),
      { type: 'START_RUN', raceId: 'shadow', seed: 42 },
      GAME_CATALOGS
    );
    const hex1 = state.currentMapNodes.find((n) => n.hexNumber === 1)!;
    state = {
      ...state,
      character: { ...state.character, hp: 1 },
      currentMapNodes: state.currentMapNodes.map((n) =>
        n.id === hex1.id ? { ...n, enemyIds: ['guarda_cretense'] } : n
      ),
    };
    state = runReducer(state, { type: 'SELECT_MAP_NODE', nodeId: hex1.id }, GAME_CATALOGS);
    expect(state.phase).toBe('COMBAT');

    let guard = 0;
    while (state.phase === 'COMBAT' && state.activeCombat?.outcome === 'ONGOING' && guard < 5) {
      guard++;
      state = runReducer(state, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
    }
    expect(state.phase).toBe('DEFEAT');
    const culprit = state.activeCombat?.enemies.find(
      (e) => e.instanceId === state.activeCombat?.defeatedByEnemyInstanceId
    );
    expect(culprit?.definitionId).toBe('guarda_cretense');
    expect(culprit?.name).toBe('Guarda Cretense');

    const eventRun = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 55),
      { type: 'START_RUN', raceId: 'shadow', seed: 55 },
      GAME_CATALOGS
    );
    const ragnarok = GAME_CATALOGS.myths.myth_ragnarok;
    const jormungandr = GAME_CATALOGS.events.event_jormungandr;
    const fatalChoice = jormungandr.choices[0];
    const inEventState = {
      ...eventRun,
      mythOrder: [ragnarok.id],
      currentMythIndex: 0,
      phase: 'EVENT' as const,
      character: { ...eventRun.character, hp: 1 },
      eventState: { event: jormungandr },
    };
    const afterEventDefeat = runReducer(
      inEventState,
      { type: 'CHOOSE_EVENT_OPTION', choiceId: fatalChoice.id },
      GAME_CATALOGS
    );
    expect(afterEventDefeat.phase).toBe('DEFEAT');
    expect(afterEventDefeat.eventState?.event.id).toBe('event_jormungandr');
    expect(afterEventDefeat.eventState?.selectedChoiceId).toBe(fatalChoice.id);
  });

  it('scales combat gold rewards across Myth categories and grants multi-enemy bonus (#60)', () => {
    const start = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77 },
      GAME_CATALOGS
    );

    const resolveSoloRewardGold = (
      mythId: 'myth_daedalus' | 'myth_odyssey' | 'myth_ragnarok',
      enemyCount: number
    ) => {
      const myth = GAME_CATALOGS.myths[mythId];
      const oneHpEnemy = {
        ...GAME_CATALOGS.enemies[myth.basicEnemyIds[0]],
        id: 'weak_test_enemy',
        maxHp: 1,
        agility: 1,
      };
      const modifiedCatalogs = {
        ...GAME_CATALOGS,
        enemies: {
          ...GAME_CATALOGS.enemies,
          weak_test_enemy: oneHpEnemy,
        },
      };
      const hex = start.currentMapNodes[0];
      const setupState = {
        ...start,
        mythOrder: [myth.id, 'myth_ragnarok'],
        currentMythIndex: 0,
        character: {
          ...start.character,
          deck: Array.from({ length: 5 }, (_, idx) => ({
            uid: `rf-${idx + 1}-starter_strike`,
            cardId: 'starter_strike',
          })),
        },
        currentMapNodes: start.currentMapNodes.map((n) =>
          n.id === hex.id
            ? {
                ...n,
                unlocked: true,
                enemyIds: Array.from({ length: enemyCount }, () => 'weak_test_enemy'),
              }
            : n
        ),
      };
      let st = runReducer(
        setupState,
        { type: 'SELECT_MAP_NODE', nodeId: hex.id },
        modifiedCatalogs
      );
      st = runReducer(
        st,
        {
          type: 'PLAY_CARD',
          cardInstanceId: st.activeCombat!.hand[0].instanceId,
          targetEnemyInstanceId: st.activeCombat!.enemies[0].instanceId,
        },
        modifiedCatalogs
      );
      if (enemyCount > 1 && st.phase === 'COMBAT') {
        st = runReducer(
          st,
          {
            type: 'PLAY_CARD',
            cardInstanceId: st.activeCombat!.hand[0].instanceId,
            targetEnemyInstanceId: st.activeCombat!.enemies.find((e) => e.hp > 0)!.instanceId,
          },
          modifiedCatalogs
        );
      }
      return st.pendingReward?.gold ?? 0;
    };

    const minorSolo = resolveSoloRewardGold('myth_daedalus', 1);
    const minorDouble = resolveSoloRewardGold('myth_daedalus', 2);
    const epicSolo = resolveSoloRewardGold('myth_odyssey', 1);
    const apocalypticSolo = resolveSoloRewardGold('myth_ragnarok', 1);

    expect(minorSolo).toBeGreaterThanOrEqual(15);
    expect(minorSolo).toBeLessThanOrEqual(25);
    expect(minorDouble).toBe(minorSolo + 6);
    expect(epicSolo).toBe(minorSolo + 8);
    expect(apocalypticSolo).toBe(minorSolo + 14);
  });

  it('rejects duplicate/stale END_PLAYER_TURN and PLAY_CARD dispatches via expectedTurn guard (#41)', () => {
    const base = createInitialRunState(GAME_CATALOGS, 'shadow', 321);
    const start = runReducer(
      base,
      { type: 'START_RUN', raceId: 'shadow', seed: 321 },
      GAME_CATALOGS
    );
    const combatHex = start.currentMapNodes.find((n) => n.hexNumber === 1)!;
    const inCombat = runReducer(
      start,
      { type: 'SELECT_MAP_NODE', nodeId: combatHex.id },
      GAME_CATALOGS
    );
    const currentTurn = inCombat.activeCombat!.turn;
    const firstCardId = inCombat.activeCombat!.hand[0].instanceId;

    // Duplicate PLAY_CARD on same cardInstanceId leaves second call as no-op
    const afterPlay1 = runReducer(
      inCombat,
      {
        type: 'PLAY_CARD',
        cardInstanceId: firstCardId,
        targetEnemyInstanceId: inCombat.activeCombat!.enemies[0].instanceId,
      },
      GAME_CATALOGS
    );
    const afterPlay2 = runReducer(
      afterPlay1,
      {
        type: 'PLAY_CARD',
        cardInstanceId: firstCardId,
        targetEnemyInstanceId: afterPlay1.activeCombat!.enemies[0].instanceId,
      },
      GAME_CATALOGS
    );
    expect(afterPlay2).toBe(afterPlay1);

    // Valid END_PLAYER_TURN advances once; stale expectedTurn from previous turn is ignored
    const afterEndTurn = runReducer(
      afterPlay1,
      { type: 'END_PLAYER_TURN', expectedTurn: currentTurn },
      GAME_CATALOGS
    );
    if (afterEndTurn.phase === 'COMBAT' && afterEndTurn.activeCombat?.outcome === 'ONGOING') {
      expect(afterEndTurn.activeCombat.turn).toBe(currentTurn + 1);
      if (afterEndTurn.activeCombat.turn === currentTurn + 1) {
        const staleRetry = runReducer(
          afterEndTurn,
          { type: 'END_PLAYER_TURN', expectedTurn: currentTurn },
          GAME_CATALOGS
        );
        expect(staleRetry).toBe(afterEndTurn);
      }
    }
  });

  it('heals up to +8 HP after fast non-boss victories (<= 3 turns) (#97)', () => {
    const base = createInitialRunState(GAME_CATALOGS, 'shadow', 777);
    let state = runReducer(base, { type: 'START_RUN', raceId: 'shadow', seed: 777 }, GAME_CATALOGS);
    const combatHex = state.currentMapNodes.find((n) => n.hexNumber === 1)!;
    state = runReducer(state, { type: 'SELECT_MAP_NODE', nodeId: combatHex.id }, GAME_CATALOGS);

    const active = state.activeCombat!;
    state = {
      ...state,
      character: { ...state.character, hp: 2, maxHp: 10 },
      activeCombat: {
        ...active,
        turn: 2,
        isBossCombat: false,
        enemies: active.enemies.map((e, i) => (i === 0 ? { ...e, hp: 1 } : { ...e, hp: 0 })),
      },
    };
    const strike = state.activeCombat!.hand.find((c) => c.definition.type === 'ATTACK')!;
    const won = runReducer(
      state,
      {
        type: 'PLAY_CARD',
        cardInstanceId: strike.instanceId,
        targetEnemyInstanceId: state.activeCombat!.enemies[0].instanceId,
      },
      GAME_CATALOGS
    );
    expect(won.phase).toBe('REWARD');
    expect(won.character.hp).toBe(10); // 2 + 8 fast-win sustain clamped at maxHp
  });

  it('populates defeatContext.source (ENEMY, BOSS, EVENT) and eventId in buildRunSummary and runReducer (#114)', () => {
    const base = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 88),
      { type: 'START_RUN', raceId: 'shadow', seed: 88 },
      GAME_CATALOGS
    );

    // 1) ENEMY defeat via combat
    const hex1 = base.currentMapNodes.find((n) => n.hexNumber === 1)!;
    let enemyState: RunState = {
      ...base,
      character: { ...base.character, hp: 1 },
      currentMapNodes: base.currentMapNodes.map((n) =>
        n.id === hex1.id ? { ...n, unlocked: true, enemyIds: ['guarda_cretense'] } : n
      ),
    };
    enemyState = runReducer(enemyState, { type: 'SELECT_MAP_NODE', nodeId: hex1.id }, GAME_CATALOGS);
    let guard = 0;
    while (enemyState.phase === 'COMBAT' && guard < 10) {
      guard++;
      if (enemyState.activeCombat?.outcome === 'DEFEAT') {
        enemyState = runReducer(enemyState, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, GAME_CATALOGS);
      } else {
        enemyState = runReducer(enemyState, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
      }
    }
    expect(enemyState.phase).toBe('DEFEAT');
    expect(enemyState.runSummary?.defeatContext).toEqual({
      mythId: enemyState.mythOrder[0],
      enemyId: 'guarda_cretense',
      enemyName: GAME_CATALOGS.enemies.guarda_cretense.name,
      source: 'ENEMY',
    });
    expect(buildRunSummary(enemyState, false).defeatContext).toEqual(
      enemyState.runSummary?.defeatContext
    );

    // 2) BOSS defeat via combat (direct boss node)
    const bossNode = base.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const expectedBossId = GAME_CATALOGS.myths[base.mythOrder[0]].bossEnemyId;
    let bossState: RunState = {
      ...base,
      battlesInCurrentMyth: 5,
      character: { ...base.character, hp: 1 },
      currentMapNodes: base.currentMapNodes.map((n) =>
        n.id === bossNode.id ? { ...n, unlocked: true } : n
      ),
    };
    bossState = runReducer(bossState, { type: 'SELECT_MAP_NODE', nodeId: bossNode.id }, GAME_CATALOGS);
    guard = 0;
    while (bossState.phase === 'COMBAT' && guard < 10) {
      guard++;
      if (bossState.activeCombat?.outcome === 'DEFEAT') {
        bossState = runReducer(bossState, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, GAME_CATALOGS);
      } else {
        bossState = runReducer(bossState, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
      }
    }
    expect(bossState.phase).toBe('DEFEAT');
    expect(bossState.runSummary?.defeatContext?.source).toBe('BOSS');
    expect(bossState.runSummary?.defeatContext?.enemyId).toBe(expectedBossId);
    expect(buildRunSummary(bossState, false).defeatContext).toEqual(
      bossState.runSummary?.defeatContext
    );

    // 3) EVENT defeat via runReducer + eventId fallback via buildRunSummary
    const ragnarok = GAME_CATALOGS.myths.myth_ragnarok;
    const jormungandr = GAME_CATALOGS.events.event_jormungandr;
    const eventNode = base.currentMapNodes.find((n) => n.type === 'EVENT') ?? {
      ...hex1,
      id: 'node-event-test',
      type: 'EVENT' as const,
      label: jormungandr.title,
      eventId: jormungandr.id,
    };
    const lethalEventRun = runReducer(
      {
        ...base,
        mythOrder: [ragnarok.id],
        currentMythIndex: 0,
        phase: 'EVENT',
        currentNodeId: eventNode.id,
        currentMapNodes: [eventNode],
        character: { ...base.character, hp: 1 },
        eventState: { event: jormungandr },
      },
      { type: 'CHOOSE_EVENT_OPTION', choiceId: jormungandr.choices[0].id },
      GAME_CATALOGS
    );
    expect(lethalEventRun.phase).toBe('DEFEAT');
    expect(lethalEventRun.runSummary?.defeatContext).toEqual({
      mythId: ragnarok.id,
      eventId: 'event_jormungandr',
      eventTitle: jormungandr.title,
      source: 'EVENT',
    });

    // Fallback when eventState is absent but currentNode is EVENT
    const eventFallbackSummary = buildRunSummary(
      {
        ...lethalEventRun,
        activeCombat: null,
        eventState: null,
        currentNodeId: eventNode.id,
        currentMapNodes: [{ ...eventNode, eventId: 'event_jormungandr' }],
      },
      false
    );
    expect(eventFallbackSummary.defeatContext).toEqual({
      mythId: ragnarok.id,
      eventId: 'event_jormungandr',
      eventTitle: eventNode.label,
      source: 'EVENT',
    });

    // Fallback when activeCombat is absent on BOSS vs COMBAT node
    const bossFallbackSummary = buildRunSummary(
      {
        ...base,
        activeCombat: null,
        eventState: null,
        currentNodeId: bossNode.id,
        currentMapNodes: [{ ...bossNode, enemyIds: [expectedBossId] }],
      },
      false
    );
    expect(bossFallbackSummary.defeatContext?.source).toBe('BOSS');
    expect(bossFallbackSummary.defeatContext?.enemyId).toBe(expectedBossId);

    const enemyFallbackSummary = buildRunSummary(
      {
        ...base,
        activeCombat: null,
        eventState: null,
        currentNodeId: hex1.id,
        currentMapNodes: [{ ...hex1, enemyIds: ['guarda_cretense'] }],
      },
      false
    );
    expect(enemyFallbackSummary.defeatContext?.source).toBe('ENEMY');
    expect(enemyFallbackSummary.defeatContext?.enemyId).toBe('guarda_cretense');
  });

  it('draws 2 deterministic Opening Echoes per seed without altering mythOrder or map nodes (#108)', () => {
    const drawA = rollOpeningEchoChoices(42, GAME_CATALOGS, 2);
    const drawB = rollOpeningEchoChoices(42, GAME_CATALOGS, 2);
    expect(drawA).toHaveLength(2);
    expect(drawA.map((e) => e.id)).toEqual(drawB.map((e) => e.id));
    expect(drawA[0].id).not.toBe(drawA[1].id);
    for (const echo of drawA) {
      expect(GAME_CATALOGS.openingEchoes?.[echo.id]).toBeDefined();
    }

    const seenPairs = new Set<string>();
    for (let s = 1; s <= 15; s++) {
      const choices = rollOpeningEchoChoices(s, GAME_CATALOGS);
      expect(choices).toHaveLength(2);
      expect(choices[0].id).not.toBe(choices[1].id);
      seenPairs.add(choices.map((c) => c.id).join(','));
    }
    expect(seenPairs.size).toBeGreaterThan(1);

    const baseline = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77, openingBonus: 'NONE' },
      GAME_CATALOGS
    );
    const goldRun = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77, openingBonus: 'GOLD' },
      GAME_CATALOGS
    );
    const agilityRun = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77, openingBonus: 'AGILITY' },
      GAME_CATALOGS
    );

    expect(goldRun.mythOrder).toEqual(baseline.mythOrder);
    expect(goldRun.currentMapNodes).toEqual(baseline.currentMapNodes);
    expect(goldRun.rng).toEqual(baseline.rng);

    expect(agilityRun.mythOrder).toEqual(baseline.mythOrder);
    expect(agilityRun.currentMapNodes).toEqual(baseline.currentMapNodes);
    expect(agilityRun.rng).toEqual(baseline.rng);

    for (const echoId of Object.keys(GAME_CATALOGS.openingEchoes ?? {})) {
      const echoRun = runReducer(
        createInitialRunState(GAME_CATALOGS, 'shadow', 77),
        { type: 'START_RUN', raceId: 'shadow', seed: 77, openingEchoId: echoId },
        GAME_CATALOGS
      );
      expect(echoRun.mythOrder).toEqual(baseline.mythOrder);
      expect(echoRun.currentMapNodes).toEqual(baseline.currentMapNodes);
      expect(echoRun.rng).toEqual(baseline.rng);
    }
  });

  it('applies all 8 Opening Echo mutations accurately and keeps Echo relics unique (#108)', () => {
    const startWithEcho = (echoId: string, seed = 123) =>
      runReducer(
        createInitialRunState(GAME_CATALOGS, 'shadow', seed),
        { type: 'START_RUN', raceId: 'shadow', seed, openingEchoId: echoId },
        GAME_CATALOGS
      );

    const countCard = (state: RunState, cardId: string) =>
      state.character.deck.filter((c) => c.cardId === cardId).length;

    const assertInvariants = (state: RunState) => {
      expect(state.character.hp).toBeGreaterThanOrEqual(1);
      expect(state.character.maxHp).toBeGreaterThanOrEqual(1);
      expect(state.character.hp).toBeLessThanOrEqual(state.character.maxHp);
      expect(state.character.gold).toBeGreaterThanOrEqual(0);
      expect(state.character.stats.strength).toBeGreaterThanOrEqual(1);
      expect(state.character.stats.agility).toBeGreaterThanOrEqual(1);
      expect(state.character.stats.intellect).toBeGreaterThanOrEqual(1);
      expect(state.character.stats.constitution).toBeGreaterThanOrEqual(1);
      expect(state.character.deck.length).toBeGreaterThanOrEqual(1);
    };

    // 1) echo_domain_fragment: -1 starter_strike, -1 starter_defend, +1 random card from firstMyth
    const domain = startWithEcho('echo_domain_fragment', 123);
    const domainFirstMyth = GAME_CATALOGS.myths[domain.mythOrder[0]];
    assertInvariants(domain);
    expect(domain.character.deck).toHaveLength(7);
    expect(countCard(domain, 'starter_strike')).toBe(2);
    expect(countCard(domain, 'starter_defend')).toBe(2);
    expect(
      domain.character.deck.some((c) => domainFirstMyth.cardPoolIds.includes(c.cardId))
    ).toBe(true);
    expect(domain.character.hp).toBe(10);
    expect(domain.character.maxHp).toBe(10);

    // 2) echo_fractured_oath: 1 unique relic from firstMyth, -2 maxHp & -3 hp (5/8), tracks usedRelicEffectIds
    const oath = startWithEcho('echo_fractured_oath', 123);
    const oathRepeat = startWithEcho('echo_fractured_oath', 123);
    const oathFirstMyth = GAME_CATALOGS.myths[oath.mythOrder[0]];
    assertInvariants(oath);
    expect(oath.character.hp).toBe(5);
    expect(oath.character.maxHp).toBe(8);
    expect(oath.character.relics).toHaveLength(1);
    const grantedRelic = oath.character.relics[0];
    expect(grantedRelic).toEqual(oathRepeat.character.relics[0]);
    expect(oathFirstMyth.relicVisualIds).toContain(grantedRelic.visualId);
    expect(oath.usedRelicEffectIds).toEqual([grantedRelic.effectId]);
    for (let i = 0; i < 10; i++) {
      const nextRoll = rollUniqueRelic(
        oathFirstMyth,
        oath.usedRelicEffectIds,
        oath.character.relics.map((r) => r.visualId),
        GAME_CATALOGS,
        createRng(500 + i)
      );
      expect(nextRoll).not.toBeNull();
      expect(nextRoll!.relic.effectId).not.toBe(grantedRelic.effectId);
    }

    // 3) echo_ancient_eye: -1 starter_strike (7 cards), 9/10 HP
    const eye = startWithEcho('echo_ancient_eye', 123);
    assertInvariants(eye);
    expect(eye.character.deck).toHaveLength(7);
    expect(countCard(eye, 'starter_strike')).toBe(2);
    expect(eye.character.hp).toBe(9);
    expect(eye.character.maxHp).toBe(10);

    // 4) echo_berserk_spark: +1 Strength, +25 Gold, 8/8 HP (maxHpDelta: -2)
    const spark = startWithEcho('echo_berserk_spark', 123);
    assertInvariants(spark);
    expect(spark.character.stats.strength).toBe(2);
    expect(spark.character.gold).toBe(25);
    expect(spark.character.hp).toBe(8);
    expect(spark.character.maxHp).toBe(8);

    // 5) echo_mist_scholar: +1 Intellect, +25 Gold, 8/10 HP
    const mist = startWithEcho('echo_mist_scholar', 123);
    assertInvariants(mist);
    expect(mist.character.stats.intellect).toBe(2);
    expect(mist.character.gold).toBe(25);
    expect(mist.character.hp).toBe(8);
    expect(mist.character.maxHp).toBe(10);

    // 6) echo_ferryman_toll: +110 Gold, 6/10 HP (-4 HP)
    const toll = startWithEcho('echo_ferryman_toll', 123);
    assertInvariants(toll);
    expect(toll.character.gold).toBe(110);
    expect(toll.character.hp).toBe(6);
    expect(toll.character.maxHp).toBe(10);

    // 7) echo_vital_anchor: +4 maxHp, +4 hp (14/14 HP), +1 starter_strike (9 cards)
    const anchor = startWithEcho('echo_vital_anchor', 123);
    assertInvariants(anchor);
    expect(anchor.character.maxHp).toBe(14);
    expect(anchor.character.hp).toBe(14);
    expect(anchor.character.deck).toHaveLength(9);
    expect(countCard(anchor, 'starter_strike')).toBe(4);

    // 8) echo_whispering_blade: +1 random card from firstMyth (9 cards), +30 Gold, 8/10 HP
    const blade = startWithEcho('echo_whispering_blade', 123);
    const bladeFirstMyth = GAME_CATALOGS.myths[blade.mythOrder[0]];
    assertInvariants(blade);
    expect(blade.character.deck).toHaveLength(9);
    expect(
      blade.character.deck.some((c) => bladeFirstMyth.cardPoolIds.includes(c.cardId))
    ).toBe(true);
    expect(blade.character.gold).toBe(30);
    expect(blade.character.hp).toBe(8);
    expect(blade.character.maxHp).toBe(10);

    // Unknown openingEchoId or prototype keys fall back cleanly without mutating character
    for (const invalidId of ['echo_does_not_exist', 'toString', 'constructor']) {
      const fallbackEcho = startWithEcho(invalidId, 123);
      expect(fallbackEcho.character.hp).toBe(10);
      expect(fallbackEcho.character.maxHp).toBe(10);
      expect(fallbackEcho.character.gold).toBe(0);
      expect(fallbackEcho.character.deck).toHaveLength(8);
    }

    // Echo maxHpDelta (-2 and +4) stays preserved across Myth -> Divine Choice transitions (#52 + #108)
    const afterSparkMyth1 = runReducer(
      { ...spark, phase: 'DIVINE_CHOICE', divineChoices: [GAME_CATALOGS.divineElements.deity_hephaestus] },
      { type: 'CHOOSE_DIVINE_ELEMENT', elementId: 'deity_hephaestus' },
      GAME_CATALOGS
    );
    expect(afterSparkMyth1.character.stats.constitution).toBe(2);
    expect(afterSparkMyth1.character.maxHp).toBe(18);
    expect(afterSparkMyth1.character.hp).toBe(18);

    const afterAnchorMyth1 = runReducer(
      { ...anchor, phase: 'DIVINE_CHOICE', divineChoices: [GAME_CATALOGS.divineElements.deity_hephaestus] },
      { type: 'CHOOSE_DIVINE_ELEMENT', elementId: 'deity_hephaestus' },
      GAME_CATALOGS
    );
    expect(afterAnchorMyth1.character.stats.constitution).toBe(2);
    expect(afterAnchorMyth1.character.maxHp).toBe(24);
    expect(afterAnchorMyth1.character.hp).toBe(24);
  });

  it('applies all 7 post-victory Challenge Pacts declaratively without hardcoding (#121)', () => {
    const startPactRun = (pactIds: string[]) =>
      runReducer(
        createInitialRunState(GAME_CATALOGS, 'shadow', 77),
        {
          type: 'START_RUN',
          raceId: 'shadow',
          seed: 77,
          challengePactIds: pactIds,
        },
        GAME_CATALOGS
      );

    // 1. PACT_TAX: +25% prices in Shop (removal 40 -> 50, reroll 15 -> 19, relic 75 -> 94)
    let taxState = startPactRun(['PACT_TAX']);
    const shopNode = taxState.currentMapNodes.find((n) => n.type === 'SHOP')!;
    taxState = {
      ...taxState,
      currentMapNodes: taxState.currentMapNodes.map((n) =>
        n.id === shopNode.id ? { ...n, unlocked: true } : n
      ),
    };
    const inTaxShop = runReducer(
      taxState,
      { type: 'SELECT_MAP_NODE', nodeId: shopNode.id },
      GAME_CATALOGS
    );
    expect(inTaxShop.shopState?.cardRemovalPrice).toBe(50);
    expect(inTaxShop.shopState?.rerollPrice).toBe(19);
    expect(inTaxShop.shopState?.relicOffers[0]?.price).toBe(94);

    // 2. PACT_FRUGAL_SHRINE: Hex 9 heals 15% of maxHp (instead of 25%)
    let shrineState = startPactRun(['PACT_FRUGAL_SHRINE']);
    const prepNode = shrineState.currentMapNodes.find((n) => n.type === 'PREPARATION')!;
    shrineState = {
      ...shrineState,
      character: { ...shrineState.character, hp: 5, maxHp: 20 },
      currentMapNodes: shrineState.currentMapNodes.map((n) =>
        n.id === prepNode.id ? { ...n, unlocked: true } : n
      ),
    };
    const inPrep = runReducer(
      shrineState,
      { type: 'SELECT_MAP_NODE', nodeId: prepNode.id },
      GAME_CATALOGS
    );
    const healed = runReducer(inPrep, { type: 'CHOOSE_PREPARATION_HEAL' }, GAME_CATALOGS);
    expect(healed.character.hp).toBe(8); // 5 + ceil(20 * 0.15) = 8 (instead of 10)

    // 3. PACT_ARMORED_ELITES: Elites start combat with +8 Block
    let eliteState = startPactRun(['PACT_ARMORED_ELITES']);
    const eliteNode = eliteState.currentMapNodes.find((n) => n.type === 'ELITE')!;
    eliteState = {
      ...eliteState,
      character: {
        ...eliteState.character,
        stats: { ...eliteState.character.stats, agility: 6 },
      },
      currentMapNodes: eliteState.currentMapNodes.map((n) =>
        n.id === eliteNode.id ? { ...n, unlocked: true } : n
      ),
    };
    const inElite = runReducer(
      eliteState,
      { type: 'SELECT_MAP_NODE', nodeId: eliteNode.id },
      GAME_CATALOGS
    );
    expect(inElite.activeCombat?.enemies[0].block).toBe(8);

    // 4. PACT_LONG_MARCH: 5 battles still brings escort; 6 battles faces pure Boss
    let marchState = startPactRun(['PACT_LONG_MARCH']);
    const bossNode = marchState.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const with5Battles = runReducer(
      {
        ...marchState,
        battlesInCurrentMyth: 5,
        currentMapNodes: marchState.currentMapNodes.map((n) =>
          n.id === bossNode.id ? { ...n, unlocked: true } : n
        ),
      },
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(with5Battles.activeCombat?.enemies.length).toBeGreaterThan(1);

    const with6Battles = runReducer(
      {
        ...marchState,
        battlesInCurrentMyth: 6,
        currentMapNodes: marchState.currentMapNodes.map((n) =>
          n.id === bossNode.id ? { ...n, unlocked: true } : n
        ),
      },
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(with6Battles.activeCombat?.enemies).toHaveLength(1);

    // 5. PACT_ABYSSAL_FURY + PACT_HASTE + PACT_ESCORT stack cleanly
    let furyState = startPactRun(['PACT_ABYSSAL_FURY', 'PACT_HASTE']);
    const baseBossHp = GAME_CATALOGS.enemies[GAME_CATALOGS.myths[furyState.mythOrder[0]].bossEnemyId].maxHp;
    const baseBossAgi = GAME_CATALOGS.enemies[GAME_CATALOGS.myths[furyState.mythOrder[0]].bossEnemyId].agility;
    const furyBoss = runReducer(
      {
        ...furyState,
        battlesInCurrentMyth: 5,
        character: { ...furyState.character, stats: { ...furyState.character.stats, agility: 8 } },
        currentMapNodes: furyState.currentMapNodes.map((n) =>
          n.id === bossNode.id ? { ...n, unlocked: true } : n
        ),
      },
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(furyBoss.activeCombat?.enemies[0].maxHp).toBe(Math.ceil(baseBossHp * 1.1));
    expect(furyBoss.activeCombat?.enemies[0].statuses.STRENGTH).toBe(1);
    expect(furyBoss.activeCombat?.enemies[0].agility).toBe(baseBossAgi + 1);
  });
});

import { describe, expect, it } from 'vitest';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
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
          deck: Array.from({ length: 5 }, () => GAME_CATALOGS.cards.starter_strike),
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
});

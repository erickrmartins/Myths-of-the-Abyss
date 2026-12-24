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

    // Jump straight to Myth 3 Final Boss (Loki) -> immediate VICTORY, NO DIVINE_CHOICE!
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
});

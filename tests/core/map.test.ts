import { describe, expect, it } from 'vitest';
import {
  buildMythMapNodes,
  canSelectMapNode,
  completeMapNode,
  consumeMapBypassUse,
  hasAvailableMapBypass,
} from '../../src/core/map/mapEngine';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import type { CharacterState } from '../../src/core/types';
import { GAME_CATALOGS, MYTHS } from '../../src/data';

function makeCharWithBypass(uses = 3): CharacterState {
  return {
    raceId: 'shadow',
    hp: 10,
    maxHp: 10,
    gold: 0,
    stats: { strength: 1, agility: 1, intellect: 1, constitution: 1 },
    deck: [],
    divineElementIds: [],
    relics: [
      {
        id: 'bypass-test',
        effectId: 'relic_effect_map_bypass',
        visualId: 'visual_loki_boots',
        name: 'Sapatos de Loki',
        description: 'Bypass 3x',
        loreText: 'Test',
        iconPath: './assets/relics/loki_boots.svg',
        hookType: 'MAP_BYPASS',
        remainingUses: uses,
      },
    ],
    mutationIds: [],
  };
}

describe('mapEngine', () => {
  it('unlocks branched nextNodeIds (Hex 1 -> Hex 2 and Hex 3) and locks unchosen branch upon advancing', () => {
    let nodes = buildMythMapNodes(MYTHS.myth_daedalus);
    expect(nodes[0].unlocked).toBe(true);
    expect(nodes[1].unlocked).toBe(false);
    expect(nodes[2].unlocked).toBe(false);

    nodes = completeMapNode(nodes, nodes[0].id);
    expect(nodes[0].completed).toBe(true);
    expect(nodes[1].unlocked).toBe(true);
    expect(nodes[2].unlocked).toBe(true);

    nodes = completeMapNode(nodes, nodes[2].id);
    expect(nodes[1].unlocked).toBe(false);
    expect(nodes[2].completed).toBe(true);
  });

  it('spawns 2 copies of the myth Elite alongside the Boss when battlesInCurrentMyth < 5', () => {
    let state = createInitialRunState(GAME_CATALOGS, 'shadow', 77);
    state = runReducer(state, { type: 'START_RUN', raceId: 'shadow', seed: 77 }, GAME_CATALOGS);
    const bossNode = state.currentMapNodes.find((n) => n.type === 'BOSS')!;
    state = {
      ...state,
      battlesInCurrentMyth: 2,
      character: { ...state.character, hp: 50, maxHp: 50 },
      currentMapNodes: state.currentMapNodes.map((n) => ({
        ...n,
        unlocked: n.id === bossNode.id,
        completed: n.hexNumber < 10,
      })),
    };

    const bossState = runReducer(
      state,
      { type: 'SELECT_MAP_NODE', nodeId: bossNode.id },
      GAME_CATALOGS
    );
    expect(bossState.phase).toBe('COMBAT');
    expect(bossState.activeCombat?.enemies.map((e) => e.definitionId)).toEqual([
      'minotauro',
      'prototipo_talos',
      'prototipo_talos',
    ]);
  });

  it('supports MAP_BYPASS skipping forward up to remainingUses', () => {
    let char = makeCharWithBypass(3);
    const nodes = buildMythMapNodes(MYTHS.myth_daedalus);

    expect(hasAvailableMapBypass(char)).toBe(true);
    expect(canSelectMapNode(nodes, nodes[5].id, char, false)).toBe(false);
    expect(canSelectMapNode(nodes, nodes[5].id, char, true)).toBe(true);

    char = consumeMapBypassUse(char);
    expect(char.relics[0].remainingUses).toBe(2);
    char = consumeMapBypassUse(char);
    char = consumeMapBypassUse(char);
    expect(hasAvailableMapBypass(char)).toBe(false);
    expect(canSelectMapNode(nodes, nodes[7].id, char, true)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildMythMapNodes,
  buildMythMapWithRng,
  canSelectMapNode,
  completeMapNode,
  consumeMapBypassUse,
  hasAvailableMapBypass,
  MIN_BATTLES_FOR_PURE_BOSS,
  previewMapNodeEncounter,
} from '../../src/core/map/mapEngine';
import { createInitialRunState, runReducer } from '../../src/core/run/runReducer';
import { createRng } from '../../src/core/rng/seededRng';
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

  it('spawns 1 Elite and 1 Basic escort alongside the Boss when battlesInCurrentMyth < 5', () => {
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
      'tributo_perdido',
    ]);
  });

  it('supports MAP_BYPASS skipping forward up to remainingUses and blocks already-unlocked targets (#56)', () => {
    let char = makeCharWithBypass(3);
    const nodes = buildMythMapNodes(MYTHS.myth_daedalus);

    expect(hasAvailableMapBypass(char)).toBe(true);
    expect(canSelectMapNode(nodes, nodes[0].id, char, true)).toBe(false);
    expect(canSelectMapNode(nodes, nodes[5].id, char, false)).toBe(false);
    expect(canSelectMapNode(nodes, nodes[5].id, char, true)).toBe(true);

    char = consumeMapBypassUse(char);
    expect(char.relics[0].remainingUses).toBe(2);
    char = consumeMapBypassUse(char);
    char = consumeMapBypassUse(char);
    expect(hasAvailableMapBypass(char)).toBe(false);
    expect(canSelectMapNode(nodes, nodes[7].id, char, true)).toBe(false);
  });

  it('enforces procedural map invariants across 200 seeds × all 6 myths (0 non-combat sibling collisions, 0 dropped specials)', () => {
    const myths = Object.values(MYTHS);
    for (const myth of myths) {
      for (let seed = 1; seed <= 200; seed++) {
        const { nodes } = buildMythMapWithRng(myth, createRng(seed * 31 + myth.id.length));
        const byId = new Map(nodes.map((n) => [n.id, n]));
        const middleNodes = nodes.filter((n) => n.hexNumber >= 2 && n.hexNumber <= 8);

        const expectedShop = Math.max(1, Math.round(middleNodes.length * 0.1));
        const expectedElite = Math.max(1, Math.round(middleNodes.length * 0.14));
        const shops = middleNodes.filter((n) => n.type === 'SHOP');
        const elites = middleNodes.filter((n) => n.type === 'ELITE');
        const events = middleNodes.filter((n) => n.type === 'EVENT');

        expect(shops.length).toBe(expectedShop);
        expect(elites.length).toBe(expectedElite);
        expect(events.length).toBe(1);

        // ELITE strictly floor >= 4
        expect(elites.every((n) => n.hexNumber >= 4)).toBe(true);

        // #6: Floors 1..4 COMBAT encounters strictly single-enemy (no early doubles)
        const earlyCombats = nodes.filter(
          (n) => n.type === 'COMBAT' && n.hexNumber <= 4
        );
        expect(earlyCombats.every((n) => (n.enemyIds?.length ?? 0) === 1)).toBe(true);

        // Hex 9 Preparation & Hex 10 Boss exist cleanly
        expect(nodes.find((n) => n.type === 'PREPARATION')?.hexNumber).toBe(9);
        expect(nodes.find((n) => n.type === 'BOSS')?.hexNumber).toBe(10);

        // No non-COMBAT sibling collisions (shared parent -> identical non-COMBAT type)
        for (const parent of nodes) {
          const specialSiblings = parent.nextNodeIds
            .map((id) => byId.get(id)!)
            .filter((child) => child.type !== 'COMBAT')
            .map((child) => child.type);
          expect(new Set(specialSiblings).size).toBe(specialSiblings.length);

          if (parent.type === 'ELITE' || parent.type === 'SHOP') {
            for (const cid of parent.nextNodeIds) {
              expect(byId.get(cid)?.type).not.toBe(parent.type);
            }
          }
        }

        // Every Floor 1 start node reaches Boss (Hex 10)
        const starts = nodes.filter((n) => n.hexNumber === 1);
        expect(starts.length).toBeGreaterThanOrEqual(1);
        for (const s of starts) {
          const seen = new Set<string>([s.id]);
          const q = [s.id];
          let reachesBoss = false;
          while (q.length > 0) {
            const cur = byId.get(q.shift()!)!;
            if (cur.type === 'BOSS') reachesBoss = true;
            for (const nxt of cur.nextNodeIds) {
              if (!seen.has(nxt)) {
                seen.add(nxt);
                q.push(nxt);
              }
            }
          }
          expect(reachesBoss).toBe(true);
        }
      }
    }
  });

  it('propagates narrativeText cleanly into procedural MapNodes across all 6 myths (#30)', () => {
    for (const myth of Object.values(MYTHS)) {
      const nodes = buildMythMapNodes(myth, createRng(42));
      const f1Nodes = nodes.filter((n) => n.hexNumber === 1);
      expect(f1Nodes.every((n) => Boolean(n.narrativeText)), `${myth.id} F1 narrativeText`).toBe(true);
      const boss = nodes.find((n) => n.type === 'BOSS')!;
      expect(Boolean(boss.narrativeText), `${myth.id} BOSS narrativeText`).toBe(true);
      const prep = nodes.find((n) => n.type === 'PREPARATION')!;
      expect(Boolean(prep.narrativeText), `${myth.id} PREP narrativeText`).toBe(true);
    }
  });

  it('samples multiple myth.eventIds and myth.eliteEnemyIds without altering myth.hexes and shares SSOT previewMapNodeEncounter (#118)', () => {
    const multiMyth = {
      ...MYTHS.myth_daedalus,
      eventIds: ['event_fio_ariadne', 'event_oito_barris'],
      eliteEnemyIds: ['prototipo_talos', 'cabeca_desgarrada'],
    };
    const seenEventIds = new Set<string>();
    const seenElites = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const { nodes } = buildMythMapWithRng(multiMyth, createRng(seed), GAME_CATALOGS);
      const evtNode = nodes.find((n) => n.type === 'EVENT');
      if (evtNode?.eventId) seenEventIds.add(evtNode.eventId);
      for (const elite of nodes.filter((n) => n.type === 'ELITE')) {
        if (elite.enemyIds?.[0]) seenElites.add(elite.enemyIds[0]);
      }
    }
    expect(seenEventIds.size).toBe(2);
    expect(seenElites.size).toBe(2);

    // SSOT preview matches live combat agility + escort logic
    let state = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 77),
      { type: 'START_RUN', raceId: 'shadow', seed: 77, challengePactIds: ['PACT_HASTE'] },
      GAME_CATALOGS
    );
    const bossNode = state.currentMapNodes.find((n) => n.type === 'BOSS')!;
    const previewEscort = previewMapNodeEncounter(
      bossNode,
      {
        character: state.character,
        battlesInCurrentMyth: MIN_BATTLES_FOR_PURE_BOSS - 1,
        challengePactIds: state.challengePactIds,
      },
      GAME_CATALOGS
    );
    expect(previewEscort.hasBossEscort).toBe(true);
    expect(previewEscort.enemies).toHaveLength(3);
    expect(previewEscort.maxEnemyAgility).toBeGreaterThanOrEqual(3); // includes PACT_HASTE +1
    expect(previewEscort.enemyActsFirst).toBe(true);
  });

  it('restricts Option A Mutation Events strictly to unlocked post-victory Act 2–3 maps (#113)', () => {
    const mutationEventIds = new Set(
      Object.values(GAME_CATALOGS.events)
        .filter((ev) => ev.isMutationEvent)
        .map((ev) => ev.id)
    );
    expect(mutationEventIds.size).toBe(3);

    // Base / un-unlocked Act 2-3 maps NEVER roll Option A mutation events
    for (let seed = 1; seed <= 80; seed++) {
      const { nodes: epicNodes } = buildMythMapWithRng(MYTHS.myth_odyssey, createRng(seed), GAME_CATALOGS);
      const { nodes: apocNodes } = buildMythMapWithRng(
        MYTHS.myth_ragnarok,
        createRng(seed),
        GAME_CATALOGS,
        { enableMutationEvents: false }
      );
      for (const n of [...epicNodes, ...apocNodes]) {
        if (n.type === 'EVENT' && n.eventId) {
          expect(mutationEventIds.has(n.eventId)).toBe(false);
        }
      }
    }

    // Act 1 (MINOR) NEVER rolls Option A mutation events even when enabled
    let sawUnlockedMutationEventInEpicOrApoc = false;
    for (let seed = 1; seed <= 80; seed++) {
      const { nodes: minorNodes } = buildMythMapWithRng(
        MYTHS.myth_daedalus,
        createRng(seed),
        GAME_CATALOGS,
        { enableMutationEvents: true }
      );
      for (const n of minorNodes) {
        if (n.type === 'EVENT' && n.eventId) {
          expect(mutationEventIds.has(n.eventId)).toBe(false);
        }
      }
      const { nodes: epicUnlocked } = buildMythMapWithRng(
        MYTHS.myth_odyssey,
        createRng(seed),
        GAME_CATALOGS,
        { enableMutationEvents: true }
      );
      if (epicUnlocked.some((n) => n.type === 'EVENT' && n.eventId && mutationEventIds.has(n.eventId))) {
        sawUnlockedMutationEventInEpicOrApoc = true;
      }
    }
    expect(sawUnlockedMutationEventInEpicOrApoc).toBe(true);
  });
});

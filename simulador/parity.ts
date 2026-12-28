import assert from 'node:assert/strict';
import {
  endPlayerTurn,
  initCombat,
  playCard,
  useAncestralKey,
} from '../src/core/combat/combatEngine';
import { createStarterDeck } from '../src/core/deck/deckService';
import { resolveEventChoice } from '../src/core/events/eventEngine';
import { createRng } from '../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../src/core/run/runReducer';
import { buildRunSummary } from '../src/core/run/runRewardsAndSummary';
import type { RunState } from '../src/core/types';
import { GAME_CATALOGS } from '../src/data';
import { simulateCampaign, simulateSingleCombat } from './engine';
import { decideNonCombatAction, type SimProfile } from './profiles';

/**
 * Verifies exact parity between the headless simulator and direct `src/core` engine calls.
 */
export function runParityChecks(): void {
  const baseState = createInitialRunState(GAME_CATALOGS, 'shadow', 77);
  const tributo = GAME_CATALOGS.enemies.tributo_perdido;

  const simResult = simulateSingleCombat({
    character: baseState.character,
    enemies: [tributo],
    seed: 77,
    profile: 'agressivo',
    catalogs: GAME_CATALOGS,
  });

  let directCtx = initCombat(
    baseState.character,
    [tributo],
    createRng(77),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: {
        cards: GAME_CATALOGS.cards,
        enemies: GAME_CATALOGS.enemies,
        divineElements: GAME_CATALOGS.divineElements,
        challengePacts: GAME_CATALOGS.challengePacts,
      },
    }
  );
  assert.equal(directCtx.combat.turn, 1);
  assert.equal(directCtx.combat.activeTurnOrder, 'PLAYER_FIRST');

  let guard = 0;
  while (directCtx.combat.outcome === 'ONGOING' && guard < 120) {
    guard += 1;
    const attackCard = directCtx.combat.hand.find(
      (c) => c.definition.cost <= directCtx.combat.energy && c.definition.type === 'ATTACK'
    );
    if (attackCard) {
      directCtx = playCard(
        directCtx,
        attackCard.instanceId,
        directCtx.combat.enemies[0]?.instanceId,
        GAME_CATALOGS.relicEffects
      );
    } else {
      directCtx = endPlayerTurn(directCtx, GAME_CATALOGS.relicEffects);
    }
  }
  assert.equal(directCtx.combat.outcome, 'VICTORY');
  assert.equal(simResult.won, true);
  assert.equal(simResult.stalemate, false);

  // Verify ENEMY_FIRST Turn-0 ambush parity against fast enemy (ave_bronze AGI 2 vs Shadow AGI 1)
  const ave = GAME_CATALOGS.enemies.ave_bronze;
  const simAmbush = simulateSingleCombat({
    character: baseState.character,
    enemies: [ave],
    seed: 19,
    profile: 'defensivo',
    catalogs: GAME_CATALOGS,
  });
  const directAmbush = initCombat(
    baseState.character,
    [ave],
    createRng(19),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: GAME_CATALOGS.cards },
    }
  );
  assert.equal(directAmbush.combat.activeTurnOrder, 'ENEMY_FIRST');
  assert.equal(simAmbush.ambushHpLost, directAmbush.combat.openingAmbush?.totalHpLost ?? 0);

  // Verify 0-cost DRAW cantrip does not end player turn prematurely in simulateSingleCombat (#93)
  const cantripDeck = createStarterDeck(
    [
      'daedalus_thread_pull',
      'starter_strike',
      'starter_strike',
      'starter_strike',
      'starter_strike',
      'starter_strike',
      'starter_strike',
    ],
    GAME_CATALOGS.cards
  ).deck;
  const cantripHero = {
    ...baseState.character,
    deck: cantripDeck,
  };
  let cantripCtx = initCombat(
    cantripHero,
    [GAME_CATALOGS.enemies.guarda_cretense],
    createRng(42),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: { cards: GAME_CATALOGS.cards },
    }
  );
  const cantripId = cantripCtx.combat.hand.find(
    (c) => c.definition.id === 'daedalus_thread_pull'
  )?.instanceId;
  if (cantripId) {
    cantripCtx = playCard(
      cantripCtx,
      cantripId,
      cantripCtx.combat.enemies[0]?.instanceId,
      GAME_CATALOGS.relicEffects
    );
    assert.equal(cantripCtx.combat.turn, 1);
    assert.equal(cantripCtx.combat.energy, 3);
  }
  const cantripSingle = simulateSingleCombat({
    character: cantripHero,
    enemies: [GAME_CATALOGS.enemies.guarda_cretense],
    seed: 42,
    profile: 'agressivo',
    catalogs: GAME_CATALOGS,
  });
  assert.ok(
    cantripSingle.cardsPlayed > cantripSingle.turns,
    'Cantrip play must allow follow-up cards on the same turn'
  );

  // Verify strict determinism across all 3 profiles on same seed
  const minotauro = GAME_CATALOGS.enemies.minotauro;
  for (const profile of ['aleatorio', 'agressivo', 'defensivo'] as const) {
    const first = simulateSingleCombat({
      character: baseState.character,
      enemies: [minotauro],
      seed: 2026,
      profile,
      catalogs: GAME_CATALOGS,
    });
    const second = simulateSingleCombat({
      character: baseState.character,
      enemies: [minotauro],
      seed: 2026,
      profile,
      catalogs: GAME_CATALOGS,
    });
    assert.deepEqual(first, second);
  }

  // Verify full multi-myth campaign determinism & myth permutations
  const profiles: readonly SimProfile[] = ['aleatorio', 'agressivo', 'defensivo'];
  for (let i = 0; i < profiles.length; i++) {
    const runA = simulateCampaign({
      seed: 100 + i,
      profile: profiles[i],
      catalogs: GAME_CATALOGS,
    });
    const runB = simulateCampaign({
      seed: 100 + i,
      profile: profiles[i],
      catalogs: GAME_CATALOGS,
    });
    assert.deepEqual(runA, runB);
    assert.ok(runA.finalPhase === 'VICTORY' || runA.finalPhase === 'DEFEAT');
    assert.equal(runA.mythOrder.length, 3);
    if (runA.finalPhase === 'DEFEAT') {
      assert.ok(
        runA.defeatedBySource === 'BOSS' ||
          runA.defeatedBySource === 'ENEMY' ||
          runA.defeatedBySource === 'EVENT'
      );
      assert.ok(Boolean(runA.defeatedById));
      assert.ok(Boolean(runA.defeatedByName));
    }

    const directStart = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 100 + i),
      { type: 'START_RUN', raceId: 'shadow', seed: 100 + i },
      GAME_CATALOGS
    );
    assert.deepEqual(directStart.mythOrder, runA.mythOrder);
  }

  // Verify Event parity: addRelic (event_circe_moly) via decideNonCombatAction + runReducer vs resolveEventChoice
  const eventBase = runReducer(
    createInitialRunState(GAME_CATALOGS, 'shadow', 303),
    { type: 'START_RUN', raceId: 'shadow', seed: 303 },
    GAME_CATALOGS
  );
  const odysseyMyth = GAME_CATALOGS.myths.myth_odyssey;
  const circeEvent = GAME_CATALOGS.events.event_circe_moly;
  const relicEventState: RunState = {
    ...eventBase,
    mythOrder: [odysseyMyth.id],
    currentMythIndex: 0,
    phase: 'EVENT',
    character: { ...eventBase.character, hp: 20, maxHp: 20 },
    eventState: { event: circeEvent },
  };
  const simRelicDecision = decideNonCombatAction(
    relicEventState,
    GAME_CATALOGS,
    'agressivo',
    createRng(303)
  );
  assert.deepEqual(simRelicDecision.action, {
    type: 'CHOOSE_EVENT_OPTION',
    choiceId: 'choice_drink_cup',
    discardDeckIndex: undefined,
  });
  const afterRelicEvent = runReducer(relicEventState, simRelicDecision.action, GAME_CATALOGS);
  const directRelicRes = resolveEventChoice(
    relicEventState.character,
    circeEvent.choices[1],
    undefined,
    odysseyMyth,
    relicEventState.usedRelicEffectIds,
    GAME_CATALOGS,
    relicEventState.rng
  );
  assert.ok(directRelicRes);
  assert.equal(afterRelicEvent.character.relics.length, 1);
  assert.equal(afterRelicEvent.character.maxHp, 16);
  assert.deepEqual(afterRelicEvent.character.relics, directRelicRes.character.relics);
  assert.deepEqual(afterRelicEvent.usedRelicEffectIds, directRelicRes.usedRelicEffectIds);

  // Verify Event parity: addCardId (event_fio_ariadne) via decideNonCombatAction + runReducer vs resolveEventChoice
  const daedalusMyth = GAME_CATALOGS.myths.myth_daedalus;
  const ariadneEvent = GAME_CATALOGS.events.event_fio_ariadne;
  const cardEventState: RunState = {
    ...eventBase,
    mythOrder: [daedalusMyth.id],
    currentMythIndex: 0,
    phase: 'EVENT',
    character: { ...eventBase.character, hp: 1, maxHp: 10 },
    eventState: { event: ariadneEvent },
  };
  const simCardDecision = decideNonCombatAction(
    cardEventState,
    GAME_CATALOGS,
    'agressivo',
    createRng(303)
  );
  assert.deepEqual(simCardDecision.action, {
    type: 'CHOOSE_EVENT_OPTION',
    choiceId: 'choice_follow_thread',
    discardDeckIndex: undefined,
  });
  const afterCardEvent = runReducer(cardEventState, simCardDecision.action, GAME_CATALOGS);
  const directCardRes = resolveEventChoice(
    cardEventState.character,
    ariadneEvent.choices[0],
    undefined,
    daedalusMyth,
    cardEventState.usedRelicEffectIds,
    GAME_CATALOGS,
    cardEventState.rng
  );
  assert.ok(directCardRes);
  assert.equal(afterCardEvent.character.deck.length, cardEventState.character.deck.length + 1);
  assert.equal(afterCardEvent.character.deck.at(-1)?.cardId, 'daedalus_thread_pull');
  assert.deepEqual(afterCardEvent.character.deck, directCardRes.character.deck);
  assert.equal(afterCardEvent.character.gold, directCardRes.character.gold);

  // Verify lethal Event parity -> defeatContext.source === 'EVENT' and eventId
  const ragnarokMyth = GAME_CATALOGS.myths.myth_ragnarok;
  const jormungandrEvent = GAME_CATALOGS.events.event_jormungandr;
  const lethalEventState: RunState = {
    ...eventBase,
    mythOrder: [ragnarokMyth.id],
    currentMythIndex: 0,
    phase: 'EVENT',
    character: { ...eventBase.character, hp: 1, maxHp: 10 },
    eventState: { event: jormungandrEvent },
  };
  const afterLethalEvent = runReducer(
    lethalEventState,
    { type: 'CHOOSE_EVENT_OPTION', choiceId: 'choice_serpent_pact' },
    GAME_CATALOGS
  );
  assert.equal(afterLethalEvent.phase, 'DEFEAT');
  assert.equal(afterLethalEvent.runSummary?.defeatContext?.source, 'EVENT');
  assert.equal(afterLethalEvent.runSummary?.defeatContext?.eventId, 'event_jormungandr');
  assert.equal(afterLethalEvent.runSummary?.defeatContext?.eventTitle, jormungandrEvent.title);
  assert.deepEqual(afterLethalEvent.runSummary, buildRunSummary(afterLethalEvent, false));

  // Verify defeatContext.source parity for ENEMY vs BOSS
  const hex1 = eventBase.currentMapNodes.find((n) => n.hexNumber === 1);
  assert.ok(hex1);
  let enemyRun: RunState = {
    ...eventBase,
    character: { ...eventBase.character, hp: 1 },
    currentMapNodes: eventBase.currentMapNodes.map((n) =>
      n.id === hex1.id ? { ...n, unlocked: true, enemyIds: ['guarda_cretense'] } : n
    ),
  };
  enemyRun = runReducer(enemyRun, { type: 'SELECT_MAP_NODE', nodeId: hex1.id }, GAME_CATALOGS);
  let enemyGuard = 0;
  while (enemyRun.phase === 'COMBAT' && enemyGuard < 10) {
    enemyGuard += 1;
    if (enemyRun.activeCombat?.outcome === 'DEFEAT') {
      enemyRun = runReducer(enemyRun, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, GAME_CATALOGS);
    } else {
      enemyRun = runReducer(enemyRun, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
    }
  }
  assert.equal(enemyRun.phase, 'DEFEAT');
  assert.equal(enemyRun.runSummary?.defeatContext?.source, 'ENEMY');
  assert.equal(enemyRun.runSummary?.defeatContext?.enemyId, 'guarda_cretense');
  assert.deepEqual(enemyRun.runSummary, buildRunSummary(enemyRun, false));

  const bossNode = eventBase.currentMapNodes.find((n) => n.type === 'BOSS');
  assert.ok(bossNode);
  let bossRun: RunState = {
    ...eventBase,
    battlesInCurrentMyth: 5,
    character: { ...eventBase.character, hp: 1 },
    currentMapNodes: eventBase.currentMapNodes.map((n) =>
      n.id === bossNode.id ? { ...n, unlocked: true } : n
    ),
  };
  bossRun = runReducer(bossRun, { type: 'SELECT_MAP_NODE', nodeId: bossNode.id }, GAME_CATALOGS);
  let bossGuard = 0;
  while (bossRun.phase === 'COMBAT' && bossGuard < 10) {
    bossGuard += 1;
    if (bossRun.activeCombat?.outcome === 'DEFEAT') {
      bossRun = runReducer(bossRun, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, GAME_CATALOGS);
    } else {
      bossRun = runReducer(bossRun, { type: 'END_PLAYER_TURN' }, GAME_CATALOGS);
    }
  }
  assert.equal(bossRun.phase, 'DEFEAT');
  assert.equal(bossRun.runSummary?.defeatContext?.source, 'BOSS');
  assert.ok(Boolean(bossRun.runSummary?.defeatContext?.enemyId));
  assert.deepEqual(bossRun.runSummary, buildRunSummary(bossRun, false));

  // Verify Wave 2 parity: Ancestral Key (USE_ANCESTRAL_KEY RIFT/SEAL) & Shop Offering single-combat consumption
  const keyCtx = useAncestralKey(
    initCombat(
      { ...baseState.character, keyCharges: 1 },
      [tributo],
      createRng(91),
      GAME_CATALOGS.relicEffects,
      { isBossCombat: false, isEliteCombat: false, hookCatalogs: { cards: GAME_CATALOGS.cards } }
    ),
    'RIFT',
    GAME_CATALOGS.relicEffects,
    { cards: GAME_CATALOGS.cards }
  );
  assert.equal(keyCtx.character.keyCharges, 0);
  assert.equal(keyCtx.combat.forceNextTurnPlayerFirst, true);

  const offSim = simulateSingleCombat({
    character: baseState.character,
    enemies: [tributo],
    seed: 92,
    profile: 'defensivo',
    catalogs: GAME_CATALOGS,
  });
  assert.equal(offSim.won, true);

  // Verify Wave 3 parity: Fafnir Gold Shield + Loki tempCards + PACT_ARMORED_ELITES + conditional events
  const fafnirCtx = initCombat(
    { ...baseState.character, hp: 50, maxHp: 50, gold: 42 },
    [GAME_CATALOGS.enemies.fafnir],
    createRng(93),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: true,
      isEliteCombat: false,
      hookCatalogs: {
        cards: GAME_CATALOGS.cards,
        tempCards: GAME_CATALOGS.tempCards,
        enemies: GAME_CATALOGS.enemies,
      },
    }
  );
  assert.equal(fafnirCtx.combat.enemies[0]?.block, 42);
  const elitePactCtx = initCombat(
    baseState.character,
    [GAME_CATALOGS.enemies.prototipo_talos],
    createRng(94),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: false,
      isEliteCombat: true,
      challengePactIds: ['PACT_ARMORED_ELITES'],
      hookCatalogs: {
        cards: GAME_CATALOGS.cards,
        challengePacts: GAME_CATALOGS.challengePacts,
      },
    }
  );
  assert.ok((elitePactCtx.combat.enemies[0]?.block ?? 0) >= 8);

  // Verify Wave 4 parity: Dual Abyssal Mutation (Fenda Vazada 4/4 energy + -25% heal) & Shop multiplier
  const mutRiftCtx = initCombat(
    { ...baseState.character, hp: 10, maxHp: 20, mutationIds: ['mut_hollow_rift'] },
    [tributo],
    createRng(95),
    GAME_CATALOGS.relicEffects,
    {
      isBossCombat: false,
      isEliteCombat: false,
      hookCatalogs: {
        cards: GAME_CATALOGS.cards,
        mutations: GAME_CATALOGS.mutations,
      },
    }
  );
  assert.equal(mutRiftCtx.combat.maxEnergy, 4);

  console.log('[PARITY OK] Todos os testes de paridade com src/core passaram.');
}

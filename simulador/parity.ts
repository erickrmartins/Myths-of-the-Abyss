import assert from 'node:assert/strict';
import { endPlayerTurn, initCombat, playCard } from '../src/core/combat/combatEngine';
import { createRng } from '../src/core/rng/seededRng';
import { createInitialRunState, runReducer } from '../src/core/run/runReducer';
import { GAME_CATALOGS } from '../src/data';
import { simulateCampaign, simulateSingleCombat } from './engine';
import type { SimProfile } from './profiles';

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
    { isBossCombat: false, isEliteCombat: false }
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
    { isBossCombat: false, isEliteCombat: false }
  );
  assert.equal(directAmbush.combat.activeTurnOrder, 'ENEMY_FIRST');
  assert.equal(simAmbush.ambushHpLost, directAmbush.combat.openingAmbush?.totalHpLost ?? 0);

  // Verify 0-cost DRAW cantrip does not end player turn prematurely in simulateSingleCombat (#93)
  const cantripHero = {
    ...baseState.character,
    deck: [
      GAME_CATALOGS.cards.daedalus_thread_pull,
      GAME_CATALOGS.cards.starter_strike,
      GAME_CATALOGS.cards.starter_strike,
      GAME_CATALOGS.cards.starter_strike,
      GAME_CATALOGS.cards.starter_strike,
      GAME_CATALOGS.cards.starter_strike,
      GAME_CATALOGS.cards.starter_strike,
    ],
  };
  let cantripCtx = initCombat(
    cantripHero,
    [GAME_CATALOGS.enemies.guarda_cretense],
    createRng(42),
    GAME_CATALOGS.relicEffects,
    { isBossCombat: false, isEliteCombat: false }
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

    const directStart = runReducer(
      createInitialRunState(GAME_CATALOGS, 'shadow', 100 + i),
      { type: 'START_RUN', raceId: 'shadow', seed: 100 + i },
      GAME_CATALOGS
    );
    assert.deepEqual(directStart.mythOrder, runA.mythOrder);
  }

  console.log('[PARITY OK] Todos os testes de paridade com src/core passaram.');
}

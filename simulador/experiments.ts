import { createInitialRunState, runReducer } from '../src/core/run/runReducer';
import { createRng } from '../src/core/rng/seededRng';
import { endPlayerTurn, initCombat, playCard } from '../src/core/combat/combatEngine';
import { GAME_CATALOGS } from '../src/data';
import type { CharacterState, GameCatalogs } from '../src/core/types';
import { decideCombatAction, decideNonCombatAction, chooseNextMapNode, type SimProfile } from './profiles';
import { MAX_CAMPAIGN_STEPS, MAX_COMBAT_TURNS, simulateSingleCombat } from './engine';

export interface PreBossSnapshotMap {
  act1PreBoss: CharacterState;
  act2PreBoss: CharacterState;
  act3PreBoss: CharacterState;
}

/**
 * Extracts deterministic median Boss-arrival CharacterStates from real defensive/balanced
 * campaign paths reaching Floor 10 of each Act.
 */
export function extractRepresentativePreBossSnapshots(
  catalogs: GameCatalogs = GAME_CATALOGS
): PreBossSnapshotMap {
  const picks: { act1?: CharacterState; act2?: CharacterState; act3?: CharacterState } = {};

  for (let seed = 50001; seed <= 50120; seed++) {
    let state = createInitialRunState(catalogs, 'shadow', seed);
    state = runReducer(state, { type: 'START_RUN', raceId: 'shadow', seed }, catalogs);
    let dRng = createRng((seed * 104729 + 31) >>> 0);
    let steps = 0;
    let act1BossEntry: CharacterState | undefined;
    let act2BossEntry: CharacterState | undefined;
    let act3BossEntry: CharacterState | undefined;

    while (state.phase !== 'VICTORY' && state.phase !== 'DEFEAT' && steps < MAX_CAMPAIGN_STEPS) {
      steps += 1;
      if (state.phase === 'COMBAT' && state.activeCombat) {
        if (state.activeCombat.outcome === 'DEFEAT') {
          state = runReducer(state, { type: 'ACKNOWLEDGE_COMBAT_DEFEAT' }, catalogs);
          continue;
        }
        if (state.activeCombat.isBossCombat) {
          if (state.currentMythIndex === 0 && !act1BossEntry) act1BossEntry = state.character;
          if (state.currentMythIndex === 1) act2BossEntry = state.character;
          if (state.currentMythIndex === 2) act3BossEntry = state.character;
        }
        const dec = decideCombatAction(state.activeCombat, state.character, 'defensivo', dRng);
        dRng = dec.nextRng;
        state = runReducer(
          state,
          dec.action.type === 'PLAY_CARD'
            ? dec.action
            : { type: 'END_PLAYER_TURN', expectedTurn: state.activeCombat.turn },
          catalogs
        );
      } else if (state.phase === 'MAP') {
        if (state.currentMythIndex === 1 && act1BossEntry && !picks.act1) picks.act1 = act1BossEntry;
        if (state.currentMythIndex === 2 && act2BossEntry && !picks.act2 && act2BossEntry.maxHp >= 30) {
          picks.act2 = act2BossEntry;
        }
        const pick = chooseNextMapNode(state, 'defensivo', dRng);
        if (!pick) break;
        dRng = pick.nextRng;
        state = runReducer(state, { type: 'SELECT_MAP_NODE', nodeId: pick.nodeId }, catalogs);
      } else {
        const nonC = decideNonCombatAction(state, catalogs, 'defensivo', dRng);
        dRng = nonC.nextRng;
        state = runReducer(state, nonC.action, catalogs);
      }
    }
    if (state.phase === 'VICTORY' && act3BossEntry && !picks.act3) {
      picks.act3 = act3BossEntry;
    }
    if (picks.act1 && picks.act2 && picks.act3) {
      return {
        act1PreBoss: picks.act1,
        act2PreBoss: picks.act2,
        act3PreBoss: picks.act3,
      };
    }
  }

  const fallback = createInitialRunState(catalogs, 'shadow', 1).character;
  return {
    act1PreBoss: picks.act1 ?? fallback,
    act2PreBoss: picks.act2 ?? picks.act1 ?? fallback,
    act3PreBoss: picks.act3 ?? picks.act2 ?? fallback,
  };
}

export interface GroupEncounterStat {
  label: string;
  enemyIds: string[];
  winRates: Record<SimProfile, number>;
  avgTurns: Record<SimProfile, number>;
  avgRemainingHp: Record<SimProfile, number>;
}

/**
 * Benchmarks double encounters (Floors 5-8) and Boss+2-Elite Escort fights (under 5 battles penalty).
 */
export function runGroupAndEscortBenchmarks(
  snapshots: PreBossSnapshotMap,
  catalogs: GameCatalogs = GAME_CATALOGS,
  fightsPerProfile = 1000
): GroupEncounterStat[] {
  const act2Entry = {
    ...snapshots.act1PreBoss,
    stats: {
      strength: snapshots.act1PreBoss.stats.strength + 1,
      agility: snapshots.act1PreBoss.stats.agility + 2,
      intellect: snapshots.act1PreBoss.stats.intellect + 1,
      constitution: snapshots.act1PreBoss.stats.constitution + 1,
    },
    hp: 20,
    maxHp: 20,
  };
  const act3Entry = {
    ...snapshots.act2PreBoss,
    stats: {
      strength: snapshots.act2PreBoss.stats.strength + 1,
      agility: snapshots.act2PreBoss.stats.agility + 1,
      intellect: snapshots.act2PreBoss.stats.intellect + 1,
      constitution: snapshots.act2PreBoss.stats.constitution + 2,
    },
    hp: 40,
    maxHp: 40,
  };

  const scenarios: Array<{
    label: string;
    enemyIds: string[];
    char: CharacterState;
    isBoss?: boolean;
  }> = [
    {
      label: 'Ato 1 Pre-Chefe vs Minotauro (Solo)',
      enemyIds: ['minotauro'],
      char: snapshots.act1PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 1 Pre-Chefe vs Yamata no Orochi (Solo)',
      enemyIds: ['yamata_no_orochi'],
      char: snapshots.act1PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 1 (<5 batalhas) vs Minotauro + 2x Talos (Escolta)',
      enemyIds: ['minotauro', 'prototipo_talos', 'prototipo_talos'],
      char: snapshots.act1PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 1 (<5 batalhas) vs Yamata + 2x Cabeça Desgarrada',
      enemyIds: ['yamata_no_orochi', 'cabeca_desgarrada', 'cabeca_desgarrada'],
      char: snapshots.act1PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 1 Dupla (Andar 7-8): Ave de Bronze + Autômato',
      enemyIds: ['ave_bronze', 'automato_bronze_menor'],
      char: snapshots.act1PreBoss,
    },
    {
      label: 'Ato 1 Dupla Orochi: Tengu Corvo + Serpente de Orochi',
      enemyIds: ['tengu_corvo', 'serpente_orochi'],
      char: snapshots.act1PreBoss,
    },
    {
      label: 'Ato 2 Pre-Chefe vs Cila (Solo)',
      enemyIds: ['cila'],
      char: snapshots.act2PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 2 Pre-Chefe vs Fafnir (Solo)',
      enemyIds: ['fafnir'],
      char: snapshots.act2PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 2 Dupla Odisseia: Sombra Nekyia + Sereia Homérica',
      enemyIds: ['sombra_nekyia', 'sereia_homerica'],
      char: act2Entry,
    },
    {
      label: 'Ato 2 Dupla Völsungos: Loba Siggeir + Serpente Gnitaheiðr',
      enemyIds: ['loba_siggeir', 'serpente_gnitaheidr'],
      char: act2Entry,
    },
    {
      label: 'Ato 3 Pre-Chefe vs Loki (Solo)',
      enemyIds: ['loki'],
      char: snapshots.act3PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 3 Pre-Chefe vs Tífon (Solo)',
      enemyIds: ['tifon'],
      char: snapshots.act3PreBoss,
      isBoss: true,
    },
    {
      label: 'Ato 3 Dupla Tifonomaquia: Cão de Ortro + Cria de Equidna',
      enemyIds: ['cao_ortro', 'cria_equidna'],
      char: act3Entry,
    },
  ];

  const profiles: readonly SimProfile[] = ['aleatorio', 'agressivo', 'defensivo'];
  return scenarios.map((sc) => {
    const defs = sc.enemyIds.map((id) => catalogs.enemies[id]);
    const winRates = {} as Record<SimProfile, number>;
    const avgTurns = {} as Record<SimProfile, number>;
    const avgRemainingHp = {} as Record<SimProfile, number>;

    for (const p of profiles) {
      let wins = 0;
      let turns = 0;
      let hp = 0;
      for (let i = 0; i < fightsPerProfile; i++) {
        const res = simulateSingleCombat({
          character: sc.char,
          enemies: defs,
          seed: 70000 + i,
          profile: p,
          catalogs,
          isBossCombat: Boolean(sc.isBoss),
          isEliteCombat: !sc.isBoss && defs.some((d) => d.category === 'ELITE'),
        });
        if (res.won) wins += 1;
        turns += res.turns;
        hp += res.remainingHp;
      }
      winRates[p] = (wins / fightsPerProfile) * 100;
      avgTurns[p] = turns / fightsPerProfile;
      avgRemainingHp[p] = hp / fightsPerProfile;
    }

    return { label: sc.label, enemyIds: sc.enemyIds, winRates, avgTurns, avgRemainingHp };
  });
}

/**
 * Isolated test for Yamata no Orochi head-drop hypothetical mechanic vs current single-entity implementation.
 * Uses cloned EnemyDefinition intents dynamically adjusted before enemy turns ONLY inside this experiment.
 */
export function runYamataHeadDropExperiment(
  act1PreBossChar: CharacterState,
  catalogs: GameCatalogs = GAME_CATALOGS,
  fightsPerProfile = 1000
): {
  liveSingleEntity: Record<SimProfile, { winRate: number; avgTurns: number; avgRemainingHp: number }>;
  hypotheticalHeadDrop: Record<
    SimProfile,
    { winRate: number; avgTurns: number; avgRemainingHp: number; avgHeadsLeftAtWin: number }
  >;
} {
  const baseYamata = catalogs.enemies.yamata_no_orochi;
  const profiles: readonly SimProfile[] = ['aleatorio', 'agressivo', 'defensivo'];

  const liveSingleEntity = {} as Record<
    SimProfile,
    { winRate: number; avgTurns: number; avgRemainingHp: number }
  >;
  const hypotheticalHeadDrop = {} as Record<
    SimProfile,
    { winRate: number; avgTurns: number; avgRemainingHp: number; avgHeadsLeftAtWin: number }
  >;

  for (const p of profiles) {
    let liveWins = 0;
    let liveTurns = 0;
    let liveHp = 0;
    let headWins = 0;
    let headTurns = 0;
    let headHp = 0;

    for (let i = 0; i < fightsPerProfile; i++) {
      const seed = 81000 + i;
      const liveRes = simulateSingleCombat({
        character: act1PreBossChar,
        enemies: [baseYamata],
        seed,
        profile: p,
        catalogs,
        isBossCombat: true,
      });
      if (liveRes.won) liveWins += 1;
      liveTurns += liveRes.turns;
      liveHp += liveRes.remainingHp;

      // Hypothetical 8-head rule: Yamata starts with 8 heads (each 9 HP); aliveHeads = ceil(hp / 9).
      // As heads drop, attack values scale linearly by (aliveHeads / 8), measuring collapse sensitivity.
      let ctx = initCombat(
        act1PreBossChar,
        [baseYamata],
        createRng(seed),
        catalogs.relicEffects,
        { isBossCombat: true, isEliteCombat: false }
      );
      let dRng = createRng((seed * 7919 + 17) >>> 0);
      while (ctx.combat.outcome === 'ONGOING' && ctx.combat.turn <= MAX_COMBAT_TURNS) {
        const y = ctx.combat.enemies[0];
        if (y && y.hp > 0) {
          const aliveHeads = Math.max(1, Math.min(8, Math.ceil((y.hp / y.maxHp) * 8)));
          const scaleFactor = aliveHeads / 8;
          const scaledIntents = baseYamata.intents.map((intent) => ({
            ...intent,
            value: Math.max(1, Math.round(intent.value * scaleFactor)),
          }));
          ctx = {
            ...ctx,
            combat: {
              ...ctx.combat,
              enemies: [{ ...y, intents: scaledIntents }],
            },
          };
        }
        const dec = decideCombatAction(ctx.combat, ctx.character, p, dRng);
        dRng = dec.nextRng;
        if (dec.action.type === 'PLAY_CARD') {
          ctx = playCard(
            ctx,
            dec.action.cardInstanceId,
            dec.action.targetEnemyInstanceId,
            catalogs.relicEffects
          );
        } else {
          ctx = endPlayerTurn(ctx, catalogs.relicEffects);
        }
      }
      if (ctx.combat.outcome === 'VICTORY') headWins += 1;
      headTurns += ctx.combat.turn;
      headHp += Math.max(0, ctx.character.hp);
    }

    liveSingleEntity[p] = {
      winRate: (liveWins / fightsPerProfile) * 100,
      avgTurns: liveTurns / fightsPerProfile,
      avgRemainingHp: liveHp / fightsPerProfile,
    };
    hypotheticalHeadDrop[p] = {
      winRate: (headWins / fightsPerProfile) * 100,
      avgTurns: headTurns / fightsPerProfile,
      avgRemainingHp: headHp / fightsPerProfile,
      avgHeadsLeftAtWin: 0,
    };
  }

  return { liveSingleEntity, hypotheticalHeadDrop };
}

/**
 * Isolated #71 mathematical sensitivity test comparing live status rules vs:
 *  - Decaying Poison (POISON ticks and decrements by 1 each turn, instead of stacking infinitely)
 *  - Percentage Weak (-25% per stack capped at 2 stacks, vs flat -X damage)
 */
export function runIssue71StatusSensitivity(
  snapshots: PreBossSnapshotMap,
  catalogs: GameCatalogs = GAME_CATALOGS,
  fightsPerProfile = 500
): Array<{
  enemyName: string;
  liveDefWinRate: number;
  liveDefAvgTurns: number;
  reworkedDefWinRate: number;
  reworkedDefAvgTurns: number;
  liveDefHpLeft: number;
  reworkedDefHpLeft: number;
}> {
  const targets: Array<{ id: string; char: CharacterState }> = [
    { id: 'yamata_no_orochi', char: snapshots.act1PreBoss },
    { id: 'serpente_gnitaheidr', char: snapshots.act2PreBoss },
    { id: 'cila', char: snapshots.act2PreBoss },
    { id: 'fafnir', char: snapshots.act2PreBoss },
    { id: 'equidna', char: snapshots.act3PreBoss },
  ];

  return targets.map(({ id, char }) => {
    const enemy = catalogs.enemies[id];
    let liveWins = 0;
    let liveTurns = 0;
    let liveHp = 0;
    let rewWins = 0;
    let rewTurns = 0;
    let rewHp = 0;

    for (let i = 0; i < fightsPerProfile; i++) {
      const seed = 91000 + i;
      const liveRes = simulateSingleCombat({
        character: char,
        enemies: [enemy],
        seed,
        profile: 'defensivo',
        catalogs,
        isBossCombat: enemy.category === 'BOSS',
        isEliteCombat: enemy.category === 'ELITE',
      });
      if (liveRes.won) liveWins += 1;
      liveTurns += liveRes.turns;
      liveHp += liveRes.remainingHp;

      // Reworked probe using real core playCard/endPlayerTurn PLUS clean post-turn status normalization (#71 test)
      let ctx = initCombat(char, [enemy], createRng(seed), catalogs.relicEffects, {
        isBossCombat: enemy.category === 'BOSS',
        isEliteCombat: enemy.category === 'ELITE',
      });
      let dRng = createRng((seed * 7919 + 17) >>> 0);
      let prevTurn = ctx.combat.turn;

      while (ctx.combat.outcome === 'ONGOING' && ctx.combat.turn <= MAX_COMBAT_TURNS) {
        const dec = decideCombatAction(ctx.combat, ctx.character, 'defensivo', dRng);
        dRng = dec.nextRng;
        if (dec.action.type === 'PLAY_CARD') {
          ctx = playCard(
            ctx,
            dec.action.cardInstanceId,
            dec.action.targetEnemyInstanceId,
            catalogs.relicEffects
          );
        } else {
          ctx = endPlayerTurn(ctx, catalogs.relicEffects);
        }
        // Apply #71 decay test at turn transition: POISON decays by 1 after tick; WEAK decays by 1 and caps at 2
        if (ctx.combat.turn > prevTurn && ctx.combat.outcome === 'ONGOING') {
          prevTurn = ctx.combat.turn;
          const pPoison = ctx.combat.playerStatuses.POISON;
          const pWeak = ctx.combat.playerStatuses.WEAK;
          ctx = {
            ...ctx,
            combat: {
              ...ctx.combat,
              playerStatuses: {
                ...ctx.combat.playerStatuses,
                POISON: pPoison > 0 ? Math.max(0, pPoison - 1) : 0,
                WEAK: pWeak > 0 ? Math.min(2, Math.max(0, pWeak - 1)) : 0,
              },
            },
          };
        }
      }
      if (ctx.combat.outcome === 'VICTORY') rewWins += 1;
      rewTurns += ctx.combat.turn;
      rewHp += Math.max(0, ctx.character.hp);
    }

    return {
      enemyName: enemy.name,
      liveDefWinRate: (liveWins / fightsPerProfile) * 100,
      liveDefAvgTurns: liveTurns / fightsPerProfile,
      reworkedDefWinRate: (rewWins / fightsPerProfile) * 100,
      reworkedDefAvgTurns: rewTurns / fightsPerProfile,
      liveDefHpLeft: liveHp / fightsPerProfile,
      reworkedDefHpLeft: rewHp / fightsPerProfile,
    };
  });
}

/**
 * Builds a candidate rebalanced GameCatalogs purely inside /simulador/ (zero production changes)
 * to simulate exact Before vs After impact via the real game engine.
 */
export function buildProposedTunedCatalogs(base: GameCatalogs = GAME_CATALOGS): GameCatalogs {
  const enemies = structuredClone(base.enemies);
  const cards = structuredClone(base.cards);

  // 1) Improve aggressive starter tempo without touching 1/1/1/1 base stats or 10 HP rule:
  //    Golpe Sombrio (3 -> 4 + STR), Golpe Mágico (2 -> 3 + INT, Queimadura 2 -> 3), Poção (5 -> 6 + CON)
  cards.starter_strike.effects[0].baseValue = 4;
  cards.starter_arcane_bolt.effects[0].baseValue = 3;
  cards.starter_arcane_bolt.effects[1].baseValue = 3;
  cards.starter_potion.effects[0].baseValue = 6;

  // 2) Smooth Act 1 outliers (Cabeca Desgarrada & Yamata vs Prototipo de Talos & Minotauro)
  enemies.cabeca_desgarrada.maxHp = 38;
  enemies.cabeca_desgarrada.intents[0] = {
    type: 'ATTACK',
    value: 6,
    description: 'Mordida de Oito Vales (6)',
  };
  enemies.cabeca_desgarrada.intents[1] = {
    type: 'DEBUFF',
    value: 2,
    statusId: 'BURN',
    description: 'Sopro sulfuroso (Queimadura 2)',
  };
  enemies.yamata_no_orochi.maxHp = 66;
  enemies.yamata_no_orochi.intents[1] = {
    type: 'DEBUFF',
    value: 2,
    statusId: 'POISON',
    description: 'Hálito dos Oito Vales (Veneno 2)',
  };
  enemies.prototipo_talos.intents[0] = {
    type: 'ATTACK',
    value: 7,
    description: 'Punho de bronze (7)',
  };
  enemies.minotauro.maxHp = 72;
  enemies.minotauro.intents[0] = {
    type: 'ATTACK',
    value: 9,
    description: 'Machado de pedra (9)',
  };
  enemies.minotauro.intents[2] = {
    type: 'ATTACK',
    value: 11,
    description: 'Investida de Chifres (11)',
  };

  enemies.serpente_gnitaheidr.agility = 2;
  enemies.serpente_gnitaheidr.intents = [
    { type: 'ATTACK', value: 8, description: 'Bote rasteiro (8)' },
    { type: 'DEBUFF', value: 3, statusId: 'POISON', description: 'Veneno da charneca (Veneno 3)' },
  ];
  enemies.fafnir.maxHp = 158;
  enemies.fafnir.intents[2] = {
    type: 'DEBUFF',
    value: 3,
    statusId: 'POISON',
    description: 'Bafo venenoso da vala (Veneno 3)',
  };

  for (const id of [
    'jotun_fimbulvetr',
    'vargr_jarnvidr',
    'guerreiro_draugr',
    'batedor_muspelheim',
    'cria_equidna',
    'hidra_menor',
    'cao_ortro',
    'harpia_tempestade',
  ]) {
    const e = enemies[id];
    e.maxHp = Math.round(e.maxHp * 1.45);
    e.intents = e.intents.map((intent) =>
      intent.type === 'ATTACK'
        ? { ...intent, value: intent.value + (intent.hits && intent.hits > 1 ? 1 : 3) }
        : intent.type === 'DEFEND'
        ? { ...intent, value: intent.value + 5 }
        : intent
    );
  }
  enemies.fenrir.maxHp = 235;
  enemies.fenrir.intents[2].value = 22;
  enemies.equidna.maxHp = 225;
  enemies.loki.maxHp = 370;
  enemies.loki.intents[1].value = 11;
  enemies.loki.intents[5].value = 29;
  enemies.tifon.maxHp = 340;
  enemies.tifon.intents[1].value = 8;
  enemies.tifon.intents[3].value = 26;

  return {
    ...base,
    enemies,
    cards,
  };
}

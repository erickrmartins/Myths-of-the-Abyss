import { createStarterDeck } from '../src/core/deck/deckService';
import { applyDivineElementChoice } from '../src/core/divine/divineEngine';
import { createInitialRunState } from '../src/core/run/runReducer';
import { GAME_CATALOGS } from '../src/data';
import type {
  CharacterState,
  GameCatalogs,
  MythCategory,
  RelicInstance,
  RelicTrigger,
} from '../src/core/types';
import { simulateCampaign, simulateSingleCombat } from './engine';
import type { SimProfile } from './profiles';

export interface EnemyAggregateStats {
  enemyId: string;
  name: string;
  mythId: string;
  mythCategory: MythCategory;
  role: 'BASIC' | 'ELITE' | 'BOSS';
  baselineTier: string;
  byProfile: Record<
    SimProfile,
    {
      fights: number;
      winRate: number;
      avgTurns: number;
      avgRemainingHp: number;
      avgRemainingHpOnWin: number;
      avgAmbushLost: number;
      stalemates: number;
    }
  >;
}

export interface CampaignAggregateStats {
  runsPerProfile: number;
  byProfile: Record<
    SimProfile,
    {
      winRate: number;
      act1ClearRate: number;
      act2ClearRate: number;
      avgBattlesWon: number;
      avgEliteWins: number;
      avgBossWins: number;
      escortRatePerRun: number;
      avgDeckSize: number;
      avgRelics: number;
      avgGoldEarned: number;
      avgAmbushDamage: number;
      avgCombatTurns: number;
      topKillers: Array<{ killer: string; count: number; pct: number }>;
      byRoute: Record<string, { runs: number; wins: number; winRate: number }>;
      cardWinRateDelta: Array<{ cardId: string; name: string; count: number; winRate: number }>;
    }
  >;
  medianCharacters: {
    afterMyth1: { hp: number; maxHp: number; stats: CharacterState['stats']; deckSize: number; relics: number };
    afterMyth2: { hp: number; maxHp: number; stats: CharacterState['stats']; deckSize: number; relics: number };
  };
}

function makeRelicByHook(
  trigger: RelicTrigger,
  catalogs: GameCatalogs,
  idx: number
): RelicInstance | null {
  const effect =
    Object.values(catalogs.relicEffects).find((e) => e.trigger === trigger) ??
    Object.values(catalogs.relicEffects)[idx % Object.keys(catalogs.relicEffects).length];
  const visual = Object.values(catalogs.relicVisuals)[idx % Object.keys(catalogs.relicVisuals).length];
  if (!effect || !visual) return null;
  return {
    id: `${visual.id}-${effect.id}-${idx}`,
    visualId: visual.id,
    name: visual.name,
    description: effect.description,
    loreText: visual.loreText,
    iconPath: visual.iconPath,
    effectId: effect.id,
    hookType: effect.hookType,
    remainingUses: effect.maxUses,
  };
}

/**
 * Builds deterministic progression-matched baseline characters so Act 2 and Act 3
 * enemy benchmarks reflect realistic Shadow stats, Divine Elements, and decks.
 */
export function buildTierBaselineCharacters(catalogs: GameCatalogs): Record<MythCategory, CharacterState> {
  const base = createInitialRunState(catalogs, 'shadow', 1).character;

  // Act 2 representative build (~campaign afterMyth1 median: 20 HP, 2/3/2/2 stats, ~14 cards, 1-2 relics)
  let act2Char = applyDivineElementChoice(base, catalogs.divineElements.deity_artemis);
  const combatStartRelic = makeRelicByHook('ON_COMBAT_START', catalogs, 0);
  const killRelic = makeRelicByHook('ON_ENEMY_KILLED', catalogs, 1);
  const turnEndRelic = makeRelicByHook('ON_TURN_END', catalogs, 2);

  const act2Add = createStarterDeck(
    [
      'daedalus_bronze_slash',
      'daedalus_stone_shield',
      'daedalus_labyrinth_vault',
      'daedalus_automaton_spark',
      'daedalus_serpent_bite',
      'daedalus_thread_pull',
    ],
    catalogs.cards,
    100
  );

  act2Char = {
    ...act2Char,
    deck: [...act2Char.deck, ...act2Add.deck],
    relics: [combatStartRelic].filter((r): r is RelicInstance => Boolean(r)),
  };

  // Act 3 representative build (~campaign afterMyth2 median: 40 HP, 3/4/3/4 stats, ~19 cards, 3 relics)
  let act3Char = applyDivineElementChoice(act2Char, catalogs.divineElements.deity_athena_epic);
  const act3Add = createStarterDeck(
    [
      'odyssey_trident_thrust',
      'odyssey_sea_mist',
      'odyssey_circe_venom',
      'odyssey_shadow_strangle',
      'odyssey_siren_cadence',
    ],
    catalogs.cards,
    200
  );
  act3Char = {
    ...act3Char,
    deck: [...act3Char.deck, ...act3Add.deck],
    relics: [combatStartRelic, killRelic, turnEndRelic].filter(
      (r): r is RelicInstance => Boolean(r)
    ),
  };

  return {
    MINOR: base,
    EPIC: act2Char,
    APOCALYPTIC: act3Char,
  };
}

/**
 * Benchmarks all 36 enemies across 1,000 fixed seeds × 3 profiles (108,000 total combats).
 */
export function runEnemyBenchmarks(
  catalogs: GameCatalogs = GAME_CATALOGS,
  fightsPerProfile = 1000,
  baseSeed = 10000
): EnemyAggregateStats[] {
  const baselines = buildTierBaselineCharacters(catalogs);
  const profiles: readonly SimProfile[] = ['aleatorio', 'agressivo', 'defensivo'];
  const mythCategoryOf = new Map(Object.values(catalogs.myths).map((m) => [m.id, m.category]));
  const results: EnemyAggregateStats[] = [];

  for (const enemy of Object.values(catalogs.enemies)) {
    const mythCat = mythCategoryOf.get(enemy.mythId) ?? 'MINOR';
    const char = baselines[mythCat];
    const baselineLabel =
      mythCat === 'MINOR'
        ? 'Ato 1 Inicial (10 HP, 1/1/1/1, 8 cartas)'
        : mythCat === 'EPIC'
        ? `Ato 2 Pós-Dádiva (${char.maxHp} HP, ${char.stats.strength}/${char.stats.agility}/${char.stats.intellect}/${char.stats.constitution}, ${char.deck.length} cartas, 1 rel.)`
        : `Ato 3 Pós-2 Dádivas (${char.maxHp} HP, ${char.stats.strength}/${char.stats.agility}/${char.stats.intellect}/${char.stats.constitution}, ${char.deck.length} cartas, ${char.relics.length} rel.)`;

    const byProfile = {} as EnemyAggregateStats['byProfile'];

    for (const profile of profiles) {
      let wins = 0;
      let totalTurns = 0;
      let totalHp = 0;
      let totalHpOnWin = 0;
      let totalAmbush = 0;
      let stalemates = 0;

      for (let i = 0; i < fightsPerProfile; i++) {
        const res = simulateSingleCombat({
          character: char,
          enemies: [enemy],
          seed: baseSeed + i + 1,
          profile,
          catalogs,
          isBossCombat: enemy.category === 'BOSS',
          isEliteCombat: enemy.category === 'ELITE',
        });
        if (res.won) {
          wins += 1;
          totalHpOnWin += res.remainingHp;
        }
        if (res.stalemate) stalemates += 1;
        totalTurns += res.turns;
        totalHp += res.remainingHp;
        totalAmbush += res.ambushHpLost;
      }

      byProfile[profile] = {
        fights: fightsPerProfile,
        winRate: (wins / fightsPerProfile) * 100,
        avgTurns: totalTurns / fightsPerProfile,
        avgRemainingHp: totalHp / fightsPerProfile,
        avgRemainingHpOnWin: wins > 0 ? totalHpOnWin / wins : 0,
        avgAmbushLost: totalAmbush / fightsPerProfile,
        stalemates,
      };
    }

    results.push({
      enemyId: enemy.id,
      name: enemy.name,
      mythId: enemy.mythId,
      mythCategory: mythCat,
      role: enemy.category,
      baselineTier: baselineLabel,
      byProfile,
    });
  }

  return results;
}

/**
 * Simulates complete randomized-myth 3-Act campaigns across fixed seeds for all 3 profiles.
 */
export function runCampaignBenchmarks(
  catalogs: GameCatalogs = GAME_CATALOGS,
  runsPerProfile = 1000,
  baseSeed = 50000,
  openingBonus: 'NONE' | 'GOLD' | 'AGILITY' = 'NONE'
): CampaignAggregateStats {
  const profiles: readonly SimProfile[] = ['aleatorio', 'agressivo', 'defensivo'];
  const byProfile = {} as CampaignAggregateStats['byProfile'];
  const act1Snapshots: CharacterState[] = [];
  const act2Snapshots: CharacterState[] = [];

  for (const profile of profiles) {
    let wins = 0;
    let lossesCount = 0;
    let act1Clears = 0;
    let act2Clears = 0;
    let escorts = 0;
    let sumBattlesWon = 0;
    let sumEliteWins = 0;
    let sumBossWins = 0;
    let sumDeckSize = 0;
    let sumRelics = 0;
    let sumGoldEarned = 0;
    let sumAmbushDamage = 0;
    let sumCombatTurns = 0;
    const killers = new Map<string, number>();
    const routeMap = new Map<string, { runs: number; wins: number }>();
    const cardAppearance = new Map<string, { runs: number; wins: number }>();

    for (let i = 0; i < runsPerProfile; i++) {
      const o = simulateCampaign({
        seed: baseSeed + i + 1,
        profile,
        catalogs,
        openingBonus,
      });
      if (o.actSnapshots.afterMyth1) act1Snapshots.push(o.actSnapshots.afterMyth1);
      if (o.actSnapshots.afterMyth2) act2Snapshots.push(o.actSnapshots.afterMyth2);

      if (o.won) {
        wins += 1;
      } else {
        lossesCount += 1;
        const k = `${o.defeatedByName ?? 'Desconhecido'} (${o.finalMythId})`;
        killers.set(k, (killers.get(k) ?? 0) + 1);
      }
      if (o.mythsCleared >= 1) act1Clears += 1;
      if (o.mythsCleared >= 2) act2Clears += 1;
      if (o.bossEscortsTriggered > 0) escorts += 1;

      sumBattlesWon += o.totalBattlesWon;
      sumEliteWins += o.eliteWins;
      sumBossWins += o.bossWins;
      sumDeckSize += o.finalDeckSize;
      sumRelics += o.relicCount;
      sumGoldEarned += o.goldEarned;
      sumAmbushDamage += o.totalAmbushDamage;
      sumCombatTurns += o.totalTurnsInCombats;

      const routeKey = o.mythOrder
        .map((id) => catalogs.myths[id]?.name.split(' ').slice(-1)[0] ?? id)
        .join(' → ');
      let curRoute = routeMap.get(routeKey);
      if (!curRoute) {
        curRoute = { runs: 0, wins: 0 };
        routeMap.set(routeKey, curRoute);
      }
      curRoute.runs += 1;
      if (o.won) curRoute.wins += 1;

      const seenCards = new Set(o.finalDeckCardIds);
      for (const cid of seenCards) {
        let cc = cardAppearance.get(cid);
        if (!cc) {
          cc = { runs: 0, wins: 0 };
          cardAppearance.set(cid, cc);
        }
        cc.runs += 1;
        if (o.won) cc.wins += 1;
      }
    }

    const byRoute: Record<string, { runs: number; wins: number; winRate: number }> = {};
    for (const [k, v] of routeMap.entries()) {
      byRoute[k] = { ...v, winRate: (v.wins / v.runs) * 100 };
    }

    const cardWinRateDelta = [...cardAppearance.entries()]
      .filter(([, v]) => v.runs >= 30)
      .map(([cardId, v]) => ({
        cardId,
        name: catalogs.cards[cardId]?.name ?? cardId,
        count: v.runs,
        winRate: (v.wins / v.runs) * 100,
      }))
      .sort((a, b) => b.winRate - a.winRate);

    byProfile[profile] = {
      winRate: (wins / runsPerProfile) * 100,
      act1ClearRate: (act1Clears / runsPerProfile) * 100,
      act2ClearRate: (act2Clears / runsPerProfile) * 100,
      avgBattlesWon: sumBattlesWon / runsPerProfile,
      avgEliteWins: sumEliteWins / runsPerProfile,
      avgBossWins: sumBossWins / runsPerProfile,
      escortRatePerRun: (escorts / runsPerProfile) * 100,
      avgDeckSize: sumDeckSize / runsPerProfile,
      avgRelics: sumRelics / runsPerProfile,
      avgGoldEarned: sumGoldEarned / runsPerProfile,
      avgAmbushDamage: sumAmbushDamage / runsPerProfile,
      avgCombatTurns: sumCombatTurns / runsPerProfile,
      topKillers: [...killers.entries()]
        .map(([killer, count]) => ({
          killer,
          count,
          pct: lossesCount > 0 ? (count / lossesCount) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12),
      byRoute,
      cardWinRateDelta,
    };
  }

  const avgChars = (arr: CharacterState[]) => {
    if (arr.length === 0) {
      return {
        hp: 0,
        maxHp: 0,
        stats: { strength: 0, agility: 0, intellect: 0, constitution: 0 },
        deckSize: 0,
        relics: 0,
      };
    }
    const n = arr.length;
    let sumHp = 0;
    let sumMaxHp = 0;
    let sumStr = 0;
    let sumAgi = 0;
    let sumInt = 0;
    let sumCon = 0;
    let sumDeck = 0;
    let sumRelics = 0;
    for (const c of arr) {
      sumHp += c.hp;
      sumMaxHp += c.maxHp;
      sumStr += c.stats.strength;
      sumAgi += c.stats.agility;
      sumInt += c.stats.intellect;
      sumCon += c.stats.constitution;
      sumDeck += c.deck.length;
      sumRelics += c.relics.length;
    }
    return {
      hp: sumHp / n,
      maxHp: sumMaxHp / n,
      stats: {
        strength: sumStr / n,
        agility: sumAgi / n,
        intellect: sumInt / n,
        constitution: sumCon / n,
      },
      deckSize: sumDeck / n,
      relics: sumRelics / n,
    };
  };

  return {
    runsPerProfile,
    byProfile,
    medianCharacters: {
      afterMyth1: avgChars(act1Snapshots),
      afterMyth2: avgChars(act2Snapshots),
    },
  };
}

import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { runCampaignBenchmarks, runEnemyBenchmarks } from './benchmarks';
import {
  buildProposedTunedCatalogs,
  extractRepresentativePreBossSnapshots,
  runGroupAndEscortBenchmarks,
  runIssue71StatusSensitivity,
  runYamataHeadDropExperiment,
} from './experiments';
import { runParityChecks } from './parity';
import { writeSimulationReport } from './generateReport';
import { GAME_CATALOGS } from '../src/data';

function main() {
  const start = Date.now();
  runParityChecks();

  console.log('1/6 Extraindo snapshots reais pré-chefe...');
  const snapshots = extractRepresentativePreBossSnapshots(GAME_CATALOGS);
  console.log('  Ato 1 Pre-Chefe:', snapshots.act1PreBoss.hp, '/', snapshots.act1PreBoss.maxHp, 'deck:', snapshots.act1PreBoss.deck.length, 'relics:', snapshots.act1PreBoss.relics.length, 'stats:', JSON.stringify(snapshots.act1PreBoss.stats));
  console.log('  Ato 2 Pre-Chefe:', snapshots.act2PreBoss.hp, '/', snapshots.act2PreBoss.maxHp, 'deck:', snapshots.act2PreBoss.deck.length, 'relics:', snapshots.act2PreBoss.relics.length, 'stats:', JSON.stringify(snapshots.act2PreBoss.stats));
  console.log('  Ato 3 Pre-Chefe:', snapshots.act3PreBoss.hp, '/', snapshots.act3PreBoss.maxHp, 'deck:', snapshots.act3PreBoss.deck.length, 'relics:', snapshots.act3PreBoss.relics.length, 'stats:', JSON.stringify(snapshots.act3PreBoss.stats));

  console.log('2/6 Executando campanhas baseline (1000 x 3 = 3000)...');
  const campaignsBefore = runCampaignBenchmarks(GAME_CATALOGS, 1000, 50000, 'NONE');
  const campaignsBonusAgi = runCampaignBenchmarks(GAME_CATALOGS, 500, 60000, 'AGILITY');
  const campaignsBonusGold = runCampaignBenchmarks(GAME_CATALOGS, 500, 60000, 'GOLD');

  console.log('3/6 Executando benchmarks dos 36 inimigos (1000 x 3 x 36 = 108.000)...');
  const enemiesBefore = runEnemyBenchmarks(GAME_CATALOGS, 1000, 10000);

  console.log('4/6 Executando grupos, escolta (<5 batalhas) e Yamata cabeças...');
  const groups = runGroupAndEscortBenchmarks(snapshots, GAME_CATALOGS, 1000);
  const yamataExp = runYamataHeadDropExperiment(snapshots.act1PreBoss, GAME_CATALOGS, 1000);
  const issue71 = runIssue71StatusSensitivity(snapshots, GAME_CATALOGS, 500);

  const forceWithTuned = process.argv.includes('--with-tuned');
  const tunedCatalogs = buildProposedTunedCatalogs(GAME_CATALOGS);
  const hasTunedDiff =
    !isDeepStrictEqual(GAME_CATALOGS.enemies, tunedCatalogs.enemies) ||
    !isDeepStrictEqual(GAME_CATALOGS.cards, tunedCatalogs.cards) ||
    tunedCatalogs.myths !== GAME_CATALOGS.myths ||
    tunedCatalogs.relicEffects !== GAME_CATALOGS.relicEffects ||
    tunedCatalogs.divineElements !== GAME_CATALOGS.divineElements ||
    tunedCatalogs.events !== GAME_CATALOGS.events ||
    tunedCatalogs.challengePacts !== GAME_CATALOGS.challengePacts ||
    tunedCatalogs.mutations !== GAME_CATALOGS.mutations;

  let campaignsAfter = campaignsBefore;
  let enemiesAfter = enemiesBefore;
  if (forceWithTuned || hasTunedDiff) {
    console.log('5/6 Executando simulação Pós-Ajuste (After Tuning) nas mesmas seeds...');
    campaignsAfter = runCampaignBenchmarks(tunedCatalogs, 1000, 50000, 'NONE');
    enemiesAfter = runEnemyBenchmarks(tunedCatalogs, 1000, 10000);
  } else {
    console.log('5/6 Catálogo tuned idêntico ao baseline; reutilizando resultados baseline (use --with-tuned para forçar).');
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    durationSec: Number(((Date.now() - start) / 1000).toFixed(2)),
    snapshots: {
      act1PreBoss: { hp: snapshots.act1PreBoss.hp, maxHp: snapshots.act1PreBoss.maxHp, stats: snapshots.act1PreBoss.stats, deckSize: snapshots.act1PreBoss.deck.length, relics: snapshots.act1PreBoss.relics.length },
      act2PreBoss: { hp: snapshots.act2PreBoss.hp, maxHp: snapshots.act2PreBoss.maxHp, stats: snapshots.act2PreBoss.stats, deckSize: snapshots.act2PreBoss.deck.length, relics: snapshots.act2PreBoss.relics.length },
      act3PreBoss: { hp: snapshots.act3PreBoss.hp, maxHp: snapshots.act3PreBoss.maxHp, stats: snapshots.act3PreBoss.stats, deckSize: snapshots.act3PreBoss.deck.length, relics: snapshots.act3PreBoss.relics.length },
    },
    campaignsBefore,
    campaignsBonusAgi: {
      ale: campaignsBonusAgi.byProfile.aleatorio.winRate,
      agr: campaignsBonusAgi.byProfile.agressivo.winRate,
      def: campaignsBonusAgi.byProfile.defensivo.winRate,
    },
    campaignsBonusGold: {
      ale: campaignsBonusGold.byProfile.aleatorio.winRate,
      agr: campaignsBonusGold.byProfile.agressivo.winRate,
      def: campaignsBonusGold.byProfile.defensivo.winRate,
    },
    enemiesBefore,
    groups,
    yamataExp,
    issue71,
    campaignsAfter,
    enemiesAfter,
  };

  const outJsonPath = path.resolve(process.cwd(), 'simulador', 'results.json');
  fs.writeFileSync(outJsonPath, JSON.stringify(payload, null, 2), 'utf-8');
  const reportPath = writeSimulationReport(outJsonPath);
  console.log(`6/6 Resultados salvos em ${outJsonPath} e relatório em ${reportPath} (${payload.durationSec}s)`);

  console.log('\n=== COMPARAÇÃO ANTES vs DEPOIS (CAMPANHAS 1000 seeds/perfil) ===');
  for (const p of ['aleatorio', 'agressivo', 'defensivo'] as const) {
    const b = campaignsBefore.byProfile[p];
    const a = campaignsAfter.byProfile[p];
    console.log(
      `[${p}] Win: ${b.winRate.toFixed(1)}% -> ${a.winRate.toFixed(1)}% | Act1: ${b.act1ClearRate.toFixed(1)}% -> ${a.act1ClearRate.toFixed(1)}% | Act2: ${b.act2ClearRate.toFixed(1)}% -> ${a.act2ClearRate.toFixed(1)}%`
    );
  }
  console.log('\n=== YAMATA HEAD DROP SENSITIVITY ===');
  console.log('Live:', JSON.stringify(yamataExp.liveSingleEntity));
  console.log('8-Head Decay:', JSON.stringify(yamataExp.hypotheticalHeadDrop));
  console.log('\n=== ISSUE #71 STATUS SENSITIVITY ===');
  console.log(JSON.stringify(issue71, null, 2));
}

main();

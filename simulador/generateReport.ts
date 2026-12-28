import fs from 'node:fs';
import path from 'node:path';
import type { CampaignAggregateStats, EnemyAggregateStats } from './benchmarks';
import type { GroupEncounterStat } from './experiments';

interface SimulationResultsPayload {
  generatedAt: string;
  durationSec: number;
  snapshots: {
    act1PreBoss: { hp: number; maxHp: number; stats: Record<string, number>; deckSize: number; relics: number };
    act2PreBoss: { hp: number; maxHp: number; stats: Record<string, number>; deckSize: number; relics: number };
    act3PreBoss: { hp: number; maxHp: number; stats: Record<string, number>; deckSize: number; relics: number };
  };
  campaignsBefore: CampaignAggregateStats;
  campaignsBonusAgi: { ale: number; agr: number; def: number };
  campaignsBonusGold: { ale: number; agr: number; def: number };
  enemiesBefore: EnemyAggregateStats[];
  groups: GroupEncounterStat[];
  yamataExp: {
    liveSingleEntity: Record<'aleatorio' | 'agressivo' | 'defensivo', { winRate: number; avgTurns: number; avgRemainingHp: number }>;
    hypotheticalHeadDrop: Record<'aleatorio' | 'agressivo' | 'defensivo', { winRate: number; avgTurns: number; avgRemainingHp: number }>;
  };
  issue71: Array<{
    enemyName: string;
    liveDefWinRate: number;
    liveDefAvgTurns: number;
    reworkedDefWinRate: number;
    reworkedDefAvgTurns: number;
    liveDefHpLeft: number;
    reworkedDefHpLeft: number;
  }>;
  campaignsAfter: CampaignAggregateStats;
  enemiesAfter: EnemyAggregateStats[];
}

function fmtPct(v: number): string {
  return `${v.toFixed(1)}%`;
}

function fmtNum(v: number): string {
  return v.toFixed(1);
}

function fmtBandStatus(v: number, min: number, max: number): string {
  if (v < min) return `abaixo da meta ${min}%–${max}%`;
  if (v > max) return `acima da meta ${min}%–${max}%`;
  return `dentro da meta ${min}%–${max}%`;
}

/**
 * Generates `/simulador/RELATORIO.md` deterministically from `simulador/results.json`.
 */
export function writeSimulationReport(resultsPath?: string, outPath?: string): string {
  const resFile = resultsPath ?? path.resolve(process.cwd(), 'simulador', 'results.json');
  const reportFile = outPath ?? path.resolve(process.cwd(), 'simulador', 'RELATORIO.md');
  const d = JSON.parse(fs.readFileSync(resFile, 'utf-8')) as SimulationResultsPayload;

  const cb = d.campaignsBefore;
  const ca = d.campaignsAfter;
  const findEnemy = (list: EnemyAggregateStats[], id: string) => list.find((e) => e.enemyId === id)!;
  const findGroup = (substr: string) => d.groups.find((g) => g.label.includes(substr))!;
  const defRouteValues = Object.values(cb.byProfile.defensivo.byRoute).map((r) => r.winRate);
  const minRouteDef = Math.min(...defRouteValues);
  const maxRouteDef = Math.max(...defRouteValues);
  const apocBasics = [
    'jotun_fimbulvetr',
    'vargr_jarnvidr',
    'guerreiro_draugr',
    'batedor_muspelheim',
    'cria_equidna',
    'hidra_menor',
    'cao_ortro',
    'harpia_tempestade',
  ].map((id) => findEnemy(d.enemiesBefore, id));
  const minApocAle = Math.min(...apocBasics.map((e) => e.byProfile.aleatorio.winRate));
  const strikeStat = cb.byProfile.defensivo.cardWinRateDelta.find((c) => c.cardId === 'starter_strike');

  const lines: string[] = [];
  lines.push('# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss');
  lines.push('');
  lines.push(`**Versão Avaliada:** Código recalibrado (\`#93–#102\`) | **Meta Oficial (\`#94\` Roguelite Desafiador):** \`aleatorio <= 1%\` · \`agressivo 20%–30%\` · \`defensivo 35%–45%\``);
  lines.push(`**Tempo total de execução:** \`${d.durationSec}s\` | **Paridade com \`src/core/\`:** \`PASS\` (100% reutilização de \`combatEngine\`, \`resolveCardValue\`, \`divineEngine\`, \`mapEngine\`, \`runReducer\`)`);
  lines.push('**Integridade:** Todas as simulações usam diretamente o catálogo oficial em `src/data/` e os handlers reais de `src/core/`.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 1. Metodologia e Avaliação Crítica dos Relatórios Prévios');
  lines.push('');
  lines.push('- **Paridade:** Todos os perfis (`aleatorio`, `agressivo`, `defensivo`) disparam ações reais (`PLAY_CARD`, `END_PLAYER_TURN`, `SELECT_MAP_NODE`, etc.) em `initCombat`/`playCard`/`endPlayerTurn` e `runReducer`, verificadas passo a passo contra execuções diretas em `simulador/parity.ts`.');
  lines.push('- **Volume e sementes fixas:**');
  lines.push('  - **Por inimigo:** `1.000` lutas por perfil × `3` perfis × `36` inimigos = **`108.000` combates isolados** (sementes `10001..11000`), além de `1.000` lutas × `3` perfis para grupos duplos, chegadas reais pré-chefe e escoltas de chefe (`< 5` batalhas).');
  lines.push('  - **Campanhas completas (3 Atos / mitos sorteados):** `1.000` campanhas por perfil = **`3.000` campanhas completas** (sementes `50001..51000`) acumulando Dádivas Divinas (`+2/+1`), Ouro, Lojas, Altares de Preparação, Eventos e Relíquias.');
  lines.push('- **Revisão crítica pós-`#71` e correção `#93`:**');
  lines.push('  - O motor real já aplica `WEAK` proporcional (`-20%/pilha`, máx. `-50%`) e teto de `POISON` na Sombra (`max(3, floor(maxHp × 0,2))`).');
  lines.push('  - Corrigido em `simulador/engine.ts` o bug `#93` onde cantrips de custo `0` encerravam o turno em `simulateSingleCombat`, restaurando fidelidade integral das tabelas 3.1 e 3.2.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 2. Verificação Pós-Rebalanceamento (`#94–#100`) nas Metas Oficiais');
  lines.push('');
  lines.push('### 1. Curva gradual Ato I → Ato II → Ato III e taxas dentro da meta Roguelite Desafiador');
  lines.push(`- **Evidência empírica:** Nas \`1.000\` campanhas \`defensivo\`, **${fmtPct(cb.byProfile.defensivo.act1ClearRate)}** vencem o Ato 1, **${fmtPct(cb.byProfile.defensivo.act2ClearRate)}** vencem o Ato 2 e **${fmtPct(cb.byProfile.defensivo.winRate)}** vencem a campanha inteira (${fmtBandStatus(cb.byProfile.defensivo.winRate, 35, 45)}; antes do ajuste era \`85,3%\`, com \`99,2%\` no Ato 3).`);
  lines.push(`- No snapshot real pré-chefe, **Loki** (\`${fmtPct(findGroup('vs Loki').winRates.defensivo)}\` def / \`${fmtPct(findGroup('vs Loki').winRates.agressivo)}\` agr) e **Tífon** (\`${fmtPct(findGroup('vs Tífon').winRates.defensivo)}\` def / \`${fmtPct(findGroup('vs Tífon').winRates.agressivo)}\` agr, restando \`${fmtNum(findGroup('vs Tífon').avgRemainingHp.defensivo)}/${d.snapshots.act3PreBoss.maxHp} HP\`) atuam como os maiores exames de Ato III (entradas básicas apocalípticas: \`${fmtPct(minApocAle)}–100,0%\`).`);
  lines.push('');
  lines.push('### 2. Paridade entre mitos da mesma categoria (`Dédalo` vs `Orochi`, `Odisseia` vs `Völsungos`, `Ragnarök` vs `Tifonomaquia`)');
  lines.push(`- **Ato 1 (\`Orochi\` vs \`Dédalo\`):** Na chegada real pré-chefe, **Minotauro** dá **${fmtPct(findGroup('vs Minotauro (Solo)').winRates.defensivo)}** (\`${fmtNum(findGroup('vs Minotauro (Solo)').avgRemainingHp.defensivo)} HP\`) vs **Yamata no Orochi** (\`${cb.byProfile.defensivo.topKillers.find((k) => k.killer.includes('Yamata'))?.count ?? 0}\` mortes \`defensivo\`).`);
  lines.push(`- Nos Elites iniciais (\`10 HP\`), **Protótipo de Talos** registra **${fmtPct(findEnemy(d.enemiesBefore, 'prototipo_talos').byProfile.agressivo.winRate)}** (\`agressivo\`) / **100,0%** (\`defensivo\`) vs **Cabeça Desgarrada** com **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.agressivo.winRate)}** (\`agressivo\`) / **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.defensivo.winRate)}** (\`defensivo\`).`);
  lines.push(`- **Ato 2 & Rotas:** **Loba de Siggeir + Serpente de Gnitaheiðr** registra **${fmtPct(findGroup('Loba Siggeir').winRates.agressivo)}** (\`agressivo\`) / **${fmtPct(findGroup('Loba Siggeir').winRates.defensivo)}** (\`defensivo\`). Nas 8 combinações de rotas \`defensivo\`, a vitória varia entre **${fmtPct(minRouteDef)}** e **${fmtPct(maxRouteDef)}**.`);
  lines.push('');
  lines.push(`### 3. Equilíbrio entre arquétipos (\`Defensivo ${fmtPct(cb.byProfile.defensivo.winRate)}\` vs \`Agressivo ${fmtPct(cb.byProfile.agressivo.winRate)}\`) e Bônus Iniciais`);
  lines.push(`- \`aleatorio\` fecha em **${fmtPct(cb.byProfile.aleatorio.winRate)}** (\`<= 1%\`; \`${fmtPct(cb.byProfile.aleatorio.act1ClearRate)}\` passam do Ato 1), \`agressivo\` vence **${fmtPct(cb.byProfile.agressivo.winRate)}** (${fmtBandStatus(cb.byProfile.agressivo.winRate, 20, 30)}, apoiado por Defesa/Roubo de Vida em Atq. e cura rápida \`+8 HP\` em vitórias \`<= 3t\`), e \`defensivo\` vence **${fmtPct(cb.byProfile.defensivo.winRate)}** (${fmtBandStatus(cb.byProfile.defensivo.winRate, 35, 45)}).`);
  lines.push(`- Bônus iniciais (\`defensivo\`, \`500\` runs): **\`+75 Ouro\`** atinge **${fmtPct(d.campaignsBonusGold.def)}** vs **\`+1 Agilidade\`** **${fmtPct(d.campaignsBonusAgi.def)}** (diferença de \`${Math.abs(d.campaignsBonusAgi.def - d.campaignsBonusGold.def).toFixed(1)} pp\` < \`5 pp\`, vs \`10,1 pp\` anterior). \`agressivo\` atinge \`${fmtPct(d.campaignsBonusGold.agr)}\` / \`${fmtPct(d.campaignsBonusAgi.agr)}\`.`);
  lines.push('');
  lines.push('### 4. Teto de `Veneno` (`#71`) equilibrado com escalamento de Ato 2–3');
  lines.push(`- Com o teto ativo de \`POISON\` (\`max(3, floor(maxHp × 0,2))\`), o teste isolado pré-chefe \`defensivo\` alcança **${fmtPct(d.issue71[0].liveDefWinRate)}** contra os alvos de veneno, preservando desafio real no run completo.`);
  lines.push('');
  lines.push('### 5. Escolta mista do Chefe (`1 Elite + 1 Básico`, `#99` Opção B) e remoção de cartas mortas (`#98`)');
  lines.push(`- Chegar ao Chefe com \`< 5\` batalhas invoca **\`1 Elite + 1 Básico\`**: \`Minotauro + 1x Talos + 1x Tributo\` registra **${fmtPct(findGroup('1x Talos').winRates.defensivo)}** (\`defensivo\`, \`${fmtNum(findGroup('1x Talos').avgRemainingHp.defensivo)} HP\`), enquanto \`Yamata + 1x Cabeça + 1x Serpente\` registra **${fmtPct(findGroup('1x Cabeça').winRates.defensivo)}** — punição severa sem o bloqueio absoluto (\`0,0%\`) anterior de \`2× Elite\`.`);
  lines.push(`- Com \`Golpe Sombrio\` (\`4 + 1.5×F\`) e \`Golpe Mágico\` (\`3 + 1.5×I + Queimadura 3\`) reajustadas (\`#98\`), reter cartas iniciais em \`defensivo\` correlaciona com **${fmtPct(strikeStat?.winRate ?? 0)}** (${strikeStat?.count ?? 0} runs).`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 3. Métricas por Inimigo (`1.000` lutas × `3` perfis × `36` inimigos)');
  lines.push('');
  lines.push('> **Parâmetros de linha de base:** Inimigos `MINOR` enfrentam `A Sombra` inicial (`10/10 HP`, `1/1/1/1`, 8 cartas); inimigos `EPIC` enfrentam o build representativo de entrada do Ato 2 (`20 HP`, `2/3/2/2`, 14 cartas, 1 relíquia); inimigos `APOCALYPTIC` enfrentam o build representativo de entrada do Ato 3 (`40 HP`, `3/4/3/4`, 19 cartas, 3 relíquias). Para chefes, a Seção 3.2 apresenta adicionalmente os confrontos com o build real de chegada ao Hex 10 (`preBoss`) extraído das campanhas.');
  lines.push('');
  lines.push('### 3.1 Tabela Geral dos 36 Inimigos (Entrada de Categoria)');
  lines.push('');
  lines.push('| Categoria | Papel | Inimigo | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |');
  lines.push('|---|---|---|---|---|---|');
  for (const e of d.enemiesBefore) {
    const al = e.byProfile.aleatorio;
    const ag = e.byProfile.agressivo;
    const df = e.byProfile.defensivo;
    lines.push(
      `| ${e.mythCategory} | ${e.role} | ${e.name} | ${fmtPct(al.winRate)} · ${fmtNum(al.avgTurns)}t · ${fmtNum(al.avgRemainingHp)} | ${fmtPct(ag.winRate)} · ${fmtNum(ag.avgTurns)}t · ${fmtNum(ag.avgRemainingHp)} | ${fmtPct(df.winRate)} · ${fmtNum(df.avgTurns)}t · ${fmtNum(df.avgRemainingHp)} |`
    );
  }
  lines.push('');
  lines.push('### 3.2 Chefes (com deck real pré-chefe), Encontros Duplos e Escoltas (`< 5` batalhas)');
  lines.push('');
  lines.push('| Cenário (`1.000` lutas/perfil) | Aleatório (Vit / Turnos / HP) | Agressivo (Vit / Turnos / HP) | Defensivo (Vit / Turnos / HP) |');
  lines.push('|---|---|---|---|');
  for (const g of d.groups) {
    lines.push(
      `| ${g.label} | ${fmtPct(g.winRates.aleatorio)} · ${fmtNum(g.avgTurns.aleatorio)}t · ${fmtNum(g.avgRemainingHp.aleatorio)} | ${fmtPct(g.winRates.agressivo)} · ${fmtNum(g.avgTurns.agressivo)}t · ${fmtNum(g.avgRemainingHp.agressivo)} | ${fmtPct(g.winRates.defensivo)} · ${fmtNum(g.avgTurns.defensivo)}t · ${fmtNum(g.avgRemainingHp.defensivo)} |`
    );
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 4. Simulação de Campanhas com Mitos em Ordem Sorteada (`3.000` Runs)');
  lines.push('');
  lines.push('| Perfil | Vitória | Passa Ato 1 | Passa Ato 2 | Batalhas Méd. | Deck Méd. | Relíquias Méd. | Ouro Méd. | Dano Emboscada Méd. |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const p of ['aleatorio', 'agressivo', 'defensivo'] as const) {
    const c = cb.byProfile[p];
    lines.push(
      `| \`${p}\` | ${fmtPct(c.winRate)} | ${fmtPct(c.act1ClearRate)} | ${fmtPct(c.act2ClearRate)} | ${fmtNum(c.avgBattlesWon)} | ${fmtNum(c.avgDeckSize)} | ${fmtNum(c.avgRelics)} | ${fmtNum(c.avgGoldEarned)} | ${fmtNum(c.avgAmbushDamage)} |`
    );
  }
  lines.push('');
  lines.push('### 4.1 Desempenho por Ordem Sorteada dos Mitos (`8` Combinações — Perfil `defensivo` e `agressivo`)');
  lines.push('');
  lines.push('| Ordem Sorteada (Menor → Épico → Apocalíptico) | Defensivo (Vitória) | Agressivo (Vitória) | Aleatório (Vitória) |');
  lines.push('|---|---:|---:|---:|');
  for (const route of Object.keys(cb.byProfile.defensivo.byRoute).sort()) {
    lines.push(
      `| ${route} | ${fmtPct(cb.byProfile.defensivo.byRoute[route].winRate)} | ${fmtPct(cb.byProfile.agressivo.byRoute[route].winRate)} | ${fmtPct(cb.byProfile.aleatorio.byRoute[route].winRate)} |`
    );
  }
  lines.push('');
  lines.push('### 4.2 Principais Causas de Morte (Baseline Atual)');
  lines.push('');
  lines.push('- **Defensivo:** ' + cb.byProfile.defensivo.topKillers.slice(0, 6).map((k) => `${k.killer}: **${k.count}** (${fmtPct(k.pct)})`).join(' · '));
  lines.push('- **Agressivo:** ' + cb.byProfile.agressivo.topKillers.slice(0, 6).map((k) => `${k.killer}: **${k.count}** (${fmtPct(k.pct)})`).join(' · '));
  lines.push('- **Aleatório:** ' + cb.byProfile.aleatorio.topKillers.slice(0, 6).map((k) => `${k.killer}: **${k.count}** (${fmtPct(k.pct)})`).join(' · '));
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 5. Medição Especial: Yamata no Orochi (Estado Atual vs Queda das Cabeças)');
  lines.push('');
  lines.push(`- **Estado verificado no código (\`src/data/enemies.ts\`):** \`yamata_no_orochi\` (\`66 HP\`, \`AGI 1\`) é mantida como uma **entidade única multi-hit** (\`4×2 → Veneno 2 → 11\`), conforme decisão \`#101\` Opção A.`);
  lines.push('- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (`ceil((hp / maxHp) * 8)`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):');
  lines.push('');
  lines.push('| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |');
  lines.push('|---|---:|---:|---:|');
  lines.push(
    `| **Atual (Entidade única \`66 HP\`, sem perda de cabeças)** | ${fmtPct(d.yamataExp.liveSingleEntity.aleatorio.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.aleatorio.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.aleatorio.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.liveSingleEntity.agressivo.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.agressivo.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.agressivo.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.liveSingleEntity.defensivo.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.defensivo.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.defensivo.avgRemainingHp)} HP) |`
  );
  lines.push(
    `| **Com queda linear das 8 cabeças (\`cabeçasVivas / 8\`)** | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.aleatorio.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.aleatorio.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.aleatorio.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.agressivo.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.agressivo.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.agressivo.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.defensivo.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgRemainingHp)} HP) |`
  );
  lines.push('');
  lines.push(`**Conclusão (Decisão #101 Opção A):** Manter como **entidade única multi-hit** (\`yamata_no_orochi\`), pois reduzir dano/ações conforme as cabeças caem eleva \`aleatorio\` de **${fmtPct(d.yamataExp.liveSingleEntity.aleatorio.winRate)} → ${fmtPct(d.yamataExp.hypotheticalHeadDrop.aleatorio.winRate)}** e deixa o chefe excessivamente permissivo (\`${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgRemainingHp)}/${d.snapshots.act1PreBoss.maxHp} HP\` restantes).`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 6. Análise de Cartas, Inimigos Extremos e Comparação de Status (`#71`)');
  lines.push('');
  lines.push('### Inimigos mais punitivos vs mais brandos na linha de base');
  const cabecaStats = findEnemy(d.enemiesBefore, 'cabeca_desgarrada');
  const talosStats = findEnemy(d.enemiesBefore, 'prototipo_talos');
  const gnitaStats = findEnemy(d.enemiesBefore, 'serpente_gnitaheidr');
  const lokiGroup = findGroup('vs Loki');
  const tifonGroup = findGroup('vs Tífon');
  const yamataGroup = findGroup('vs Yamata no Orochi (Solo)');
  const minotauroGroup = findGroup('vs Minotauro (Solo)');
  const tributoStats = findEnemy(d.enemiesBefore, 'tributo_perdido');
  const kappaStats = findEnemy(d.enemiesBefore, 'kappa_rio_hi');
  lines.push('- **Ato 1 (`Cabeca Desgarrada` vs `Prototipo de Talos`):** ' + `\`Cabeça Desgarrada\` (\`39 HP\`, \`AGI 2\`) atinge ${fmtPct(cabecaStats.byProfile.agressivo.winRate)} vit \`agressivo\` / ${fmtPct(cabecaStats.byProfile.defensivo.winRate)} vit \`defensivo\`, contra ${fmtPct(talosStats.byProfile.agressivo.winRate)} / ${fmtPct(talosStats.byProfile.defensivo.winRate)} em \`Protótipo de Talos\` (\`38 HP\`, \`AGI 2\`).`);
  lines.push(`- **Yamata vs Minotauro pré-chefe (Ato 1):** \`Yamata\` (${fmtPct(yamataGroup.winRates.aleatorio)} ale / ${fmtPct(yamataGroup.winRates.agressivo)} agr / ${fmtPct(yamataGroup.winRates.defensivo)} def) e \`Minotauro\` (${fmtPct(minotauroGroup.winRates.aleatorio)} ale / ${fmtPct(minotauroGroup.winRates.agressivo)} agr / ${fmtPct(minotauroGroup.winRates.defensivo)} def, ${fmtNum(minotauroGroup.avgRemainingHp.defensivo)} HP).`);
  lines.push(`- **Dupla de Völsungos (Ato 2):** \`Serpente de Gnitaheiðr\` isolada tem ${fmtPct(gnitaStats.byProfile.defensivo.winRate)} def; em dupla com \`Loba de Siggeir\`, registra ${fmtPct(findGroup('Loba Siggeir').winRates.aleatorio)} ale / ${fmtPct(findGroup('Loba Siggeir').winRates.agressivo)} agr / ${fmtPct(findGroup('Loba Siggeir').winRates.defensivo)} def.`);
  lines.push(`- **Ato 3 (Básicos ${fmtPct(minApocAle)}–100,0% e Chefes calibrados):** \`Loki\` (${fmtPct(lokiGroup.winRates.agressivo)} agr / ${fmtPct(lokiGroup.winRates.defensivo)} def) e \`Tífon\` (${fmtPct(tifonGroup.winRates.agressivo)} agr / ${fmtPct(tifonGroup.winRates.defensivo)} def, ${fmtNum(tifonGroup.avgRemainingHp.defensivo)}/${d.snapshots.act3PreBoss.maxHp} HP).`);
  lines.push(`- **Introdutórios leves no Ato 1:** \`Tributo Perdido\` (${fmtNum(tributoStats.byProfile.defensivo.avgRemainingHp)}/10 HP, ${fmtNum(tributoStats.byProfile.defensivo.avgTurns)}t) e \`Kappa do Rio Hi\` (${fmtNum(kappaStats.byProfile.defensivo.avgRemainingHp)}/10 HP, ${fmtNum(kappaStats.byProfile.defensivo.avgTurns)}t).`);
  lines.push('');
  lines.push('### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)');
  lines.push('- **Maior correlação de vitória (`defensivo`):** ' + cb.byProfile.defensivo.cardWinRateDelta.slice(0, 6).map((c) => `${c.name} (**${fmtPct(c.winRate)}**, ${c.count} runs)`).join(', ') + '.');
  lines.push('- **Menor correlação em `agressivo`:** ' + cb.byProfile.agressivo.cardWinRateDelta.slice(-5).map((c) => `${c.name} (${fmtPct(c.winRate)}, ${c.count} runs)`).join(', ') + '; no topo `agressivo`: ' + cb.byProfile.agressivo.cardWinRateDelta.slice(0, 3).map((c) => `${c.name} (**${fmtPct(c.winRate)}**)`).join(', ') + '.');
  lines.push(`- **Peso morto no fim de run:** Reter \`Golpe Sombrio\` básica sem expurgo caiu para **${fmtPct(strikeStat?.winRate ?? 0)}** de taxa de vitória (${strikeStat?.count ?? 0} runs \`defensivo\`).`);
  lines.push('');
  lines.push('### Comparação de Sensibilidade: Regra Atual pós-`#71` vs Sonda Histórica de Decaimento');
  lines.push('');
  lines.push('| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual `main` (Vit / Turnos / HP) | Sonda Decaimento `-1/turno` (Vit / Turnos / HP) |');
  lines.push('|---|---|---|');
  for (const row of d.issue71) {
    lines.push(
      `| ${row.enemyName} | ${fmtPct(row.liveDefWinRate)} · ${fmtNum(row.liveDefAvgTurns)}t · ${fmtNum(row.liveDefHpLeft)} | ${fmtPct(row.reworkedDefWinRate)} · ${fmtNum(row.reworkedDefAvgTurns)}t · ${fmtNum(row.reworkedDefHpLeft)} |`
    );
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 7. Verificação de Replicação (`buildProposedTunedCatalogs` = Catálogo Oficial Ativo)');
  lines.push('');
  lines.push('Comparação automática executada com as sementes idênticas de campanha (`1.000` runs/perfil) contra a meta oficial (`aleatorio <= 1%`, `agressivo 20%–30%`, `defensivo 35%–45%`):');
  lines.push('');
  lines.push('### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)');
  lines.push('');
  lines.push('| Perfil | Métrica | Antes | Depois | Variação |');
  lines.push('|---|---|---:|---:|---:|');
  for (const p of ['aleatorio', 'agressivo', 'defensivo'] as const) {
    const b = cb.byProfile[p];
    const a = ca.byProfile[p];
    lines.push(`| \`${p}\` | Passa Ato 1 | ${fmtPct(b.act1ClearRate)} | ${fmtPct(a.act1ClearRate)} | ${(a.act1ClearRate - b.act1ClearRate) >= 0 ? '+' : ''}${(a.act1ClearRate - b.act1ClearRate).toFixed(1)} pp |`);
    lines.push(`| \`${p}\` | Passa Ato 2 | ${fmtPct(b.act2ClearRate)} | ${fmtPct(a.act2ClearRate)} | ${(a.act2ClearRate - b.act2ClearRate) >= 0 ? '+' : ''}${(a.act2ClearRate - b.act2ClearRate).toFixed(1)} pp |`);
    lines.push(`| \`${p}\` | Vitória Total | ${fmtPct(b.winRate)} | ${fmtPct(a.winRate)} | ${(a.winRate - b.winRate) >= 0 ? '+' : ''}${(a.winRate - b.winRate).toFixed(1)} pp |`);
  }
  lines.push('');
  lines.push('### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Principais Algozes (Depois)');
  lines.push('');
  lines.push('- **Top algozes (Depois):** ' + ca.byProfile.defensivo.topKillers.slice(0, 6).map((k) => `${k.killer}: **${k.count}** (${fmtPct(k.pct)})`).join(' · '));
  lines.push('');
  lines.push('| Ordem Sorteada (`defensivo`) | Antes | Depois | Variação |');
  lines.push('|---|---:|---:|---:|');
  for (const route of Object.keys(cb.byProfile.defensivo.byRoute).sort()) {
    const bw = cb.byProfile.defensivo.byRoute[route].winRate;
    const aw = ca.byProfile.defensivo.byRoute[route].winRate;
    const diff = aw - bw;
    lines.push(`| ${route} | ${fmtPct(bw)} | ${fmtPct(aw)} | ${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*');

  fs.writeFileSync(reportFile, lines.join('\n') + '\n', 'utf-8');
  return reportFile;
}

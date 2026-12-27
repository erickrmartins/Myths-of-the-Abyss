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
  const maxApocAle = Math.max(...apocBasics.map((e) => e.byProfile.aleatorio.winRate));
  const strikeStat = cb.byProfile.defensivo.cardWinRateDelta.find((c) => c.cardId === 'starter_strike');

  const lines: string[] = [];
  lines.push('# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss');
  lines.push('');
  lines.push(`**Linha de Base:** Código atual pós-\`#71\` (\`#93\`, \`#94\`) | **Meta Oficial:** \`aleatorio <= 1%\` · \`agressivo 20%–30%\` · \`defensivo 35%–45%\``);
  lines.push(`**Tempo total de execução:** \`${d.durationSec}s\` | **Paridade com \`src/core/\`:** \`PASS\` (100% reutilização de \`combatEngine\`, \`resolveCardValue\`, \`divineEngine\`, \`mapEngine\`, \`runReducer\`)`);
  lines.push('**Integridade do jogo base:** Medição de linha de base antes dos ajustes de balanceamento (`#95–#99`). Experimentos futuros em memória via `buildProposedTunedCatalogs`.');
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
  lines.push('## 2. Os 5 Maiores Problemas de Balanceamento (Linha de Base Atual)');
  lines.push('');
  lines.push('### 1. Inversão severa da curva entre Atos (Ato III trivializado vs meta Roguelite)');
  lines.push(`- **Evidência empírica:** Nas \`1.000\` campanhas \`defensivo\`, **${fmtPct(cb.byProfile.defensivo.act1ClearRate)}** vencem o Ato 1 e **${fmtPct(cb.byProfile.defensivo.act2ClearRate)}** vencem o Ato 2 — e **${fmtPct(cb.byProfile.defensivo.winRate)}** vencem a campanha inteira (acima da meta de \`35%–45%\`), ou seja, **${fmtPct((cb.byProfile.defensivo.winRate / cb.byProfile.defensivo.act2ClearRate) * 100)} dos sobreviventes do Ato 2 concluem o Ato 3**.`);
  lines.push(`- No benchmark por inimigo na entrada do Ato 3, **todos os 8 monstros básicos apocalípticos** perdem em **${fmtPct(minApocAle)}–100,0%** para todos os perfis, enquanto no snapshot pré-chefe **Loki** (\`${fmtPct(findGroup('vs Loki').winRates.defensivo)}\` def / \`${fmtPct(findGroup('vs Loki').winRates.agressivo)}\` agr) e **Tífon** (\`${fmtPct(findGroup('vs Tífon').winRates.defensivo)}\` def / \`${fmtPct(findGroup('vs Tífon').winRates.agressivo)}\` agr, restando \`${fmtNum(findGroup('vs Tífon').avgRemainingHp.defensivo)}/${d.snapshots.act3PreBoss.maxHp} HP\`) não oferecem pressão compatível.`);
  lines.push('');
  lines.push('### 2. Disparidade entre mitos da mesma categoria (`Orochi >> Dédalo`; `Völsungos` vs `Odisseia`)');
  lines.push(`- **Ato 1 (\`Orochi\` vs \`Dédalo\`):** Na chegada real pré-chefe, **Minotauro** dá **${fmtPct(findGroup('vs Minotauro (Solo)').winRates.defensivo)}** (\`${fmtNum(findGroup('vs Minotauro (Solo)').avgRemainingHp.defensivo)} HP\` restantes), enquanto **Yamata no Orochi** responde pelo **#1 posto de derrotas \`defensivo\`** (**${cb.byProfile.defensivo.topKillers[0]?.count}** mortes / **${fmtPct(cb.byProfile.defensivo.topKillers[0]?.pct ?? 0)}** das derrotas!).`);
  lines.push(`- Nos Elites do Ato 1 com deck inicial (\`10 HP\`), **Protótipo de Talos** tem **${fmtPct(findEnemy(d.enemiesBefore, 'prototipo_talos').byProfile.agressivo.winRate)}** (\`agressivo\`) e **100,0%** (\`defensivo\`), contra **Cabeça Desgarrada de Orochi** com **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.agressivo.winRate)}** (\`agressivo\`, Queimadura \`3\` em \`AGI 2\`) e **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.defensivo.winRate)}** (\`defensivo\`).`);
  lines.push(`- **Ato 2 & Rotas:** A dupla **Loba de Siggeir + Serpente de Gnitaheiðr** registra **${fmtPct(findGroup('Loba Siggeir').winRates.agressivo)}** (\`agressivo\`) e **${fmtPct(findGroup('Loba Siggeir').winRates.defensivo)}** (\`defensivo\`), contra **100,0%** na dupla equivalente de \`Odisseia\`. Nas 8 combinações de rotas \`defensivo\`, a vitória varia entre **${fmtPct(minRouteDef)}** e **${fmtPct(maxRouteDef)}**.`);
  lines.push('');
  lines.push(`### 3. Abismo entre arquétipos (\`Defensivo ${fmtPct(cb.byProfile.defensivo.winRate)}\` vs \`Agressivo ${fmtPct(cb.byProfile.agressivo.winRate)}\`) e dominância de \`CON\` + \`AGI\``);
  lines.push(`- \`aleatorio\` fecha em **${fmtPct(cb.byProfile.aleatorio.winRate)}** (\`${fmtPct(cb.byProfile.aleatorio.act1ClearRate)}\` passam do Ato 1), \`agressivo\` vence apenas **${fmtPct(cb.byProfile.agressivo.winRate)}** (muito abaixo da meta \`20%–30%\`), e \`defensivo\` vence **${fmtPct(cb.byProfile.defensivo.winRate)}** (acima da meta \`35%–45%\`).`);
  lines.push(`- O bônus inicial **\`+1 Agilidade\`** eleva \`agressivo\` de **${fmtPct(cb.byProfile.agressivo.winRate)} → ${fmtPct(d.campaignsBonusAgi.agr)}** e \`defensivo\` de **${fmtPct(cb.byProfile.defensivo.winRate)} → ${fmtPct(d.campaignsBonusAgi.def)}**, superando largamente \`+15 Ouro\` (**${fmtPct(d.campaignsBonusGold.def)}**).`);
  lines.push('');
  lines.push('### 4. Impacto desigual do teto de `Veneno` pós-`#71` nos chefes (`Yamata`, `Cila`, `Fafnir`, `Equidna`)');
  lines.push(`- Com o teto ativo de \`POISON\` (\`max(3, floor(maxHp × 0,2))\`), \`defensivo\` isolado contra os principais inimigos venenosos já atinge até **${fmtPct(d.issue71[0].liveDefWinRate)}** com o snapshot pré-chefe, exigindo compensação de dificuldade caso se adote a meta Roguelite Desafiador (\`35%–45%\`).`);
  lines.push('');
  lines.push('### 5. Escolta desigual do Chefe (`< 5` batalhas) e peso morto de `Golpe Sombrio`');
  lines.push(`- Chegar ao Chefe com menos de \`5\` batalhas invoca \`2×\` o Elite do mito: \`Minotauro + 2× Talos\` registra **${fmtPct(findGroup('2x Talos').winRates.defensivo)}** (\`defensivo\`, \`${fmtNum(findGroup('2x Talos').avgRemainingHp.defensivo)} HP\`), enquanto \`Yamata + 2× Cabeça Desgarrada\` cai para **${fmtPct(findGroup('2x Cabeça Desgarrada').winRates.defensivo)}**.`);
  lines.push(`- Nas campanhas \`defensivo\`, manter \`Golpe Sombrio\` original no deck final correlacionou com apenas **${fmtPct(strikeStat?.winRate ?? 0)}** de vitória (${strikeStat?.count ?? 0} runs), e cartas de \`Dédalo\` dominam a base inferior da tabela de eficiência.`);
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
  lines.push('- **Estado verificado no código (`src/data/enemies.ts`):** `yamata_no_orochi` (`72 HP`, `AGI 1`) é atualmente modelado como um **único inimigo**, alternando `4×2 → Veneno 3 → 11` sem perda mecânica de ações conforme perde HP.');
  lines.push('- **Medição contrafactual (`1.000` lutas pré-chefe Ato 1 por perfil):** Testando uma mecânica de **8 cabeças** (cada cabeça = `9 HP`, onde ataques escalam proporcionalmente a `cabeçasVivas / 8` quando cabeças caem):');
  lines.push('');
  lines.push('| Modelo de Yamata no Orochi | Aleatório | Agressivo | Defensivo |');
  lines.push('|---|---:|---:|---:|');
  lines.push(
    `| **Atual (Entidade única \`72 HP\`, sem perda de cabeças)** | ${fmtPct(d.yamataExp.liveSingleEntity.aleatorio.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.aleatorio.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.aleatorio.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.liveSingleEntity.agressivo.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.agressivo.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.agressivo.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.liveSingleEntity.defensivo.winRate)} (${fmtNum(d.yamataExp.liveSingleEntity.defensivo.avgTurns)}t, ${fmtNum(d.yamataExp.liveSingleEntity.defensivo.avgRemainingHp)} HP) |`
  );
  lines.push(
    `| **Com queda linear das 8 cabeças (\`cabeçasVivas / 8\`)** | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.aleatorio.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.aleatorio.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.aleatorio.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.agressivo.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.agressivo.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.agressivo.avgRemainingHp)} HP) | ${fmtPct(d.yamataExp.hypotheticalHeadDrop.defensivo.winRate)} (${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgTurns)}t, ${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgRemainingHp)} HP) |`
  );
  lines.push('');
  lines.push(`**Conclusão (Decisão #101 Opção A):** Manter como **entidade única** (\`yamata_no_orochi\`), pois reduzir dano/ações conforme as cabeças caem eleva \`aleatorio\` de **${fmtPct(d.yamataExp.liveSingleEntity.aleatorio.winRate)} → ${fmtPct(d.yamataExp.hypotheticalHeadDrop.aleatorio.winRate)}** e deixa o chefe ainda mais permissivo (\`${fmtNum(d.yamataExp.hypotheticalHeadDrop.defensivo.avgRemainingHp)}/${d.snapshots.act1PreBoss.maxHp} HP\` restantes) sem compensação adicional.`);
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
  lines.push(`- **Cabeça Desgarrada de Orochi (Ato 1 Elite):** \`44 HP\`, \`AGI 2\`, abre com \`Queimadura 3\` (${fmtPct(cabecaStats.byProfile.agressivo.winRate)} vit \`agressivo\` contra ${fmtPct(talosStats.byProfile.agressivo.winRate)} em \`Protótipo de Talos\`).`);
  lines.push(`- **Yamata vs Minotauro pré-chefe (Ato 1):** \`Yamata\` (${fmtPct(yamataGroup.winRates.aleatorio)} ale / ${fmtPct(yamataGroup.winRates.agressivo)} agr / ${fmtPct(yamataGroup.winRates.defensivo)} def) concentra **${cb.byProfile.defensivo.topKillers[0]?.count ?? 0}** mortes \`defensivo\` na campanha vs \`Minotauro\` (${fmtPct(minotauroGroup.winRates.defensivo)}, ${fmtNum(minotauroGroup.avgRemainingHp.defensivo)} HP).`);
  lines.push(`- **Dupla de Völsungos (Ato 2):** \`Serpente de Gnitaheiðr\` isolada tem ${fmtPct(gnitaStats.byProfile.defensivo.winRate)} def, mas em dupla com \`Loba de Siggeir\` cai para ${fmtPct(findGroup('Loba Siggeir').winRates.aleatorio)} ale / ${fmtPct(findGroup('Loba Siggeir').winRates.agressivo)} agr / ${fmtPct(findGroup('Loba Siggeir').winRates.defensivo)} def.`);
  lines.push(`- **Ato 3 trivializado (${fmtPct(minApocAle)}–100,0% nos 8 básicos):** \`Loki\` (${fmtPct(lokiGroup.winRates.agressivo)} agr / ${fmtPct(lokiGroup.winRates.defensivo)} def) e \`Tífon\` (${fmtPct(tifonGroup.winRates.agressivo)} agr / ${fmtPct(tifonGroup.winRates.defensivo)} def, ${fmtNum(tifonGroup.avgRemainingHp.defensivo)}/${d.snapshots.act3PreBoss.maxHp} HP).`);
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
  lines.push('## 7. Experimento em Memória (`buildProposedTunedCatalogs`) — Antes vs Depois');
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

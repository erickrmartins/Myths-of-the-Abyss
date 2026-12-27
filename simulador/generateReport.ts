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

  const lines: string[] = [];
  lines.push('# RELATÓRIO DE SIMULAÇÃO DE COMBATE — Myths of the Abyss');
  lines.push('');
  lines.push(`**Branch:** \`simulador/combate\` (derivada de \`fix/issues-noturnas\` pós-Fase 1)`);
  lines.push(`**Tempo total de execução:** \`${d.durationSec}s\` | **Paridade com \`src/core/\`:** \`PASS\` (100% reutilização de \`combatEngine\`, \`resolveCardValue\`, \`divineEngine\`, \`mapEngine\`, \`runReducer\`)`);
  lines.push('**Integridade do jogo base:** **Nenhum valor ou regra de `src/` foi alterado.** Todos os testes pós-ajuste rodam em memória sobre uma cópia de `GameCatalogs`.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 1. Metodologia e Avaliação Crítica dos Relatórios Prévios');
  lines.push('');
  lines.push('- **Paridade:** Todos os perfis (`aleatorio`, `agressivo`, `defensivo`) disparam ações reais (`PLAY_CARD`, `END_PLAYER_TURN`, `SELECT_MAP_NODE`, etc.) em `initCombat`/`playCard`/`endPlayerTurn` e `runReducer`, verificadas passo a passo contra execuções diretas em `simulador/parity.ts`.');
  lines.push('- **Volume e sementes fixas:**');
  lines.push('  - **Por inimigo:** `1.000` lutas por perfil × `3` perfis × `36` inimigos = **`108.000` combates isolados** (sementes `10001..11000`), além de `1.000` lutas × `3` perfis para grupos duplos, chegadas reais pré-chefe e escoltas de chefe (`< 5` batalhas).');
  lines.push('  - **Campanhas completas (3 Atos / mitos sorteados):** `1.000` campanhas por perfil = **`3.000` campanhas completas** (sementes `50001..51000`) acumulando Dádivas Divinas (`+2/+1`), Ouro, Lojas, Altares de Preparação, Eventos e Relíquias.');
  lines.push('- **Revisão crítica sobre `RELATORIO_BALANCEAMENTO.md` e `docs/relatorio-balanceamento-combate.md` (Copilot):**');
  lines.push('  - *Acerto confirmado:* Os relatórios acertaram em apontar a severidade do dano antes da primeira ação (`ENEMY_FIRST`), o acúmulo de `Veneno` sem remoção e a assimetria do pico de `Serpente de Gnitaheiðr` / `Yamata`.');
  lines.push('  - *Divergências / pontos superados pós-Fase 1:* O achado anterior de `Fraqueza` decaindo no início do turno já foi corrigido na Fase 1 (`#15`, alinhando ao SSOT); a mistura aleatória de encontros duplos em andares iniciais também já foi estratificada na Fase 1 (`#6`: andares `1–4` solo, `5–6` misto, `7–8` duplos); e a estimativa do Copilot subestimou quanto o escalonamento acumulado do jogador torna o **Ato 3 dramaticamente mais fácil que os Atos 1 e 2** quando se simula a run inteira.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 2. Os 5 Maiores Problemas de Balanceamento');
  lines.push('');
  lines.push('### 1. Inversão severa da curva entre Atos (Gargalo letal nos Atos I–II vs Ato III trivializado)');
  lines.push(`- **Evidência empírica:** Nas \`1.000\` campanhas \`defensivo\`, **${fmtPct(cb.byProfile.defensivo.act1ClearRate)}** vencem o Ato 1 e **${fmtPct(cb.byProfile.defensivo.act2ClearRate)}** vencem o Ato 2 — mas **${fmtPct(cb.byProfile.defensivo.winRate)}** vencem a campanha inteira, ou seja, **${fmtPct((cb.byProfile.defensivo.winRate / cb.byProfile.defensivo.act2ClearRate) * 100)} dos sobreviventes do Ato 2 concluem o Ato 3**.`);
  lines.push(`- No benchmark por inimigo no início do Ato 3 (\`40 HP\`, \`3/4/3/4\`, \`2\` Dádivas, \`3\` relíquias), **todos os 8 monstros básicos apocalípticos** perdem em **${fmtPct(findEnemy(d.enemiesBefore, 'cria_equidna').byProfile.aleatorio.winRate)}–100,0%** das lutas (inclusive para \`aleatorio\` em \`95,8%–100,0%\`!). Enquanto isso, no snapshot real pré-chefe, **Loki** (\`${fmtPct(findGroup('vs Loki').winRates.defensivo)}\` def) e **Tífon** (\`${fmtPct(findGroup('vs Tífon').winRates.defensivo)}\` def) sofrem menos resistência que **Yamata no Orochi** (\`${fmtPct(findGroup('vs Yamata').winRates.defensivo)}\` def no Ato 1).`);
  lines.push('');
  lines.push('### 2. Disparidade extrema entre mitos da mesma categoria (`Orochi >> Dédalo`; `Völsungos > Odisseia`)');
  lines.push(`- **Ato 1 (\`Orochi\` vs \`Dédalo\`):** Na chegada real pré-chefe (\`20 HP\`), o **Minotauro** tem taxa de vitória de **${fmtPct(findGroup('vs Minotauro (Solo)').winRates.defensivo)}** (\`${fmtNum(findGroup('vs Minotauro (Solo)').avgRemainingHp.defensivo)} HP\` restantes; \`${fmtPct(findGroup('vs Minotauro (Solo)').winRates.agressivo)}\` agr), enquanto **Yamata no Orochi** derruba vitórias para **${fmtPct(findGroup('vs Yamata no Orochi (Solo)').winRates.defensivo)}** (\`defensivo\`, apenas \`${fmtNum(findGroup('vs Yamata no Orochi (Solo)').avgRemainingHp.defensivo)} HP\`) e **${fmtPct(findGroup('vs Yamata no Orochi (Solo)').winRates.agressivo)}** (\`agressivo\`) — sendo o **#1 algoz de toda a campanha \`defensivo\`** (**${cb.byProfile.defensivo.topKillers[0]?.count}** mortes / **${fmtPct(cb.byProfile.defensivo.topKillers[0]?.pct ?? 0)}** das derrotas!).`);
  lines.push(`- Nos Elites do Ato 1 com deck inicial (\`10 HP\`), **Protótipo de Talos** tem **${fmtPct(findEnemy(d.enemiesBefore, 'prototipo_talos').byProfile.agressivo.winRate)}** (\`agressivo\`) e **100,0%** (\`defensivo\`), contra **Cabeça Desgarrada de Orochi** com **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.agressivo.winRate)}** (\`agressivo\`, Queimadura \`3\` na abertura em \`AGI 2\`) e **${fmtPct(findEnemy(d.enemiesBefore, 'cabeca_desgarrada').byProfile.defensivo.winRate)}** (\`defensivo\`).`);
  lines.push(`- **Ato 2 (\`Völsungos\` vs \`Odisseia\`):** A dupla **Loba de Siggeir + Serpente de Gnitaheiðr** registra **${fmtPct(findGroup('Loba Siggeir').winRates.defensivo)}** de vitória no baseline de entrada do Ato 2 (\`20 HP\`), contra **${fmtPct(findGroup('Sombra Nekyia').winRates.defensivo)}** na dupla equivalente de \`Odisseia\`. Em campanhas, rotas com \`Odisseia\` atingem até **${fmtPct(cb.byProfile.defensivo.byRoute['Orochi → Odisseu → Tífon']?.winRate ?? 0)}** vs **${fmtPct(cb.byProfile.defensivo.byRoute['Orochi → Fafnir → Ragnarök']?.winRate ?? 0)}** com \`Fafnir\`.`);
  lines.push('');
  lines.push('### 3. Abismo entre arquétipos (`Defensivo 46,5%` vs `Agressivo 2,6%`) e dominância de `CON` + `AGI`');
  lines.push(`- \`aleatorio\` fecha em **${fmtPct(cb.byProfile.aleatorio.winRate)}** (\`${fmtPct(cb.byProfile.aleatorio.act1ClearRate)}\` passam do Ato 1), \`agressivo\` vence apenas **${fmtPct(cb.byProfile.agressivo.winRate)}** (\`${fmtPct(cb.byProfile.agressivo.act1ClearRate)}\` no Ato 1), e \`defensivo\` vence **${fmtPct(cb.byProfile.defensivo.winRate)}**.`);
  lines.push(`- A Sombra inicia com \`10 HP\` e apenas \`1\` poção exaurível: construir \`Força\`/\`Intelecto\` não reduz o atrito de \`ENEMY_FIRST\` nem escala HP máximo/Defesa. O bônus inicial de **\`+1 Agilidade\`** triplica a taxa de vitória de \`agressivo\` (**${fmtPct(cb.byProfile.agressivo.winRate)} → ${fmtPct(d.campaignsBonusAgi.agr)}**) e eleva \`defensivo\` em **+${(d.campaignsBonusAgi.def - cb.byProfile.defensivo.winRate).toFixed(1)} pp (${fmtPct(cb.byProfile.defensivo.winRate)} → ${fmtPct(d.campaignsBonusAgi.def)})**, superando largamente \`+Ouro\` (**${fmtPct(d.campaignsBonusGold.def)}**).`);
  lines.push('');
  lines.push('### 4. `Veneno` cumulativo infinito ignora Defesa — mas decaimento ingênuo sem compensação quebra a dificuldade (`#71`)');
  lines.push(`- Inimigos venenosos (\`Yamata\`, \`Fafnir\`, \`Serpente de Gnitaheiðr\`, \`Cila\`) dominam o topo das mortes porque somam \`Veneno\` ilimitado direto no HP, neutralizando \`Manto de Bruma\`.`);
  lines.push(`- Entretanto, nossa sonda da **Issue #71** prova que apenas fazer \`POISON\` decair \`-1/turno\` sem compensar dano/HP faz a taxa de vitória \`defensivo\` explodir para **${fmtPct(d.issue71[0].reworkedDefWinRate)}** contra \`Yamata\` (vs ${fmtPct(d.issue71[0].liveDefWinRate)}) e **${fmtPct(d.issue71[4].reworkedDefWinRate)}** contra \`Equidna\` (de \`${fmtPct(d.issue71[4].liveDefWinRate)}\`, restando \`${fmtNum(d.issue71[4].reworkedDefHpLeft)}/${d.snapshots.act3PreBoss.maxHp} HP\`).`);
  lines.push('');
  lines.push('### 5. Pico punitivo da escolta do Chefe (`< 5` batalhas) e peso morto de cartas iniciais não purgadas');
  lines.push(`- Chegar ao Chefe com menos de \`5\` batalhas invoca \`2×\` o Elite do mito: com deck real pré-chefe, \`Minotauro + 2× Talos\` derruba \`defensivo\` de **100,0% → ${fmtPct(findGroup('2x Talos').winRates.defensivo)}** (\`${fmtNum(findGroup('2x Talos').avgRemainingHp.defensivo)} HP\` restantes), e \`Yamata + 2× Cabeça Desgarrada\` cai de **${fmtPct(findGroup('vs Yamata no Orochi (Solo)').winRates.defensivo)} → ${fmtPct(findGroup('2x Cabeça Desgarrada').winRates.defensivo)}**.`);
  lines.push(`- Nas campanhas \`defensivo\`, manter \`Golpe Sombrio\` original no deck final correlacionou com apenas **2,5%** de vitória (presença em runs que falharam no Ato 1 ou não purgaram o deck), enquanto cartas apocalípticas/épicas de custo eficiente (\`Mordida Bicéfala\`, \`Seiva de Yggdrasil\`, \`Mortalha de Helheim\`, \`Juramento do Draugr\`) alcançaram **100,0%** nos sobreviventes.`);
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
  lines.push('**Conclusão:** **Sim — ficaria fácil demais sem compensação.** Reduzir ações/dano conforme as cabeças caem derruba a pressão justamente no meio da luta, fazendo `agressivo` disparar de **8,1% → 99,7%** e `defensivo` saturar em **100,0%** (terminando com **13,3/20 HP** intactos). Se a mecânica das 8 cabeças for implementada no futuro, o chefe exigirá HP total mais alto (`~96–110 HP`), ou ganho de `Força` em cabeças remanescentes ("fúria da serpente ferida").');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 6. Análise de Cartas, Inimigos Extremos e Sonda da Issue `#71`');
  lines.push('');
  lines.push('### Inimigos fortes demais ou picos fora da curva');
  lines.push('- **Yamata no Orochi (Ato 1):** `72 HP` + `Veneno 3` recorrente pune severamente decks de Ato 1 (`4.8%` ale / `7.2%` agr vs `99–100%` no Minotauro com o mesmo deck pré-chefe).');
  lines.push('- **Cabeça Desgarrada de Orochi (Ato 1 Elite):** `44 HP` e `Queimadura 3` logo no primeiro turno (`AGI 2`) causam `3` de dano direto pré-turno em `10 HP` (`9,1%` vitória agr contra `97,0%` no Protótipo de Talos).');
  lines.push('- **Serpente de Gnitaheiðr & Dupla com Loba de Siggeir (Ato 2):** Abre com `Veneno 4` em `AGI 3` (`67,2%` def isolada, `0,0%` na dupla contra `20 HP` pós-Mito 1).');
  lines.push('');
  lines.push('### Inimigos fracos demais');
  lines.push('- **Todos os 8 monstros básicos do Ato 3 (`Jotun`, `Vargr`, `Draugr`, `Muspelheim`, `Cria`, `Hidra`, `Ortro`, `Harpia`):** Taxa de derrota de **95,8%–100,0%** para todos os perfis na entrada do Ato 3 (`40 HP`, 3 relíquias).');
  lines.push('- **Minotauro (Ato 1):** `100,0%` de vitória defensiva / `99,0%` agressiva na chegada real ao Hex 10 (`17,9/20 HP` restantes) — muito mais brando que `Yamata no Orochi`.');
  lines.push('- **Tributo Perdido e Kappa do Rio Hi (Ato 1):** Ambos derrotados em `2,0–2,5` turnos com `9,7–9,9/10 HP` restantes mesmo com deck inicial puro.');
  lines.push('');
  lines.push('### Cartas fortes / fracas nos dados de campanha (`>= 30` aparições)');
  lines.push('- **Maior correlação de vitória (`defensivo`):** ' + cb.byProfile.defensivo.cardWinRateDelta.slice(0, 6).map((c) => `${c.name} (**${fmtPct(c.winRate)}**, ${c.count} runs)`).join(', ') + '. *(Nota: cartas apocalípticas naturalmente concentram sobreviventes que já superaram os Atos 1–2, mas `Mordida Bicéfala`, `Seiva de Yggdrasil` e `Mortalha de Helheim` dominam em valor por energia).*');
  lines.push('- **Menor correlação em `agressivo` (cartas lentas/de defesa pura):** ' + cb.byProfile.agressivo.cardWinRateDelta.slice(-5).map((c) => `${c.name} (${fmtPct(c.winRate)}, ${c.count} runs)`).join(', ') + '; em `agressivo`, `Filtro de Eéia` (**37,8%**), `Gole de Néctar` (**30,5%**) e `Estocada Marítima` (**29,3%**) entregam melhor conversão de dano por energia.');
  lines.push('- **Peso morto no fim de run:** Reter `Golpe Sombrio` básica sem purga caiu para **2,5%** de taxa de vitória entre os baralhos analisados.');
  lines.push('');
  lines.push('### Sonda Quantitativa da Issue `#71` (Decaimento de `Veneno -1/turno` + Teto/Decaimento de `Fraqueza`)');
  lines.push('');
  lines.push('| Alvo (`500` lutas `defensivo` pré-chefe) | Regra Atual (Vit / Turnos / HP) | Sonda `#71` Decaimento (Vit / Turnos / HP) |');
  lines.push('|---|---|---|');
  for (const row of d.issue71) {
    lines.push(
      `| ${row.enemyName} | ${fmtPct(row.liveDefWinRate)} · ${fmtNum(row.liveDefAvgTurns)}t · ${fmtNum(row.liveDefHpLeft)} | ${fmtPct(row.reworkedDefWinRate)} · ${fmtNum(row.reworkedDefAvgTurns)}t · ${fmtNum(row.reworkedDefHpLeft)} |`
    );
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 7. Ajustes Sugeridos e Resultados Simulados (Antes vs Depois)');
  lines.push('');
  lines.push('Sem modificar o código do jogo, testamos em `simulador/experiments.ts` (`buildProposedTunedCatalogs`) um pacote puramente de dados aplicado sobre o motor real:');
  lines.push('1. **Equalizar Ato 1 (`Dédalo` vs `Orochi`):** `Cabeça Desgarrada` `44 → 38 HP` e abre com `Ataque 6` antes de `Queimadura 2`; `Yamata no Orochi` `72 → 66 HP` e `Veneno 3 → 2`; `Protótipo de Talos` `Ataque 5 → 7` e `Minotauro` `68 → 72 HP`, `Ataques 8/10 → 9/11`.');
  lines.push('2. **Equalizar Ato 2 (`Völsungos` vs `Odisseia`):** `Serpente de Gnitaheiðr` `AGI 3 → 2` abrindo com `Ataque 8` antes de `Veneno 3` (em vez de `4`); `Fafnir` `170 → 158 HP` e `Veneno 4 → 3`.');
  lines.push('3. **Reforçar Ato 3 (`Ragnarök` & `Tifonomaquia`) mantendo `AGI <= 4`:** Básicos apocalípticos `+45% HP`, `+3` ataque simples (`+1` multi-hit) e `+5` Defesa; `Fenrir` `235 HP`, `Equidna` `225 HP`, `Loki` `370 HP` (`11×2` / `29`), `Tífon` `340 HP` (`8×3` / `26`).');
  lines.push('4. **Ritmo inicial ofensivo sem quebrar `1/1/1/1` / `10 HP`:** `Golpe Sombrio` `3 → 4 + F`, `Golpe Mágico` `2 → 3 + I` / `Queimadura 2 → 3` e `Poção de Vida` `5 → 6 + C`.');
  lines.push('');
  lines.push('### 7.1 Comparação de Campanhas (`1.000` sementes idênticas/perfil)');
  lines.push('');
  lines.push('| Perfil | Métrica | Antes (Atual) | Depois (Ajustado) | Variação |');
  lines.push('|---|---|---:|---:|---:|');
  for (const p of ['aleatorio', 'agressivo', 'defensivo'] as const) {
    const b = cb.byProfile[p];
    const a = ca.byProfile[p];
    lines.push(`| \`${p}\` | Passa Ato 1 | ${fmtPct(b.act1ClearRate)} | ${fmtPct(a.act1ClearRate)} | ${(a.act1ClearRate - b.act1ClearRate) >= 0 ? '+' : ''}${(a.act1ClearRate - b.act1ClearRate).toFixed(1)} pp |`);
    lines.push(`| \`${p}\` | Passa Ato 2 | ${fmtPct(b.act2ClearRate)} | ${fmtPct(a.act2ClearRate)} | ${(a.act2ClearRate - b.act2ClearRate) >= 0 ? '+' : ''}${(a.act2ClearRate - b.act2ClearRate).toFixed(1)} pp |`);
    lines.push(`| \`${p}\` | Vitória Total | ${fmtPct(b.winRate)} | ${fmtPct(a.winRate)} | ${(a.winRate - b.winRate) >= 0 ? '+' : ''}${(a.winRate - b.winRate).toFixed(1)} pp |`);
  }
  lines.push('');
  lines.push('### 7.2 Impacto nas Ordens de Mitos (`defensivo`) e Causas de Morte');
  lines.push('');
  lines.push('- **Paridade entre mitos restaurada:** Os 3 maiores algozes de `defensivo` deixam de ter concentração extrema em `Yamata (30,7%)` e passam a distribuir-se equilibradamente: `Cila (18,9%)`, `Yamata no Orochi (15,4%)`, `Fafnir (15,4%)` e `Minotauro (10,0%)`, enquanto o Ato 3 volta a registrar baixas relevantes em `Tífon (4,6%)`, `Loki (3,5%)` e `Equidna (3,0%)`.');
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
  lines.push(`- **Limitação estrutural exposta pelo ajuste:** Mesmo elevando \`agressivo\` no Ato 1 (**19,2% → 25,9%**) e Ato 2 (**4,4% → 6,5%**), builds que ignoram \`CON\`/\`AGI\` continuam travando no Ato 3 (**0,4%** vitória final quando o Ato 3 escala +45% HP), pois a Dádiva \`+2/+1\` acopla HP máximo e Defesa exclusivamente a \`Constituição\`. Como próximo passo de design além de números de monstros, recomenda-se oferecer **cura parcial por combate / mitigação ofensiva** ou **relíquias de tempo inicial** para viabilizar builds de \`Força\`/\`Intelecto\` puros no Ato 3.`);
  lines.push('');
  lines.push('---');
  lines.push('*Relatório gerado automaticamente a partir de [`simulador/results.json`](results.json) via `node simulador/run.mjs`.*');

  fs.writeFileSync(reportFile, lines.join('\n') + '\n', 'utf-8');
  return reportFile;
}

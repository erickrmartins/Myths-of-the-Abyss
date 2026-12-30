import type {
  CodexSubTabId,
  DictionaryArticle,
  DictionarySectionId,
  GameCatalogs,
  MetaProgressionState,
} from '../types';

export interface DictionarySearchResult {
  id: string;
  section: DictionarySectionId;
  entryId?: string;
  codexTab?: CodexSubTabId;
  badge: string;
  title: string;
  snippet: string;
  score: number;
}

export interface DictionaryDiscoverySnapshot {
  encounteredEnemyIds: readonly string[];
  defeatedEnemyIds: readonly string[];
  seenCardIds: readonly string[];
  seenRelicVisualIds: readonly string[];
  seenDivineElementIds: readonly string[];
  visitedMythIds?: readonly string[];
  seenEventIds?: readonly string[];
}

const SECTION_BADGES: Record<DictionarySectionId, string> = {
  HOW_TO_PLAY: 'Como Jogar',
  CODEX: 'Códice Abissal',
  ACHIEVEMENTS: 'Conquistas',
  ALTAR: 'Altar das Cinzas',
  COMBAT_SYSTEM: 'Sistema de Combate',
  PROGRESSION: 'Progressão & Economia',
  GLOSSARY: 'Glossário',
  MYTHOLOGY: 'Mitologia & Referências',
};

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function collectArticleText(article: DictionaryArticle): string {
  const parts: string[] = [article.title, article.subtitle, article.summary];
  if (article.tags) {
    parts.push(article.tags.join(' '));
  }
  for (const block of article.blocks) {
    if (block.heading) parts.push(block.heading);
    if (block.body) parts.push(block.body);
    if (block.highlight) parts.push(block.highlight);
    if (block.bullets) parts.push(block.bullets.join(' '));
    if (block.table) {
      parts.push(block.table.headers.join(' '));
      for (const row of block.table.rows) {
        parts.push(row.join(' '));
      }
    }
  }
  return parts.join(' · ');
}

function buildMatchSnippet(fullText: string, queryNorm: string): string {
  const norm = normalizeText(fullText);
  const idx = norm.indexOf(queryNorm);
  if (idx <= 0) {
    return fullText.length > 150 ? `${fullText.slice(0, 147)}...` : fullText;
  }
  const start = Math.max(0, idx - 38);
  const end = Math.min(fullText.length, start + 150);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < fullText.length ? '...' : '';
  return `${prefix}${fullText.slice(start, end).trim()}${suffix}`;
}

/**
 * Searches titles AND full descriptions/bodies across all Abyssal Dictionary sections
 * while respecting progressive discovery secrecy for unencountered secrets.
 */
export function searchAbyssalDictionary(
  rawQuery: string,
  catalogs: GameCatalogs,
  discovery: DictionaryDiscoverySnapshot,
  meta: MetaProgressionState
): DictionarySearchResult[] {
  const queryNorm = normalizeText(rawQuery);
  if (queryNorm.length < 2) {
    return [];
  }

  const results: DictionarySearchResult[] = [];
  const encounteredSet = new Set(discovery.encounteredEnemyIds);
  const defeatedSet = new Set(discovery.defeatedEnemyIds);
  const seenCardsSet = new Set(discovery.seenCardIds);
  const seenRelicsSet = new Set(discovery.seenRelicVisualIds);
  const seenDivinesSet = new Set(discovery.seenDivineElementIds);
  const seenEventsSet = new Set(discovery.seenEventIds ?? []);

  // 1. Editorial & mechanical guide articles
  const articles = catalogs.dictionary?.articles ?? [];
  for (const article of articles) {
    const titleNorm = normalizeText(article.title);
    const fullText = collectArticleText(article);
    const fullNorm = normalizeText(fullText);
    if (!fullNorm.includes(queryNorm)) continue;

    const score = titleNorm.includes(queryNorm)
      ? 100
      : normalizeText(article.summary).includes(queryNorm)
      ? 80
      : 60;

    results.push({
      id: `art:${article.id}`,
      section: article.section,
      entryId: article.id,
      badge: `${SECTION_BADGES[article.section]} · ${article.subtitle}`,
      title: article.title,
      snippet: buildMatchSnippet(fullText, queryNorm),
      score,
    });
  }

  // 2. Alphabetical glossary entries
  const glossary = catalogs.dictionary?.glossary ?? [];
  for (const term of glossary) {
    const termNorm = normalizeText(term.term);
    const combined = `${term.shortDefinition} ${term.details}`;
    const combinedNorm = normalizeText(`${term.term} ${combined}`);
    if (!combinedNorm.includes(queryNorm)) continue;

    results.push({
      id: `gl:${term.id}`,
      section: 'GLOSSARY',
      entryId: term.id,
      badge: `Glossário · ${term.category}`,
      title: term.term,
      snippet: buildMatchSnippet(combined, queryNorm),
      score: termNorm.includes(queryNorm) ? 95 : 65,
    });
  }

  // 3. Codex: Myths (names & public descriptions)
  for (const myth of Object.values(catalogs.myths)) {
    const text = `${myth.name} ${myth.culture} ${myth.category} ${myth.description}`;
    if (!normalizeText(text).includes(queryNorm)) continue;
    results.push({
      id: `myth:${myth.id}`,
      section: 'CODEX',
      codexTab: 'MYTHS',
      entryId: myth.id,
      badge: 'Códice · Mitos',
      title: myth.name,
      snippet: buildMatchSnippet(myth.description, queryNorm),
      score: normalizeText(myth.name).includes(queryNorm) ? 90 : 55,
    });
  }

  // 4. Codex: Encountered Enemies & Bosses (respects progressive secrecy)
  const bossGuides = catalogs.dictionary?.bossGuides ?? {};
  for (const enemy of Object.values(catalogs.enemies)) {
    if (!encounteredSet.has(enemy.id)) continue;
    const defeated = defeatedSet.has(enemy.id);
    const guide = bossGuides[enemy.id];
    const parts = [
      enemy.name,
      enemy.loreText,
      enemy.traitTitle ?? '',
      enemy.traitSummary ?? '',
      ...(defeated ? enemy.intents.map((i) => i.description ?? '') : []),
      ...(guide ? [guide.mythOriginNote, ...guide.combatParticularities, ...guide.suggestedStrategies] : []),
    ];
    const full = parts.filter(Boolean).join(' · ');
    if (!normalizeText(full).includes(queryNorm)) continue;

    results.push({
      id: `enemy:${enemy.id}`,
      section: 'CODEX',
      codexTab: 'BESTIARY',
      entryId: enemy.id,
      badge: enemy.category === 'BOSS' ? 'Códice · Chefe' : 'Códice · Bestiário',
      title: enemy.name,
      snippet: buildMatchSnippet(full, queryNorm),
      score: normalizeText(enemy.name).includes(queryNorm) ? 88 : 58,
    });
  }

  // 5. Codex: Discovered Events
  for (const ev of Object.values(catalogs.events)) {
    if (!seenEventsSet.has(ev.id)) continue;
    const choiceText = ev.choices.map((c) => `${c.label} ${c.description}`).join(' · ');
    const full = `${ev.title} · ${ev.narrative} · ${choiceText}`;
    if (!normalizeText(full).includes(queryNorm)) continue;

    results.push({
      id: `event:${ev.id}`,
      section: 'CODEX',
      codexTab: 'EVENTS',
      entryId: ev.id,
      badge: 'Códice · Evento',
      title: ev.title,
      snippet: buildMatchSnippet(full, queryNorm),
      score: normalizeText(ev.title).includes(queryNorm) ? 85 : 54,
    });
  }

  // 6. Codex: Discovered Cards, Relics, Divine Elements + Public Systems (Offerings/Echoes/Pacts/Mutations)
  for (const card of Object.values(catalogs.cards)) {
    if (!seenCardsSet.has(card.id)) continue;
    const full = `${card.name} ${card.description} ${card.upgrade?.description ?? ''}`;
    if (!normalizeText(full).includes(queryNorm)) continue;

    results.push({
      id: `card:${card.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: card.id,
      badge: 'Códice · Carta',
      title: card.name,
      snippet: buildMatchSnippet(card.description, queryNorm),
      score: normalizeText(card.name).includes(queryNorm) ? 84 : 52,
    });
  }

  for (const vis of Object.values(catalogs.relicVisuals)) {
    if (!seenRelicsSet.has(vis.id)) continue;
    const full = `${vis.name} ${vis.loreText}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `relic:${vis.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: vis.id,
      badge: 'Códice · Relíquia',
      title: vis.name,
      snippet: buildMatchSnippet(vis.loreText, queryNorm),
      score: normalizeText(vis.name).includes(queryNorm) ? 82 : 50,
    });
  }

  for (const el of Object.values(catalogs.divineElements)) {
    if (!seenDivinesSet.has(el.id)) continue;
    const full = `${el.deityName} ${el.elementName} ${el.description} ${el.passiveSummary ?? ''}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `divine:${el.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: el.id,
      badge: 'Códice · Dádiva Divina',
      title: `${el.deityName} — ${el.elementName}`,
      snippet: buildMatchSnippet(`${el.description} ${el.passiveSummary ?? ''}`, queryNorm),
      score: normalizeText(full).includes(queryNorm) ? 82 : 50,
    });
  }

  for (const offering of Object.values(catalogs.preparedOfferings ?? {})) {
    const full = `${offering.name} ${offering.description}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `offering:${offering.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: offering.id,
      badge: 'Códice · Oferenda',
      title: offering.name,
      snippet: offering.description,
      score: normalizeText(offering.name).includes(queryNorm) ? 76 : 48,
    });
  }

  for (const echo of Object.values(catalogs.openingEchoes ?? {})) {
    const full = `${echo.name} ${echo.description}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `echo:${echo.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: echo.id,
      badge: 'Códice · Eco de Abertura',
      title: echo.name,
      snippet: echo.description,
      score: normalizeText(echo.name).includes(queryNorm) ? 76 : 48,
    });
  }

  for (const pact of Object.values(catalogs.challengePacts ?? {})) {
    const full = `${pact.name} ${pact.description}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `pact:${pact.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: pact.id,
      badge: 'Códice · Pacto',
      title: pact.name,
      snippet: pact.description,
      score: normalizeText(pact.name).includes(queryNorm) ? 74 : 46,
    });
  }

  for (const mut of Object.values(catalogs.mutations ?? {})) {
    const full = `${mut.name} ${mut.description} ${mut.bonusSummary} ${mut.penaltySummary}`;
    if (!normalizeText(full).includes(queryNorm)) continue;
    results.push({
      id: `mut:${mut.id}`,
      section: 'CODEX',
      codexTab: 'ARCHIVE',
      entryId: mut.id,
      badge: 'Códice · Mutação',
      title: mut.name,
      snippet: mut.description,
      score: normalizeText(mut.name).includes(queryNorm) ? 74 : 46,
    });
  }

  // 7. Achievements (respects secret: true before unlock)
  for (const ach of Object.values(catalogs.achievements ?? {})) {
    const unlocked = Boolean(meta.achievements[ach.id]?.unlocked);
    if (ach.secret && !unlocked) continue;
    const full = `${ach.title} ${ach.description}`;
    if (!normalizeText(full).includes(queryNorm)) continue;

    results.push({
      id: `ach:${ach.id}`,
      section: 'ACHIEVEMENTS',
      entryId: ach.id,
      badge: `Conquista · +${ach.rewardCoins} Moedas`,
      title: ach.title,
      snippet: ach.description,
      score: normalizeText(ach.title).includes(queryNorm) ? 72 : 44,
    });
  }

  // 8. Altar das Cinzas permanent upgrades
  for (const upg of Object.values(catalogs.metaUpgrades ?? {})) {
    const tierSummary = upg.tiers.map((t) => `${t.title}: ${t.summary}`).join(' · ');
    const full = `${upg.name} ${upg.description} ${tierSummary}`;
    if (!normalizeText(full).includes(queryNorm)) continue;

    results.push({
      id: `altar:${upg.stat}`,
      section: 'ALTAR',
      entryId: upg.stat,
      badge: 'Altar das Cinzas',
      title: upg.name,
      snippet: buildMatchSnippet(full, queryNorm),
      score: normalizeText(upg.name).includes(queryNorm) ? 78 : 50,
    });
  }

  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

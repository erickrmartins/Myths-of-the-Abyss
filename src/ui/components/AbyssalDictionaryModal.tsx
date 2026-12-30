import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  searchAbyssalDictionary,
  type DictionarySearchResult,
} from '../../core/meta/dictionarySearch';
import type {
  CodexSubTabId,
  DictionaryArticle,
  DictionaryCrossLink,
  DictionarySectionId,
  GameCatalogs,
  GlossaryEntry,
  MetaProgressionState,
  StatKey,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import type { RunHistoryState } from '../hooks/storageAdapter';
import styles from './AbyssalDictionaryModal.module.css';
import { AchievementsPanel } from './AchievementsModal';
import {
  CodexPanel,
  DynamicSystemsMatrix,
  type CodexSpecimenSelection,
} from './CodexModal';
import { BookCodexIcon } from './GameIcons';
import { MetaShopPanel } from './MetaShopModal';
import { ModalDialog } from './ModalDialog';

interface NavigationEntry {
  section: DictionarySectionId;
  entryId?: string;
  codexTab?: CodexSubTabId;
}

export interface AbyssalDictionaryModalProps {
  catalogs: GameCatalogs;
  runHistory: RunHistoryState;
  meta: MetaProgressionState;
  initialSection?: DictionarySectionId;
  initialFocusId?: string;
  initialCodexTab?: CodexSubTabId;
  onPurchaseMetaUpgrade: (stat: StatKey) => boolean;
  onRefundMetaUpgrades: () => number;
  onToggleMetaAttribute: (stat: StatKey) => void;
  onExportSave?: () => string;
  onImportSave?: (rawJson: string) => boolean;
  onClose: () => void;
}

function normalizeNav(entry: NavigationEntry): NavigationEntry {
  if (entry.section === 'CODEX' && entry.codexTab === 'SYSTEMS') {
    return { section: 'COMBAT_SYSTEM', entryId: 'combat-systems-matrix' };
  }
  return entry;
}

/**
 * Dicionário do Abismo — Dual-Blade Archive ("Arquivo em Lâmina Dupla"):
 * - Minimal single top bar with integrated search + 2 fixed Frame Seals (Altar & Achievements).
 * - Left Study Spine dedicated purely to Knowledge Chapters & Codex Discovery (zero nested sub-tabs).
 * - Right Reading Folio featuring continuous chapters, 2-column hairline Glossary,
 *   growing Codex galleries -> full Specimen Study Plates, and contextual "← Voltar".
 */
export const AbyssalDictionaryModal = memo(function AbyssalDictionaryModal({
  catalogs,
  runHistory,
  meta,
  initialSection = 'HOW_TO_PLAY',
  initialFocusId,
  initialCodexTab = 'MYTHS',
  onPurchaseMetaUpgrade,
  onRefundMetaUpgrades,
  onToggleMetaAttribute,
  onExportSave,
  onImportSave,
  onClose,
}: AbyssalDictionaryModalProps) {
  const { isCompactHeight } = useMobileEnvironment();
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);

  const [currentNav, setCurrentNav] = useState<NavigationEntry>(() =>
    normalizeNav({
      section: initialSection,
      entryId: initialFocusId,
      codexTab: initialCodexTab,
    })
  );
  const [returnTarget, setReturnTarget] = useState<NavigationEntry | null>(null);
  const [selectedSpecimen, setSelectedSpecimen] =
    useState<CodexSpecimenSelection | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGlobalResults, setShowGlobalResults] = useState(false);
  const [glossaryLetter, setGlossaryLetter] = useState<string>('ALL');
  const [glossaryCategory, setGlossaryCategory] = useState<
    GlossaryEntry['category'] | 'ALL'
  >('ALL');
  const [mobileSpineVisible, setMobileSpineVisible] = useState(true);

  useEffect(() => {
    setCurrentNav(
      normalizeNav({
        section: initialSection,
        entryId: initialFocusId,
        codexTab: initialCodexTab,
      })
    );
    setSelectedSpecimen(null);
    setReturnTarget(null);
  }, [initialSection, initialFocusId, initialCodexTab]);

  // Collapse study spine automatically when opening a Specimen Plate on compact mobile landscape
  useEffect(() => {
    if (isCompactHeight && selectedSpecimen) {
      setMobileSpineVisible(false);
    } else if (!selectedSpecimen) {
      setMobileSpineVisible(true);
    }
  }, [isCompactHeight, selectedSpecimen]);

  const activeSection = currentNav.section;
  const focusId = currentNav.entryId;
  const activeCodexTab = currentNav.codexTab ?? initialCodexTab;

  const navigateDirect = (next: NavigationEntry, recordReturn = false) => {
    playUiSfx('CLICK');
    const normalized = normalizeNav(next);
    if (recordReturn) {
      setReturnTarget(currentNav);
    } else {
      setReturnTarget(null);
    }
    setShowGlobalResults(false);
    setSelectedSpecimen(null);
    setCurrentNav(normalized);
    scrollAreaRef.current?.scrollTo({ top: 0 });
  };

  const handleCrossLink = (link: DictionaryCrossLink) => {
    navigateDirect(
      {
        section: link.section,
        entryId: link.entryId,
        codexTab: link.codexTab,
      },
      true
    );
  };

  const handleContextualBack = () => {
    playUiSfx('CLICK');
    if (selectedSpecimen) {
      setSelectedSpecimen(null);
      return;
    }
    if (returnTarget) {
      const target = returnTarget;
      setReturnTarget(null);
      setCurrentNav(target);
      scrollAreaRef.current?.scrollTo({ top: 0 });
    }
  };

  const allAchievements = useMemo(
    () => Object.values(catalogs.achievements ?? {}),
    [catalogs.achievements]
  );
  const unlockedAchCount = useMemo(
    () =>
      allAchievements.filter((a) => Boolean(meta.achievements[a.id]?.unlocked))
        .length,
    [allAchievements, meta.achievements]
  );

  const dictionaryCatalog = catalogs.dictionary;
  const articles = dictionaryCatalog?.articles ?? [];
  const glossary = dictionaryCatalog?.glossary ?? [];

  const discoverySnapshot = useMemo(
    () => ({
      encounteredEnemyIds: runHistory.encounteredEnemyIds,
      defeatedEnemyIds: runHistory.defeatedEnemyIds,
      seenCardIds: runHistory.seenCardIds,
      seenRelicVisualIds: runHistory.seenRelicVisualIds,
      seenDivineElementIds: runHistory.seenDivineElementIds,
      visitedMythIds: runHistory.visitedMythIds,
      seenEventIds: runHistory.seenEventIds,
    }),
    [runHistory]
  );

  const spineCounts = useMemo(() => {
    const visitedMyths = new Set([
      ...(runHistory.visitedMythIds ?? []),
      ...runHistory.clearedMythIds,
      ...runHistory.wonMythIds,
    ]).size;
    return {
      myths: `${visitedMyths}/${Object.keys(catalogs.myths).length}`,
      bestiary: `${runHistory.encounteredEnemyIds.length}/${Object.keys(catalogs.enemies).length}`,
      events: `${(runHistory.seenEventIds ?? []).length}/${Object.keys(catalogs.events).length}`,
      archive: `${runHistory.seenCardIds.length}/${Object.keys(catalogs.cards).length}`,
      chronicle: `${runHistory.victories + runHistory.defeats}`,
      glossary: `${glossary.length}`,
    };
  }, [runHistory, catalogs, glossary.length]);

  const globalSearchHits = useMemo<DictionarySearchResult[]>(
    () => searchAbyssalDictionary(searchQuery, catalogs, discoverySnapshot, meta),
    [searchQuery, catalogs, discoverySnapshot, meta]
  );

  const sectionArticles = useMemo<DictionaryArticle[]>(
    () => articles.filter((a) => a.section === activeSection),
    [articles, activeSection]
  );

  const activeArticle: DictionaryArticle | undefined = useMemo(() => {
    if (sectionArticles.length === 0) return undefined;
    if (focusId === 'combat-systems-matrix') return undefined;
    return (
      sectionArticles.find((a) => a.id === focusId) ?? sectionArticles[0]
    );
  }, [sectionArticles, focusId]);

  const glossaryLetters = useMemo(() => {
    const letters = new Set<string>();
    for (const g of glossary) {
      const first = g.term
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .charAt(0)
        .toUpperCase();
      if (first) letters.add(first);
    }
    return Array.from(letters).sort((a, b) => a.localeCompare(b));
  }, [glossary]);

  const filteredGlossary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...glossary]
      .sort((a, b) => a.term.localeCompare(b.term))
      .filter((entry) => {
        if (glossaryCategory !== 'ALL' && entry.category !== glossaryCategory) {
          return false;
        }
        if (glossaryLetter !== 'ALL') {
          const first = entry.term
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .charAt(0)
            .toUpperCase();
          if (first !== glossaryLetter) return false;
        }
        if (q && !showGlobalResults) {
          const hay = `${entry.term} ${entry.shortDefinition} ${entry.details}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    glossary,
    glossaryCategory,
    glossaryLetter,
    searchQuery,
    showGlobalResults,
  ]);

  const isArticleSection =
    activeSection === 'HOW_TO_PLAY' ||
    activeSection === 'COMBAT_SYSTEM' ||
    activeSection === 'PROGRESSION' ||
    activeSection === 'MYTHOLOGY';

  const hideSpine = isCompactHeight && !mobileSpineVisible;
  const showContextBar =
    Boolean(selectedSpecimen) || Boolean(returnTarget) || (isCompactHeight && hideSpine);

  return (
    <ModalDialog
      onClose={onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="12px"
      ariaLabelledBy="abyssal-dictionary-title"
      testId="abyssal-dictionary-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 1000 }}
    >
      <div className={styles.modalCard}>
        {/* Single Slim Top Frame: Title + Integrated Search + 2 Fixed Seals (Altar & Achievements) + Close */}
        <header className={styles.topFrame}>
          <div className={styles.brandBlock}>
            <BookCodexIcon size={20} color="#cfd4d6" />
            <h2 id="abyssal-dictionary-title" className={styles.titleText}>
              Dicionário do Abismo
            </h2>
          </div>

          <div className={styles.searchWrap}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setShowGlobalResults(val.trim().length >= 2);
              }}
              placeholder="Buscar no Abismo..."
              aria-label="Pesquisar no Dicionário do Abismo"
              data-testid="dictionary-search-input"
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                aria-label="Limpar pesquisa"
                onClick={() => {
                  setSearchQuery('');
                  setShowGlobalResults(false);
                }}
              >
                ×
              </button>
            )}
          </div>

          <div className={styles.sealsRow}>
            <button
              type="button"
              role="tab"
              aria-selected={!showGlobalResults && activeSection === 'ALTAR'}
              data-testid="dict-tab-ALTAR"
              className={`${styles.sealBtn} ${styles.sealBtnAltar} ${
                !showGlobalResults && activeSection === 'ALTAR' ? styles.sealBtnAltarActive : ''
              }`}
              onClick={() => navigateDirect({ section: 'ALTAR' })}
              title="Abrir Altar das Cinzas (Melhorias Permanentes)"
            >
              <span>◆ Altar</span>
              <span style={{ opacity: 0.7 }}>·</span>
              <span>{meta.abyssalCoins}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!showGlobalResults && activeSection === 'ACHIEVEMENTS'}
              data-testid="dict-tab-ACHIEVEMENTS"
              className={`${styles.sealBtn} ${
                !showGlobalResults && activeSection === 'ACHIEVEMENTS' ? styles.sealBtnActive : ''
              }`}
              onClick={() => navigateDirect({ section: 'ACHIEVEMENTS' })}
              title="Abrir Conquistas do Abismo"
            >
              <span style={{ color: unlockedAchCount > 0 ? '#9e7d4a' : undefined }}>
                {unlockedAchCount > 0 ? '◆' : '◇'}
              </span>
              <span>Conquistas ({unlockedAchCount}/{allAchievements.length})</span>
            </button>

            <button
              type="button"
              className={styles.closeBtn}
              data-autofocus
              onClick={() => {
                playUiSfx('CLICK');
                onClose();
              }}
              data-testid="close-dictionary-btn"
            >
              Fechar
            </button>
          </div>
        </header>

        {/* Dual-Blade Main Body */}
        <div
          className={`${styles.dualBladeBody} ${
            hideSpine ? styles.dualBladeBodyCollapsed : ''
          }`}
        >
          {/* Left Study Spine (Pure Knowledge & Codex Navigation) */}
          {!hideSpine && (
            <aside className={styles.studySpine} role="tablist" aria-label="Índice do Arquivo do Abismo">
              <div className={styles.spineGroup}>
                <span className={styles.spineGroupLabel}>Guia &amp; Regras</span>
                {(
                  [
                    ['HOW_TO_PLAY', 'Como Jogar'],
                    ['COMBAT_SYSTEM', 'Sistema de Combate'],
                    ['PROGRESSION', 'Progressão & Economia'],
                  ] as const
                ).map(([secId, label]) => {
                  const active = !showGlobalResults && activeSection === secId;
                  return (
                    <button
                      key={secId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`dict-tab-${secId}`}
                      className={`${styles.spineItem} ${active ? styles.spineItemActive : ''}`}
                      onClick={() => navigateDirect({ section: secId })}
                    >
                      <span>{active ? `◆ ${label}` : label}</span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.spineDivider} />

              <div className={styles.spineGroup}>
                <span className={styles.spineGroupLabel}>Códice Vivo</span>
                {(
                  [
                    ['MYTHS', 'Mitos', spineCounts.myths, 'codex-tab-myths'],
                    ['BESTIARY', 'Bestiário Vivo', spineCounts.bestiary, 'codex-tab-bestiary'],
                    ['EVENTS', 'Eventos', spineCounts.events, 'codex-tab-events'],
                    ['ARCHIVE', 'Arquivo da Sombra', spineCounts.archive, 'codex-tab-archive'],
                    ['CHRONICLE', 'Crônica', spineCounts.chronicle, 'codex-tab-chronicle'],
                  ] as const
                ).map(([subTab, label, count, legacyTestId]) => {
                  const active =
                    !showGlobalResults &&
                    activeSection === 'CODEX' &&
                    activeCodexTab === subTab;
                  return (
                    <button
                      key={subTab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={legacyTestId}
                      className={`${styles.spineItem} ${active ? styles.spineItemActive : ''}`}
                      onClick={() =>
                        navigateDirect({ section: 'CODEX', codexTab: subTab })
                      }
                    >
                      <span>{active ? `◆ ${label}` : label}</span>
                      <span className={styles.spineCount}>{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.spineDivider} />

              <div className={styles.spineGroup}>
                <span className={styles.spineGroupLabel}>Sabedoria</span>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showGlobalResults && activeSection === 'GLOSSARY'}
                  data-testid="dict-tab-GLOSSARY"
                  className={`${styles.spineItem} ${
                    !showGlobalResults && activeSection === 'GLOSSARY'
                      ? styles.spineItemActive
                      : ''
                  }`}
                  onClick={() => navigateDirect({ section: 'GLOSSARY' })}
                >
                  <span>
                    {!showGlobalResults && activeSection === 'GLOSSARY'
                      ? '◆ Glossário'
                      : 'Glossário'}
                  </span>
                  <span className={styles.spineCount}>{spineCounts.glossary}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showGlobalResults && activeSection === 'MYTHOLOGY'}
                  data-testid="dict-tab-MYTHOLOGY"
                  className={`${styles.spineItem} ${
                    !showGlobalResults && activeSection === 'MYTHOLOGY'
                      ? styles.spineItemActive
                      : ''
                  }`}
                  onClick={() => navigateDirect({ section: 'MYTHOLOGY' })}
                >
                  <span>
                    {!showGlobalResults && activeSection === 'MYTHOLOGY'
                      ? '◆ Mitologia'
                      : 'Mitologia'}
                  </span>
                </button>
              </div>
            </aside>
          )}

          {/* Right Reading Folio */}
          <section className={styles.readingFolio}>
            {showContextBar && (
              <div className={styles.contextBar}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {(selectedSpecimen || returnTarget) && (
                    <button
                      type="button"
                      data-testid="dictionary-context-back-btn"
                      className={styles.contextBackBtn}
                      onClick={handleContextualBack}
                    >
                      ← {selectedSpecimen ? 'Voltar à galeria' : 'Voltar'}
                    </button>
                  )}
                  {selectedSpecimen && (
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.8rem', color: '#9aa1a4' }}>
                      Prancha de Estudo · {selectedSpecimen.label}
                    </span>
                  )}
                </div>

                {isCompactHeight && (
                  <button
                    type="button"
                    className={styles.contextBackBtn}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setMobileSpineVisible((v) => !v);
                    }}
                  >
                    {mobileSpineVisible ? 'Ocultar Índice' : '☰ Índice'}
                  </button>
                )}
              </div>
            )}

            <div
              ref={scrollAreaRef}
              className={styles.scrollArea}
              data-testid="dictionary-content-area"
            >
              {showGlobalResults ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  data-testid="dictionary-search-results"
                >
                  <div style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.78rem', color: '#cfd4d6', borderBottom: '1px solid rgba(207,212,214,0.14)', paddingBottom: 8 }}>
                    Encontrados <strong>{globalSearchHits.length}</strong> resultado(s) para “{searchQuery.trim()}”
                  </div>
                  {globalSearchHits.length === 0 ? (
                    <div className={styles.editorialProse} style={{ color: 'var(--text-muted-legible)', fontStyle: 'italic' }}>
                      Nenhum registro encontrado. Inimigos, eventos ou cartas não descobertos permanecem ocultos na névoa.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {globalSearchHits.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          data-testid={`search-hit-${hit.id}`}
                          onClick={() =>
                            navigateDirect(
                              {
                                section: hit.section,
                                entryId: hit.entryId,
                                codexTab: hit.codexTab,
                              },
                              true
                            )
                          }
                          className={styles.searchHitRow}
                        >
                          <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.68rem', color: 'var(--text-muted-legible)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                            {hit.badge}
                          </span>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.94rem', color: '#edf0f1' }}>
                            {hit.title}
                          </strong>
                          <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-secondary-legible)', lineHeight: 1.4 }}>
                            {hit.snippet}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : isArticleSection ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                  data-testid={`dict-section-${activeSection}`}
                >
                  {/* Clean horizontal text chapter tabs */}
                  <div className={styles.chapterIndexRow}>
                    {sectionArticles.map((art) => {
                      const active =
                        focusId !== 'combat-systems-matrix' &&
                        activeArticle?.id === art.id;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          className={`${styles.chapterTabBtn} ${
                            active ? styles.chapterTabBtnActive : ''
                          }`}
                          onClick={() =>
                            navigateDirect({ section: activeSection, entryId: art.id })
                          }
                        >
                          {art.subtitle}
                        </button>
                      );
                    })}

                    {activeSection === 'COMBAT_SYSTEM' && (
                      <button
                        type="button"
                        className={`${styles.chapterTabBtn} ${
                          focusId === 'combat-systems-matrix'
                            ? styles.chapterTabBtnActive
                            : ''
                        }`}
                        onClick={() =>
                          navigateDirect({
                            section: 'COMBAT_SYSTEM',
                            entryId: 'combat-systems-matrix',
                          })
                        }
                      >
                        Atributos &amp; Status
                      </button>
                    )}
                  </div>

                  {activeSection === 'COMBAT_SYSTEM' &&
                  focusId === 'combat-systems-matrix' ? (
                    <div className={styles.editorialArticle}>
                      <span className={styles.editorialSubtitle}>
                        Arquitetura de Combate
                      </span>
                      <h3 className={styles.editorialTitle}>
                        A Sombra, Atributos e Condições de Status
                      </h3>
                      <p className={styles.editorialLead}>
                        Valores exatos lidos do catálogo vivo de personagens, melhorias do Altar e regras de combate.
                      </p>
                      <DynamicSystemsMatrix
                        catalogs={catalogs}
                        onNavigateLink={handleCrossLink}
                      />
                    </div>
                  ) : (
                    activeArticle && (
                      <article
                        key={activeArticle.id}
                        data-testid={`dict-article-${activeArticle.id}`}
                        className={styles.editorialArticle}
                      >
                        <span className={styles.editorialSubtitle}>
                          {activeArticle.subtitle}
                        </span>
                        <h3 className={styles.editorialTitle}>
                          {activeArticle.title}
                        </h3>
                        <p className={styles.editorialLead}>
                          {activeArticle.summary}
                        </p>

                        {activeArticle.blocks.map((block, bIdx) => (
                          <div
                            key={bIdx}
                            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                          >
                            {block.heading && (
                              <strong className={styles.editorialBlockHeading}>
                                {block.heading}
                              </strong>
                            )}
                            {block.body && (
                              <p className={styles.editorialProse}>{block.body}</p>
                            )}
                            {block.highlight && (
                              <div className={styles.editorialCallout}>
                                ◆ {block.highlight}
                              </div>
                            )}
                            {block.bullets && (
                              <ul className={styles.editorialBullets}>
                                {block.bullets.map((line, lIdx) => (
                                  <li key={lIdx}>{line}</li>
                                ))}
                              </ul>
                            )}
                            {block.table && (
                              <div style={{ overflowX: 'auto' }}>
                                <table className={styles.articleTable}>
                                  <thead>
                                    <tr>
                                      {block.table.headers.map((h) => (
                                        <th key={h}>{h}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {block.table.rows.map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        {row.map((cell, cIdx) => (
                                          <td key={cIdx}>{cell}</td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        ))}

                        {activeArticle.relatedLinks &&
                          activeArticle.relatedLinks.length > 0 && (
                            <div className={styles.crossLinksRow}>
                              {activeArticle.relatedLinks.map((link) => (
                                <button
                                  key={`${activeArticle.id}-${link.label}`}
                                  type="button"
                                  className={styles.crossLinkBtn}
                                  onClick={() => handleCrossLink(link)}
                                >
                                  {link.label} →
                                </button>
                              ))}
                            </div>
                          )}
                      </article>
                    )
                  )}
                </div>
              ) : activeSection === 'GLOSSARY' ? (
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  data-testid="dict-section-GLOSSARY"
                >
                  <div className={styles.filterChipRow}>
                    {(
                      [
                        'ALL',
                        'Combate',
                        'Atributos & Status',
                        'Cartas',
                        'Exploração',
                        'Progressão',
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`${styles.textFilterBtn} ${
                          glossaryCategory === cat ? styles.textFilterBtnActive : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setGlossaryCategory(cat);
                        }}
                      >
                        {cat === 'ALL' ? 'Todas' : cat}
                      </button>
                    ))}
                  </div>

                  <div
                    className={styles.filterChipRow}
                    aria-label="Índice alfabético do Glossário"
                  >
                    <button
                      type="button"
                      className={`${styles.textFilterBtn} ${
                        glossaryLetter === 'ALL' ? styles.textFilterBtnActive : ''
                      }`}
                      onClick={() => {
                        playUiSfx('CLICK');
                        setGlossaryLetter('ALL');
                      }}
                    >
                      A–Z
                    </button>
                    {glossaryLetters.map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        className={`${styles.textFilterBtn} ${
                          glossaryLetter === letter ? styles.textFilterBtnActive : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setGlossaryLetter(letter);
                        }}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>

                  <div className={styles.lexiconGrid}>
                    {filteredGlossary.map((entry) => {
                      const isFocused = focusId === entry.id;
                      return (
                        <article
                          key={entry.id}
                          data-testid={`glossary-entry-${entry.id}`}
                          className={`${styles.lexiconEntry} ${
                            isFocused ? styles.lexiconEntryFocused : ''
                          }`}
                        >
                          <span className={styles.lexiconCategory}>
                            {entry.category}
                          </span>
                          <h3 className={styles.lexiconTerm}>{entry.term}</h3>
                          <p className={styles.lexiconDef}>
                            {entry.shortDefinition}
                          </p>
                          <p className={styles.lexiconDetails}>{entry.details}</p>
                          {entry.relatedLink && (
                            <button
                              type="button"
                              className={styles.crossLinkBtn}
                              onClick={() => handleCrossLink(entry.relatedLink!)}
                              style={{ alignSelf: 'flex-start', marginTop: 4 }}
                            >
                              {entry.relatedLink.label} →
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : activeSection === 'CODEX' ? (
                <CodexPanel
                  catalogs={catalogs}
                  runHistory={runHistory}
                  onExportSave={onExportSave}
                  onImportSave={onImportSave}
                  embedded
                  initialTab={activeCodexTab}
                  focusEntryId={focusId}
                  externalSearchQuery={searchQuery}
                  selectedSpecimen={selectedSpecimen}
                  onSelectSpecimen={setSelectedSpecimen}
                  onNavigateLink={handleCrossLink}
                />
              ) : activeSection === 'ACHIEVEMENTS' ? (
                <AchievementsPanel
                  meta={meta}
                  catalogs={catalogs}
                  embedded
                  externalSearchQuery={searchQuery}
                  focusAchievementId={focusId}
                />
              ) : (
                <MetaShopPanel
                  meta={meta}
                  victories={runHistory.victories}
                  catalogs={catalogs}
                  onPurchase={onPurchaseMetaUpgrade}
                  onRefundAll={onRefundMetaUpgrades}
                  onToggleStat={onToggleMetaAttribute}
                  embedded
                  focusStat={focusId}
                  onOpenEconomyGuide={() =>
                    navigateDirect(
                      { section: 'PROGRESSION', entryId: 'prog-moedas-abissais' },
                      true
                    )
                  }
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </ModalDialog>
  );
});

import { memo, useEffect, useMemo, useState } from 'react';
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
import {
  safeGetStorageItem,
  safeSetStorageItem,
} from '../hooks/safeStorage';
import type { RunHistoryState } from '../hooks/storageAdapter';
import styles from './AbyssalDictionaryModal.module.css';
import { AchievementsPanel } from './AchievementsModal';
import { CodexPanel } from './CodexModal';
import { BookCodexIcon } from './GameIcons';
import { MetaShopPanel } from './MetaShopModal';
import { ModalDialog } from './ModalDialog';

const BOOKMARKS_STORAGE_KEY = 'shadow_myths_dict_bookmarks_v1';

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

function loadBookmarks(): string[] {
  const raw = safeGetStorageItem(BOOKMARKS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function persistBookmarks(ids: string[]): void {
  try {
    safeSetStorageItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

const SECTION_META: Array<{ id: DictionarySectionId; label: string }> = [
  { id: 'HOW_TO_PLAY', label: 'Como Jogar' },
  { id: 'CODEX', label: 'Códice Abissal' },
  { id: 'ACHIEVEMENTS', label: 'Conquistas' },
  { id: 'ALTAR', label: 'Altar das Cinzas' },
  { id: 'COMBAT_SYSTEM', label: 'Sistema de Combate' },
  { id: 'PROGRESSION', label: 'Progressão & Economia' },
  { id: 'GLOSSARY', label: 'Glossário' },
  { id: 'MYTHOLOGY', label: 'Mitologia & Referências' },
];

/**
 * Dicionário do Abismo: centralized dark-fantasy Knowledge Hub uniting How-to-Play,
 * Códice Abissal, Achievements, Altar das Cinzas, Combat Math, Progression/Economy,
 * Alphabetical Glossary, and Mythology & References with full-text search & cross-links.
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
  const [navStack, setNavStack] = useState<NavigationEntry[]>([
    { section: initialSection, entryId: initialFocusId, codexTab: initialCodexTab },
  ]);
  const [navIndex, setNavIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showGlobalResults, setShowGlobalResults] = useState(false);
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [recentHistoryLabels, setRecentHistoryLabels] = useState<
    Array<{ label: string; nav: NavigationEntry }>
  >([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() =>
    initialFocusId ? { [initialFocusId]: true } : {}
  );
  const [glossaryLetter, setGlossaryLetter] = useState<string>('ALL');
  const [glossaryCategory, setGlossaryCategory] = useState<
    GlossaryEntry['category'] | 'ALL'
  >('ALL');

  const currentNav = navStack[navIndex] ?? {
    section: initialSection,
    entryId: initialFocusId,
    codexTab: initialCodexTab,
  };
  const activeSection = currentNav.section;
  const focusId = currentNav.entryId;

  useEffect(() => {
    setNavStack([
      {
        section: initialSection,
        entryId: initialFocusId,
        codexTab: initialCodexTab,
      },
    ]);
    setNavIndex(0);
    if (initialFocusId) {
      setExpandedIds((prev) => ({ ...prev, [initialFocusId]: true }));
    }
  }, [initialSection, initialFocusId, initialCodexTab]);

  const navigateTo = (next: NavigationEntry, historyLabel?: string) => {
    playUiSfx('CLICK');
    setShowGlobalResults(false);
    setBookmarksOnly(false);
    setNavStack((prev) => {
      const sliced = prev.slice(0, navIndex + 1);
      return [...sliced, next];
    });
    setNavIndex((prev) => prev + 1);
    if (next.entryId) {
      setExpandedIds((prev) => ({ ...prev, [next.entryId!]: true }));
    }
    if (historyLabel) {
      setRecentHistoryLabels((prev) => {
        const filtered = prev.filter((item) => item.label !== historyLabel);
        return [{ label: historyLabel, nav: next }, ...filtered].slice(0, 5);
      });
    }
  };

  const canGoBack = navIndex > 0;
  const canGoForward = navIndex < navStack.length - 1;

  const toggleBookmark = (id: string) => {
    playUiSfx('CLICK');
    setBookmarks((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      persistBookmarks(next);
      return next;
    });
  };

  const toggleExpanded = (id: string) => {
    playUiSfx('CLICK');
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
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

  const globalSearchHits = useMemo<DictionarySearchResult[]>(
    () => searchAbyssalDictionary(searchQuery, catalogs, discoverySnapshot, meta),
    [searchQuery, catalogs, discoverySnapshot, meta]
  );

  const sectionArticles = useMemo<DictionaryArticle[]>(() => {
    const list = articles.filter((a) => a.section === activeSection);
    if (!bookmarksOnly) return list;
    return list.filter((a) => bookmarks.includes(a.id));
  }, [articles, activeSection, bookmarksOnly, bookmarks]);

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
        if (bookmarksOnly && !bookmarks.includes(entry.id)) return false;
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
    bookmarksOnly,
    bookmarks,
    glossaryCategory,
    glossaryLetter,
    searchQuery,
    showGlobalResults,
  ]);

  const handleCrossLink = (link: DictionaryCrossLink) => {
    navigateTo(
      {
        section: link.section,
        entryId: link.entryId,
        codexTab: link.codexTab,
      },
      link.label
    );
  };

  const chipStyle = (active: boolean) => ({
    padding: '4px 9px',
    fontSize: '0.72rem',
    borderRadius: 4,
    border: active
      ? '1px solid rgba(158, 125, 74, 0.78)'
      : '1px solid rgba(207, 212, 214, 0.18)',
    background: active ? 'rgba(158, 125, 74, 0.2)' : 'rgba(10, 12, 15, 0.84)',
    color: active ? '#f0ebd8' : '#a7aeb1',
    cursor: 'pointer',
  });

  const isArticleSection =
    activeSection === 'HOW_TO_PLAY' ||
    activeSection === 'COMBAT_SYSTEM' ||
    activeSection === 'PROGRESSION' ||
    activeSection === 'MYTHOLOGY';

  return (
    <ModalDialog
      onClose={onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="14px"
      ariaLabelledBy="abyssal-dictionary-title"
      testId="abyssal-dictionary-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 960 }}
    >
      <div className={styles.modalCard}>
        {/* Header Row */}
        <div className={styles.headerRow}>
          <div className={styles.titleBlock}>
            <BookCodexIcon size={26} color="#cfd4d6" />
            <div>
              <h2 id="abyssal-dictionary-title" className={styles.titleText}>
                Dicionário do Abismo
              </h2>
              <p className={styles.subtitleText}>
                Centro de conhecimento unificado: mecânicas, Códice Abissal, Conquistas e Altar das Cinzas.
              </p>
            </div>
          </div>

          <div className={styles.controlsRow}>
            <button
              type="button"
              className="btn-secondary"
              disabled={!canGoBack}
              aria-label="Voltar no histórico do Dicionário"
              title="Voltar"
              data-testid="dictionary-back-btn"
              onClick={() => {
                if (!canGoBack) return;
                playUiSfx('CLICK');
                setShowGlobalResults(false);
                setNavIndex((i) => Math.max(0, i - 1));
              }}
              style={{ padding: '4px 9px', fontSize: '0.78rem' }}
            >
              ←
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!canGoForward}
              aria-label="Avançar no histórico do Dicionário"
              title="Avançar"
              data-testid="dictionary-forward-btn"
              onClick={() => {
                if (!canGoForward) return;
                playUiSfx('CLICK');
                setShowGlobalResults(false);
                setNavIndex((i) => Math.min(navStack.length - 1, i + 1));
              }}
              style={{ padding: '4px 9px', fontSize: '0.78rem' }}
            >
              →
            </button>

            <button
              type="button"
              style={chipStyle(bookmarksOnly)}
              data-testid="dictionary-bookmarks-btn"
              onClick={() => {
                playUiSfx('CLICK');
                setShowGlobalResults(false);
                setBookmarksOnly((prev) => !prev);
              }}
              title="Filtrar artigos e verbetes salvos nos Favoritos"
            >
              ★ Favoritos ({bookmarks.length})
            </button>

            <button
              type="button"
              className="btn-secondary"
              data-autofocus
              onClick={() => {
                playUiSfx('CLICK');
                onClose();
              }}
              data-testid="close-dictionary-btn"
              style={{ padding: '5px 12px', fontSize: '0.8rem' }}
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Search & Quick History Row */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
          <div className={styles.searchWrap}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setShowGlobalResults(val.trim().length >= 2);
              }}
              placeholder="Pesquisar termos, cartas, status, chefes ou regras..."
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

          {searchQuery.trim().length >= 2 && (
            <button
              type="button"
              style={chipStyle(showGlobalResults)}
              data-testid="dictionary-global-hits-btn"
              onClick={() => {
                playUiSfx('CLICK');
                setShowGlobalResults((prev) => !prev);
              }}
            >
              {showGlobalResults
                ? `Resultados Globais (${globalSearchHits.length})`
                : `Ver ${globalSearchHits.length} resultados no Dicionário`}
            </button>
          )}

          {recentHistoryLabels.length > 0 && !showGlobalResults && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', color: '#7c8386' }}>Recentes:</span>
              {recentHistoryLabels.slice(0, 3).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.nav)}
                  style={{
                    padding: '2px 7px',
                    fontSize: '0.68rem',
                    borderRadius: 3,
                    border: '1px solid rgba(207, 212, 214, 0.16)',
                    background: 'rgba(12, 15, 19, 0.85)',
                    color: '#aeb4b6',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Navigation Bar (8 Sections) */}
        <nav className={styles.navBar} role="tablist" aria-label="Seções do Dicionário do Abismo">
          {SECTION_META.map((item) => {
            const active = !showGlobalResults && activeSection === item.id;
            const badgeText =
              item.id === 'ACHIEVEMENTS'
                ? ` (${unlockedAchCount}/${allAchievements.length})`
                : item.id === 'ALTAR'
                ? ` (${meta.abyssalCoins}◆)`
                : item.id === 'GLOSSARY'
                ? ` (${glossary.length})`
                : '';
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`dict-tab-${item.id}`}
                className={`${styles.navBtn} ${active ? styles.navBtnActive : ''}`}
                onClick={() => navigateTo({ section: item.id }, item.label)}
              >
                {item.label}
                {badgeText}
              </button>
            );
          })}
        </nav>

        {/* Main Scrollable Content Area */}
        <div className={styles.scrollArea} data-testid="dictionary-content-area">
          {showGlobalResults ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="dictionary-search-results">
              <div style={{ fontSize: '0.8rem', color: '#cfd4d6' }}>
                Encontrados <strong>{globalSearchHits.length}</strong> resultado(s) para “{searchQuery.trim()}” (busca em títulos e descrições):
              </div>
              {globalSearchHits.length === 0 ? (
                <div className={styles.articleCard} style={{ color: '#8f9699', fontSize: '0.8rem' }}>
                  Nenhum verbete encontrado. Inimigos ou cartas ainda não encontrados permanecem ocultos até serem descobertos no Abismo.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 8 }}>
                  {globalSearchHits.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      data-testid={`search-hit-${hit.id}`}
                      onClick={() =>
                        navigateTo(
                          {
                            section: hit.section,
                            entryId: hit.entryId,
                            codexTab: hit.codexTab,
                          },
                          hit.title
                        )
                      }
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 5,
                        background: 'rgba(12, 15, 19, 0.9)',
                        border: '1px solid rgba(207, 212, 214, 0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: '0.66rem', color: '#9e7d4a', fontWeight: 700 }}>
                        {hit.badge}
                      </span>
                      <strong style={{ fontSize: '0.84rem', color: '#edf0f1' }}>{hit.title}</strong>
                      <span style={{ fontSize: '0.72rem', color: '#9ea4a7', lineHeight: 1.35 }}>
                        {hit.snippet}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : isArticleSection ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid={`dict-section-${activeSection}`}>
              {/* Quick-jump index pills */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {sectionArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    style={chipStyle(focusId === art.id || Boolean(expandedIds[art.id]))}
                    onClick={() =>
                      navigateTo({ section: activeSection, entryId: art.id }, art.title)
                    }
                  >
                    {art.subtitle}
                  </button>
                ))}
              </div>

              {sectionArticles.length === 0 ? (
                <div className={styles.articleCard} style={{ fontSize: '0.8rem', color: '#8f9699' }}>
                  Nenhum artigo salvo nesta seção. Clique na estrela ☆ de qualquer artigo para adicioná-lo aos Favoritos.
                </div>
              ) : (
                sectionArticles.map((art, idx) => {
                  const isFocused = focusId === art.id;
                  const isBookmarked = bookmarks.includes(art.id);
                  const isOpen =
                    expandedIds[art.id] !== undefined
                      ? expandedIds[art.id]
                      : isFocused || idx === 0 || activeSection !== 'HOW_TO_PLAY';

                  return (
                    <article
                      key={art.id}
                      data-testid={`dict-article-${art.id}`}
                      className={`${styles.articleCard} ${isFocused ? styles.articleCardFocused : ''}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleExpanded(art.id)}
                          style={{
                            flex: 1,
                            textAlign: 'left',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            boxShadow: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2,
                          }}
                        >
                          <span style={{ fontSize: '0.68rem', color: '#9e7d4a', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                            {art.subtitle}
                          </span>
                          <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem', fontWeight: 700, color: '#edf0f1' }}>
                            {isOpen ? '▾ ' : '▸ '}
                            {art.title}
                          </span>
                          <span style={{ fontSize: '0.77rem', color: 'var(--text-bone)', lineHeight: 1.4 }}>
                            {art.summary}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={isBookmarked}
                          aria-label={isBookmarked ? `Remover ${art.title} dos Favoritos` : `Salvar ${art.title} nos Favoritos`}
                          onClick={() => toggleBookmark(art.id)}
                          style={{
                            padding: '3px 8px',
                            fontSize: '0.74rem',
                            borderColor: isBookmarked ? 'rgba(158, 125, 74, 0.75)' : 'rgba(207, 212, 214, 0.2)',
                            color: isBookmarked ? '#d6be96' : '#8d9497',
                          }}
                        >
                          {isBookmarked ? '★ Salvo' : '☆ Salvar'}
                        </button>
                      </div>

                      {isOpen && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid rgba(207, 212, 214, 0.1)', paddingTop: 8 }}>
                          {art.blocks.map((block, bIdx) => (
                            <div key={bIdx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {block.heading && (
                                <strong style={{ fontSize: '0.82rem', color: '#e4e7e8' }}>
                                  {block.heading}
                                </strong>
                              )}
                              {block.body && (
                                <p style={{ margin: 0, fontSize: '0.78rem', color: '#cfd4d6', lineHeight: 1.5 }}>
                                  {block.body}
                                </p>
                              )}
                              {block.highlight && (
                                <div
                                  style={{
                                    padding: '8px 10px',
                                    borderRadius: 4,
                                    background: 'rgba(28, 22, 14, 0.86)',
                                    border: '1px solid rgba(158, 125, 74, 0.48)',
                                    color: '#f0e2c4',
                                    fontSize: '0.77rem',
                                    lineHeight: 1.45,
                                  }}
                                >
                                  ◆ {block.highlight}
                                </div>
                              )}
                              {block.bullets && (
                                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.78rem', color: '#cfd4d6', lineHeight: 1.5 }}>
                                  {block.bullets.map((line, lIdx) => (
                                    <li key={lIdx} style={{ marginBottom: 3 }}>
                                      {line}
                                    </li>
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

                          {art.relatedLinks && art.relatedLinks.length > 0 && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                              {art.relatedLinks.map((link) => (
                                <button
                                  key={`${art.id}-${link.label}`}
                                  type="button"
                                  className="btn-secondary"
                                  onClick={() => handleCrossLink(link)}
                                  style={{ fontSize: '0.72rem', padding: '4px 9px', color: '#d6be96' }}
                                >
                                  {link.label} →
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          ) : activeSection === 'GLOSSARY' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="dict-section-GLOSSARY">
              {/* Category filter */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  ['ALL', 'Combate', 'Atributos & Status', 'Cartas', 'Exploração', 'Progressão'] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    style={chipStyle(glossaryCategory === cat)}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setGlossaryCategory(cat);
                    }}
                  >
                    {cat === 'ALL' ? 'Todas as Categorias' : cat}
                  </button>
                ))}
              </div>

              {/* A-Z Alphabetical index bar */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} aria-label="Índice alfabético do Glossário">
                <button
                  type="button"
                  style={chipStyle(glossaryLetter === 'ALL')}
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
                    style={chipStyle(glossaryLetter === letter)}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setGlossaryLetter(letter);
                    }}
                  >
                    {letter}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: 8 }}>
                {filteredGlossary.map((entry) => {
                  const isFocused = focusId === entry.id;
                  const isBookmarked = bookmarks.includes(entry.id);
                  return (
                    <article
                      key={entry.id}
                      data-testid={`glossary-entry-${entry.id}`}
                      className={`${styles.articleCard} ${isFocused ? styles.articleCardFocused : ''}`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div>
                          <span style={{ fontSize: '0.66rem', color: '#9e7d4a', fontWeight: 700 }}>
                            {entry.category}
                          </span>
                          <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#edf0f1' }}>
                            {entry.term}
                          </h3>
                        </div>
                        <button
                          type="button"
                          aria-pressed={isBookmarked}
                          aria-label={isBookmarked ? `Remover ${entry.term} dos Favoritos` : `Salvar ${entry.term}`}
                          onClick={() => toggleBookmark(entry.id)}
                          style={{ padding: '2px 7px', fontSize: '0.72rem' }}
                        >
                          {isBookmarked ? '★' : '☆'}
                        </button>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#e4e7e8', fontWeight: 600 }}>
                        {entry.shortDefinition}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.42 }}>
                        {entry.details}
                      </p>
                      {entry.relatedLink && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleCrossLink(entry.relatedLink!)}
                          style={{ alignSelf: 'flex-start', fontSize: '0.7rem', padding: '3px 8px', color: '#d6be96' }}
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
              initialTab={currentNav.codexTab ?? initialCodexTab}
              focusEntryId={focusId}
              externalSearchQuery={searchQuery}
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
                navigateTo(
                  { section: 'PROGRESSION', entryId: 'prog-moedas-abissais' },
                  'Moedas Abissais'
                )
              }
            />
          )}
        </div>
      </div>
    </ModalDialog>
  );
});

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import type {
  CodexSubTabId,
  DictionaryCrossLink,
  EnemyCategory,
  EnemyIntent,
  GameCatalogs,
  MythCategory,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import type { RunHistoryState } from '../hooks/storageAdapter';
import { EventArtwork } from './EventArtwork';
import { ModalDialog } from './ModalDialog';

export type CodexTab = CodexSubTabId;

export interface CodexPanelProps {
  catalogs: GameCatalogs;
  runHistory: RunHistoryState;
  onExportSave?: () => string;
  onImportSave?: (rawJson: string) => boolean;
  onClose?: () => void;
  embedded?: boolean;
  initialTab?: CodexTab;
  focusEntryId?: string;
  externalSearchQuery?: string;
  onNavigateLink?: (link: DictionaryCrossLink) => void;
}

type CodexModalProps = CodexPanelProps & {
  onClose: () => void;
};

type ArchiveFilter =
  | 'ALL'
  | 'CARDS'
  | 'RELICS'
  | 'DIVINES'
  | 'OFFERINGS_ECHOES'
  | 'PACTS_MUTATIONS';

const CATEGORY_LABELS: Record<EnemyCategory, string> = {
  BASIC: 'Criatura Comum',
  ELITE: 'Guardião Elite',
  BOSS: 'Chefe Abissal',
};

const MYTH_CATEGORY_LABELS: Record<MythCategory, string> = {
  MINOR: 'Mito I — Menor',
  EPIC: 'Mito II — Épico',
  APOCALYPTIC: 'Mito III — Apocalíptico',
};

const STATUS_NAMES: Record<string, string> = {
  POISON: 'Veneno',
  BURN: 'Queimadura',
  STRENGTH: 'Força',
  WEAK: 'Fraqueza',
};

const STAT_DISPLAY_LABELS: Record<string, string> = {
  strength: 'Força',
  agility: 'Agilidade',
  intellect: 'Intelecto',
  constitution: 'Constituição',
};

const CARD_KIND_LABELS: Record<string, string> = {
  ATTACK: 'Ataque',
  SKILL: 'Habilidade',
  POWER: 'Poder',
};

function formatIntentSummary(intent: EnemyIntent): string {
  const base =
    intent.type === 'ATTACK'
      ? `Ataque: ${intent.value}${intent.hits && intent.hits > 1 ? `×${intent.hits}` : ''} de dano`
      : intent.type === 'DEFEND'
      ? `Defesa: +${intent.value}`
      : intent.type === 'BUFF'
      ? `Fortalecimento: +${intent.value} ${STATUS_NAMES[intent.statusId ?? 'STRENGTH'] ?? intent.statusId ?? 'Força'}${
          intent.blockValue ? ` e +${intent.blockValue} Defesa` : ''
        }`
      : `Maldição: aplica ${intent.value} ${STATUS_NAMES[intent.statusId ?? 'WEAK'] ?? intent.statusId ?? 'Fraqueza'}`;
  return intent.description ? `${base} (${intent.description})` : base;
}

/**
 * Dynamic Códice Abissal content panel reading directly from GameCatalogs and RunHistoryState:
 * Myths, Bestiary & Boss Traits, Events, Archive (Cards/Relics/Divines/Offerings/Echoes/Pacts/Mutations),
 * Attributes & Status Matrix, and Run Chronicles + JSON Save Backup.
 */
export const CodexPanel = memo(function CodexPanel({
  catalogs,
  runHistory,
  onExportSave,
  onImportSave,
  onClose,
  embedded = false,
  initialTab = 'BESTIARY',
  focusEntryId,
  externalSearchQuery = '',
  onNavigateLink,
}: CodexPanelProps) {
  const [activeTab, setActiveTab] = useState<CodexTab>(initialTab);
  const [bestiaryFilter, setBestiaryFilter] = useState<EnemyCategory | 'ALL'>('ALL');
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('ALL');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleExportArchive = () => {
    if (!onExportSave) return;
    playUiSfx('CLICK');
    const json = onExportSave();
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `myths-of-the-abyss-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupMessage('Backup exportado em JSON.');
    }
  };

  const handleImportArchive = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSave) return;
    try {
      const text = await file.text();
      const ok = onImportSave(text);
      playUiSfx('CLICK');
      setBackupMessage(
        ok
          ? 'Save restaurado com sucesso a partir do arquivo JSON.'
          : 'Arquivo inválido ou incompatível; nenhum dado foi sobrescrito.'
      );
    } catch {
      setBackupMessage('Falha ao ler arquivo de backup.');
    }
  };

  const {
    encounteredSet,
    defeatedSet,
    seenCardsSet,
    seenRelicsSet,
    seenDivineSet,
    visitedMythsSet,
    seenEventsSet,
  } = useMemo(
    () => ({
      encounteredSet: new Set(runHistory.encounteredEnemyIds),
      defeatedSet: new Set(runHistory.defeatedEnemyIds),
      seenCardsSet: new Set(runHistory.seenCardIds),
      seenRelicsSet: new Set(runHistory.seenRelicVisualIds),
      seenDivineSet: new Set(runHistory.seenDivineElementIds),
      visitedMythsSet: new Set([
        ...(runHistory.visitedMythIds ?? []),
        ...runHistory.clearedMythIds,
        ...runHistory.wonMythIds,
      ]),
      seenEventsSet: new Set(runHistory.seenEventIds ?? []),
    }),
    [runHistory]
  );

  const {
    allEnemies,
    allCards,
    allTempCards,
    allRelicVisuals,
    allRelicEffects,
    allDivineElements,
    allMyths,
    allEvents,
    allOfferings,
    allEchoes,
    allPacts,
    allMutations,
  } = useMemo(
    () => ({
      allEnemies: Object.values(catalogs.enemies),
      allCards: Object.values(catalogs.cards),
      allTempCards: Object.values(catalogs.tempCards ?? {}),
      allRelicVisuals: Object.values(catalogs.relicVisuals),
      allRelicEffects: Object.values(catalogs.relicEffects),
      allDivineElements: Object.values(catalogs.divineElements),
      allMyths: Object.values(catalogs.myths),
      allEvents: Object.values(catalogs.events),
      allOfferings: Object.values(catalogs.preparedOfferings ?? {}),
      allEchoes: Object.values(catalogs.openingEchoes ?? {}),
      allPacts: Object.values(catalogs.challengePacts ?? {}),
      allMutations: Object.values(catalogs.mutations ?? {}),
    }),
    [catalogs]
  );

  const normalizedQuery = externalSearchQuery.trim().toLowerCase();
  const bossGuides = catalogs.dictionary?.bossGuides ?? {};

  const tabButtonStyle = (active: boolean) => ({
    padding: '6px 11px',
    fontSize: '0.78rem',
    borderRadius: 4,
    border: active
      ? '1px solid rgba(158, 125, 74, 0.78)'
      : '1px solid rgba(207, 212, 214, 0.2)',
    background: active ? 'rgba(158, 125, 74, 0.2)' : 'rgba(10, 12, 15, 0.84)',
    color: active ? '#f0ebd8' : '#a7aeb1',
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  });

  const filterChipStyle = (active: boolean) => ({
    padding: '4px 9px',
    fontSize: '0.72rem',
    borderRadius: 4,
    border: active
      ? '1px solid rgba(207, 212, 214, 0.58)'
      : '1px solid rgba(207, 212, 214, 0.16)',
    background: active ? 'rgba(42, 48, 54, 0.88)' : 'rgba(10, 12, 15, 0.75)',
    color: active ? '#eef1f2' : '#9aa1a4',
    cursor: 'pointer',
  });

  const eventGroups = useMemo(() => {
    const matchesSearch = (title: string, narrative: string, choicesText: string, unlocked: boolean) => {
      if (!normalizedQuery) return true;
      if (!unlocked) return false;
      return `${title} ${narrative} ${choicesText}`.toLowerCase().includes(normalizedQuery);
    };
    const mythEvents = allEvents.filter(
      (ev) =>
        ev.mythId !== 'shared_key' &&
        ev.mythId !== 'shared_mutation' &&
        matchesSearch(
          ev.title,
          ev.narrative,
          ev.choices.map((c) => `${c.label} ${c.description}`).join(' '),
          seenEventsSet.has(ev.id)
        )
    );
    const keyEvents = allEvents.filter(
      (ev) =>
        ev.mythId === 'shared_key' &&
        matchesSearch(
          ev.title,
          ev.narrative,
          ev.choices.map((c) => `${c.label} ${c.description}`).join(' '),
          seenEventsSet.has(ev.id)
        )
    );
    const mutationEvents = allEvents.filter(
      (ev) =>
        ev.mythId === 'shared_mutation' &&
        matchesSearch(
          ev.title,
          ev.narrative,
          ev.choices.map((c) => `${c.label} ${c.description}`).join(' '),
          seenEventsSet.has(ev.id)
        )
    );
    return [
      { key: 'myth', title: 'Eventos Temáticos dos Mitos', items: mythEvents },
      { key: 'key', title: 'Eventos Transversais da Chave & Sombra (Atos 2–3)', items: keyEvents },
      { key: 'mut', title: 'Eventos Exclusivos de Mutação Dual (Pós-Desbloqueio)', items: mutationEvents },
    ];
  }, [allEvents, normalizedQuery, seenEventsSet]);

  const raceShadow = catalogs.races.shadow;
  const starterDeckSummary = useMemo(() => {
    if (!raceShadow) return [];
    const counts = new Map<string, number>();
    for (const id of raceShadow.starterDeckIds) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([cardId, qty]) => ({
      card: catalogs.cards[cardId],
      qty,
    }));
  }, [raceShadow, catalogs.cards]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
      data-testid="codex-panel"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 id="chronicle-title" style={{ margin: 0, fontSize: embedded ? '1.08rem' : '1.2rem', color: '#e4e7e8' }}>
            Códice Abissal
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--text-bone)' }}>
            Bestiário descoberto ({defeatedSet.size}/{allEnemies.length} vencidos), mitos, eventos, arquivo de cartas e registro de jornadas.
          </p>
        </div>
        {!embedded && onClose && (
          <button
            type="button"
            className="btn-secondary"
            data-autofocus
            onClick={() => {
              playUiSfx('CLICK');
              onClose();
            }}
            data-testid="close-chronicle-btn"
          >
            Fechar
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Abas do Códice Abissal" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'MYTHS'}
          data-testid="codex-tab-myths"
          style={tabButtonStyle(activeTab === 'MYTHS')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('MYTHS');
          }}
        >
          Mitos ({visitedMythsSet.size}/{allMyths.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'BESTIARY'}
          data-testid="codex-tab-bestiary"
          style={tabButtonStyle(activeTab === 'BESTIARY')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('BESTIARY');
          }}
        >
          Bestiário Vivo ({encounteredSet.size}/{allEnemies.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'EVENTS'}
          data-testid="codex-tab-events"
          style={tabButtonStyle(activeTab === 'EVENTS')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('EVENTS');
          }}
        >
          Eventos ({seenEventsSet.size}/{allEvents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ARCHIVE'}
          data-testid="codex-tab-archive"
          style={tabButtonStyle(activeTab === 'ARCHIVE')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('ARCHIVE');
          }}
        >
          Arquivo da Sombra ({seenCardsSet.size}/{allCards.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'SYSTEMS'}
          data-testid="codex-tab-systems"
          style={tabButtonStyle(activeTab === 'SYSTEMS')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('SYSTEMS');
          }}
        >
          Atributos & Status
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'CHRONICLE'}
          data-testid="codex-tab-chronicle"
          style={tabButtonStyle(activeTab === 'CHRONICLE')}
          onClick={() => {
            playUiSfx('CLICK');
            setActiveTab('CHRONICLE');
          }}
        >
          Crônica de Jornadas ({runHistory.victories + runHistory.defeats})
        </button>
      </div>

      {/* SUBTAB 1: MITOS */}
      {activeTab === 'MYTHS' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
            gap: 10,
          }}
          data-testid="codex-myths-panel"
        >
          {allMyths
            .filter(
              (myth) =>
                !normalizedQuery ||
                `${myth.name} ${myth.culture} ${myth.description}`
                  .toLowerCase()
                  .includes(normalizedQuery)
            )
            .map((myth) => {
              const visited = visitedMythsSet.has(myth.id);
              const bossCleared = runHistory.clearedMythIds.includes(myth.id);
              const won = runHistory.wonMythIds.includes(myth.id);
              const bossDef = catalogs.enemies[myth.bossEnemyId];
              const bossEncountered = bossDef ? encounteredSet.has(bossDef.id) : false;
              const statusLabel = won
                ? 'Vitória Completa'
                : bossCleared
                ? 'Chefe Abatido'
                : visited
                ? 'Explorado'
                : 'Não Visitado';

              return (
                <article
                  key={myth.id}
                  data-testid={`codex-myth-${myth.id}`}
                  style={{
                    borderRadius: 5,
                    overflow: 'hidden',
                    background: 'rgba(11, 14, 17, 0.9)',
                    border:
                      focusEntryId === myth.id
                        ? '1.5px solid #e4e7e8'
                        : won
                        ? '1px solid rgba(158, 125, 74, 0.65)'
                        : '1px solid rgba(207, 212, 214, 0.16)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', height: 92, overflow: 'hidden', background: '#07090b' }}>
                    <img
                      src={myth.backdropPath}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: visited ? 0.8 : 0.42,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg, rgba(5,6,8,0.18) 0%, rgba(5,6,8,0.92) 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <span className="badge" style={{ fontSize: '0.64rem', padding: '1px 6px' }}>
                          {MYTH_CATEGORY_LABELS[myth.category]}
                        </span>
                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            color: won ? '#d6be96' : bossCleared || visited ? '#aeb4b6' : '#73797d',
                          }}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <strong style={{ fontSize: '0.9rem', color: '#eef1f2' }}>{myth.name}</strong>
                    </div>
                  </div>

                  <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <span style={{ fontSize: '0.7rem', color: '#9e7d4a', fontWeight: 600 }}>
                      {myth.culture}
                    </span>
                    <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-bone)', lineHeight: 1.4 }}>
                      {myth.description}
                    </p>
                    <div style={{ fontSize: '0.7rem', color: '#8d9497', marginTop: 'auto', borderTop: '1px solid rgba(207,212,214,0.1)', paddingTop: 6 }}>
                      <div>
                        {myth.basicEnemyIds.length} Básicos · {myth.eliteEnemyIds.length} Elite ·{' '}
                        {myth.cardPoolIds.length} Cartas · {myth.eventIds.length} Eventos
                      </div>
                      <div style={{ color: bossEncountered ? '#e4e7e8' : '#7e8487', marginTop: 2 }}>
                        Chefe: {bossDef ? bossDef.name : 'Desconhecido'}
                        {bossEncountered && bossDef?.traitTitle
                          ? ` — ${bossDef.traitTitle}`
                          : ''}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      )}

      {/* SUBTAB 2: BESTIÁRIO VIVO */}
      {activeTab === 'BESTIARY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="codex-bestiary-panel">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['ALL', `Todos (${allEnemies.length})`],
                ['BASIC', 'Criaturas Comuns'],
                ['ELITE', 'Guardiões Elite'],
                ['BOSS', 'Chefes Abissais (6)'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playUiSfx('CLICK');
                  setBestiaryFilter(cat);
                }}
                style={filterChipStyle(bestiaryFilter === cat)}
              >
                {label}
              </button>
            ))}
          </div>

          {allMyths.map((myth) => {
            const mythEnemyIds = [
              ...myth.basicEnemyIds,
              ...myth.eliteEnemyIds,
              myth.bossEnemyId,
            ].filter((enemyId) => {
              const enemy = catalogs.enemies[enemyId];
              if (!enemy) return false;
              if (bestiaryFilter !== 'ALL' && enemy.category !== bestiaryFilter) return false;
              if (!normalizedQuery) return true;
              const encountered = encounteredSet.has(enemy.id);
              if (!encountered) return false;
              const guide = bossGuides[enemy.id];
              const hay = `${enemy.name} ${enemy.loreText} ${enemy.traitTitle ?? ''} ${
                enemy.traitSummary ?? ''
              } ${guide?.mythOriginNote ?? ''} ${
                guide?.combatParticularities.join(' ') ?? ''
              }`.toLowerCase();
              return hay.includes(normalizedQuery);
            });

            if (mythEnemyIds.length === 0) return null;

            return (
              <section key={myth.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: '0.92rem', color: '#cfd4d6', borderBottom: '1px solid rgba(207,212,214,0.14)', paddingBottom: 4 }}>
                  {myth.name} <span style={{ color: 'var(--muted-moss)', fontWeight: 400, fontSize: '0.76rem' }}>({myth.culture})</span>
                </h3>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(238px, 1fr))',
                    gap: 10,
                  }}
                >
                  {mythEnemyIds.map((enemyId) => {
                    const enemy = catalogs.enemies[enemyId];
                    if (!enemy) return null;
                    const encountered = encounteredSet.has(enemy.id);
                    const defeated = defeatedSet.has(enemy.id);
                    const bossGuide = bossGuides[enemy.id];

                    return (
                      <article
                        key={enemy.id}
                        data-testid={`codex-enemy-${enemy.id}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 5,
                          background: 'rgba(12, 15, 18, 0.88)',
                          border:
                            focusEntryId === enemy.id
                              ? '1.5px solid #e4e7e8'
                              : defeated
                              ? '1px solid rgba(158, 125, 74, 0.58)'
                              : encountered
                              ? '1px solid rgba(207, 212, 214, 0.25)'
                              : '1px solid rgba(207, 212, 214, 0.1)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <img
                            src={enemy.spritePath}
                            alt={encountered ? enemy.name : 'Criatura desconhecida'}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: 44,
                              height: 44,
                              objectFit: 'contain',
                              flexShrink: 0,
                              filter: encountered
                                ? 'none'
                                : 'brightness(0) contrast(2) opacity(0.32)',
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.84rem', color: encountered ? '#e4e7e8' : '#6c7377' }}>
                              {encountered ? enemy.name : '???'}
                            </strong>
                            <span style={{ fontSize: '0.72rem', color: '#9ea4a7' }}>
                              {CATEGORY_LABELS[enemy.category]}
                              {encountered ? ` · HP ${enemy.maxHp} · AGI ${enemy.agility}` : ''}
                            </span>
                          </div>
                        </div>

                        {encountered ? (
                          <>
                            <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.35 }}>
                              {enemy.loreText}
                            </p>

                            {enemy.category === 'BOSS' && (enemy.traitTitle || enemy.traitSummary) && (
                              <div
                                data-testid={`codex-boss-trait-${enemy.id}`}
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: 4,
                                  background: 'rgba(24, 19, 13, 0.78)',
                                  border: '1px solid rgba(158, 125, 74, 0.35)',
                                  fontSize: '0.71rem',
                                  color: '#e6d1a4',
                                  lineHeight: 1.35,
                                }}
                              >
                                <strong>◆ {enemy.traitTitle ?? 'Habilidade do Chefe'}:</strong>{' '}
                                {enemy.traitSummary}
                              </div>
                            )}

                            {enemy.category === 'BOSS' && bossGuide && (
                              <div style={{ fontSize: '0.7rem', color: '#b4bbbd', lineHeight: 1.35 }}>
                                <strong style={{ color: '#cfd4d6' }}>Estratégia:</strong>{' '}
                                {bossGuide.suggestedStrategies[0]}
                              </div>
                            )}

                            {defeated ? (
                              <div style={{ borderTop: '1px solid rgba(207,212,214,0.12)', paddingTop: 5 }} data-testid={`codex-intents-${enemy.id}`}>
                                <div style={{ fontSize: '0.7rem', color: '#c2a069', fontWeight: 700, marginBottom: 3 }}>
                                  Ciclo de Intenções:
                                </div>
                                <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.71rem', color: '#cfd4d6', lineHeight: 1.35 }}>
                                  {enemy.intents.map((intent, idx) => (
                                    <li key={idx}>{formatIntentSummary(intent)}</li>
                                  ))}
                                </ul>
                              </div>
                            ) : (
                              <div style={{ fontSize: '0.71rem', color: '#8f9699', fontStyle: 'italic' }} data-testid={`codex-intents-locked-${enemy.id}`}>
                                Derrote 1× esta criatura para revelar seu ciclo de intenções.
                              </div>
                            )}
                          </>
                        ) : (
                          <div style={{ fontSize: '0.71rem', color: '#6c7377', fontStyle: 'italic' }}>
                            Enfrente esta criatura no Abismo para registrar seu rastro.
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* SUBTAB 3: EVENTOS */}
      {activeTab === 'EVENTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-events-panel">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge">Eventos Registrados: {seenEventsSet.size}/{allEvents.length}</span>
            <span style={{ fontSize: '0.74rem', color: '#9ea4a7', alignSelf: 'center' }}>
              Eventos revelam suas escolhas e consequências assim que encontrados em nós “?”.
            </span>
          </div>

          {eventGroups.map((group) => {
            if (group.items.length === 0) return null;
            return (
              <section key={group.key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6', borderBottom: '1px solid rgba(207,212,214,0.14)', paddingBottom: 4 }}>
                  {group.title}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 10 }}>
                  {group.items.map((ev) => {
                    const seen = seenEventsSet.has(ev.id);
                    const originLabel =
                      catalogs.myths[ev.mythId]?.name ??
                      (ev.mythId === 'shared_key'
                        ? 'Chave Ancestral (Atos 2–3)'
                        : 'Mutação Dual (Atos 2–3)');

                    return (
                      <article
                        key={ev.id}
                        data-testid={`codex-event-${ev.id}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 5,
                          background: 'rgba(11, 14, 18, 0.88)',
                          border:
                            focusEntryId === ev.id
                              ? '1.5px solid #e4e7e8'
                              : seen
                              ? '1px solid rgba(158, 125, 74, 0.48)'
                              : '1px solid rgba(207, 212, 214, 0.12)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <div
                            style={{
                              width: 54,
                              height: 54,
                              borderRadius: 4,
                              overflow: 'hidden',
                              flexShrink: 0,
                              border: '1px solid rgba(207, 212, 214, 0.18)',
                              filter: seen ? 'none' : 'brightness(0) contrast(1.4) opacity(0.32)',
                            }}
                          >
                            <EventArtwork eventId={ev.id} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.84rem', color: seen ? '#e4e7e8' : '#73797d' }}>
                              {seen ? ev.title : 'Evento Desconhecido'}
                            </strong>
                            <span style={{ fontSize: '0.7rem', color: '#9e7d4a' }}>
                              {originLabel}
                            </span>
                          </div>
                        </div>

                        {seen ? (
                          <>
                            <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.38 }}>
                              {ev.narrative}
                            </p>
                            <ul style={{ margin: 0, paddingLeft: 15, fontSize: '0.71rem', color: '#cfd4d6', lineHeight: 1.35 }}>
                              {ev.choices.map((c) => (
                                <li key={c.id} style={{ marginBottom: 3 }}>
                                  <strong>{c.label}:</strong> {c.description}
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <div style={{ fontSize: '0.71rem', color: '#6c7377', fontStyle: 'italic' }}>
                            Encontre este evento em uma travessia para registrar narrativa, requisitos e consequências.
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* SUBTAB 4: ARQUIVO DA SOMBRA */}
      {activeTab === 'ARCHIVE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-archive-panel">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['ALL', 'Tudo'],
                ['CARDS', `Cartas (${seenCardsSet.size}/${allCards.length})`],
                ['RELICS', `Relíquias (${seenRelicsSet.size}/${allRelicVisuals.length})`],
                ['DIVINES', `Dádivas (${seenDivineSet.size}/${allDivineElements.length})`],
                ['OFFERINGS_ECHOES', `Oferendas & Ecos (${allOfferings.length + allEchoes.length})`],
                ['PACTS_MUTATIONS', `Pactos & Mutações (${allPacts.length + allMutations.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  playUiSfx('CLICK');
                  setArchiveFilter(key);
                }}
                style={filterChipStyle(archiveFilter === key)}
              >
                {label}
              </button>
            ))}
          </div>

          {(archiveFilter === 'ALL' || archiveFilter === 'CARDS') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Cartas do Baralho ({seenCardsSet.size}/{allCards.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 8 }}>
                {allCards
                  .filter((card) => {
                    if (!normalizedQuery) return true;
                    if (!seenCardsSet.has(card.id)) return false;
                    return `${card.name} ${card.description} ${card.upgrade?.description ?? ''}`
                      .toLowerCase()
                      .includes(normalizedQuery);
                  })
                  .map((card) => {
                    const seen = seenCardsSet.has(card.id);
                    const costLabel = card.costType === 'X' ? 'X' : card.cost;
                    return (
                      <div
                        key={card.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 4,
                          background: 'rgba(12, 15, 18, 0.85)',
                          border:
                            focusEntryId === card.id
                              ? '1.5px solid #e4e7e8'
                              : seen
                              ? '1px solid rgba(207, 212, 214, 0.28)'
                              : '1px solid rgba(207, 212, 214, 0.1)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'baseline' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                            {seen ? `${card.name} (${costLabel})` : '???'}
                          </span>
                          {seen && (
                            <span style={{ fontSize: '0.64rem', color: '#9e7d4a' }}>
                              {CARD_KIND_LABELS[card.type] ?? card.type}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: seen ? 'var(--text-bone)' : '#5d6366', lineHeight: 1.35 }}>
                          {seen ? card.description : 'Carta ainda não descoberta.'}
                        </div>
                        {seen && card.upgrade?.description && (
                          <div style={{ fontSize: '0.66rem', color: '#93afb2', marginTop: 2 }}>
                            ◆+ {card.upgrade.name ?? `${card.name}+`}: {card.upgrade.description}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {allTempCards.length > 0 && !normalizedQuery && (
                <div style={{ marginTop: 4 }}>
                  <div style={{ fontSize: '0.76rem', color: '#9ea4a7', marginBottom: 5 }}>
                    Cartas Temporárias de Combate ({allTempCards.length})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
                    {allTempCards.map((tc) => (
                      <div
                        key={tc.id}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 4,
                          background: 'rgba(15, 13, 18, 0.85)',
                          border: '1px solid rgba(122, 83, 102, 0.42)',
                        }}
                      >
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#e4e7e8' }}>
                          {tc.name} ({tc.cost}) · Temporária
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#b49ba8', marginTop: 2 }}>
                          {tc.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {(archiveFilter === 'ALL' || archiveFilter === 'RELICS') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Relíquias Visuais ({seenRelicsSet.size}/{allRelicVisuals.length}) · {allRelicEffects.length} Habilidades Únicas
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 8 }}>
                {allRelicVisuals
                  .filter((vis) => {
                    if (!normalizedQuery) return true;
                    if (!seenRelicsSet.has(vis.id)) return false;
                    return `${vis.name} ${vis.loreText}`.toLowerCase().includes(normalizedQuery);
                  })
                  .map((vis) => {
                    const seen = seenRelicsSet.has(vis.id);
                    return (
                      <div
                        key={vis.id}
                        style={{
                          display: 'flex',
                          gap: 8,
                          alignItems: 'center',
                          padding: '7px 10px',
                          borderRadius: 4,
                          background: 'rgba(12, 15, 18, 0.85)',
                          border:
                            focusEntryId === vis.id
                              ? '1.5px solid #e4e7e8'
                              : seen
                              ? '1px solid rgba(158, 125, 74, 0.35)'
                              : '1px solid rgba(207, 212, 214, 0.1)',
                        }}
                      >
                        <img
                          src={vis.iconPath}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          style={{
                            width: 28,
                            height: 28,
                            filter: seen ? 'none' : 'brightness(0) opacity(0.32)',
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                            {seen ? vis.name : '???'}
                          </div>
                          <div style={{ fontSize: '0.69rem', color: seen ? 'var(--text-bone)' : '#5d6366' }}>
                            {seen ? vis.loreText : 'Artefato desconhecido.'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: '0.78rem', color: '#cfd4d6', marginBottom: 6 }}>
                  Efeitos Passivos Possíveis nas Relíquias ({allRelicEffects.length} únicos por jornada)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 6 }}>
                  {allRelicEffects.map((eff) => (
                    <div
                      key={eff.id}
                      style={{
                        padding: '6px 9px',
                        borderRadius: 4,
                        background: 'rgba(9, 11, 14, 0.84)',
                        border: '1px solid rgba(207, 212, 214, 0.14)',
                        fontSize: '0.7rem',
                      }}
                    >
                      <strong style={{ color: '#e6d1a4' }}>{eff.name}</strong>
                      <div style={{ color: 'var(--text-bone)', marginTop: 2 }}>{eff.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {(archiveFilter === 'ALL' || archiveFilter === 'DIVINES') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h3 style={{ margin: 0, fontSize: '0.88rem', color: '#cfd4d6' }}>
                Dádivas Divinas ({seenDivineSet.size}/{allDivineElements.length})
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                {allDivineElements
                  .filter((el) => {
                    if (!normalizedQuery) return true;
                    if (!seenDivineSet.has(el.id)) return false;
                    return `${el.deityName} ${el.elementName} ${el.description} ${
                      el.passiveSummary ?? ''
                    }`
                      .toLowerCase()
                      .includes(normalizedQuery);
                  })
                  .map((el) => {
                    const seen = seenDivineSet.has(el.id);
                    return (
                      <div
                        key={el.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 4,
                          background: 'rgba(12, 15, 18, 0.85)',
                          border:
                            focusEntryId === el.id
                              ? '1.5px solid #e4e7e8'
                              : seen
                              ? '1px solid rgba(158, 125, 74, 0.4)'
                              : '1px solid rgba(207, 212, 214, 0.1)',
                        }}
                      >
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: seen ? '#e4e7e8' : '#6c7377' }}>
                          {seen ? `${el.deityName} — ${el.elementName}` : '???'}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: seen ? 'var(--text-bone)' : '#5d6366', marginTop: 2 }}>
                          {seen ? el.description : 'Dádiva não revelada.'}
                        </div>
                        {seen && el.passiveSummary && (
                          <div style={{ fontSize: '0.68rem', color: '#d6be96', marginTop: 3 }}>
                            Passiva: {el.passiveSummary}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </section>
          )}

          {(archiveFilter === 'ALL' || archiveFilter === 'OFFERINGS_ECHOES') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '0.88rem', color: '#cfd4d6' }}>
                  Oferendas Preparadas da Loja ({allOfferings.length})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 8 }}>
                  {allOfferings.map((off) => (
                    <div
                      key={off.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'rgba(14, 13, 10, 0.88)',
                        border:
                          focusEntryId === off.id
                            ? '1.5px solid #e4e7e8'
                            : '1px solid rgba(158, 125, 74, 0.35)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#e6d1a4' }}>
                        {off.name} · {off.price} Ouro
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-bone)', marginTop: 2 }}>
                        {off.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '0.88rem', color: '#cfd4d6' }}>
                  Ecos de Abertura ({allEchoes.length})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 8 }}>
                  {allEchoes.map((echo) => (
                    <div
                      key={echo.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'rgba(12, 15, 18, 0.85)',
                        border:
                          focusEntryId === echo.id
                            ? '1.5px solid #e4e7e8'
                            : '1px solid rgba(207, 212, 214, 0.2)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#e4e7e8' }}>
                        {echo.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-bone)', marginTop: 2 }}>
                        {echo.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {(archiveFilter === 'ALL' || archiveFilter === 'PACTS_MUTATIONS') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '0.88rem', color: '#cfd4d6' }}>
                  Pactos de Desafio Pós-Vitória ({allPacts.length})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 8 }}>
                  {allPacts.map((pact) => (
                    <div
                      key={pact.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'rgba(18, 12, 13, 0.85)',
                        border:
                          focusEntryId === pact.id
                            ? '1.5px solid #e4e7e8'
                            : '1px solid rgba(184, 79, 67, 0.35)',
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ebb5af' }}>
                        {pact.name} (+15% Moedas Abissais)
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-bone)', marginTop: 2 }}>
                        {pact.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '0.88rem', color: '#cfd4d6' }}>
                  Mutações Abissais Duais ({allMutations.length})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))', gap: 8 }}>
                  {allMutations.map((mut) => (
                    <div
                      key={mut.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 4,
                        background: 'rgba(20, 12, 14, 0.86)',
                        border:
                          focusEntryId === mut.id
                            ? '1.5px solid #e4e7e8'
                            : '1px solid rgba(184, 79, 67, 0.42)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <strong style={{ fontSize: '0.78rem', color: '#f0beb9' }}>◈ {mut.name}</strong>
                        <span style={{ fontSize: '0.66rem', color: '#b49ba8' }}>
                          {mut.source === 'POST_VICTORY' ? 'Menu Pós-Vitória' : 'Evento (Atos 2–3)'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#cfd4d6', marginTop: 3 }}>
                        Bônus: {mut.bonusSummary}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#e0897d', marginTop: 2 }}>
                        Penalidade: {mut.penaltySummary}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 5: ATRIBUTOS & STATUS (DINÂMICO) */}
      {activeTab === 'SYSTEMS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-systems-panel">
          {raceShadow && (
            <section
              style={{
                padding: '12px 14px',
                borderRadius: 5,
                background: 'rgba(11, 14, 18, 0.9)',
                border: '1px solid rgba(158, 125, 74, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ fontSize: '0.92rem', color: '#e4e7e8' }}>
                  {raceShadow.name} — {raceShadow.subtitle}
                </strong>
                <span className="badge" style={{ fontSize: '0.7rem' }}>
                  Base: F{raceShadow.initialStats.strength} · A{raceShadow.initialStats.agility} · I{raceShadow.initialStats.intellect} · C{raceShadow.initialStats.constitution} ({raceShadow.initialStats.constitution * 10} HP)
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-bone)', lineHeight: 1.45 }}>
                {raceShadow.description}
              </p>
              <div style={{ fontSize: '0.72rem', color: '#aeb4b6' }}>
                <strong style={{ color: '#cfd4d6' }}>Baralho Inicial ({raceShadow.starterDeckIds.length} cartas):</strong>{' '}
                {starterDeckSummary
                  .map((item) => `${item.qty}× ${item.card?.name ?? 'Carta'}`)
                  .join(' · ')}
              </div>
            </section>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {(['strength', 'agility', 'intellect', 'constitution'] as const).map((key) => {
              const upgradeDef = catalogs.metaUpgrades?.[key];
              const details =
                key === 'strength'
                  ? 'Aumenta dano físico de Ataques escalados por Força.'
                  : key === 'agility'
                  ? 'Define quem age primeiro na iniciativa e escala cartas ágeis.'
                  : key === 'intellect'
                  ? 'Escala cartas mágicas, defesas arcanas e pilhas de status.'
                  : 'Define HP máximo (C × 10), cartas defensivas e guarda reflexa contra emboscadas.';
              return (
                <div
                  key={key}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 4,
                    background: 'rgba(12, 15, 18, 0.86)',
                    border: '1px solid rgba(207, 212, 214, 0.16)',
                  }}
                >
                  <strong style={{ fontSize: '0.84rem', color: '#e4e7e8' }}>
                    {STAT_DISPLAY_LABELS[key]}
                  </strong>
                  <p style={{ margin: '4px 0', fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.4 }}>
                    {details}
                  </p>
                  <span style={{ fontSize: '0.68rem', color: '#9e7d4a' }}>
                    Melhoria Altar: até +3 permanentes{upgradeDef ? ` (${upgradeDef.tiers.map((t) => t.cost).join(' / ')} Moedas)` : ''}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {[
              {
                name: 'Veneno',
                color: '#8b9470',
                body: 'Causa dano direto ao HP todo início de turno até o fim do combate. Teto na Sombra: 20% do HP máx. (mín. 3). Sem limite em inimigos.',
              },
              {
                name: 'Queimadura',
                color: '#d9a05b',
                body: 'Causa dano direto ao HP uma única vez no início do turno e dissipa imediatamente para 0.',
              },
              {
                name: 'Força (Combate)',
                color: '#cf746d',
                body: 'Soma +1 bruto a cada golpe desferido durante todo o combate atual.',
              },
              {
                name: 'Fraqueza',
                color: '#b08397',
                body: 'Reduz o dano por golpe em 10% por pilha (teto -40% com 4 pilhas; mínimo 1 se bruto > 0). Persiste até o fim do combate ou purificação.',
              },
            ].map((st) => (
              <div
                key={st.name}
                style={{
                  padding: '10px 12px',
                  borderRadius: 4,
                  background: 'rgba(12, 15, 18, 0.86)',
                  border: '1px solid rgba(207, 212, 214, 0.16)',
                }}
              >
                <strong style={{ fontSize: '0.84rem', color: st.color }}>{st.name}</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.73rem', color: 'var(--text-bone)', lineHeight: 1.4 }}>
                  {st.body}
                </p>
              </div>
            ))}
          </div>

          {onNavigateLink && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  playUiSfx('CLICK');
                  onNavigateLink({ label: 'Sistema de Combate', section: 'COMBAT_SYSTEM', entryId: 'combat-damage-math' });
                }}
                style={{ fontSize: '0.74rem', padding: '5px 10px' }}
              >
                Ver fórmulas de cálculo em Sistema de Combate →
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 6: CRÔNICA DE JORNADAS */}
      {activeTab === 'CHRONICLE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-chronicle-panel">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge">Vitórias Totais: {runHistory.victories}</span>
            <span className="badge">Derrotas: {runHistory.defeats}</span>
            <span className="badge">
              Mitos Vencidos: {runHistory.wonMythIds.length}/{allMyths.length}
            </span>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-bone)', marginBottom: 8 }}>
              Progresso pelos Mitos
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                gap: 8,
              }}
            >
              {allMyths.map((myth) => {
                const won = runHistory.wonMythIds.includes(myth.id);
                const bossSlain = runHistory.clearedMythIds.includes(myth.id);
                return (
                  <div
                    key={myth.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 4,
                      background: 'rgba(12, 15, 18, 0.86)',
                      border: won
                        ? '1px solid rgba(158, 125, 74, 0.7)'
                        : '1px solid rgba(207, 212, 214, 0.16)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <strong style={{ fontSize: '0.82rem', color: won ? '#e4e7e8' : '#898f92' }}>
                      {myth.name}
                    </strong>
                    <span style={{ fontSize: '0.72rem', color: won ? '#9e7d4a' : '#6c7377' }}>
                      {won ? 'Vitória Completa' : bossSlain ? 'Chefe Abatido' : 'Não Superado'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {runHistory.recentRuns.length > 0 && (
            <div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-bone)', marginBottom: 6 }}>
                Jornadas Recentes
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {runHistory.recentRuns.slice(0, 8).map((entry, idx) => (
                  <div
                    key={`${entry.seed}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      padding: '5px 8px',
                      background: 'rgba(8, 10, 12, 0.7)',
                      borderRadius: 3,
                      color: '#b2b8ba',
                    }}
                  >
                    <span>
                      {entry.victory ? 'Vitória' : 'Derrota'} • Seed {entry.seed}
                      {entry.challengePactIds.length > 0
                        ? ` • ${entry.challengePactIds.length} Pacto(s)`
                        : ''}
                    </span>
                    <span>
                      Mitos {entry.mythsCleared}/3 • {entry.battlesWon} batalhas
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(onExportSave || onImportSave) && (
            <div
              style={{
                borderTop: '1px solid rgba(207, 212, 214, 0.14)',
                paddingTop: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-bone)' }}>
                  Portabilidade de Progresso (Moedas, Conquistas e Crônica)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {onExportSave && (
                    <button
                      type="button"
                      className="btn-secondary"
                      data-testid="export-save-btn"
                      onClick={handleExportArchive}
                      style={{ fontSize: '0.74rem', padding: '5px 10px' }}
                    >
                      Exportar Save (.json)
                    </button>
                  )}
                  {onImportSave && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        data-testid="import-save-btn"
                        onClick={() => fileInputRef.current?.click()}
                        style={{ fontSize: '0.74rem', padding: '5px 10px' }}
                      >
                        Restaurar Save
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportArchive}
                        style={{ display: 'none' }}
                        aria-label="Selecionar arquivo JSON de backup"
                      />
                    </>
                  )}
                </div>
              </div>
              {backupMessage && (
                <span style={{ fontSize: '0.74rem', color: '#9e7d4a' }} role="status">
                  {backupMessage}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

/**
 * Standalone Códice Abissal modal wrapper preserving backwards-compatible exports.
 */
export const CodexModal = memo(function CodexModal(props: CodexModalProps) {
  return (
    <ModalDialog
      onClose={props.onClose}
      topOffset={0}
      zIndex="var(--z-overlay-peek, 55)"
      background="rgba(5, 6, 8, 0.94)"
      padding="20px"
      ariaLabelledBy="chronicle-title"
      testId="chronicle-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 860 }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '20px 22px',
        }}
      >
        <CodexPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});

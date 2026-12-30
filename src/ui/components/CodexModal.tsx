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
import { CardView } from './CardView';
import styles from './CodexModal.module.css';
import { EVENT_ART_ASSETS } from './EventArtwork';
import { ModalDialog } from './ModalDialog';
import { ShadowLayeredSprite } from './ShadowLayeredSprite';

export type CodexTab = CodexSubTabId;

export type CodexSpecimenSelection =
  | { kind: 'MYTH'; id: string; label: string }
  | { kind: 'ENEMY'; id: string; label: string }
  | { kind: 'EVENT'; id: string; label: string }
  | { kind: 'CARD'; id: string; label: string }
  | { kind: 'RELIC'; id: string; label: string }
  | { kind: 'DIVINE'; id: string; label: string };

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
  selectedSpecimen?: CodexSpecimenSelection | null;
  onSelectSpecimen?: (specimen: CodexSpecimenSelection | null) => void;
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
 * Reusable dynamic Attributes, Shadow starter loadout, and Status matrix, shared
 * cleanly between standalone Codex SYSTEM view and COMBAT_SYSTEM inside Dicionário.
 */
export const DynamicSystemsMatrix = memo(function DynamicSystemsMatrix({
  catalogs,
  onNavigateLink,
}: {
  catalogs: GameCatalogs;
  onNavigateLink?: (link: DictionaryCrossLink) => void;
}) {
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="codex-systems-panel">
      {raceShadow && (
        <section
          style={{
            padding: '12px 0',
            borderTop: '1px solid rgba(207, 212, 214, 0.16)',
            borderBottom: '1px solid rgba(207, 212, 214, 0.16)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem', color: '#edf0f1' }}>
              ◆ {raceShadow.name} — {raceShadow.subtitle}
            </strong>
            <span style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.75rem', color: '#cfd4d6' }}>
              Base: F{raceShadow.initialStats.strength} · A{raceShadow.initialStats.agility} · I{raceShadow.initialStats.intellect} · C{raceShadow.initialStats.constitution} ({raceShadow.initialStats.constitution * 10} HP)
            </span>
          </div>
          <p style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '0.95rem', color: 'var(--text-secondary-legible)', lineHeight: 1.48 }}>
            {raceShadow.description}
          </p>
          <div style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.74rem', color: '#b4bbbd' }}>
            <strong style={{ color: '#e4e7e8' }}>Baralho Inicial ({raceShadow.starterDeckIds.length} cartas):</strong>{' '}
            {starterDeckSummary
              .map((item) => `${item.qty}× ${item.card?.name ?? 'Carta'}`)
              .join(' · ')}
          </div>
        </section>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 20px' }}>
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
                padding: '8px 0',
                borderBottom: '1px solid rgba(207, 212, 214, 0.12)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', color: '#edf0f1' }}>
                {STAT_DISPLAY_LABELS[key]}
              </strong>
              <p style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-secondary-legible)', lineHeight: 1.44 }}>
                {details}
              </p>
              <span style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.72rem', color: '#9e7d4a' }}>
                Altar: até +3 permanentes{upgradeDef ? ` (${upgradeDef.tiers.map((t) => t.cost).join(' / ')} Moedas)` : ''}
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 20px' }}>
        {[
          {
            name: 'Veneno',
            body: 'Causa dano direto ao HP todo início de turno até o fim do combate. Teto na Sombra: 20% do HP máx. (mín. 3). Sem limite em inimigos.',
          },
          {
            name: 'Queimadura',
            body: 'Causa dano direto ao HP uma única vez no início do turno e dissipa imediatamente para 0.',
          },
          {
            name: 'Força (Combate)',
            body: 'Soma +1 bruto a cada golpe desferido durante todo o combate atual.',
          },
          {
            name: 'Fraqueza',
            body: 'Reduz o dano por golpe em 10% por pilha (teto -40% com 4 pilhas; mínimo 1 se bruto > 0). Persiste até o fim do combate ou purificação.',
          },
        ].map((st) => (
          <div
            key={st.name}
            style={{
              padding: '8px 0',
              borderBottom: '1px solid rgba(207, 212, 214, 0.12)',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.86rem', color: '#edf0f1' }}>
              ◆ {st.name}
            </strong>
            <p style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-secondary-legible)', lineHeight: 1.44 }}>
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
              onNavigateLink({ label: 'Fórmulas de Combate', section: 'COMBAT_SYSTEM', entryId: 'combat-damage-math' });
            }}
            style={{ fontSize: '0.74rem', padding: '5px 10px', borderRadius: 2 }}
          >
            Ver fórmulas de cálculo →
          </button>
        </div>
      )}
    </div>
  );
});

/**
 * Dynamic Códice Abissal panel with boxless Editorial Galleries and full Specimen Study Plates.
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
  selectedSpecimen: controlledSpecimen,
  onSelectSpecimen,
}: CodexPanelProps) {
  const [activeTab, setActiveTab] = useState<CodexTab>(initialTab);
  const [bestiaryFilter, setBestiaryFilter] = useState<EnemyCategory | 'ALL'>('ALL');
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('ALL');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [internalSpecimen, setInternalSpecimen] = useState<CodexSpecimenSelection | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSpecimen =
    controlledSpecimen !== undefined ? controlledSpecimen : internalSpecimen;

  const setSpecimen = (next: CodexSpecimenSelection | null) => {
    if (onSelectSpecimen) {
      onSelectSpecimen(next);
    } else {
      setInternalSpecimen(next);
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

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Automatically focus specimen plate when navigated via search hit or cross-link
  useEffect(() => {
    if (!focusEntryId) return;
    if (catalogs.myths[focusEntryId] && (visitedMythsSet.has(focusEntryId) || Boolean(externalSearchQuery))) {
      setSpecimen({ kind: 'MYTH', id: focusEntryId, label: catalogs.myths[focusEntryId].name });
    } else if (catalogs.enemies[focusEntryId] && encounteredSet.has(focusEntryId)) {
      setSpecimen({ kind: 'ENEMY', id: focusEntryId, label: catalogs.enemies[focusEntryId].name });
    } else if (catalogs.events[focusEntryId] && seenEventsSet.has(focusEntryId)) {
      setSpecimen({ kind: 'EVENT', id: focusEntryId, label: catalogs.events[focusEntryId].title });
    } else if (catalogs.cards[focusEntryId] && seenCardsSet.has(focusEntryId)) {
      setSpecimen({ kind: 'CARD', id: focusEntryId, label: catalogs.cards[focusEntryId].name });
    } else if (catalogs.relicVisuals[focusEntryId] && seenRelicsSet.has(focusEntryId)) {
      setSpecimen({ kind: 'RELIC', id: focusEntryId, label: catalogs.relicVisuals[focusEntryId].name });
    } else if (catalogs.divineElements[focusEntryId] && seenDivineSet.has(focusEntryId)) {
      const el = catalogs.divineElements[focusEntryId];
      setSpecimen({ kind: 'DIVINE', id: focusEntryId, label: `${el.deityName} — ${el.elementName}` });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusEntryId]);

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

  // Render Specimen Study Plate when selected
  if (activeSpecimen) {
    return (
      <div className={styles.codexRoot} data-testid="codex-specimen-plate">
        {!embedded && (
          <div>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '4px 10px', fontSize: '0.74rem', borderRadius: 2 }}
              onClick={() => {
                playUiSfx('CLICK');
                setSpecimen(null);
              }}
            >
              ← Voltar à Galeria
            </button>
          </div>
        )}

        {activeSpecimen.kind === 'MYTH' && (() => {
          const myth = catalogs.myths[activeSpecimen.id];
          if (!myth) return null;
          const bossDef = catalogs.enemies[myth.bossEnemyId];
          const bossEncountered = bossDef ? encounteredSet.has(bossDef.id) : false;
          const won = runHistory.wonMythIds.includes(myth.id);
          const bossCleared = runHistory.clearedMythIds.includes(myth.id);
          const foundEnemies = [
            ...myth.basicEnemyIds,
            ...myth.eliteEnemyIds,
            myth.bossEnemyId,
          ].filter((id) => encounteredSet.has(id)).length;
          const totalEnemies = myth.basicEnemyIds.length + myth.eliteEnemyIds.length + 1;
          const foundEvents = myth.eventIds.filter((id) => seenEventsSet.has(id)).length;

          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <img src={myth.backdropPath} alt={myth.name} className={styles.plateArtworkWide} />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>
                  {MYTH_CATEGORY_LABELS[myth.category]} · {myth.culture}
                </span>
                <h2 className={styles.plateTitle}>{myth.name}</h2>
                <div className={styles.plateStats}>
                  {won ? '◆ Vitória Completa' : bossCleared ? '◆ Chefe Abatido' : '◇ Explorado'} · Criaturas {foundEnemies}/{totalEnemies} · Eventos {foundEvents}/{myth.eventIds.length}
                </div>
                <p className={styles.plateLore}>{myth.description}</p>
                {bossDef && (
                  <div className={styles.bossTraitPlate}>
                    <strong>Regente Abissal:</strong>{' '}
                    {bossEncountered ? bossDef.name : 'Entidade ainda oculta na névoa'}
                    {bossEncountered && bossDef.traitTitle ? ` — ${bossDef.traitTitle}` : ''}
                  </div>
                )}
                {bossEncountered && bossDef && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ alignSelf: 'flex-start', padding: '5px 12px', fontSize: '0.75rem', borderRadius: 2 }}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setActiveTab('BESTIARY');
                      setSpecimen({ kind: 'ENEMY', id: bossDef.id, label: bossDef.name });
                    }}
                  >
                    Abrir Prancha de {bossDef.name} →
                  </button>
                )}
              </div>
            </article>
          );
        })()}

        {activeSpecimen.kind === 'ENEMY' && (() => {
          const enemy = catalogs.enemies[activeSpecimen.id];
          if (!enemy) return null;
          const defeated = defeatedSet.has(enemy.id);
          const bossGuide = bossGuides[enemy.id];
          const originMyth = catalogs.myths[enemy.mythId];

          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <img src={enemy.spritePath} alt={enemy.name} className={styles.plateSprite} />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>
                  {CATEGORY_LABELS[enemy.category]}
                  {originMyth ? ` · ${originMyth.name}` : ''}
                </span>
                <h2 className={styles.plateTitle}>{enemy.name}</h2>
                <div className={styles.plateStats}>
                  HP Máximo {enemy.maxHp} · Agilidade {enemy.agility}
                  {defeated ? ' · ◆ Derrotado' : ' · ◇ Encontrado'}
                </div>
                <p className={styles.plateLore}>{enemy.loreText}</p>

                {enemy.category === 'BOSS' && (enemy.traitTitle || enemy.traitSummary) && (
                  <div className={styles.bossTraitPlate} data-testid={`codex-boss-trait-${enemy.id}`}>
                    <strong>◆ {enemy.traitTitle ?? 'Habilidade do Chefe'}:</strong>{' '}
                    {enemy.traitSummary}
                  </div>
                )}

                {enemy.category === 'BOSS' && bossGuide && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', color: '#e4e7e8' }}>
                      Observação Tática
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 18, fontFamily: 'var(--font-editorial)', fontSize: '0.94rem', color: '#cfd4d6', lineHeight: 1.48 }}>
                      {bossGuide.suggestedStrategies.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {defeated ? (
                  <div style={{ borderTop: '1px solid rgba(207,212,214,0.14)', paddingTop: 8 }} data-testid={`codex-intents-${enemy.id}`}>
                    <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.82rem', color: '#edf0f1', marginBottom: 4 }}>
                      Ciclo de Intenções
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 18, fontFamily: 'var(--font-ui-clean)', fontSize: '0.78rem', color: '#cfd4d6', lineHeight: 1.5 }}>
                      {enemy.intents.map((intent, idx) => (
                        <li key={idx}>{formatIntentSummary(intent)}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-muted-legible)', fontStyle: 'italic' }} data-testid={`codex-intents-locked-${enemy.id}`}>
                    Derrote 1× esta criatura para revelar seu ciclo de intenções.
                  </div>
                )}
              </div>
            </article>
          );
        })()}

        {activeSpecimen.kind === 'EVENT' && (() => {
          const ev = catalogs.events[activeSpecimen.id];
          if (!ev) return null;
          const artSrc = EVENT_ART_ASSETS[ev.id as keyof typeof EVENT_ART_ASSETS] ?? EVENT_ART_ASSETS.event_fio_ariadne;
          const originLabel =
            catalogs.myths[ev.mythId]?.name ??
            (ev.mythId === 'shared_key' ? 'Chave Ancestral (Atos 2–3)' : 'Mutação Dual (Atos 2–3)');

          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <img src={artSrc} alt={ev.title} className={styles.plateArtworkWide} />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>{originLabel}</span>
                <h2 className={styles.plateTitle}>{ev.title}</h2>
                <p className={styles.plateLore}>{ev.narrative}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', color: '#edf0f1' }}>
                    Escolhas Registradas
                  </strong>
                  <ul style={{ margin: 0, paddingLeft: 18, fontFamily: 'var(--font-editorial)', fontSize: '0.94rem', color: '#cfd4d6', lineHeight: 1.5 }}>
                    {ev.choices.map((c) => (
                      <li key={c.id} style={{ marginBottom: 4 }}>
                        <strong style={{ color: '#edf0f1' }}>{c.label}:</strong> {c.description}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          );
        })()}

        {activeSpecimen.kind === 'CARD' && (() => {
          const card = catalogs.cards[activeSpecimen.id];
          if (!card) return null;
          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <CardView card={card} playable={false} />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>
                  {CARD_KIND_LABELS[card.type] ?? card.type} · Custo {card.costType === 'X' ? 'X' : card.cost}
                </span>
                <h2 className={styles.plateTitle}>{card.name}</h2>
                <p className={styles.plateLore}>{card.description}</p>
                {card.upgrade?.description && (
                  <div className={styles.bossTraitPlate}>
                    <strong>◆+ Temperada ({card.upgrade.name ?? `${card.name}+`}):</strong>{' '}
                    {card.upgrade.description}
                  </div>
                )}
              </div>
            </article>
          );
        })()}

        {activeSpecimen.kind === 'RELIC' && (() => {
          const vis = catalogs.relicVisuals[activeSpecimen.id];
          if (!vis) return null;
          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <img src={vis.iconPath} alt={vis.name} style={{ width: 96, height: 96, objectFit: 'contain' }} />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>Relíquia Visual</span>
                <h2 className={styles.plateTitle}>{vis.name}</h2>
                <p className={styles.plateLore}>{vis.loreText}</p>
              </div>
            </article>
          );
        })()}

        {activeSpecimen.kind === 'DIVINE' && (() => {
          const el = catalogs.divineElements[activeSpecimen.id];
          if (!el) return null;
          return (
            <article className={styles.studyPlate}>
              <div className={styles.plateMediaStage}>
                <ShadowLayeredSprite
                  baseSpritePath={catalogs.races.shadow?.baseSpritePath ?? './assets/characters/shadow.png'}
                  wispFramePaths={catalogs.races.shadow?.shadowWispFrames}
                  equippedDivineIds={[el.id]}
                  divineCatalog={catalogs.divineElements}
                  size={156}
                />
              </div>
              <div className={styles.plateDetails}>
                <span className={styles.plateKicker}>Dádiva de {el.deityName}</span>
                <h2 className={styles.plateTitle}>{el.elementName}</h2>
                <p className={styles.plateLore}>{el.description}</p>
                {el.passiveSummary && (
                  <div className={styles.bossTraitPlate}>
                    <strong>◆ Passiva Divina:</strong> {el.passiveSummary}
                  </div>
                )}
              </div>
            </article>
          );
        })()}
      </div>
    );
  }

  return (
    <div className={styles.codexRoot} data-testid="codex-panel">
      {/* Standalone header preserved ONLY when opened outside Dicionário */}
      {!embedded && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h2 id="chronicle-title" style={{ margin: 0, fontSize: '1.18rem', color: '#edf0f1' }}>
                Códice Abissal
              </h2>
              <p style={{ margin: '3px 0 0', fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-secondary-legible)' }}>
                Bestiário ({defeatedSet.size}/{allEnemies.length} vencidos), mitos, eventos, arquivo e crônica.
              </p>
            </div>
            {onClose && (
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

          <div role="tablist" aria-label="Abas do Códice Abissal" className={styles.inlineFilterBar}>
            {(
              [
                ['MYTHS', `Mitos (${visitedMythsSet.size}/${allMyths.length})`],
                ['BESTIARY', `Bestiário Vivo (${encounteredSet.size}/${allEnemies.length})`],
                ['EVENTS', `Eventos (${seenEventsSet.size}/${allEvents.length})`],
                ['ARCHIVE', `Arquivo da Sombra (${seenCardsSet.size}/${allCards.length})`],
                ['SYSTEMS', 'Atributos & Status'],
                ['CHRONICLE', `Crônica de Jornadas (${runHistory.victories + runHistory.defeats})`],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                className={`${styles.filterTabBtn} ${activeTab === tabId ? styles.filterTabBtnActive : ''}`}
                onClick={() => {
                  playUiSfx('CLICK');
                  setSpecimen(null);
                  setActiveTab(tabId);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* TAB 1: MITOS (Veiled Unvisited + Editorial Showcase -> Prancha) */}
      {activeTab === 'MYTHS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="codex-myths-panel">
          {allMyths
            .filter(
              (myth) =>
                !normalizedQuery ||
                (visitedMythsSet.has(myth.id) &&
                  `${myth.name} ${myth.culture} ${myth.description}`
                    .toLowerCase()
                    .includes(normalizedQuery))
            )
            .map((myth) => {
              const visited = visitedMythsSet.has(myth.id);
              const bossCleared = runHistory.clearedMythIds.includes(myth.id);
              const won = runHistory.wonMythIds.includes(myth.id);
              const bossDef = catalogs.enemies[myth.bossEnemyId];
              const bossEncountered = bossDef ? encounteredSet.has(bossDef.id) : false;

              if (!visited) {
                return (
                  <div key={myth.id} data-testid={`codex-myth-${myth.id}`} className={styles.veiledMythRow}>
                    <div>
                      <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted-legible)' }}>
                        {MYTH_CATEGORY_LABELS[myth.category]}
                      </span>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem', color: '#8f9699', marginTop: 2 }}>
                        ◇ Reino Velado na Névoa
                      </div>
                    </div>
                    <span style={{ fontFamily: 'var(--font-editorial)', fontStyle: 'italic', fontSize: '0.9rem', color: 'var(--text-muted-legible)' }}>
                      Atravesse este portal pela primeira vez para revelar sua história e criaturas.
                    </span>
                  </div>
                );
              }

              const statusLabel = won
                ? '◆ Vitória Completa'
                : bossCleared
                ? '◆ Chefe Abatido'
                : '◇ Explorado';

              return (
                <button
                  key={myth.id}
                  type="button"
                  data-testid={`codex-myth-${myth.id}`}
                  className={styles.mythBannerRow}
                  onClick={() => {
                    playUiSfx('CLICK');
                    setSpecimen({ kind: 'MYTH', id: myth.id, label: myth.name });
                  }}
                >
                  <div className={styles.mythBannerMedia}>
                    <img
                      src={myth.backdropPath}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
                    />
                    <div className={styles.mythBannerOverlay}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%' }}>
                        <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.68rem', letterSpacing: '0.07em', textTransform: 'uppercase', color: '#cfd4d6' }}>
                          {MYTH_CATEGORY_LABELS[myth.category]} · {myth.culture}
                        </span>
                        <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.72rem', fontWeight: 600, color: won ? '#d7be92' : '#cfd4d6' }}>
                          {statusLabel}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.06rem', color: '#edf0f1' }}>
                          {myth.name}
                        </strong>
                        <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.7rem', color: '#9aa1a4' }}>
                          {bossEncountered && bossDef ? `Regente: ${bossDef.name} →` : 'Abrir Prancha →'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
        </div>
      )}

      {/* TAB 2: BESTIÁRIO VIVO (Arquivo Crescente + Mist Trails -> Prancha) */}
      {activeTab === 'BESTIARY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-bestiary-panel">
          <div className={styles.inlineFilterBar}>
            {(
              [
                ['ALL', `Todos (${encounteredSet.size}/${allEnemies.length})`],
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
                className={`${styles.filterTabBtn} ${bestiaryFilter === cat ? styles.filterTabBtnActive : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          {allMyths.map((myth) => {
            const allMythEnemyIds = [
              ...myth.basicEnemyIds,
              ...myth.eliteEnemyIds,
              myth.bossEnemyId,
            ].filter((enemyId) => {
              const enemy = catalogs.enemies[enemyId];
              if (!enemy) return false;
              return bestiaryFilter === 'ALL' || enemy.category === bestiaryFilter;
            });

            if (allMythEnemyIds.length === 0) return null;

            const encounteredIds = allMythEnemyIds.filter((enemyId) => {
              const enemy = catalogs.enemies[enemyId];
              if (!enemy || !encounteredSet.has(enemy.id)) return false;
              if (!normalizedQuery) return true;
              const guide = bossGuides[enemy.id];
              const hay = `${enemy.name} ${enemy.loreText} ${enemy.traitTitle ?? ''} ${
                enemy.traitSummary ?? ''
              } ${guide?.mythOriginNote ?? ''} ${
                guide?.combatParticularities.join(' ') ?? ''
              }`.toLowerCase();
              return hay.includes(normalizedQuery);
            });

            const unseenCount = allMythEnemyIds.filter((id) => !encounteredSet.has(id)).length;
            if (normalizedQuery && encounteredIds.length === 0) return null;

            return (
              <section key={myth.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h3 className={styles.galleryGroupHeader}>
                  <span>{visitedMythsSet.has(myth.id) ? myth.name : 'Reino na Névoa'}</span>
                  <span className={styles.galleryGroupSub}>{myth.culture}</span>
                </h3>

                {encounteredIds.length > 0 && (
                  <div className={styles.galleryGrid}>
                    {encounteredIds.map((enemyId) => {
                      const enemy = catalogs.enemies[enemyId];
                      if (!enemy) return null;
                      const defeated = defeatedSet.has(enemy.id);
                      return (
                        <button
                          key={enemy.id}
                          type="button"
                          data-testid={`codex-enemy-${enemy.id}`}
                          className={`${styles.editorialItemBtn} ${
                            focusEntryId === enemy.id ? styles.editorialItemBtnFocused : ''
                          }`}
                          onClick={() => {
                            playUiSfx('CLICK');
                            setSpecimen({ kind: 'ENEMY', id: enemy.id, label: enemy.name });
                          }}
                        >
                          <img
                            src={enemy.spritePath}
                            alt={enemy.name}
                            loading="lazy"
                            decoding="async"
                            className={styles.specimenThumb}
                          />
                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', color: '#edf0f1' }}>
                              {defeated ? '◆ ' : '◇ '}
                              {enemy.name}
                            </strong>
                            <span style={{ fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.73rem', color: 'var(--text-secondary-legible)' }}>
                              {CATEGORY_LABELS[enemy.category]} · HP {enemy.maxHp} · AGI {enemy.agility}
                            </span>
                            {enemy.category === 'BOSS' && enemy.traitTitle && (
                              <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.84rem', color: '#c8a66c' }}>
                                {enemy.traitTitle}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {unseenCount > 0 && !normalizedQuery && (
                  <div className={styles.mistTrailNotice}>
                    ◈ {unseenCount === 1
                      ? `Resta 1 criatura oculta na névoa de ${myth.name}.`
                      : `Restam ${unseenCount} criaturas ocultas na névoa de ${myth.name}.`}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 3: EVENTOS (Arquivo Crescente + Mist Trails -> Prancha) */}
      {activeTab === 'EVENTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="codex-events-panel">
          {eventGroups.map((group) => {
            if (group.items.length === 0) return null;
            const seenItems = group.items.filter((ev) => seenEventsSet.has(ev.id));
            const unseenCount = group.items.length - seenItems.length;
            if (normalizedQuery && seenItems.length === 0) return null;

            return (
              <section key={group.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h3 className={styles.galleryGroupHeader}>
                  <span>{group.title}</span>
                  <span className={styles.galleryGroupSub}>
                    {seenItems.length}/{group.items.length}
                  </span>
                </h3>

                {seenItems.length > 0 && (
                  <div className={styles.galleryGrid}>
                    {seenItems.map((ev) => {
                      const artSrc = EVENT_ART_ASSETS[ev.id as keyof typeof EVENT_ART_ASSETS] ?? EVENT_ART_ASSETS.event_fio_ariadne;
                      const originLabel =
                        catalogs.myths[ev.mythId]?.name ??
                        (ev.mythId === 'shared_key' ? 'Chave Ancestral' : 'Mutação Dual');
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          data-testid={`codex-event-${ev.id}`}
                          className={`${styles.editorialItemBtn} ${
                            focusEntryId === ev.id ? styles.editorialItemBtnFocused : ''
                          }`}
                          onClick={() => {
                            playUiSfx('CLICK');
                            setSpecimen({ kind: 'EVENT', id: ev.id, label: ev.title });
                          }}
                        >
                          <img src={artSrc} alt="" aria-hidden="true" loading="lazy" decoding="async" className={styles.eventThumb} />
                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.86rem', color: '#edf0f1' }}>
                              {ev.title}
                            </strong>
                            <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.72rem', color: 'var(--text-secondary-legible)' }}>
                              {originLabel} · {ev.choices.length} escolhas
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {unseenCount > 0 && !normalizedQuery && (
                  <div className={styles.mistTrailNotice}>
                    ◈ {unseenCount === 1
                      ? 'Resta 1 encontro desconhecido em nós “?” deste grupo.'
                      : `Restam ${unseenCount} encontros desconhecidos em nós “?” deste grupo.`}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 4: ARQUIVO DA SOMBRA (Cartas, Relíquias, Dádivas, Oferendas/Ecos, Pactos/Mutações) */}
      {activeTab === 'ARCHIVE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="codex-archive-panel">
          <div className={styles.inlineFilterBar}>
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
                className={`${styles.filterTabBtn} ${archiveFilter === key ? styles.filterTabBtnActive : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          {(archiveFilter === 'ALL' || archiveFilter === 'CARDS') && (() => {
            const visibleCards = allCards.filter((card) => {
              if (!seenCardsSet.has(card.id)) return false;
              if (!normalizedQuery) return true;
              return `${card.name} ${card.description} ${card.upgrade?.description ?? ''}`
                .toLowerCase()
                .includes(normalizedQuery);
            });
            const unseenCards = allCards.length - seenCardsSet.size;
            return (
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 className={styles.galleryGroupHeader}>
                  <span>Cartas Descobertas</span>
                  <span className={styles.galleryGroupSub}>
                    {seenCardsSet.size}/{allCards.length}
                  </span>
                </h3>
                {visibleCards.length > 0 && (
                  <div className={styles.galleryGrid}>
                    {visibleCards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        className={`${styles.editorialItemBtn} ${
                          focusEntryId === card.id ? styles.editorialItemBtnFocused : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setSpecimen({ kind: 'CARD', id: card.id, label: card.name });
                        }}
                      >
                        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#edf0f1' }}>
                              {card.name} ({card.costType === 'X' ? 'X' : card.cost})
                            </strong>
                            <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.68rem', color: 'var(--text-muted-legible)' }}>
                              {CARD_KIND_LABELS[card.type] ?? card.type}
                            </span>
                          </div>
                          <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.88rem', color: 'var(--text-secondary-legible)' }}>
                            {card.description}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {unseenCards > 0 && !normalizedQuery && (
                  <div className={styles.mistTrailNotice}>
                    ◈ Restam {unseenCards} cartas ainda não obtidas nas recompensas ou lojas do Abismo.
                  </div>
                )}
                {allTempCards.length > 0 && !normalizedQuery && (
                  <div style={{ marginTop: 4 }}>
                    <div style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.72rem', color: 'var(--text-muted-legible)', marginBottom: 4 }}>
                      Cartas Temporárias ({allTempCards.length})
                    </div>
                    {allTempCards.map((tc) => (
                      <div key={tc.id} style={{ padding: '6px 0', borderBottom: '1px solid rgba(207,212,214,0.1)' }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', color: '#edf0f1' }}>
                          {tc.name} ({tc.cost}) · Temporária
                        </strong>
                        <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.88rem', color: 'var(--text-secondary-legible)' }}>
                          {tc.description}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}

          {(archiveFilter === 'ALL' || archiveFilter === 'RELICS') && (() => {
            const visibleRelics = allRelicVisuals.filter((vis) => {
              if (!seenRelicsSet.has(vis.id)) return false;
              if (!normalizedQuery) return true;
              return `${vis.name} ${vis.loreText}`.toLowerCase().includes(normalizedQuery);
            });
            const unseenRelics = allRelicVisuals.length - seenRelicsSet.size;
            return (
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 className={styles.galleryGroupHeader}>
                  <span>Relíquias Encontradas</span>
                  <span className={styles.galleryGroupSub}>
                    {seenRelicsSet.size}/{allRelicVisuals.length} · {allRelicEffects.length} efeitos
                  </span>
                </h3>
                {visibleRelics.length > 0 && (
                  <div className={styles.galleryGrid}>
                    {visibleRelics.map((vis) => (
                      <button
                        key={vis.id}
                        type="button"
                        className={`${styles.editorialItemBtn} ${
                          focusEntryId === vis.id ? styles.editorialItemBtnFocused : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setSpecimen({ kind: 'RELIC', id: vis.id, label: vis.name });
                        }}
                      >
                        <img src={vis.iconPath} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ width: 38, height: 38, objectFit: 'contain', flexShrink: 0 }} />
                        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#edf0f1' }}>
                            {vis.name}
                          </strong>
                          <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.86rem', color: 'var(--text-secondary-legible)' }}>
                            {vis.loreText}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {unseenRelics > 0 && !normalizedQuery && (
                  <div className={styles.mistTrailNotice}>
                    ◈ Restam {unseenRelics} relíquias visuais guardadas por Guardiões Elite e Mercadores.
                  </div>
                )}
              </section>
            );
          })()}

          {(archiveFilter === 'ALL' || archiveFilter === 'DIVINES') && (() => {
            const visibleDivines = allDivineElements.filter((el) => {
              if (!seenDivineSet.has(el.id)) return false;
              if (!normalizedQuery) return true;
              return `${el.deityName} ${el.elementName} ${el.description} ${el.passiveSummary ?? ''}`
                .toLowerCase()
                .includes(normalizedQuery);
            });
            const unseenDivines = allDivineElements.length - seenDivineSet.size;
            return (
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 className={styles.galleryGroupHeader}>
                  <span>Dádivas Divinas</span>
                  <span className={styles.galleryGroupSub}>
                    {seenDivineSet.size}/{allDivineElements.length}
                  </span>
                </h3>
                {visibleDivines.length > 0 && (
                  <div className={styles.galleryGrid}>
                    {visibleDivines.map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        className={`${styles.editorialItemBtn} ${
                          focusEntryId === el.id ? styles.editorialItemBtnFocused : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setSpecimen({ kind: 'DIVINE', id: el.id, label: `${el.deityName} — ${el.elementName}` });
                        }}
                      >
                        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#edf0f1' }}>
                            ◆ {el.deityName} — {el.elementName}
                          </strong>
                          <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.86rem', color: 'var(--text-secondary-legible)' }}>
                            {el.passiveSummary ?? el.description}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {unseenDivines > 0 && !normalizedQuery && (
                  <div className={styles.mistTrailNotice}>
                    ◈ Restam {unseenDivines} dádivas divinas concedidas após derrotar Chefes dos Atos 1 e 2.
                  </div>
                )}
              </section>
            );
          })()}

          {(archiveFilter === 'ALL' || archiveFilter === 'OFFERINGS_ECHOES') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 className={styles.galleryGroupHeader}>
                <span>Oferendas Preparadas &amp; Ecos de Abertura</span>
                <span className={styles.galleryGroupSub}>
                  {allOfferings.length + allEchoes.length}
                </span>
              </h3>
              <div className={styles.galleryGrid}>
                {allOfferings.map((off) => (
                  <div key={off.id} style={{ padding: '8px 4px', borderBottom: '1px solid rgba(207,212,214,0.12)' }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#edf0f1' }}>
                      {off.name} · {off.price} Ouro
                    </strong>
                    <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.88rem', color: 'var(--text-secondary-legible)' }}>
                      {off.description}
                    </div>
                  </div>
                ))}
                {allEchoes.map((echo) => (
                  <div key={echo.id} style={{ padding: '8px 4px', borderBottom: '1px solid rgba(207,212,214,0.12)' }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#edf0f1' }}>
                      ◇ {echo.name}
                    </strong>
                    <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.88rem', color: 'var(--text-secondary-legible)' }}>
                      {echo.description}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(archiveFilter === 'ALL' || archiveFilter === 'PACTS_MUTATIONS') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 className={styles.galleryGroupHeader}>
                <span>Pactos de Desafio &amp; Mutações Duais</span>
                <span className={styles.galleryGroupSub}>
                  {allPacts.length + allMutations.length}
                </span>
              </h3>
              <div className={styles.galleryGrid}>
                {allPacts.map((pact) => (
                  <div key={pact.id} style={{ padding: '8px 8px', borderBottom: '1px solid rgba(163,73,66,0.32)', borderLeft: '2px solid rgba(163,73,66,0.5)' }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#e8c4c0' }}>
                      {pact.name} (+15% Moedas)
                    </strong>
                    <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.88rem', color: 'var(--text-secondary-legible)' }}>
                      {pact.description}
                    </div>
                  </div>
                ))}
                {allMutations.map((mut) => (
                  <div key={mut.id} style={{ padding: '8px 8px', borderBottom: '1px solid rgba(163,73,66,0.32)', borderLeft: '2px solid rgba(163,73,66,0.5)' }}>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: '#e8c4c0' }}>
                      ◈ {mut.name}
                    </strong>
                    <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.86rem', color: '#cfd4d6' }}>
                      Bônus: {mut.bonusSummary}
                    </div>
                    <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.86rem', color: '#cf8079' }}>
                      Penalidade: {mut.penaltySummary}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 5: ATRIBUTOS & STATUS (Standalone compatibility + shared matrix) */}
      {activeTab === 'SYSTEMS' && (
        <DynamicSystemsMatrix catalogs={catalogs} onNavigateLink={onNavigateLink} />
      )}

      {/* TAB 6: CRÔNICA DE JORNADAS & BACKUP */}
      {activeTab === 'CHRONICLE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="codex-chronicle-panel">
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', borderBottom: '1px solid rgba(207,212,214,0.14)', paddingBottom: 10, fontFamily: 'var(--font-ui-clean)', fontVariantNumeric: 'tabular-nums', fontSize: '0.82rem', color: '#edf0f1' }}>
            <span>Vitórias: <strong>{runHistory.victories}</strong></span>
            <span>Derrotas: <strong>{runHistory.defeats}</strong></span>
            <span>Mitos Vencidos: <strong>{runHistory.wonMythIds.length}/{allMyths.length}</strong></span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px 18px' }}>
            {allMyths.map((myth) => {
              const won = runHistory.wonMythIds.includes(myth.id);
              const bossSlain = runHistory.clearedMythIds.includes(myth.id);
              const visited = visitedMythsSet.has(myth.id);
              return (
                <div key={myth.id} style={{ padding: '7px 0', borderBottom: '1px solid rgba(207,212,214,0.12)' }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.84rem', color: won ? '#edf0f1' : '#8f9699' }}>
                    {visited ? myth.name : 'Reino na Névoa'}
                  </strong>
                  <div style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.72rem', color: won ? '#9e7d4a' : 'var(--text-muted-legible)' }}>
                    {won ? '◆ Vitória Completa' : bossSlain ? '◆ Chefe Abatido' : visited ? '◇ Explorado' : 'Não Visitado'}
                  </div>
                </div>
              );
            })}
          </div>

          {runHistory.recentRuns.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.82rem', color: '#cfd4d6', marginBottom: 4 }}>
                Jornadas Recentes
              </span>
              {runHistory.recentRuns.slice(0, 8).map((entry, idx) => (
                <div
                  key={`${entry.seed}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-ui-clean)',
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: '0.76rem',
                    padding: '6px 4px',
                    borderBottom: '1px solid rgba(207,212,214,0.09)',
                    color: entry.victory ? '#edf0f1' : 'var(--text-secondary-legible)',
                  }}
                >
                  <span>
                    {entry.victory ? '◆ Vitória' : '◇ Derrota'} · Seed {entry.seed}
                    {entry.challengePactIds.length > 0 ? ` · ${entry.challengePactIds.length} Pacto(s)` : ''}
                  </span>
                  <span>
                    Mitos {entry.mythsCleared}/3 · {entry.battlesWon} batalhas
                  </span>
                </div>
              ))}
            </div>
          )}

          {(onExportSave || onImportSave) && (
            <div
              style={{
                borderTop: '1px solid rgba(207, 212, 214, 0.14)',
                paddingTop: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-editorial)', fontSize: '0.92rem', color: 'var(--text-secondary-legible)' }}>
                  Portabilidade de Progresso (Moedas, Conquistas e Crônica)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {onExportSave && (
                    <button
                      type="button"
                      className="btn-secondary"
                      data-testid="export-save-btn"
                      onClick={handleExportArchive}
                      style={{ fontSize: '0.74rem', padding: '5px 10px', borderRadius: 2 }}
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
                        style={{ fontSize: '0.74rem', padding: '5px 10px', borderRadius: 2 }}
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
                <span style={{ fontFamily: 'var(--font-ui-clean)', fontSize: '0.74rem', color: '#9e7d4a' }} role="status">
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
      contentStyle={{ margin: 'auto 0', maxWidth: 880 }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '20px 22px',
          borderRadius: 2,
        }}
      >
        <CodexPanel {...props} embedded={false} />
      </div>
    </ModalDialog>
  );
});

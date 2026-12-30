import { memo, useEffect, useState } from 'react';
import {
  isEffectivelyMuted,
  playUiSfx,
  setSoundMuted,
  subscribeAudioSettings,
} from '../audio/soundEngine';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import {
  AncestralKeyIcon,
  BookCodexIcon,
  DeckCardsIcon,
  DivineStarIcon,
  FloorStepsIcon,
  GoldIcon,
  HeartIcon,
  MapScrollIcon,
  SettingsGearIcon,
} from './GameIcons';
import styles from './HudBar.module.css';

/**
 * 1-row Slay-the-Spire Top Bar + floating Relic & Seed sub-strip beneath.
 * Keeps borderless metrics, clean icon-only top-right buttons, and crisp 44px height.
 */
export const HudBar = memo(function HudBar() {
  const { state, catalogs, pausedToStart, openOverlay, openDictionary } = useGame();
  const { isTouchDevice, canRequestFullscreen, isStandalone, isFullscreen, tryToggleFullscreen } =
    useMobileEnvironment();
  const [muted, setMuted] = useState<boolean>(() => isEffectivelyMuted());
  const [inspectedRelicId, setInspectedRelicId] = useState<string | null>(null);
  const [inspectedMutationId, setInspectedMutationId] = useState<string | null>(null);
  const [showStatsGuide, setShowStatsGuide] = useState(false);

  useEffect(() => {
    return subscribeAudioSettings(() => {
      setMuted(isEffectivelyMuted());
    });
  }, []);

  const handleToggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) {
      playUiSfx('CLICK');
    }
  };

  if (
    pausedToStart ||
    state.phase === 'START' ||
    state.phase === 'VICTORY' ||
    state.phase === 'DEFEAT'
  ) {
    return null;
  }

  const currentMyth = catalogs.myths[state.mythOrder[state.currentMythIndex]];
  const { stats, relics, divineElementIds } = state.character;
  const maxDivineSlots = Math.max(0, state.mythOrder.length - 1);
  const currentHex =
    state.currentMapNodes.find((n) => n.id === state.currentNodeId)?.hexNumber ??
    state.currentMapNodes.find((n) => n.unlocked)?.hexNumber ??
    1;

  return (
    <div className={styles.hudWrapper}>
      <header className={styles.topBar}>
        <div className={styles.leftGroup}>
          <span>
            <span className={styles.charName}>A Sombra</span>{' '}
            <span className={styles.mythTag}>
              {currentMyth ? currentMyth.name : ''}
            </span>
          </span>

          <span
            className={`${styles.metricItem} ${styles.hpText}`}
            data-testid="hud-hp"
            title="Vida Atual / Máxima (Constituição × 10)"
          >
            <HeartIcon size={19} />
            {state.character.hp}/{state.character.maxHp}
          </span>

          <span
            className={`${styles.metricItem} ${styles.goldText}`}
            data-testid="hud-gold"
            title="Ouro acumulado"
          >
            <GoldIcon size={20} />
            {state.character.gold}
          </span>

          <span
            className={`${styles.metricItem} ${styles.divineText}`}
            data-testid="hud-divines"
            title="Dádivas Divinas incorporadas"
          >
            <DivineStarIcon size={19} />
            Dádivas {divineElementIds.length}/{maxDivineSlots}
          </span>

          {(() => {
            const keyCharges = state.character.keyCharges ?? 1;
            const keyColor = keyCharges > 0 ? '#9e7d4a' : '#6c7377';
            return (
              <span
                className={styles.metricItem}
                data-testid="hud-key-charges"
                style={{ color: keyColor }}
                title={
                  keyCharges > 0
                    ? 'Chave Ancestral carregada (1/1): acionável em combate sem gastar Energia.'
                    : 'Chave Ancestral descarregada neste Mito (recarrega ao derrotar o Chefe).'
                }
              >
                <AncestralKeyIcon size={18} color={keyColor} />
                {keyCharges}/1
              </span>
            );
          })()}

          {state.preparedOfferingId &&
            (() => {
              const offering = catalogs.preparedOfferings?.[state.preparedOfferingId];
              if (!offering) return null;
              return (
                <span
                  className="badge"
                  data-testid="hud-prepared-offering"
                  style={{
                    fontSize: '0.7rem',
                    padding: '2px 7px',
                    color: '#d6be96',
                    borderColor: 'rgba(158, 125, 74, 0.55)',
                    background: 'rgba(20, 16, 10, 0.85)',
                  }}
                  title={`Oferenda ativa para o próximo combate: ${offering.description}`}
                >
                  Oferenda: {offering.name}
                </span>
              );
            })()}

          {state.character.mutationIds.length > 0 && catalogs.mutations && (
            <div
              data-testid="hud-mutations-list"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              {state.character.mutationIds.map((mutId) => {
                const mut = catalogs.mutations?.[mutId];
                if (!mut) return null;
                const open = inspectedMutationId === mut.id;
                return (
                  <button
                    key={mut.id}
                    type="button"
                    aria-pressed={open}
                    data-testid={`hud-mutation-${mut.id}`}
                    title={`${mut.name} — Bônus: ${mut.bonusSummary} | Penalidade: ${mut.penaltySummary}`}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setInspectedMutationId((prev) => (prev === mut.id ? null : mut.id));
                    }}
                    onBlur={() => setInspectedMutationId(null)}
                    style={{
                      fontSize: '0.68rem',
                      padding: '2px 7px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      color: '#ebb5af',
                      border: open
                        ? '1px solid #d46b5e'
                        : '1px solid rgba(184, 79, 67, 0.52)',
                      background: 'rgba(34, 14, 14, 0.88)',
                    }}
                  >
                    ◈ {mut.name}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className={styles.statsInlineBtn}
            aria-expanded={showStatsGuide}
            aria-label={`Atributos: Força ${stats.strength}, Agilidade ${stats.agility}, Intelecto ${stats.intellect}, Constituição ${stats.constitution}. Clique para detalhes.`}
            title="Força / Agilidade / Intelecto / Constituição — clique para guia rápido"
            onClick={() => {
              playUiSfx('CLICK');
              setShowStatsGuide((prev) => !prev);
            }}
            onBlur={() => setShowStatsGuide(false)}
            data-testid="hud-stats-btn"
          >
            F{stats.strength} · A{stats.agility} · I{stats.intellect} · C{stats.constitution}
          </button>
        </div>

        <div className={styles.centerGroup}>
          <span
            className={styles.floorIndicator}
            title={`Mito ${state.currentMythIndex + 1} de ${state.mythOrder.length} • Hex ${currentHex} de 10`}
          >
            <FloorStepsIcon size={20} />
            {state.currentMythIndex + 1}-{currentHex}
          </span>
        </div>

        <div className={styles.rightGroup}>
          <button
            type="button"
            className={styles.topIconBtn}
            disabled={state.phase === 'MAP'}
            onClick={() => {
              playUiSfx('CLICK');
              openOverlay('MAP_PEEK');
            }}
            data-testid="open-map-peek-btn"
            title={state.phase === 'MAP' ? 'Mapa atual' : 'Ver Mapa do Mito'}
            aria-label="Ver Mapa"
          >
            <MapScrollIcon size={25} />
          </button>

          <button
            type="button"
            className={styles.topIconBtn}
            onClick={() => {
              playUiSfx('CLICK');
              openOverlay('DECK');
            }}
            data-testid="open-deck-btn"
            title={`Baralho (${state.character.deck.length} cartas)`}
            aria-label={`Baralho (${state.character.deck.length})`}
          >
            <DeckCardsIcon size={25} />
            <span className={styles.topDeckBadge}>{state.character.deck.length}</span>
          </button>

          <button
            type="button"
            className={styles.topIconBtn}
            onClick={() => {
              playUiSfx('CLICK');
              openDictionary('HOW_TO_PLAY');
            }}
            data-testid="hud-dictionary-btn"
            title="Dicionário do Abismo (Guias, Bestiário e Glossário)"
            aria-label="Abrir Dicionário do Abismo"
          >
            <BookCodexIcon size={22} color="#cfd4d6" />
          </button>

          <button
            type="button"
            className={styles.topIconBtn}
            onClick={handleToggleSound}
            data-testid="toggle-sound-btn"
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#cfd4d6" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill={muted ? 'none' : 'rgba(207, 212, 214, 0.2)'} />
              {muted ? (
                <>
                  <line x1="22" y1="9" x2="16" y2="15" />
                  <line x1="16" y1="9" x2="22" y2="15" />
                </>
              ) : (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              )}
            </svg>
          </button>

          {isTouchDevice && canRequestFullscreen && !isStandalone && (
            <button
              type="button"
              className={styles.topIconBtn}
              onClick={() => {
                playUiSfx('CLICK');
                void tryToggleFullscreen();
              }}
              data-testid="toggle-fullscreen-btn"
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia em paisagem'}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia em paisagem'}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#cfd4d6" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {isFullscreen ? (
                  <>
                    <polyline points="4 14 10 14 10 20" />
                    <polyline points="20 10 14 10 14 4" />
                    <line x1="14" y1="10" x2="21" y2="3" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </>
                ) : (
                  <>
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </>
                )}
              </svg>
            </button>
          )}

          <button
            type="button"
            className={styles.topIconBtn}
            onClick={() => {
              playUiSfx('CLICK');
              openOverlay('PAUSE');
            }}
            data-testid="open-pause-btn"
            title="Menu da Jornada"
            aria-label="Menu da Jornada"
          >
            <SettingsGearIcon size={24} />
          </button>
        </div>
      </header>

      <div className={styles.subStrip}>
        {relics.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
            <div className={styles.relicRow} data-testid="hud-relics-tray">
              {relics.map((relic) => {
                const isOpen = inspectedRelicId === relic.id;
                return (
                  <button
                    key={relic.id}
                    type="button"
                    aria-pressed={isOpen}
                    aria-label={`${relic.name}: ${relic.description}`}
                    className={`${styles.relicItem} ${isOpen ? styles.relicItemActive : ''}`}
                    title={`${relic.name}: ${relic.description} — "${relic.loreText}"`}
                    onClick={() => {
                      playUiSfx('CLICK');
                      setInspectedRelicId((prev) => (prev === relic.id ? null : relic.id));
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
                        setInspectedRelicId(null);
                      }
                    }}
                  >
                    <img src={relic.iconPath} alt="" aria-hidden="true" decoding="async" />
                    {relic.remainingUses !== undefined && (
                      <span className={styles.relicCounter}>{relic.remainingUses}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {(() => {
              const activeRelic = relics.find((r) => r.id === inspectedRelicId);
              if (!activeRelic) return null;
              return (
                <div className={styles.relicTooltipCard} role="status" data-testid="hud-relic-popover">
                  <strong>{activeRelic.name}</strong>: {activeRelic.description}
                </div>
              );
            })()}
          </div>
        )}

        <div className={styles.seedMeta}>
          <div>[v0.1]</div>
          <div>SEED-{state.seed}</div>
        </div>
      </div>

      {showStatsGuide && (
        <div
          className={styles.statsGuideCard}
          role="status"
          data-testid="hud-stats-guide"
          style={{ marginTop: 4 }}
        >
          <strong>Força</strong>: dano físico · <strong>Agilidade</strong>: iniciativa/ágeis ·{' '}
          <strong>Intelecto</strong>: magia/status · <strong>Constituição</strong>: HP Máx (C×10)
          /Defesa
          {state.metaStatBonuses &&
            (state.metaStatBonuses.strength ||
              state.metaStatBonuses.agility ||
              state.metaStatBonuses.intellect ||
              state.metaStatBonuses.constitution) && (
              <span style={{ color: '#9e7d4a', marginLeft: 8 }}>
                · Bônus Permanentes (Altar): F+{state.metaStatBonuses.strength ?? 0} · A+
                {state.metaStatBonuses.agility ?? 0} · I+{state.metaStatBonuses.intellect ?? 0} · C+
                {state.metaStatBonuses.constitution ?? 0}
              </span>
            )}
        </div>
      )}

      {inspectedMutationId && catalogs.mutations?.[inspectedMutationId] && (
        <div
          className={styles.statsGuideCard}
          role="status"
          data-testid="hud-mutation-popover"
          style={{ marginTop: 4, borderColor: 'rgba(184, 79, 67, 0.55)' }}
        >
          <strong>{catalogs.mutations[inspectedMutationId].name}</strong>:{' '}
          <span style={{ color: '#cfd4d6' }}>
            Bônus — {catalogs.mutations[inspectedMutationId].bonusSummary}
          </span>{' '}
          ·{' '}
          <span style={{ color: '#e0897d' }}>
            Penalidade — {catalogs.mutations[inspectedMutationId].penaltySummary}
          </span>
        </div>
      )}
    </div>
  );
});

import { useEffect, useState } from 'react';
import {
  isEffectivelyMuted,
  playUiSfx,
  setSoundMuted,
  subscribeAudioSettings,
} from '../audio/soundEngine';
import { useGame } from '../context/GameContext';
import {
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
export function HudBar() {
  const { state, catalogs, pausedToStart, openOverlay } = useGame();
  const [muted, setMuted] = useState<boolean>(() => isEffectivelyMuted());
  const [inspectedRelicId, setInspectedRelicId] = useState<string | null>(null);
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

          <button
            type="button"
            className={styles.statsInlineBtn}
            aria-expanded={showStatsGuide}
            aria-label={`Atributos: Força ${stats.strength}, Agilidade ${stats.agility}, Intelecto ${stats.intellect}, Constituição ${stats.constitution}. Clique para detalhes.`}
            title="Força / Agilidade / Intelecto / Constituição — clique para guia rápido"
            onClick={() => setShowStatsGuide((prev) => !prev)}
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
            title={`Grimório (${state.character.deck.length} cartas)`}
            aria-label={`Baralho (${state.character.deck.length})`}
          >
            <DeckCardsIcon size={25} />
            <span className={styles.topDeckBadge}>{state.character.deck.length}</span>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, pointerEvents: 'auto' }}>
            <div className={styles.relicRow} data-testid="hud-relics-tray">
              {relics.map((relic) => {
                const isInspected = inspectedRelicId === relic.id;
                return (
                  <button
                    key={relic.id}
                    type="button"
                    className={`${styles.relicItem} ${isInspected ? styles.relicItemActive : ''}`}
                    aria-pressed={isInspected}
                    aria-label={`${relic.name}: ${relic.description}${
                      relic.remainingUses !== undefined
                        ? ` (${relic.remainingUses} restantes)`
                        : ''
                    }`}
                    title={`${relic.name}: ${relic.description} — "${relic.loreText}"`}
                    onClick={() =>
                      setInspectedRelicId((prev) => (prev === relic.id ? null : relic.id))
                    }
                    onBlur={(e) => {
                      if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) {
                        setInspectedRelicId(null);
                      }
                    }}
                  >
                    <img src={relic.iconPath} alt="" aria-hidden="true" />
                    {relic.remainingUses !== undefined && (
                      <span className={styles.relicCounter}>{relic.remainingUses}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {inspectedRelicId &&
              (() => {
                const activeRelic = relics.find((r) => r.id === inspectedRelicId);
                if (!activeRelic) return null;
                return (
                  <div className={styles.relicTooltipCard} role="status">
                    <strong>{activeRelic.name}</strong>: {activeRelic.description}
                  </div>
                );
              })()}
          </div>
        )}

        {showStatsGuide && (
          <div className={styles.statsGuideCard} role="status" data-testid="hud-stats-guide">
            <strong>Força</strong>: dano físico · <strong>Agilidade</strong>: iniciativa/ágeis ·{' '}
            <strong>Intelecto</strong>: magia/status · <strong>Constituição</strong>: HP Máx (C×10)
            /Defesa
          </div>
        )}

        <div className={styles.seedMeta}>
          <div>[v0.1]</div>
          <div>SEED-{state.seed}</div>
        </div>
      </div>
    </div>
  );
}

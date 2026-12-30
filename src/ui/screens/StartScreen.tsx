import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { rollOpeningEchoChoices } from '../../core/run/openingEchoes';
import type {
  ChallengePactId,
  DictionarySectionId,
  OpeningEchoDefinition,
  RunPhase,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { CornerBannerBtn, HexActionBtn } from '../components/DiegeticUi';
import { ModalDialog } from '../components/ModalDialog';
import { ShadowLayeredSprite } from '../components/ShadowLayeredSprite';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { usePwaLifecycle } from '../hooks/usePwaLifecycle';
import { clearRevealedMyths } from '../state/revealedMyths';
import styles from './StartScreen.module.css';

const AbyssalDictionaryModal = lazy(() =>
  import('../components/AbyssalDictionaryModal').then((m) => ({
    default: m.AbyssalDictionaryModal,
  }))
);

export type ContinueStrategy = 'RESUME_MEMORY' | 'LOAD_SAVED' | 'NONE';

/**
 * Resolves continuation target prioritizing an active paused in-memory run (e.g., mid-combat)
 * over the disk checkpoint so active combat state is never discarded (#50).
 */
export function resolveContinueStrategy(
  pausedToStart: boolean,
  currentPhase: RunPhase,
  hasSavedRun: boolean
): ContinueStrategy {
  const hasInMemoryRun =
    pausedToStart &&
    currentPhase !== 'START' &&
    currentPhase !== 'VICTORY' &&
    currentPhase !== 'DEFEAT';
  if (hasInMemoryRun) {
    return 'RESUME_MEMORY';
  }
  return hasSavedRun ? 'LOAD_SAVED' : 'NONE';
}

/**
 * Full-bleed Slay-the-Spire Main Menu (`>= 90%` parity):
 * - Atmospheric dark-fantasy backdrop across 100vh with zero outer login-card box.
 * - Floating serif title high center; A Sombra silhouette prominent to the right.
 * - Clean vertical text menu list anchored bottom-left with gradient hover highlight bar.
 */
/** Title-screen key art (Main Menu only — never used as a myth backdrop). */
const TITLE_SCREEN_IMAGE = './assets/ui/title_screen.jpg';
/** Prologue comic strip displayed when starting a New Journey before opening the myth portal. */
const HISTORY_INTRO_IMAGE = './assets/ui/history-1.jpg';

export function StartScreen() {
  const {
    state,
    catalogs,
    dispatch,
    savedRun,
    runHistory,
    meta,
    activeMetaBonuses,
    purchaseMetaUpgrade,
    refundMetaUpgrades,
    toggleMetaAttribute,
    exportSaveArchive,
    importSaveArchive,
    pausedToStart,
    resumeFromMenu,
  } = useGame();
  const { isCompactHeight } = useMobileEnvironment();
  const { installable, promptInstall } = usePwaLifecycle();
  const [seedInput, setSeedInput] = useState('');
  const [fallbackSeed] = useState(() => Date.now());
  const [dictionarySection, setDictionarySection] =
    useState<DictionarySectionId | null>(null);
  const allAchievements = useMemo(
    () => Object.values(catalogs.achievements ?? {}),
    [catalogs.achievements]
  );
  const unlockedAchievementsCount = useMemo(
    () =>
      allAchievements.filter((a) => Boolean(meta.achievements[a.id]?.unlocked))
        .length,
    [allAchievements, meta.achievements]
  );
  const hasActiveMetaBonus =
    activeMetaBonuses.strength > 0 ||
    activeMetaBonuses.agility > 0 ||
    activeMetaBonuses.intellect > 0 ||
    activeMetaBonuses.constitution > 0;
  const [openingBonus, setOpeningBonus] = useState<'NONE' | 'GOLD' | 'AGILITY'>('NONE');
  const [selectedEchoId, setSelectedEchoId] = useState<string | undefined>(undefined);
  const [selectedPacts, setSelectedPacts] = useState<ChallengePactId[]>([]);
  const [selectedMutations, setSelectedMutations] = useState<string[]>([]);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [showRunSetup, setShowRunSetup] = useState(false);
  const [showSeedSettings, setShowSeedSettings] = useState(false);
  const [showHistoryIntro, setShowHistoryIntro] = useState(false);
  const historyOpenedAtRef = useRef(0);

  const continueStrategy = resolveContinueStrategy(
    pausedToStart,
    state.phase,
    Boolean(savedRun)
  );
  const canContinue = continueStrategy !== 'NONE';
  const continueMythIndex =
    continueStrategy === 'RESUME_MEMORY'
      ? state.currentMythIndex
      : (savedRun?.currentMythIndex ?? 0);

  const trimmedSeed = seedInput.trim();
  const parsedSeed = /^\d+$/.test(trimmedSeed)
    ? Number.parseInt(trimmedSeed, 10)
    : NaN;
  const hasCustomSeed = Number.isSafeInteger(parsedSeed) && parsedSeed > 0;
  const effectiveSeed = hasCustomSeed ? parsedSeed : fallbackSeed;
  const echoChoices = useMemo(
    () => rollOpeningEchoChoices(effectiveSeed, catalogs, 2),
    [effectiveSeed, catalogs]
  );
  const activeEcho: OpeningEchoDefinition | undefined = selectedEchoId
    ? echoChoices.find((echo) => echo.id === selectedEchoId)
    : undefined;

  useEffect(() => {
    if (
      selectedEchoId &&
      !echoChoices.some((echo) => echo.id === selectedEchoId)
    ) {
      setSelectedEchoId(undefined);
      setOpeningBonus('NONE');
    }
  }, [echoChoices, selectedEchoId]);

  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const warmAssets = [
      HISTORY_INTRO_IMAGE,
      './assets/ui/limbo/map_parchment.png',
      './assets/ui/limbo/card_frame_base.png',
      './assets/characters/shadow.png',
    ];
    const imgs = warmAssets.map((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      return img;
    });
    return () => {
      imgs.length = 0;
    };
  }, []);

  const handleSelectOpeningBonus = (bonus: 'NONE' | 'GOLD' | 'AGILITY') => {
    setSelectedEchoId(undefined);
    setOpeningBonus(bonus);
  };

  const handleToggleEcho = (echoId: string) => {
    setSelectedEchoId((curr) => (curr === echoId ? undefined : echoId));
    setOpeningBonus('NONE');
  };

  const togglePact = (id: ChallengePactId) => {
    setSelectedPacts((curr) =>
      curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]
    );
  };

  const toggleMutation = (id: string) => {
    setSelectedMutations((curr) => {
      if (curr.includes(id)) {
        return curr.filter((x) => x !== id);
      }
      if (curr.length >= 2) {
        return curr;
      }
      return [...curr, id];
    });
  };

  const handleStartNew = () => {
    if (canContinue && !confirmOverwrite) {
      playUiSfx('CLICK');
      setConfirmOverwrite(true);
      return;
    }
    setConfirmOverwrite(false);
    setShowSeedSettings(false);
    playUiSfx('CLICK');
    setShowRunSetup(true);
  };

  const handleConfirmRunSetup = () => {
    playUiSfx('CLICK');
    setShowSeedSettings(false);
    setShowRunSetup(false);
    historyOpenedAtRef.current = Date.now();
    setShowHistoryIntro(true);
  };

  const handleContinueFromHistory = () => {
    if (Date.now() - historyOpenedAtRef.current < 80) {
      return;
    }
    playUiSfx('CLICK');
    setShowHistoryIntro(false);
    clearRevealedMyths();
    dispatch({
      type: 'START_RUN',
      raceId: 'shadow',
      seed: effectiveSeed,
      customSeed: hasCustomSeed,
      openingBonus: activeEcho ? 'NONE' : openingBonus,
      openingEchoId: activeEcho?.id,
      challengePactIds: runHistory.victories > 0 ? selectedPacts : [],
      mutationIds: runHistory.victories > 0 ? selectedMutations : [],
      enableMutationEvents: Boolean(
        runHistory.victories > 0 && runHistory.hasClearedMythWithMutation
      ),
    });
  };

  const handleContinue = () => {
    playUiSfx('CLICK');
    if (continueStrategy === 'RESUME_MEMORY') {
      resumeFromMenu();
      return;
    }
    if (savedRun) {
      dispatch({ type: 'LOAD_SAVED_RUN', savedState: savedRun });
    }
  };

  const menuItemStyle: React.CSSProperties = {
    textAlign: 'left',
    background: 'transparent',
    border: 'none',
    boxShadow: 'none',
    padding: isCompactHeight ? '4px 18px 4px 6px' : '7px 26px 7px 6px',
    fontSize: isCompactHeight ? '1.02rem' : '1.35rem',
    fontFamily: 'var(--font-body)',
    fontWeight: 600,
    color: 'var(--text-bright)',
    textShadow: '0 2px 6px #000',
    minWidth: isCompactHeight ? 210 : 250,
  };

  return (
    <main
      style={{
        minHeight: '100dvh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isCompactHeight ? '10px 22px 12px' : '28px 44px 30px',
        overflow: 'hidden',
        backgroundColor: '#000000',
      }}
    >
      {/* Centered full-height title artwork with horizontal edge fade directly over the image */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 0,
          backgroundColor: '#000000',
        }}
      >
        <div style={{ position: 'relative', height: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <img
            src={TITLE_SCREEN_IMAGE}
            alt=""
            decoding="async"
            style={{
              height: '100dvh',
              width: 'auto',
              maxWidth: '100vw',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(90deg, #000000 0%, rgba(0, 0, 0, 0.78) 8%, rgba(0, 0, 0, 0) 22%, rgba(0, 0, 0, 0) 78%, rgba(0, 0, 0, 0.78) 92%, #000000 100%), linear-gradient(180deg, rgba(0, 0, 0, 0) 72%, rgba(0, 0, 0, 0.55) 100%)',
            }}
          />
        </div>
      </div>
      {/* Spacer preserving clean open diorama center for title artwork */}
      <div style={{ flex: 1 }} />

      {/* Bottom-Left Vertical Menu List (Slay the Spire layout) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', zIndex: 3 }}>
        <nav
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}
          aria-label="Menu Principal"
        >
          {canContinue && (
            <button
              type="button"
              onClick={handleContinue}
              data-testid="continue-run-btn"
              style={{
                ...menuItemStyle,
                background: 'linear-gradient(90deg, rgba(207, 212, 214, 0.18) 0%, transparent 95%)',
                color: '#edf0f1',
              }}
            >
              Continuar Jornada (Mito {continueMythIndex + 1})
            </button>
          )}

          {confirmOverwrite ? (
            <div
              role="alertdialog"
              aria-label="Confirmar nova jornada"
              data-testid="confirm-overwrite-panel"
              className={styles.confirmOverwritePanel}
            >
              <span className={styles.confirmOverwriteText}>
                Iniciar uma nova jornada apaga o progresso salvo. Continuar?
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={handleStartNew}
                  data-testid="confirm-new-run-btn"
                >
                  Apagar e começar
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    playUiSfx('CLICK');
                    setConfirmOverwrite(false);
                  }}
                  data-testid="cancel-new-run-btn"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartNew}
              data-testid="new-run-btn"
              style={{
                ...menuItemStyle,
                background: !canContinue
                  ? 'linear-gradient(90deg, rgba(207, 212, 214, 0.18) 0%, transparent 95%)'
                  : 'transparent',
                color: !canContinue ? '#edf0f1' : '#b2b8ba',
              }}
            >
              Nova Jornada
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playUiSfx('CLICK');
              setDictionarySection('HOW_TO_PLAY');
            }}
            data-testid="open-dictionary-btn"
            style={{
              ...menuItemStyle,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 2,
              color: '#e6d1a4',
            }}
          >
            <span>Dicionário do Abismo</span>
            <span
              style={{
                fontSize: isCompactHeight ? '0.68rem' : '0.76rem',
                fontWeight: 500,
                color: '#aeb4b6',
                letterSpacing: '0.02em',
              }}
            >
              Guia · Altar ({meta.abyssalCoins}◆) · Conquistas ({unlockedAchievementsCount}/{allAchievements.length}) · Códice ({runHistory.encounteredEnemyIds.length}/{Object.keys(catalogs.enemies).length})
            </span>
          </button>

          {installable && (
            <button
              type="button"
              onClick={() => {
                playUiSfx('CLICK');
                void promptInstall();
              }}
              data-testid="pwa-install-btn"
              style={{
                ...menuItemStyle,
                fontSize: isCompactHeight ? '0.88rem' : '1.02rem',
                color: '#d6be96',
              }}
            >
              Instalar App no Celular
            </button>
          )}

          <span style={{ marginTop: 12, fontSize: '0.78rem', color: 'rgba(207, 212, 214, 0.6)' }}>
            v0.1
          </span>
        </nav>
      </div>

      {showRunSetup && (
        <ModalDialog
          onClose={() => {
            playUiSfx('CLICK');
            setShowSeedSettings(false);
            setShowRunSetup(false);
          }}
          closeOnBackdropClick={false}
          topOffset={0}
          zIndex="var(--z-pause-modal, 65)"
          background="#050608"
          padding="0"
          ariaLabelledBy="run-setup-title"
          testId="run-setup-modal"
          contentStyle={{
            width: '100%',
            height: '100%',
            maxWidth: 'none',
            margin: 0,
            gap: 0,
          }}
        >
          <div
            className={styles.limiarBackdrop}
            data-testid="run-setup-stage"
            onClick={() => {
              if (showSeedSettings) {
                setShowSeedSettings(false);
              }
            }}
          >
            <div
              className={styles.limiarDissolvedBg}
              style={{ backgroundImage: `url(${TITLE_SCREEN_IMAGE})` }}
              aria-hidden="true"
            />
            <div className={styles.limiarVignette} aria-hidden="true" />

            {/* Top Minimal Bar: Back Ribbon + Discreet Seed & Alt-Bonus Seal */}
            <header className={styles.limiarTopBar}>
              <CornerBannerBtn
                label="Voltar"
                direction="left"
                testId="cancel-run-setup-btn"
                onClick={() => {
                  playUiSfx('CLICK');
                  setShowSeedSettings(false);
                  setShowRunSetup(false);
                }}
              />

              <div
                className={styles.settingsAnchor}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  aria-expanded={showSeedSettings}
                  data-testid="run-setup-settings-btn"
                  className={`${styles.settingsSealBtn} ${
                    hasCustomSeed || (!activeEcho && openingBonus !== 'NONE')
                      ? styles.settingsSealBtnModified
                      : ''
                  }`}
                  onClick={() => {
                    playUiSfx('CLICK');
                    setShowSeedSettings((prev) => !prev);
                  }}
                >
                  <span>◇ Ajustes &amp; Seed:</span>
                  <strong style={{ color: '#edf0f1', fontWeight: 600 }}>
                    {hasCustomSeed ? `#${parsedSeed}` : 'Aleatória'}
                    {!activeEcho && openingBonus === 'GOLD'
                      ? ' · +75 Ouro'
                      : !activeEcho && openingBonus === 'AGILITY'
                      ? ' · +1 Agilidade'
                      : ''}
                  </strong>
                </button>

                {showSeedSettings && (
                  <div
                    role="region"
                    aria-label="Ajustes secundários e Seed da jornada"
                    data-testid="run-setup-settings-popover"
                    className={styles.settingsPopover}
                  >
                    <div className={styles.popoverHeader}>
                      <h3 className={styles.popoverTitle}>Ajustes &amp; Seed</h3>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                        onClick={() => {
                          playUiSfx('CLICK');
                          setShowSeedSettings(false);
                        }}
                      >
                        Fechar
                      </button>
                    </div>

                    <div>
                      <label htmlFor="run-setup-seed-input" className={styles.popoverFieldLabel}>
                        Seed da Travessia
                      </label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          id="run-setup-seed-input"
                          type="number"
                          placeholder="Aleatória"
                          value={seedInput}
                          onChange={(e) => setSeedInput(e.target.value)}
                          data-testid="run-setup-seed-input"
                          title="Seed da travessia (deixe vazio para Aleatória)"
                          className={styles.seedInput}
                        />
                        {seedInput && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.74rem', flexShrink: 0 }}
                            onClick={() => {
                              playUiSfx('CLICK');
                              setSeedInput('');
                            }}
                          >
                            Limpar
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className={styles.popoverFieldLabel}>
                        Modificador Inicial Alternativo
                      </span>
                      <div className={styles.bonusOptionRow}>
                        {(
                          [
                            ['NONE', 'Padrão'],
                            ['GOLD', '+75 Ouro'],
                            ['AGILITY', '+1 Agilidade'],
                          ] as const
                        ).map(([key, label]) => {
                          const active = !activeEcho && openingBonus === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                playUiSfx('CLICK');
                                handleSelectOpeningBonus(key);
                              }}
                              data-testid={`opening-bonus-${key}`}
                              className={`${styles.bonusChipBtn} ${
                                active ? styles.bonusChipBtnActive : ''
                              }`}
                            >
                              {active ? `✓ ${label}` : label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </header>

            {/* Split Atmospheric Threshold Stage */}
            <div className={styles.splitStage}>
              {/* Left Stage: A Sombra before vertical portal beam + subtle Altar glyphs */}
              <section className={styles.leftPortalStage} aria-label="Presença no Limiar">
                <div className={styles.portalBeam} aria-hidden="true" />
                <div className={styles.shadowPresenceWrap}>
                  <ShadowLayeredSprite
                    baseSpritePath={
                      catalogs.races.shadow?.baseSpritePath ?? './assets/characters/shadow.png'
                    }
                    wispFramePaths={catalogs.races.shadow?.shadowWispFrames}
                    equippedDivineIds={[]}
                    divineCatalog={catalogs.divineElements}
                    size={isCompactHeight ? 114 : 196}
                    className="shadow-idle"
                  />
                  <div className={styles.keyAmberHalo} aria-hidden="true" />
                </div>
                <div className={styles.portalFloorRift} aria-hidden="true" />

                <div
                  className={styles.altarGlyphStrip}
                  data-testid="limiar-altar-glyphs"
                  title="Atributos iniciais com bônus ativos do Altar das Cinzas"
                >
                  {hasActiveMetaBonus ? (
                    <>
                      <span>Altar</span>
                      <span className={activeMetaBonuses.strength > 0 ? styles.altarGlyphActive : undefined}>
                        ◆ F+{activeMetaBonuses.strength}
                      </span>
                      <span className={activeMetaBonuses.agility > 0 ? styles.altarGlyphActive : undefined}>
                        ◆ A+{activeMetaBonuses.agility}
                      </span>
                      <span className={activeMetaBonuses.intellect > 0 ? styles.altarGlyphActive : undefined}>
                        ◆ I+{activeMetaBonuses.intellect}
                      </span>
                      <span className={activeMetaBonuses.constitution > 0 ? styles.altarGlyphActive : undefined}>
                        ◆ C+{activeMetaBonuses.constitution}
                      </span>
                    </>
                  ) : (
                    <span>◇ F1 · A1 · I1 · C1 — Sombra Intacta</span>
                  )}
                </div>
              </section>

              {/* Right Stage: Direct Action Choices + Post-Victory Oaths + Pinned Hex CTA */}
              <section className={styles.rightDecisionStage}>
                <div className={styles.stageHeader}>
                  <h2 id="run-setup-title" className={styles.stageTitle}>
                    Limiar do Abismo
                  </h2>
                  <p className={styles.stageSubtitle}>
                    Escolha seu presságio de entrada antes de atravessar o portal.
                  </p>
                </div>

                <div className={styles.decisionBody}>
                  {/* Decision 1: Unified Opening Threshold Blade List */}
                  <div className={styles.sectionBlock} data-testid="opening-echoes-group">
                    <div className={styles.sectionHeadingRow}>
                      <span className={styles.sectionKicker}>
                        Presságio de Entrada (Escolha 1)
                      </span>
                      <span className={styles.sectionHint}>
                        Padrão selecionado por omissão · Ecos variam pela Seed
                      </span>
                    </div>

                    <div className={styles.bladeList}>
                      <button
                        type="button"
                        aria-pressed={!activeEcho}
                        data-testid="threshold-default-btn"
                        className={`${styles.thresholdBlade} ${
                          !activeEcho ? styles.thresholdBladeActive : ''
                        }`}
                        onClick={() => {
                          playUiSfx('CLICK');
                          handleSelectOpeningBonus(openingBonus);
                        }}
                      >
                        <div className={styles.bladeTitleRow}>
                          <span className={styles.bladeTitle}>
                            {!activeEcho ? '◆ ' : '◇ '}
                            {openingBonus === 'GOLD'
                              ? 'Dádiva Fixa: +75 Ouro'
                              : openingBonus === 'AGILITY'
                              ? 'Dádiva Fixa: +1 Agilidade'
                              : 'Travessia Padrão'}
                          </span>
                          <span className={styles.bladeTag}>
                            {openingBonus === 'NONE' ? 'Padrão' : 'Ajuste Fixo'}
                          </span>
                        </div>
                        <span className={styles.bladeDesc}>
                          {openingBonus === 'GOLD'
                            ? 'Inicia a travessia com 75 moedas de Ouro disponíveis já no primeiro Mercador.'
                            : openingBonus === 'AGILITY'
                            ? 'Inicia a travessia com +1 de Agilidade permanente para iniciativa e cartas rápidas.'
                            : 'Entra no primeiro Mito sem bônus ou penalidades iniciais extras.'}
                        </span>
                      </button>

                      {echoChoices.map((echo) => {
                        const active = activeEcho?.id === echo.id;
                        return (
                          <button
                            key={echo.id}
                            type="button"
                            aria-pressed={active}
                            data-testid={`opening-echo-${echo.id}`}
                            className={`${styles.thresholdBlade} ${
                              active ? styles.thresholdBladeActive : ''
                            }`}
                            onClick={() => {
                              playUiSfx('CLICK');
                              handleToggleEcho(echo.id);
                            }}
                          >
                            <div className={styles.bladeTitleRow}>
                              <span className={styles.bladeTitle}>
                                {active ? '◆ ' : '◇ '}
                                {echo.name}
                              </span>
                              <span className={styles.bladeTag}>Eco da Seed</span>
                            </div>
                            <span className={styles.bladeDesc}>{echo.description}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Decision 2: Progressive Post-Victory Reveal (Hades pattern — hidden at 0 victories) */}
                  {runHistory.victories > 0 && (
                    <>
                      <div className={styles.oathDivider} />
                      <div className={styles.oathSection} data-testid="post-victory-pacts">
                        <div className={styles.sectionHeadingRow}>
                          <span className={styles.oathKicker}>
                            Juramentos do Abismo (Pactos &amp; Mutações)
                          </span>
                          <span className={styles.sectionHint}>
                            Eleva a recompensa em Moedas Abissais
                          </span>
                        </div>

                        <div className={styles.oathGrid}>
                          {Object.values(catalogs.challengePacts ?? {}).map((pact) => {
                            const active = selectedPacts.includes(pact.id);
                            return (
                              <button
                                key={pact.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  playUiSfx('CLICK');
                                  togglePact(pact.id);
                                }}
                                data-testid={`pact-toggle-${pact.id}`}
                                className={`${styles.oathCard} ${
                                  active ? styles.oathCardActive : ''
                                }`}
                              >
                                <span className={styles.oathCardTitle}>
                                  {active ? '◆ ' : '◇ '}
                                  {pact.name}
                                </span>
                                <span className={styles.oathCardDesc}>{pact.description}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className={styles.sectionBlock} data-testid="run-mutations-section">
                          <div className={styles.sectionHeadingRow}>
                            <span className={styles.oathKicker} style={{ fontSize: '0.72rem' }}>
                              Mutações Abissais Duais ({selectedMutations.length}/2)
                            </span>
                            <span className={styles.sectionHint}>
                              {runHistory.hasClearedMythWithMutation
                                ? 'Eventos de Mutação liberados (Atos 2–3)'
                                : 'Vença 1 Mito com Mutação para liberar Eventos'}
                            </span>
                          </div>

                          <div className={styles.oathGrid}>
                            {Object.values(catalogs.mutations ?? {})
                              .filter((mut) => mut.source === 'POST_VICTORY')
                              .map((mut) => {
                                const active = selectedMutations.includes(mut.id);
                                const atCap = !active && selectedMutations.length >= 2;
                                return (
                                  <button
                                    key={mut.id}
                                    type="button"
                                    disabled={atCap}
                                    aria-pressed={active}
                                    onClick={() => {
                                      playUiSfx('CLICK');
                                      toggleMutation(mut.id);
                                    }}
                                    data-testid={`mutation-toggle-${mut.id}`}
                                    className={`${styles.oathCard} ${
                                      active ? styles.oathCardActive : ''
                                    }`}
                                    style={{ opacity: atCap ? 0.5 : 1 }}
                                  >
                                    <span className={styles.oathCardTitle}>
                                      {active ? '◈ ' : '◇ '}
                                      {mut.name}
                                    </span>
                                    <span className={styles.oathCardDesc}>{mut.description}</span>
                                  </button>
                                );
                              })}
                          </div>

                          <button
                            type="button"
                            className={styles.oathRuleLink}
                            onClick={() => {
                              playUiSfx('CLICK');
                              setShowSeedSettings(false);
                              setShowRunSetup(false);
                              setDictionarySection('PROGRESSION');
                            }}
                          >
                            Ver regras de Juramentos →
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Pinned Bottom-Right Epic Action Trigger */}
                <div className={styles.stageFooterCta}>
                  <HexActionBtn
                    label="Atravessar o Portal"
                    highlighted
                    onClick={handleConfirmRunSetup}
                    testId="confirm-run-setup-btn"
                  />
                </div>
              </section>
            </div>
          </div>
        </ModalDialog>
      )}

      {showHistoryIntro && (
        <ModalDialog
          onClose={() => setShowHistoryIntro(false)}
          closeOnBackdropClick={false}
          topOffset={0}
          zIndex="var(--z-roulette-modal, 80)"
          background="#050608"
          padding="0"
          ariaLabel="Prólogo — A Descoberta da Chave"
          testId="history-intro-overlay"
          contentStyle={{
            width: '100%',
            height: '100%',
            maxWidth: 'none',
            margin: 0,
            gap: 0,
            alignItems: 'stretch',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={handleContinueFromHistory}
            className={styles.historyPrologueWrap}
          >
            <img
              src={HISTORY_INTRO_IMAGE}
              alt="A Sombra sobe as ruínas antigas, toca a Chave brilhante e é tragada pelo portal para o Abismo."
              decoding="async"
              style={{
                flex: '1 1 auto',
                minHeight: 0,
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
                borderRadius: 2,
              }}
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <HexActionBtn
                label="Continuar para o Portal"
                highlighted
                onClick={handleContinueFromHistory}
                testId="history-continue-btn"
              />
            </div>
          </div>
        </ModalDialog>
      )}

      {dictionarySection && (
        <Suspense fallback={null}>
          <AbyssalDictionaryModal
            catalogs={catalogs}
            runHistory={runHistory}
            meta={meta}
            initialSection={dictionarySection}
            onPurchaseMetaUpgrade={purchaseMetaUpgrade}
            onRefundMetaUpgrades={refundMetaUpgrades}
            onToggleMetaAttribute={toggleMetaAttribute}
            onExportSave={exportSaveArchive}
            onImportSave={importSaveArchive}
            onClose={() => setDictionarySection(null)}
          />
        </Suspense>
      )}
    </main>
  );
}

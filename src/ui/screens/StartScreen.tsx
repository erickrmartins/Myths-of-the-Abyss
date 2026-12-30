import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { rollOpeningEchoChoices } from '../../core/run/openingEchoes';
import type {
  ChallengePactId,
  DictionarySectionId,
  OpeningEchoDefinition,
  RunPhase,
} from '../../core/types';
import { playUiSfx } from '../audio/soundEngine';
import { ModalDialog } from '../components/ModalDialog';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { usePwaLifecycle } from '../hooks/usePwaLifecycle';
import { clearRevealedMyths } from '../state/revealedMyths';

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

  const selectionSummary = activeEcho
    ? `${activeEcho.name}: ${activeEcho.description}`
    : openingBonus === 'GOLD'
    ? '+75 Ouro: inicia a jornada com 75 de Ouro.'
    : openingBonus === 'AGILITY'
    ? '+1 Agilidade: inicia a jornada com +1 de Agilidade.'
    : 'Início padrão: sem modificadores extras (escolha opcional).';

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
    playUiSfx('CLICK');
    setShowRunSetup(true);
  };

  const handleConfirmRunSetup = () => {
    playUiSfx('CLICK');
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
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                padding: '8px 10px',
                maxWidth: 340,
                borderRadius: 4,
                background: 'rgba(8, 10, 12, 0.88)',
                border: '1px solid rgba(163, 73, 66, 0.6)',
              }}
            >
              <span style={{ fontSize: '0.86rem', color: '#e8c7c4' }}>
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
            setShowRunSetup(false);
          }}
          topOffset={0}
          zIndex="var(--z-pause-modal, 65)"
          background="rgba(5, 6, 8, 0.92)"
          padding="20px"
          ariaLabelledBy="run-setup-title"
          testId="run-setup-modal"
          contentStyle={{ margin: 'auto 0', maxWidth: 620, alignItems: 'center' }}
        >
          <div
            className="panel"
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: '22px 24px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h2 id="run-setup-title" style={{ margin: 0, fontSize: '1.18rem', color: '#e4e7e8' }}>
                  Modificadores e Mutações da Jornada
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-bone)' }}>
                  Ajuste bônus iniciais, ecos e pactos opcionais antes de entrar no Abismo.
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 3,
                  flexShrink: 0,
                }}
              >
                <label
                  htmlFor="run-setup-seed-input"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#9ea4a7',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  Seed
                </label>
                <input
                  id="run-setup-seed-input"
                  type="number"
                  placeholder="Aleatória"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  data-testid="run-setup-seed-input"
                  title="Seed da travessia (deixe vazio para Aleatória)"
                  style={{
                    width: 132,
                    padding: '5px 10px',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    textAlign: 'center',
                    border: hasCustomSeed
                      ? '1px solid rgba(158, 125, 74, 0.78)'
                      : '1px solid rgba(207, 212, 214, 0.28)',
                    background: 'rgba(11, 14, 18, 0.92)',
                    color: '#edf0f1',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#d6dce0', letterSpacing: '0.04em' }}>
                Modificador Inicial
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.8rem',
                        borderRadius: 4,
                        border: active
                          ? '1px solid var(--accent-amber)'
                          : '1px solid rgba(207, 212, 214, 0.28)',
                        background: active
                          ? 'rgba(158, 125, 74, 0.22)'
                          : 'rgba(12, 15, 18, 0.78)',
                        color: active ? 'var(--text-bright)' : '#9ea4a7',
                      }}
                    >
                      {active ? `✓ ${label}` : label}
                    </button>
                  );
                })}
              </div>
            </div>

            {echoChoices.length > 0 && (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                data-testid="opening-echoes-group"
              >
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#d6dce0', letterSpacing: '0.04em' }}>
                  Ecos de Abertura (Opcional)
                </span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {echoChoices.map((echo) => {
                    const active = activeEcho?.id === echo.id;
                    return (
                      <button
                        key={echo.id}
                        type="button"
                        aria-pressed={active}
                        title={echo.description}
                        onClick={() => {
                          playUiSfx('CLICK');
                          handleToggleEcho(echo.id);
                        }}
                        data-testid={`opening-echo-${echo.id}`}
                        style={{
                          padding: '6px 14px',
                          fontSize: '0.8rem',
                          borderRadius: 4,
                          border: active
                            ? '1px solid var(--accent-amber)'
                            : '1px solid rgba(207, 212, 214, 0.24)',
                          background: active
                            ? 'rgba(158, 125, 74, 0.22)'
                            : 'rgba(12, 15, 18, 0.78)',
                          color: active ? 'var(--text-bright)' : '#9ea4a7',
                        }}
                      >
                        {active ? `✓ ${echo.name}` : echo.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div
              data-testid="opening-selection-summary"
              style={{
                padding: '9px 12px',
                borderRadius: 4,
                background: 'rgba(8, 10, 13, 0.78)',
                border: '1px solid rgba(207, 212, 214, 0.16)',
                fontSize: '0.8rem',
                lineHeight: 1.4,
                color: activeEcho || openingBonus !== 'NONE' ? '#e4e7e8' : '#a8aeb1',
              }}
            >
              {selectionSummary}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '10px 12px',
                borderRadius: 4,
                background: 'rgba(10, 12, 15, 0.72)',
                border: '1px solid rgba(158, 125, 74, 0.28)',
              }}
              data-testid="post-victory-pacts"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#c2a069', letterSpacing: '0.04em' }}>
                  Pactos Pós-Vitória & Mutações
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-bone)' }}>
                  {runHistory.victories > 0
                    ? 'Desbloqueado'
                    : 'Requer 1 vitória'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {Object.values(catalogs.challengePacts ?? {}).map((pact) => {
                  const unlocked = runHistory.victories > 0;
                  const active = unlocked && selectedPacts.includes(pact.id);
                  return (
                    <button
                      key={pact.id}
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={active}
                      title={
                        unlocked
                          ? pact.description
                          : `${pact.description} (Desbloqueia após sua 1ª vitória)`
                      }
                      onClick={() => {
                        playUiSfx('CLICK');
                        togglePact(pact.id);
                      }}
                      data-testid={`pact-toggle-${pact.id}`}
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.78rem',
                        borderRadius: 4,
                        opacity: unlocked ? 1 : 0.52,
                        border: active
                          ? '1px solid #b84f43'
                          : '1px solid rgba(207, 212, 214, 0.24)',
                        background: active
                          ? 'rgba(163, 73, 66, 0.25)'
                          : 'rgba(12, 15, 18, 0.78)',
                        color: active ? '#f0beb9' : '#9ea4a7',
                      }}
                    >
                      {active ? `✓ ${pact.name}` : pact.name}
                    </button>
                  );
                })}
              </div>

              <div
                data-testid="run-mutations-section"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: '0.74rem',
                  color: 'var(--text-bone)',
                  lineHeight: 1.4,
                  borderTop: '1px solid rgba(207, 212, 214, 0.12)',
                  paddingTop: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, color: '#d09b94' }}>
                    Mutações Abissais Duais (Pós-Vitória · máx. 2)
                  </span>
                  <span style={{ fontSize: '0.68rem', color: '#9ea4a7' }}>
                    {selectedMutations.length}/2 selecionadas
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {Object.values(catalogs.mutations ?? {})
                    .filter((mut) => mut.source === 'POST_VICTORY')
                    .map((mut) => {
                      const unlocked = runHistory.victories > 0;
                      const active = unlocked && selectedMutations.includes(mut.id);
                      const atCap = !active && selectedMutations.length >= 2;
                      return (
                        <button
                          key={mut.id}
                          type="button"
                          disabled={!unlocked || atCap}
                          aria-pressed={active}
                          title={
                            unlocked
                              ? `${mut.description}`
                              : `${mut.description} (Desbloqueia após sua 1ª vitória)`
                          }
                          onClick={() => {
                            playUiSfx('CLICK');
                            toggleMutation(mut.id);
                          }}
                          data-testid={`mutation-toggle-${mut.id}`}
                          style={{
                            padding: '5px 11px',
                            fontSize: '0.75rem',
                            borderRadius: 4,
                            opacity: !unlocked ? 0.52 : atCap ? 0.58 : 1,
                            border: active
                              ? '1px solid #d46b5e'
                              : '1px solid rgba(207, 212, 214, 0.24)',
                            background: active
                              ? 'rgba(130, 42, 42, 0.34)'
                              : 'rgba(12, 15, 18, 0.78)',
                            color: active ? '#f5cac4' : '#9ea4a7',
                          }}
                        >
                          {active ? `◈ ${mut.name}` : mut.name}
                        </button>
                      );
                    })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>
                    {runHistory.victories === 0
                      ? 'Libera após 1 vitória.'
                      : runHistory.hasClearedMythWithMutation
                      ? '✓ Eventos de Mutação (Atos 2–3) liberados.'
                      : 'Vença 1 Mito com Mutação para liberar Eventos nos Atos 2–3.'}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      playUiSfx('CLICK');
                      setShowRunSetup(false);
                      setDictionarySection('PROGRESSION');
                    }}
                    style={{ fontSize: '0.68rem', padding: '2px 8px' }}
                  >
                    Ver regras →
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <span style={{ fontSize: '0.72rem', color: hasActiveMetaBonus ? '#9e7d4a' : '#7b8285' }}>
                {hasActiveMetaBonus
                  ? `Altar das Cinzas ativo: F+${activeMetaBonuses.strength} · A+${activeMetaBonuses.agility} · I+${activeMetaBonuses.intellect} · C+${activeMetaBonuses.constitution}`
                  : 'Atributos iniciais: padrão (1/1/1/1)'}
              </span>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    playUiSfx('CLICK');
                    setShowRunSetup(false);
                  }}
                  data-testid="cancel-run-setup-btn"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  data-autofocus
                  onClick={handleConfirmRunSetup}
                  data-testid="confirm-run-setup-btn"
                >
                  Iniciar Travessia →
                </button>
              </div>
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
          background="#000000"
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
            style={{
              width: '100%',
              height: '100%',
              padding: '14px 18px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              cursor: 'pointer',
            }}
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
                borderRadius: 4,
              }}
            />
            <div
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <button
                type="button"
                className="btn-primary"
                data-autofocus
                onClick={(e) => {
                  e.stopPropagation();
                  handleContinueFromHistory();
                }}
                data-testid="history-continue-btn"
              >
                Continuar para o Portal →
              </button>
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

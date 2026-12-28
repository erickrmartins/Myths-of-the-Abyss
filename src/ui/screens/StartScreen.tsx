import { useEffect, useMemo, useRef, useState } from 'react';
import { rollOpeningEchoChoices } from '../../core/run/openingEchoes';
import type {
  ChallengePactId,
  OpeningEchoDefinition,
  RunPhase,
} from '../../core/types';
import { CHALLENGE_PACTS } from '../../data';
import { playUiSfx } from '../audio/soundEngine';
import { ModalDialog } from '../components/ModalDialog';
import { useGame } from '../context/GameContext';
import { clearRevealedMyths } from './MapScreen';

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
    pausedToStart,
    resumeFromMenu,
  } = useGame();
  const [seedInput, setSeedInput] = useState('');
  const [fallbackSeed] = useState(() => Date.now());
  const [showSeed, setShowSeed] = useState(false);
  const [showChronicle, setShowChronicle] = useState(false);
  const [openingBonus, setOpeningBonus] = useState<'NONE' | 'GOLD' | 'AGILITY'>('NONE');
  const [selectedEchoId, setSelectedEchoId] = useState<string | undefined>(undefined);
  const [selectedPacts, setSelectedPacts] = useState<ChallengePactId[]>([]);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [showRunSetup, setShowRunSetup] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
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
    if (!showChronicle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowChronicle(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showChronicle]);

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
      openingBonus: activeEcho ? 'NONE' : openingBonus,
      openingEchoId: activeEcho?.id,
      challengePactIds: runHistory.victories > 0 ? selectedPacts : [],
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
    padding: '7px 26px 7px 6px',
    fontSize: '1.35rem',
    fontFamily: 'var(--font-body)',
    fontWeight: 600,
    color: 'var(--text-bright)',
    textShadow: '0 2px 6px #000',
    minWidth: 250,
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '28px 44px 30px',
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
            style={{
              height: '100vh',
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
              setShowHowTo(true);
            }}
            data-testid="how-to-play-btn"
            style={menuItemStyle}
          >
            Como Jogar
          </button>

          <button
            type="button"
            onClick={() => setShowSeed((prev) => !prev)}
            style={menuItemStyle}
          >
            Seed Personalizada{' '}
            {hasCustomSeed ? `(${parsedSeed})` : trimmedSeed ? '(Aleatória)' : ''}
          </button>

          {(runHistory.victories > 0 || runHistory.defeats > 0) && (
            <button
              type="button"
              onClick={() => setShowChronicle(true)}
              data-testid="open-chronicle-btn"
              style={{ ...menuItemStyle, fontSize: '1.12rem', color: '#c8ccce' }}
            >
              Crônica Abissal ({runHistory.victories}V · {runHistory.wonMythIds.length}/
              {Object.keys(catalogs.myths).length} Mitos)
            </button>
          )}

          {showSeed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0 6px 6px' }}>
              <label htmlFor="seed-input" style={{ fontSize: '0.84rem', color: 'var(--text-bone)' }}>
                Seed:
              </label>
              <input
                id="seed-input"
                type="number"
                placeholder="Aleatória"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                style={{
                  width: 140,
                  padding: '5px 10px',
                  borderRadius: 4,
                  border: '1px solid var(--muted-moss)',
                  background: 'rgba(15, 19, 22, 0.88)',
                  color: '#fff',
                }}
              />
            </div>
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
          background="rgba(5, 6, 8, 0.88)"
          backdropBlur={4}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <h2 id="run-setup-title" style={{ margin: 0, fontSize: '1.18rem', color: '#e4e7e8' }}>
                  Modificadores e Mutações da Jornada
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-bone)' }}>
                  Ajuste bônus iniciais, ecos e pactos opcionais antes de entrar no Abismo.
                </p>
              </div>
              <span
                className="badge"
                style={{ fontSize: '0.72rem', flexShrink: 0 }}
                title="Seed atual da travessia"
              >
                Seed {hasCustomSeed ? parsedSeed : 'Aleatória'}
              </span>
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
                {Object.values(CHALLENGE_PACTS).map((pact) => {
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
                  fontSize: '0.74rem',
                  color: 'var(--text-bone)',
                  lineHeight: 1.4,
                  borderTop: '1px solid rgba(207, 212, 214, 0.12)',
                  paddingTop: 6,
                }}
              >
                {runHistory.victories > 0
                  ? 'Mutações Abissais podem surgir nos eventos do mapa após superar mitos em modo Pós-Vitória.'
                  : 'Mutações Abissais e Pactos liberam após concluir sua primeira travessia completa.'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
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

      {showHowTo && (
        <ModalDialog
          onClose={() => setShowHowTo(false)}
          topOffset={0}
          zIndex="var(--z-pause-modal, 65)"
          background="rgba(5, 6, 8, 0.9)"
          padding="20px"
          ariaLabelledBy="howto-title"
          testId="how-to-play-modal"
          contentStyle={{ margin: 'auto 0', maxWidth: 560, alignItems: 'center' }}
        >
          <div className="panel" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 id="howto-title" style={{ fontSize: '1.15rem', color: '#e4e7e8' }}>
              Como Jogar
            </h2>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.9rem', color: '#cfd4d6', lineHeight: 1.5 }}>
              <li>Cada turno você tem Energia para jogar cartas; as intenções dos inimigos aparecem antes da sua ação.</li>
              <li>Atributos F/A/I/C: Força e Intelecto escalam cartas, Agilidade decide quem age primeiro, Constituição define o HP máximo (C × 10).</li>
              <li>Veneno dura o combate todo (teto na Sombra: 20% HP máx.); Queimadura age uma vez e passa. Fraqueza reduz 20%/pilha (máx. -50%). Defesa zera no início do turno.</li>
              <li>Cada mito pede pelo menos 5 batalhas antes do Chefe; com menos, o Chefe vem escoltado por 1 Elite e 1 Básico. Vitórias rápidas (até 3 turnos) recuperam até +8 HP fora de Chefes.</li>
              <li>Atalhos no combate: 1–0 jogam cartas, ←/→ trocam o alvo, E encerra o turno (Esc pausa).</li>
            </ul>
            <button
              type="button"
              className="btn-secondary"
              data-autofocus
              onClick={() => {
                playUiSfx('CLICK');
                setShowHowTo(false);
              }}
              data-testid="close-how-to-btn"
            >
              Fechar
            </button>
          </div>
        </ModalDialog>
      )}

      {showChronicle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chronicle-title"
          data-testid="chronicle-modal"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 58,
            background: 'rgba(5, 6, 8, 0.9)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            className="panel"
            style={{
              width: '100%',
              maxWidth: 640,
              maxHeight: '85vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 id="chronicle-title" style={{ fontSize: '1.15rem', color: '#e4e7e8' }}>
                Crônica Abissal
              </h2>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowChronicle(false)}
                data-testid="close-chronicle-btn"
              >
                Fechar
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge">Vitórias Totais: {runHistory.victories}</span>
              <span className="badge">Derrotas: {runHistory.defeats}</span>
              <span className="badge">
                Mitos Vencidos: {runHistory.wonMythIds.length}/{Object.keys(catalogs.myths).length}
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
                {Object.values(catalogs.myths).map((myth) => {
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
                  {runHistory.recentRuns.slice(0, 5).map((entry, idx) => (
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
          </div>
        </div>
      )}
    </main>
  );
}

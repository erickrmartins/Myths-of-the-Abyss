import { useState } from 'react';
import { useGame } from '../context/GameContext';

/**
 * Full-bleed Slay-the-Spire Main Menu (`>= 90%` parity):
 * - Atmospheric dark-fantasy backdrop across 100vh with zero outer login-card box.
 * - Floating serif title high center; A Sombra silhouette prominent to the right.
 * - Clean vertical text menu list anchored bottom-left with gradient hover highlight bar.
 */
/** Title-screen key art (Main Menu only — never used as a myth backdrop). */
const TITLE_SCREEN_IMAGE = './assets/ui/title_screen.jpg';

export function StartScreen() {
  const { dispatch, savedRun, resumeFromMenu } = useGame();
  const [seedInput, setSeedInput] = useState('');
  const [showSeed, setShowSeed] = useState(false);

  const handleStartNew = () => {
    const parsedSeed = parseInt(seedInput, 10);
    const seed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : Date.now();
    dispatch({ type: 'START_RUN', raceId: 'shadow', seed });
  };

  const handleContinue = () => {
    if (savedRun) {
      dispatch({ type: 'LOAD_SAVED_RUN', savedState: savedRun });
      return;
    }
    resumeFromMenu();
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
    color: '#efe7d6',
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
          {savedRun && (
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
              Continuar Jornada (Mito {savedRun.currentMythIndex + 1})
            </button>
          )}

          <button
            type="button"
            onClick={handleStartNew}
            data-testid="new-run-btn"
            style={{
              ...menuItemStyle,
              background: !savedRun
                ? 'linear-gradient(90deg, rgba(207, 212, 214, 0.18) 0%, transparent 95%)'
                : 'transparent',
              color: !savedRun ? '#edf0f1' : '#b2b8ba',
            }}
          >
            Nova Jornada
          </button>

          <button
            type="button"
            onClick={() => setShowSeed((prev) => !prev)}
            style={menuItemStyle}
          >
            Seed Personalizada {seedInput ? `(${seedInput})` : ''}
          </button>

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
                  border: '1px solid #a69c83',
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
    </main>
  );
}

import { useState } from 'react';
import { MapParchmentContent } from '../screens/MapScreen';
import { useGame } from '../context/GameContext';
import { CornerBannerBtn } from './DiegeticUi';
import { ModalDialog } from './ModalDialog';

/**
 * Global non-combat overlays accessible from the top HUD bar:
 * - MAP_PEEK: Slay-the-Spire translucent map parchment overlay with bottom-left Voltar ribbon.
 * - PAUSE: Clean Journey menu modal (Resume / Save & Exit / Abandon Run).
 */
export function GlobalModals() {
  const {
    state,
    activeOverlay,
    closeOverlay,
    saveAndReturnToMenu,
    abandonCurrentRun,
  } = useGame();
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  if (activeOverlay !== 'MAP_PEEK' && activeOverlay !== 'PAUSE') {
    return null;
  }

  if (activeOverlay === 'MAP_PEEK') {
    return (
      <ModalDialog
        key="map-peek"
        onClose={closeOverlay}
        topOffset={44}
        zIndex="var(--z-overlay-peek, 55)"
        background="rgba(10, 13, 16, 0.84)"
        padding="16px 16px 84px"
        ariaLabel="Mapa da Jornada"
        testId="map-peek-modal"
        contentStyle={{ margin: 'auto 0', alignItems: 'center' }}
      >
        <MapParchmentContent readOnly />
        <div style={{ position: 'fixed', bottom: 20, left: 0, zIndex: 45 }}>
          <CornerBannerBtn label="Voltar" direction="left" onClick={closeOverlay} />
        </div>
      </ModalDialog>
    );
  }

  return (
    <ModalDialog
      key="pause"
      onClose={() => {
        setConfirmAbandon(false);
        closeOverlay();
      }}
      topOffset={0}
      zIndex="var(--z-pause-modal, 65)"
      background="rgba(8, 10, 12, 0.86)"
      padding="20px"
      ariaLabelledBy="pause-modal-title"
      testId="pause-modal"
      contentStyle={{ margin: 'auto 0', maxWidth: 440 }}
    >
      <div
        className="panel"
        style={{
          maxWidth: 440,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          textAlign: 'center',
        }}
      >
        <h2 id="pause-modal-title">Menu da Jornada</h2>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-bone)' }}>
          {state.phase === 'COMBAT'
            ? 'Sair durante o combate preserva apenas o último ponto seguro salvo antes da batalha.'
            : 'Seu progresso atual está salvo automaticamente.'}
        </p>

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setConfirmAbandon(false);
            closeOverlay();
          }}
          data-testid="pause-resume-btn"
        >
          Retomar Partida
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setConfirmAbandon(false);
            saveAndReturnToMenu();
          }}
          data-testid="pause-save-exit-btn"
        >
          Voltar ao Início (Manter Progresso)
        </button>

        {!confirmAbandon ? (
          <button
            type="button"
            className="btn-danger"
            onClick={() => setConfirmAbandon(true)}
            data-testid="pause-abandon-btn"
          >
            Abandonar Jornada
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                setConfirmAbandon(false);
                abandonCurrentRun();
              }}
              data-testid="pause-confirm-abandon-btn"
            >
              Confirmar Abandono
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1 }}
              onClick={() => setConfirmAbandon(false)}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}

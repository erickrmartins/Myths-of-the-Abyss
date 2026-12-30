import { lazy, Suspense, useEffect, useState } from 'react';
import {
  getMasterVolume,
  isEffectivelyMuted,
  playUiSfx,
  setMasterVolume,
  setSoundMuted,
  subscribeAudioSettings,
} from '../audio/soundEngine';
import { MapParchmentContent } from '../screens/MapScreen';
import { useGame } from '../context/GameContext';
import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { CornerBannerBtn } from './DiegeticUi';
import { ModalDialog } from './ModalDialog';

const AbyssalDictionaryModal = lazy(() =>
  import('./AbyssalDictionaryModal').then((m) => ({
    default: m.AbyssalDictionaryModal,
  }))
);

/**
 * Global non-combat overlays accessible from the top HUD bar:
 * - MAP_PEEK: Slay-the-Spire translucent map parchment overlay with bottom-left Voltar ribbon.
 * - PAUSE: Clean Journey menu modal (Resume / Save & Exit / Abandon Run).
 */
export function GlobalModals() {
  const { isCompactHeight } = useMobileEnvironment();
  const {
    state,
    catalogs,
    runHistory,
    meta,
    activeOverlay,
    dictionarySection,
    dictionaryFocusId,
    openDictionary,
    closeOverlay,
    purchaseMetaUpgrade,
    refundMetaUpgrades,
    toggleMetaAttribute,
    exportSaveArchive,
    importSaveArchive,
    saveAndReturnToMenu,
    abandonCurrentRun,
  } = useGame();
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isEffectivelyMuted());
  const [volume, setVolume] = useState<number>(() => getMasterVolume());

  useEffect(() => {
    return subscribeAudioSettings(() => {
      setMuted(isEffectivelyMuted());
      setVolume(getMasterVolume());
    });
  }, []);

  if (
    activeOverlay !== 'MAP_PEEK' &&
    activeOverlay !== 'PAUSE' &&
    activeOverlay !== 'DICTIONARY'
  ) {
    return null;
  }

  if (activeOverlay === 'DICTIONARY') {
    return (
      <Suspense fallback={null}>
        <AbyssalDictionaryModal
          catalogs={catalogs}
          runHistory={runHistory}
          meta={meta}
          initialSection={dictionarySection}
          initialFocusId={dictionaryFocusId}
          onPurchaseMetaUpgrade={purchaseMetaUpgrade}
          onRefundMetaUpgrades={refundMetaUpgrades}
          onToggleMetaAttribute={toggleMetaAttribute}
          onExportSave={exportSaveArchive}
          onImportSave={importSaveArchive}
          onClose={closeOverlay}
        />
      </Suspense>
    );
  }

  if (activeOverlay === 'MAP_PEEK') {
    return (
      <ModalDialog
        key="map-peek"
        onClose={closeOverlay}
        topOffset={isCompactHeight ? 36 : 44}
        zIndex="var(--z-overlay-peek, 55)"
        background="rgba(10, 13, 16, 0.84)"
        padding={isCompactHeight ? '4px 10px 46px' : '2.5vh 2.5vw 76px'}
        ariaLabel="Mapa da Jornada"
        testId="map-peek-modal"
        contentStyle={{ width: '100%', height: '100%', maxWidth: 1440, margin: 'auto 0', alignItems: 'center', justifyContent: 'center' }}
      >
        <MapParchmentContent readOnly />
        <div style={{ position: 'fixed', bottom: isCompactHeight ? 8 : 20, left: 0, zIndex: 45 }}>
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

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 6,
            background: 'rgba(14, 17, 21, 0.72)',
            border: '1px solid rgba(207, 212, 214, 0.16)',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="master-volume-slider" style={{ fontSize: '0.84rem', color: 'var(--text-bone)' }}>
              Volume do Áudio ({muted ? 'Silenciado' : `${Math.round(volume * 100)}%`})
            </label>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '3px 10px', fontSize: '0.76rem' }}
              onClick={() => {
                const nextMuted = !muted;
                setSoundMuted(nextMuted);
                if (!nextMuted) playUiSfx('CLICK');
              }}
              data-testid="pause-mute-btn"
            >
              {muted ? 'Ativar Som' : 'Silenciar'}
            </button>
          </div>
          <input
            id="master-volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={muted ? 0 : Math.round(volume * 100)}
            aria-valuetext={muted ? 'Silenciado' : `${Math.round(volume * 100)}%`}
            data-testid="master-volume-slider"
            onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
            style={{ width: '100%', accentColor: 'var(--accent-amber)', cursor: 'pointer' }}
          />
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            playUiSfx('CLICK');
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
            playUiSfx('CLICK');
            setConfirmAbandon(false);
            openDictionary('HOW_TO_PLAY');
          }}
          data-testid="pause-open-dictionary-btn"
        >
          Dicionário do Abismo
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            playUiSfx('CLICK');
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
            onClick={() => {
              playUiSfx('CLICK');
              setConfirmAbandon(true);
            }}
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
                playUiSfx('CLICK');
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
              onClick={() => {
                playUiSfx('CLICK');
                setConfirmAbandon(false);
              }}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}

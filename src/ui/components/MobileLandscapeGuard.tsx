import { useMobileEnvironment } from '../hooks/useMobileEnvironment';
import { usePwaLifecycle } from '../hooks/usePwaLifecycle';
import { AncestralKeyIcon } from './GameIcons';
import styles from './MobileLandscapeGuard.module.css';

/**
 * Enforces landscape ergonomics on phones held in portrait and surfaces
 * a lightweight update reload toast when a newer Service Worker activates.
 */
export function MobileLandscapeGuard() {
  const { isPortraitBlocked, tryEnterLandscapeFullscreen } = useMobileEnvironment();
  const { updateReady, applyUpdate } = usePwaLifecycle();

  return (
    <>
      {isPortraitBlocked && (
        <div
          className={styles.portraitGuard}
          role="dialog"
          aria-modal="true"
          aria-labelledby="landscape-guard-title"
          data-testid="portrait-landscape-guard"
        >
          <div className={styles.phoneStage} aria-hidden="true">
            <div className={styles.phoneFrame}>
              <AncestralKeyIcon size={16} color="#9e7d4a" />
            </div>
          </div>

          <h2 id="landscape-guard-title" className={styles.guardTitle}>
            Gire para o Modo Paisagem
          </h2>
          <p className={styles.guardBody}>
            A Sombra — Ecos dos Mitos foi projetado exclusivamente para a tela horizontal no celular.
          </p>

          <button
            type="button"
            className="btn-primary"
            data-testid="enter-landscape-btn"
            onClick={() => {
              void tryEnterLandscapeFullscreen();
            }}
          >
            Ativar Tela Cheia em Paisagem
          </button>
        </div>
      )}

      {updateReady && !isPortraitBlocked && (
        <button
          type="button"
          className={styles.updateToast}
          onClick={applyUpdate}
          data-testid="pwa-update-toast"
        >
          <AncestralKeyIcon size={15} color="#9e7d4a" />
          <span>Nova versão pronta • Toque para atualizar</span>
        </button>
      )}
    </>
  );
}

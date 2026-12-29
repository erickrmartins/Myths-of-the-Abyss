import { useCallback, useEffect, useState } from 'react';

export interface MobileEnvironmentState {
  viewportWidth: number;
  viewportHeight: number;
  isCompactHeight: boolean;
  isTouchDevice: boolean;
  isPortraitBlocked: boolean;
  isStandalone: boolean;
  isFullscreen: boolean;
  canRequestFullscreen: boolean;
  tryEnterLandscapeFullscreen: () => Promise<boolean>;
  tryToggleFullscreen: () => Promise<void>;
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void>;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'any') => Promise<void>;
};

function readViewportSnapshot() {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 1280,
      viewportHeight: 800,
      isCompactHeight: false,
      isTouchDevice: false,
      isPortraitBlocked: false,
      isStandalone: false,
      isFullscreen: false,
      canRequestFullscreen: false,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const isTouchDevice = coarsePointer || navigator.maxTouchPoints > 0;
  const isStandalone =
    (typeof window.matchMedia === 'function' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches)) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const doc = document as FullscreenDoc;
  const isFullscreen = Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
  const rootEl = document.documentElement as FullscreenEl;
  const canRequestFullscreen = Boolean(
    document.fullscreenEnabled &&
      (typeof rootEl.requestFullscreen === 'function' ||
        typeof rootEl.webkitRequestFullscreen === 'function')
  );

  // Block portrait on narrow viewports (<768px) or touch phones/tablets held upright
  const isPortraitBlocked = height > width && (width <= 767 || (isTouchDevice && width <= 900));

  return {
    viewportWidth: width,
    viewportHeight: height,
    isCompactHeight: height <= 520,
    isTouchDevice,
    isPortraitBlocked,
    isStandalone,
    isFullscreen,
    canRequestFullscreen,
  };
}

/**
 * Tracks mobile viewport ergonomics, Android fullscreen capability,
 * and portrait-mode gating for landscape-only gameplay.
 */
export function useMobileEnvironment(): MobileEnvironmentState {
  const [env, setEnv] = useState(readViewportSnapshot);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setEnv(readViewportSnapshot());
    sync();

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  // Attempt best-effort orientation lock when installed as PWA or active in fullscreen on touch
  useEffect(() => {
    if (!env.isTouchDevice) return;
    if (!env.isStandalone && !env.isFullscreen) return;
    try {
      const orientation = screen.orientation as LockableOrientation | undefined;
      orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Orientation lock requires supported browser context; overlay handles fallback gracefully
    }
  }, [env.isTouchDevice, env.isStandalone, env.isFullscreen]);

  const tryEnterLandscapeFullscreen = useCallback(async (): Promise<boolean> => {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement as FullscreenEl;
    try {
      if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen();
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await root.webkitRequestFullscreen();
      }
    } catch {
      // Fullscreen can be rejected if not triggered inside direct gesture or unsupported on WebView
    }
    try {
      const orientation = screen.orientation as LockableOrientation | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape');
        return true;
      }
    } catch {
      // Non-fatal; device hardware sensor / landscape prompt handles orientation
    }
    return false;
  }, []);

  const tryToggleFullscreen = useCallback(async (): Promise<void> => {
    if (typeof document === 'undefined') return;
    const doc = document as FullscreenDoc;
    const active = Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
    if (active) {
      try {
        if (typeof doc.exitFullscreen === 'function') {
          await doc.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit failure
      }
      return;
    }
    await tryEnterLandscapeFullscreen();
  }, [tryEnterLandscapeFullscreen]);

  return {
    ...env,
    tryEnterLandscapeFullscreen,
    tryToggleFullscreen,
  };
}

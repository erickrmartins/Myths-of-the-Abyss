import { useEffect, useSyncExternalStore } from 'react';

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

interface ViewportSnapshot {
  viewportWidth: number;
  viewportHeight: number;
  isCompactHeight: boolean;
  isTouchDevice: boolean;
  isPortraitBlocked: boolean;
  isStandalone: boolean;
  isFullscreen: boolean;
  canRequestFullscreen: boolean;
}

const SSR_SNAPSHOT: ViewportSnapshot = {
  viewportWidth: 1280,
  viewportHeight: 800,
  isCompactHeight: false,
  isTouchDevice: false,
  isPortraitBlocked: false,
  isStandalone: false,
  isFullscreen: false,
  canRequestFullscreen: false,
};

function readViewportSnapshot(): ViewportSnapshot {
  if (typeof window === 'undefined') {
    return SSR_SNAPSHOT;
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

function snapshotsEqual(a: ViewportSnapshot, b: ViewportSnapshot): boolean {
  return (
    a.viewportWidth === b.viewportWidth &&
    a.viewportHeight === b.viewportHeight &&
    a.isCompactHeight === b.isCompactHeight &&
    a.isTouchDevice === b.isTouchDevice &&
    a.isPortraitBlocked === b.isPortraitBlocked &&
    a.isStandalone === b.isStandalone &&
    a.isFullscreen === b.isFullscreen &&
    a.canRequestFullscreen === b.canRequestFullscreen
  );
}

async function tryEnterLandscapeFullscreen(): Promise<boolean> {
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
}

async function tryToggleFullscreen(): Promise<void> {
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
}

function makeMobileState(snap: ViewportSnapshot): MobileEnvironmentState {
  return {
    ...snap,
    tryEnterLandscapeFullscreen,
    tryToggleFullscreen,
  };
}

let cachedSnapshot: ViewportSnapshot = readViewportSnapshot();
let cachedState: MobileEnvironmentState = makeMobileState(cachedSnapshot);
const listeners = new Set<() => void>();
let globalListenersAttached = false;
let pendingRaf: number | null = null;
let orientationLockRequested = false;

function syncViewportStore() {
  const next = readViewportSnapshot();
  if (!snapshotsEqual(cachedSnapshot, next)) {
    cachedSnapshot = next;
    cachedState = makeMobileState(next);
    for (const listener of listeners) {
      listener();
    }
  }
}

function scheduleViewportSync() {
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    syncViewportStore();
    return;
  }
  if (pendingRaf !== null) return;
  pendingRaf = window.requestAnimationFrame(() => {
    pendingRaf = null;
    syncViewportStore();
  });
}

function attachGlobalViewportListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;
  window.addEventListener('resize', scheduleViewportSync, { passive: true });
  window.addEventListener('orientationchange', syncViewportStore, { passive: true });
  document.addEventListener('fullscreenchange', syncViewportStore);
  document.addEventListener('webkitfullscreenchange', syncViewportStore);
}

function detachGlobalViewportListenersIfUnused() {
  if (!globalListenersAttached || listeners.size > 0 || typeof window === 'undefined') return;
  globalListenersAttached = false;
  if (pendingRaf !== null && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(pendingRaf);
    pendingRaf = null;
  }
  window.removeEventListener('resize', scheduleViewportSync);
  window.removeEventListener('orientationchange', syncViewportStore);
  document.removeEventListener('fullscreenchange', syncViewportStore);
  document.removeEventListener('webkitfullscreenchange', syncViewportStore);
}

function subscribeMobileEnvironment(listener: () => void): () => void {
  attachGlobalViewportListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    detachGlobalViewportListenersIfUnused();
  };
}

function getMobileEnvironmentSnapshot(): MobileEnvironmentState {
  return cachedState;
}

/**
 * Tracks mobile viewport ergonomics, Android fullscreen capability,
 * and portrait-mode gating via a shared singleton store (1 set of global listeners).
 */
export function useMobileEnvironment(): MobileEnvironmentState {
  const env = useSyncExternalStore(
    subscribeMobileEnvironment,
    getMobileEnvironmentSnapshot,
    getMobileEnvironmentSnapshot
  );

  // Attempt best-effort orientation lock when installed as PWA or active in fullscreen on touch
  useEffect(() => {
    if (orientationLockRequested || !env.isTouchDevice) return;
    if (!env.isStandalone && !env.isFullscreen) return;
    orientationLockRequested = true;
    try {
      const orientation = screen.orientation as LockableOrientation | undefined;
      orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Orientation lock requires supported browser context; overlay handles fallback gracefully
    }
  }, [env.isTouchDevice, env.isStandalone, env.isFullscreen]);

  return env;
}

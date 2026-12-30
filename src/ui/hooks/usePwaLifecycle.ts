import { useSyncExternalStore } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaLifecycleState {
  updateReady: boolean;
  installable: boolean;
  applyUpdate: () => void;
  promptInstall: () => Promise<boolean>;
}

let updateReady = false;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let activeRegistration: ServiceWorkerRegistration | null = null;
let reloading = false;
let initialized = false;
const listeners = new Set<() => void>();

function applyUpdate(): void {
  reloading = true;
  const waiting = activeRegistration?.waiting;
  if (waiting) {
    waiting.postMessage({ type: 'SKIP_WAITING' });
    window.setTimeout(() => window.location.reload(), 300);
    return;
  }
  window.location.reload();
}

async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  try {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    updatePwaSnapshot();
    return outcome === 'accepted';
  } catch {
    return false;
  }
}

let cachedPwaState: PwaLifecycleState = {
  updateReady: false,
  installable: false,
  applyUpdate,
  promptInstall,
};

function updatePwaSnapshot() {
  const nextInstallable = deferredPrompt !== null;
  if (
    cachedPwaState.updateReady === updateReady &&
    cachedPwaState.installable === nextInstallable
  ) {
    return;
  }
  cachedPwaState = {
    updateReady,
    installable: nextInstallable,
    applyUpdate,
    promptInstall,
  };
  for (const listener of listeners) {
    listener();
  }
}

function initPwaControllerOnce() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    updatePwaSnapshot();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    updatePwaSnapshot();
  });

  const isProdBuild = Boolean(
    (import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD
  );
  if (!isProdBuild || !('serviceWorker' in navigator)) {
    return;
  }

  const hadControllerOnLoad = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadControllerOnLoad) {
      if (reloading) {
        window.location.reload();
        return;
      }
      updateReady = true;
      updatePwaSnapshot();
    }
  });

  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((registration) => {
      activeRegistration = registration;

      if (registration.waiting && navigator.serviceWorker.controller) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        updateReady = true;
        updatePwaSnapshot();
      }

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        const onStateChange = () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
            updateReady = true;
            updatePwaSnapshot();
          }
        };
        installing.addEventListener('statechange', onStateChange);
      });

      registration.update().catch(() => {});
    })
    .catch(() => {
      // Non-blocking fallback when served over unsupported local protocols (e.g. file://)
    });

  const checkForUpdates = () => {
    if (document.visibilityState === 'visible') {
      activeRegistration?.update().catch(() => {});
    }
  };

  document.addEventListener('visibilitychange', checkForUpdates);
  window.addEventListener('online', checkForUpdates);
}

function subscribePwa(listener: () => void): () => void {
  initPwaControllerOnce();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getPwaSnapshot(): PwaLifecycleState {
  return cachedPwaState;
}

/**
 * Registers the PWA Service Worker (`./sw.js`) once app-wide, polls for new builds
 * when returning to the app on mobile, and captures Chrome Android's install prompt.
 */
export function usePwaLifecycle(): PwaLifecycleState {
  return useSyncExternalStore(subscribePwa, getPwaSnapshot, getPwaSnapshot);
}

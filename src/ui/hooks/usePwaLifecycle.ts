import { useCallback, useEffect, useRef, useState } from 'react';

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

/**
 * Registers the PWA Service Worker (`./sw.js`), polls for new builds when
 * returning to the app on mobile, and captures Chrome Android's install prompt.
 */
export function usePwaLifecycle(): PwaLifecycleState {
  const [updateReady, setUpdateReady] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadingRef = useRef(false);
  const hadControllerOnLoadRef = useRef<boolean>(
    typeof navigator !== 'undefined' && Boolean(navigator.serviceWorker?.controller)
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const isProdBuild = Boolean(
      (import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD
    );
    if (!isProdBuild || !('serviceWorker' in navigator)) {
      return () => {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }

    let activeRegistration: ServiceWorkerRegistration | null = null;
    let disposed = false;

    const handleControllerChange = () => {
      if (hadControllerOnLoadRef.current) {
        if (reloadingRef.current) {
          window.location.reload();
          return;
        }
        setUpdateReady(true);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((registration) => {
        if (disposed) return;
        activeRegistration = registration;
        registrationRef.current = registration;

        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          setUpdateReady(true);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
              setUpdateReady(true);
            }
          });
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

    return () => {
      disposed = true;
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', checkForUpdates);
      window.removeEventListener('online', checkForUpdates);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    reloadingRef.current = true;
    const waiting = registrationRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(() => window.location.reload(), 300);
      return;
    }
    window.location.reload();
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return outcome === 'accepted';
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  return {
    updateReady,
    installable: deferredPrompt !== null,
    applyUpdate,
    promptInstall,
  };
}

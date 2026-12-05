import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

interface PWAInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isInIframe: boolean;
  lastOutcome: InstallOutcome | null;
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function getUserAgentFlags() {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isInIframe: false };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  return { isIOS, isAndroid, isInIframe };
}

let pwaSnapshot: PWAInstallSnapshot = {
  deferredPrompt: null,
  isInstalled: checkIsStandalone(),
  ...getUserAgentFlags(),
  lastOutcome: null,
};

let pwaInitialized = false;
const pwaListeners = new Set<() => void>();

function notifyPWA() {
  pwaListeners.forEach((cb) => cb());
}

function setPWASnapshot(patch: Partial<PWAInstallSnapshot>) {
  pwaSnapshot = { ...pwaSnapshot, ...patch };
  notifyPWA();
}

export function initPWAInstall() {
  if (pwaInitialized || typeof window === 'undefined') return;
  pwaInitialized = true;

  const flags = getUserAgentFlags();
  setPWASnapshot({
    isInstalled: checkIsStandalone(),
    ...flags,
  });

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    setPWASnapshot({
      deferredPrompt: e as BeforeInstallPromptEvent,
      lastOutcome: null,
    });
  };

  const handleAppInstalled = () => {
    setPWASnapshot({
      isInstalled: true,
      deferredPrompt: null,
      lastOutcome: 'accepted',
    });
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  const handleDisplayModeChange = (event: MediaQueryListEvent) => {
    if (event.matches) {
      setPWASnapshot({
        isInstalled: true,
        deferredPrompt: null,
      });
    }
  };
  mediaQuery.addEventListener?.('change', handleDisplayModeChange);
}

export async function triggerPWAInstall(): Promise<InstallOutcome> {
  const promptEvent = pwaSnapshot.deferredPrompt;
  if (!promptEvent) {
    return 'unavailable';
  }
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      setPWASnapshot({
        isInstalled: true,
        deferredPrompt: null,
        lastOutcome: 'accepted',
      });
      return 'accepted';
    }
    setPWASnapshot({
      deferredPrompt: null,
      lastOutcome: 'dismissed',
    });
    return 'dismissed';
  } catch {
    return 'unavailable';
  }
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<PWAInstallSnapshot>(pwaSnapshot);

  useEffect(() => {
    initPWAInstall();
    const sync = () => setSnapshot({ ...pwaSnapshot });
    pwaListeners.add(sync);
    sync();
    return () => {
      pwaListeners.delete(sync);
    };
  }, []);

  return {
    isInstallable: Boolean(snapshot.deferredPrompt),
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    isAndroid: snapshot.isAndroid,
    isInIframe: snapshot.isInIframe,
    lastOutcome: snapshot.lastOutcome,
    install: triggerPWAInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

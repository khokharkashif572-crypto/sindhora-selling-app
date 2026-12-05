/// <reference types="vite-plugin-pwa/client" />
import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type ServiceWorkerStatus =
  | 'checking'
  | 'active'
  | 'offline-ready'
  | 'update-available'
  | 'unsupported';

interface SwSnapshot {
  status: ServiceWorkerStatus;
  offlineReady: boolean;
  needRefresh: boolean;
  lastCheckedAt: string | null;
}

let swSnapshot: SwSnapshot = {
  status:
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? 'checking'
      : 'unsupported',
  offlineReady: false,
  needRefresh: false,
  lastCheckedAt: null,
};

let initialized = false;
let registrationRef: ServiceWorkerRegistration | undefined;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function setSwSnapshot(patch: Partial<SwSnapshot>) {
  swSnapshot = { ...swSnapshot, ...patch };
  notifyListeners();
}

export function initServiceWorker() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!('serviceWorker' in navigator)) {
    setSwSnapshot({ status: 'unsupported' });
    return;
  }

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      setSwSnapshot({
        status: 'update-available',
        needRefresh: true,
        lastCheckedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    },
    onOfflineReady() {
      setSwSnapshot({
        status: 'offline-ready',
        offlineReady: true,
        lastCheckedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    },
    onRegisteredSW(_swUrl, registration) {
      registrationRef = registration;
      setSwSnapshot({
        status: swSnapshot.needRefresh
          ? 'update-available'
          : swSnapshot.offlineReady
          ? 'offline-ready'
          : 'active',
        lastCheckedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      if (registration) {
        window.setInterval(() => {
          void registration.update().catch(() => {});
        }, 30 * 60 * 1000);
      }
    },
    onRegisterError() {
      if (navigator.serviceWorker.controller) {
        setSwSnapshot({ status: 'active' });
      } else {
        setSwSnapshot({ status: 'unsupported' });
      }
    },
  });

  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        await Promise.all(
          registrations
            .filter((reg) => {
              const scriptUrl =
                reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
              return scriptUrl.includes('dev-sw.js') || scriptUrl.includes('pwabuilder-sw.js');
            })
            .map((reg) => reg.unregister().catch(() => false))
        );
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter(
                (key) =>
                  key.startsWith('workbox-') ||
                  key.startsWith('sindhora-pwabuilder') ||
                  key === 'sindhora-static-resources'
              )
              .map((key) => caches.delete(key).catch(() => false))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        setSwSnapshot({
          status: 'active',
          offlineReady: false,
          lastCheckedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
      });
  }
}

export async function applyServiceWorkerUpdate() {
  if (updateSWFn) {
    await updateSWFn(true);
    setSwSnapshot({ needRefresh: false, status: 'offline-ready' });
  }
}

export async function checkServiceWorkerUpdates(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = registrationRef || (await navigator.serviceWorker.getRegistration());
    if (reg) {
      registrationRef = reg;
      await reg.update();
    }
    setSwSnapshot({
      lastCheckedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: swSnapshot.needRefresh
        ? 'update-available'
        : swSnapshot.offlineReady
        ? 'offline-ready'
        : 'active',
    });
  } catch {
    // ignore background update check failures
  }
}

export function dismissServiceWorkerRefresh() {
  setSwSnapshot({
    needRefresh: false,
    status: swSnapshot.offlineReady ? 'offline-ready' : 'active',
  });
}

export function useServiceWorker() {
  const [snapshot, setSnapshot] = useState<SwSnapshot>(swSnapshot);

  useEffect(() => {
    initServiceWorker();
    const sync = () => setSnapshot({ ...swSnapshot });
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return {
    swStatus: snapshot.status,
    offlineReady: snapshot.offlineReady,
    needRefresh: snapshot.needRefresh,
    lastCheckedAt: snapshot.lastCheckedAt,
    updateServiceWorker: applyServiceWorkerUpdate,
    checkForUpdates: checkServiceWorkerUpdates,
    dismissRefresh: dismissServiceWorkerRefresh,
  };
}

'use client';

import { useState, useEffect, useCallback } from 'react';

interface PWAState {
  isOnline: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  swStatus: 'loading' | 'registered' | 'error' | 'unsupported';
  swUpdateAvailable: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export function usePWA() {
  const [state, setState] = useState<PWAState>({
    isOnline: true,
    isInstallable: false,
    isInstalled: false,
    swStatus: 'loading',
    swUpdateAvailable: false,
  });

  // Service Worker kaydı
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Online/Offline durumu
    setState(prev => ({ ...prev, isOnline: navigator.onLine }));

    const handleOnline = () => setState(prev => ({ ...prev, isOnline: true }));
    const handleOffline = () => setState(prev => ({ ...prev, isOnline: false }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Service Worker desteği kontrol et
    if (!('serviceWorker' in navigator)) {
      setState(prev => ({ ...prev, swStatus: 'unsupported' }));
      return;
    }

    // Gerçek uygulamada bu kısım SW'yi kaydeder
    // Şimdilik simüle ediyoruz - kod örneği sunumda gösterilebilir
    const isPreviewEnv = window.location.hostname.includes('vusercontent.net');
    
    if (isPreviewEnv) {
      // Preview ortamında SW simüle et
      console.log('[PWA] Demo mode: Service Worker simulated (preview environment)');
      setState(prev => ({ ...prev, swStatus: 'registered' }));
    } else {
      // Gerçek ortamda SW kaydet
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('[PWA] Service Worker registered:', registration.scope);
          setState(prev => ({ ...prev, swStatus: 'registered' }));

          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  setState(prev => ({ ...prev, swUpdateAvailable: true }));
                }
              });
            }
          });
        })
        .catch((error) => {
          console.error('[PWA] Service Worker registration failed:', error);
          setState(prev => ({ ...prev, swStatus: 'error' }));
        });

      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'SYNC_REQUIRED') {
          window.dispatchEvent(new CustomEvent('pwa-sync-required'));
        }
      });
    }

    // PWA kurulum prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      setState(prev => ({ ...prev, isInstallable: true }));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Zaten kurulu mu kontrol et
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setState(prev => ({ ...prev, isInstalled: true }));
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // PWA kurulum fonksiyonu
  const installPWA = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    
    if (outcome === 'accepted') {
      setState(prev => ({ ...prev, isInstallable: false, isInstalled: true }));
      return true;
    }
    return false;
  }, []);

  // Service Worker güncelle
  const updateSW = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return;

    const registration = await navigator.serviceWorker.ready;
    if (registration.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  }, []);

  return {
    ...state,
    installPWA,
    updateSW,
  };
}

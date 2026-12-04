import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export type PwaInstallMode = 'installed' | 'native' | 'ios-guide' | 'manual-guide';

export interface PwaInstallInput {
  isStandalone: boolean;
  hasDeferredPrompt: boolean;
  userAgent: string;
  maxTouchPoints: number;
}

/**
 * Pure PWA install capability classifier (unit-testable without DOM).
 */
export function classifyPwaInstallState(input: PwaInstallInput): PwaInstallMode {
  if (input.isStandalone) return 'installed';
  if (input.hasDeferredPrompt) return 'native';

  const ua = input.userAgent;
  const isIphoneOrIpod = /iPhone|iPod/i.test(ua);
  const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && input.maxTouchPoints > 1);
  if (isIphoneOrIpod || isIpad) {
    return 'ios-guide';
  }
  return 'manual-guide';
}

// Module-level store so beforeinstallprompt fired during boot preloader is NEVER missed!
let deferredPromptEvent: BeforeInstallPromptEvent | null = null;
let installedByEvent = false;
let listenersInitialized = false;
const subscribers = new Set<() => void>();

function notifySubscribers(): void {
  for (const fn of subscribers) {
    fn();
  }
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  if (installedByEvent) return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches
    ) {
      return true;
    }
  }
  return false;
}

export function initPwaListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPromptEvent = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    installedByEvent = true;
    deferredPromptEvent = null;
    notifySubscribers();
  });
}

function readMode(): PwaInstallMode {
  if (typeof window === 'undefined') return 'manual-guide';
  return classifyPwaInstallState({
    isStandalone: isRunningStandalone(),
    hasDeferredPrompt: deferredPromptEvent !== null,
    userAgent: navigator.userAgent || '',
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
  });
}

export interface UsePwaInstallResult {
  mode: PwaInstallMode;
  isPrompting: boolean;
  promptNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export function usePwaInstall(): UsePwaInstallResult {
  const [mode, setMode] = useState<PwaInstallMode>(() => {
    initPwaListeners();
    return readMode();
  });
  const [isPrompting, setIsPrompting] = useState(false);

  useEffect(() => {
    initPwaListeners();
    const sync = () => setMode(readMode());
    subscribers.add(sync);
    sync();

    const mqStandalone =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const mqFullscreen =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: fullscreen)')
        : null;
    mqStandalone?.addEventListener?.('change', sync);
    mqFullscreen?.addEventListener?.('change', sync);

    return () => {
      subscribers.delete(sync);
      mqStandalone?.removeEventListener?.('change', sync);
      mqFullscreen?.removeEventListener?.('change', sync);
    };
  }, []);

  const promptNativeInstall = useCallback(async () => {
    const promptEvt = deferredPromptEvent;
    if (!promptEvt) return 'unavailable';
    setIsPrompting(true);
    try {
      await promptEvt.prompt();
      const choice = await promptEvt.userChoice;
      if (choice.outcome === 'accepted') {
        installedByEvent = true;
      }
      deferredPromptEvent = null;
      notifySubscribers();
      return choice.outcome;
    } catch {
      return 'dismissed';
    } finally {
      setIsPrompting(false);
    }
  }, []);

  return { mode, isPrompting, promptNativeInstall };
}

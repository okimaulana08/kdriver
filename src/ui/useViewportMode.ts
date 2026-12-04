import { useEffect, useState } from 'react';

export interface ViewportMode {
  width: number;
  height: number;
  isPortraitMobile: boolean;
  isMobileLandscape: boolean;
  isCompactHeight: boolean;
  isTouchDevice: boolean;
  showTouchControls: boolean;
}

/**
 * Pure viewport classifier (unit-testable without DOM).
 * Preserves Desktop (>= 1024px wide AND > 540px tall) 100% unchanged while
 * detecting portrait phones and mobile/compact landscape devices cleanly.
 */
export function classifyViewport(
  width: number,
  height: number,
  isTouchDevice: boolean
): ViewportMode {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const isPortrait = safeH > safeW;
  const isPortraitMobile = isPortrait && safeW < 768;
  const isCompactHeight = safeH <= 540;
  const isMobileLandscape = !isPortrait && (isCompactHeight || safeW < 1024);
  const showTouchControls = isTouchDevice || isMobileLandscape;

  return {
    width: safeW,
    height: safeH,
    isPortraitMobile,
    isMobileLandscape,
    isCompactHeight,
    isTouchDevice,
    showTouchControls,
  };
}

function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
    const finePrimary = window.matchMedia('(pointer: fine)').matches;
    // Pure touch phones/tablets have coarse primary pointer without fine mouse pointer;
    // Windows touchscreen laptops have fine primary pointer and stay in Desktop KBM HUD at >=1024px.
    if (coarsePrimary && !finePrimary) return true;
    if (finePrimary) return false;
  }
  return typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0;
}

function readViewportMode(): ViewportMode {
  if (typeof window === 'undefined') {
    return classifyViewport(1280, 720, false);
  }
  const vv = window.visualViewport;
  const w = vv ? vv.width : window.innerWidth;
  const h = vv ? vv.height : window.innerHeight;
  return classifyViewport(w, h, detectTouchCapability());
}

/**
 * Reactive viewport classification hook listening to resize, orientationchange, and visualViewport.
 * Only triggers React state update when classified dimensions or mode flags actually change.
 */
export function useViewportMode(): ViewportMode {
  const [mode, setMode] = useState<ViewportMode>(readViewportMode);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const sync = () => {
      const next = readViewportMode();
      setMode((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.isPortraitMobile === next.isPortraitMobile &&
        prev.isMobileLandscape === next.isMobileLandscape &&
        prev.isCompactHeight === next.isCompactHeight &&
        prev.isTouchDevice === next.isTouchDevice
          ? prev
          : next
      );
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, []);

  return mode;
}

/**
 * Requests fullscreen + landscape lock on supported mobile browsers (fails silently where unsupported, e.g. iOS Safari).
 */
export async function requestLandscapeFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && typeof docEl.requestFullscreen === 'function') {
      await docEl.requestFullscreen();
    }
  } catch {
    // Fullscreen may be unavailable on iOS Safari or blocked outside user gesture.
  }
  try {
    const orient = screen?.orientation as
      | (ScreenOrientation & { lock?: (type: string) => Promise<void> })
      | undefined;
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Orientation lock is only supported on Android Chrome / PWA fullscreen.
  }
}

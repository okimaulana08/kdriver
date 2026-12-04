import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classifyPwaInstallState } from '../ui/usePwaInstall';

describe('PWA Manifest, Icons, Service Worker & Install State Classifier', () => {
  const publicDir = resolve(process.cwd(), 'public');

  it('ships a WebAPK-safe standalone manifest.webmanifest with all icon files present on disk', () => {
    const manifestPath = resolve(publicDir, 'manifest.webmanifest');
    expect(existsSync(manifestPath)).toBe(true);

    const raw = readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(raw) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      display_override?: string[];
      orientation: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    };

    expect(manifest.short_name).toBe('K-DRIVER');
    expect(manifest.start_url).toBe('/');
    // Android WebAPK requires standalone + orientation: any (fullscreen+landscape breaks WebAPK Activity launch)
    expect(manifest.display).toBe('standalone');
    expect(manifest.display_override).toEqual(['standalone', 'minimal-ui']);
    expect(manifest.orientation).toBe('any');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifest.icons) {
      const rel = icon.src.replace(/^\//, '');
      const fullPath = resolve(publicDir, rel);
      expect(existsSync(fullPath)).toBe(true);
      expect(statSync(fullPath).size).toBeGreaterThan(1000);
    }

    const appleIcon = resolve(publicDir, 'icons/apple-touch-icon.png');
    expect(existsSync(appleIcon)).toBe(true);
    expect(statSync(appleIcon).size).toBeGreaterThan(1000);
  });

  it('ships public/sw.js with install, activate, fetch handlers, and bypasses manifest caching', () => {
    const swPath = resolve(publicDir, 'sw.js');
    expect(existsSync(swPath)).toBe(true);
    const sw = readFileSync(swPath, 'utf-8');
    expect(sw).toContain("addEventListener('install'");
    expect(sw).toContain("addEventListener('activate'");
    expect(sw).toContain("addEventListener('fetch'");
    expect(sw).toContain('skipWaiting');
    expect(sw).toContain("url.pathname === '/manifest.webmanifest'");
  });

  it('classifies installed standalone, native prompt, iOS Safari, and manual install modes accurately', () => {
    expect(
      classifyPwaInstallState({
        isStandalone: true,
        hasDeferredPrompt: true,
        userAgent: 'Mozilla/5.0 Chrome/126.0',
        maxTouchPoints: 5,
      })
    ).toBe('installed');

    expect(
      classifyPwaInstallState({
        isStandalone: false,
        hasDeferredPrompt: true,
        userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile',
        maxTouchPoints: 5,
      })
    ).toBe('native');

    expect(
      classifyPwaInstallState({
        isStandalone: false,
        hasDeferredPrompt: false,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
        maxTouchPoints: 5,
      })
    ).toBe('ios-guide');

    expect(
      classifyPwaInstallState({
        isStandalone: false,
        hasDeferredPrompt: false,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
        maxTouchPoints: 5,
      })
    ).toBe('ios-guide');

    expect(
      classifyPwaInstallState({
        isStandalone: false,
        hasDeferredPrompt: false,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0',
        maxTouchPoints: 0,
      })
    ).toBe('manual-guide');
  });
});

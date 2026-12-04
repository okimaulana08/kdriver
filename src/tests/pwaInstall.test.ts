import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classifyPwaInstallState } from '../ui/usePwaInstall';

describe('VitePWA Config, Icons, Vercel Headers & Install State Classifier', () => {
  const rootDir = process.cwd();
  const publicDir = resolve(rootDir, 'public');

  it('configures WebAPK-safe VitePWA manifest (standalone + orientation any + fresh WebAPK id) and ships all PNG icons', () => {
    const viteCfg = readFileSync(resolve(rootDir, 'vite.config.ts'), 'utf-8');
    expect(viteCfg).toContain('VitePWA(');
    expect(viteCfg).toContain("registerType: 'autoUpdate'");
    expect(viteCfg).toContain("display: 'standalone'");
    expect(viteCfg).toContain("orientation: 'any'");
    expect(viteCfg).toContain("start_url: '/?source=pwa'");
    expect(viteCfg).toContain("id: '/?app=kdriver-v2'");
    expect(viteCfg).toContain("navigateFallback: '/index.html'");

    const requiredIcons = [
      'icons/icon-192.png',
      'icons/icon-512.png',
      'icons/icon-512-maskable.png',
      'icons/apple-touch-icon.png',
    ];
    for (const rel of requiredIcons) {
      const fullPath = resolve(publicDir, rel);
      expect(existsSync(fullPath)).toBe(true);
      expect(statSync(fullPath).size).toBeGreaterThan(1000);
    }
  });

  it('configures vercel.json to exclude Workbox/PWA files from SPA rewrites and disable SW/manifest stale caching', () => {
    const vercelRaw = readFileSync(resolve(rootDir, 'vercel.json'), 'utf-8');
    const vercel = JSON.parse(vercelRaw) as {
      rewrites: Array<{ source: string; destination: string }>;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    const spaRewrite = vercel.rewrites[0]?.source ?? '';
    expect(spaRewrite).toContain('workbox-');
    expect(spaRewrite).toContain('manifest');
    expect(spaRewrite).toContain('registerSW');

    const manifestHeader = vercel.headers.find((h) => h.source.includes('manifest'));
    expect(manifestHeader).toBeDefined();
    expect(
      manifestHeader?.headers.some(
        (kv) => kv.key === 'Cache-Control' && kv.value.includes('max-age=0')
      )
    ).toBe(true);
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
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
        maxTouchPoints: 5,
      })
    ).toBe('ios-guide');

    expect(
      classifyPwaInstallState({
        isStandalone: false,
        hasDeferredPrompt: false,
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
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

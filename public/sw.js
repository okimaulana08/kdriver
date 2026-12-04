/* Project K-DRIVER — Lightweight PWA Service Worker (v1)
 * - HTML navigations: Network-First (always pulls fresh Vercel deploy when online; falls back to cached shell offline)
 * - Static hashed bundles, icons, draco decoders & 3D game assets: Cache-First on-demand (avoids 22MB install precache bloat)
 */
const SHELL_CACHE = 'kdriver-shell-v1';
const RUNTIME_CACHE = 'kdriver-runtime-v1';
const VALID_CACHES = [SHELL_CACHE, RUNTIME_CACHE];

const PRECACHE_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_SHELL))
      .catch(() => {
        // Ignore transient offline precache errors during install
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!VALID_CACHES.includes(key)) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache the service worker itself
  if (url.pathname === '/sw.js') return;

  // HTML / SPA navigations -> Network-First so new deployments load immediately
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/')))
    );
    return;
  }

  // Static runtime assets (JS/CSS chunks, Draco, icons, textures, models) -> Cache-First on-demand
  const isCacheableAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/draco/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest';

  if (isCacheableAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.status === 200) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});

/* Project K-DRIVER — WebAPK-Safe PWA Service Worker (v2)
 * - HTML navigations: Network-First (always loads fresh deploy when online; offline cached fallback)
 * - manifest.webmanifest & sw.js: Always bypass Cache-First so Android WebAPK updates reliably
 * - Static hashed bundles, Draco decoders, icons & 3D assets: Cache-First on-demand
 */
const SHELL_CACHE = 'kdriver-shell-v2';
const RUNTIME_CACHE = 'kdriver-runtime-v2';
const VALID_CACHES = [SHELL_CACHE, RUNTIME_CACHE];

const PRECACHE_SHELL = [
  '/',
  '/index.html',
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

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // Never intercept service worker, manifest, or Vite dev internals
  if (
    url.pathname === '/sw.js' ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // HTML / SPA navigations -> Network-First so new deployments & WebAPK launches never hang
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

  // Static runtime assets (hashed JS/CSS chunks, Draco, icons, textures, models) -> Cache-First on-demand
  const isCacheableAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/draco/') ||
    url.pathname.startsWith('/icons/');

  if (isCacheableAsset) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && response.ok && response.status === 200) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
        })
      )
    );
  }
});

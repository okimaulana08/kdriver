import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      devOptions: {
        enabled: true,
        type: 'module',
      },
      includeAssets: [
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-512-maskable.png',
      ],
      manifest: {
        id: '/?app=kdriver-v2',
        name: 'Project K-DRIVER: Elemental Rider 3D',
        short_name: 'K-DRIVER',
        description:
          '3D WebGL Tokusatsu Action Fighting Game — Henshin, 10 Elemental Forms, Contract Beasts & Eclipse Sanctum Boss Rush.',
        theme_color: '#020617',
        background_color: '#020617',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        lang: 'en',
        scope: '/',
        start_url: '/?source=pwa',
        categories: ['games', 'entertainment'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html}'],
        globIgnores: ['**/assets/models/**', '**/assets/textures/**', '**/draco/**'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/assets\//, /^\/draco\//, /^\/icons\//],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/textures\/.*\.(?:jpg|jpeg|png|webp)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'kdriver-textures-v1',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /\/(?:assets\/models|draco)\/.*\.(?:glb|wasm|js)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'kdriver-3d-assets-v1',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'kdriver-fonts-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat'],
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
          motion: ['framer-motion'],
          howler: ['howler'],
        },
      },
    },
  },
});

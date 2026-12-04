import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import { App } from './App';
import { initPwaListeners } from './ui/usePwaInstall';

initPwaListeners();

// Purge legacy manual Service Worker caches so Workbox VitePWA starts 100% clean
if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches.delete('kdriver-shell-v1').catch(() => {});
  window.caches.delete('kdriver-shell-v2').catch(() => {});
  window.caches.delete('kdriver-runtime-v1').catch(() => {});
  window.caches.delete('kdriver-runtime-v2').catch(() => {});
}

// Register VitePWA Workbox Service Worker with autoUpdate (skipWaiting + clientsClaim)
// matching the proven mobile WebAPK setup used across Starlight Chasers & Synthesia Grimoire.
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, reg) {
    if (reg) {
      void reg.update().catch(() => {});
    }
  },
});

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { usePwaInstall } from './usePwaInstall';

interface PwaInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Tokusatsu K-DRIVER PWA Install Trigger:
 * - Automatically hides when already running as an installed Standalone/Fullscreen PWA.
 * - Triggers native 1-click OS install dialog when Chrome/Edge/Android provides `beforeinstallprompt`.
 * - Falls back to a crisp 2-step install modal for iOS Safari ("Add to Home Screen") or manual browser install.
 */
export function PwaInstallButton({
  compact = false,
  fullWidth = false,
  className = '',
}: PwaInstallButtonProps) {
  const { mode, isPrompting, promptNativeInstall } = usePwaInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (mode === 'installed') return null;

  const isNativeReady = mode === 'native';
  const isIos = mode === 'ios-guide';

  const handleClick = async () => {
    if (isNativeReady) {
      const outcome = await promptNativeInstall();
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        disabled={isPrompting}
        onClick={() => {
          void handleClick();
        }}
        title="Install Project K-DRIVER as Fullscreen App (PWA)"
        aria-label="Install PWA App"
        className={`game-chamfer-sm relative flex cursor-pointer items-center justify-center gap-1.5 font-game-display font-black tracking-wider uppercase transition-all active:scale-95 disabled:opacity-50 ${
          fullWidth ? 'w-full px-4 py-2.5 text-[11px]' : compact ? 'h-7 px-2 text-[8.5px]' : 'px-2.5 py-1.5 text-[10px]'
        } ${
          isNativeReady
            ? 'bg-gradient-to-r from-cyan-500/30 to-emerald-500/25 text-cyan-200 ring-1 ring-cyan-300/75 shadow-[0_0_16px_rgba(34,211,238,0.35)] hover:from-cyan-500/45 hover:to-emerald-500/40'
            : 'bg-slate-900/90 text-cyan-300 ring-1 ring-cyan-400/40 hover:bg-slate-800 hover:text-white'
        } ${className}`}
      >
        <svg
          width={compact ? 11 : 13}
          height={compact ? 11 : 13}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0"
        >
          <path d="M12 3v12" />
          <path d="m7 11 5 5 5-5" />
          <path d="M4 20h16" />
        </svg>
        <span className="whitespace-nowrap">
          {isPrompting ? 'INSTALLING...' : compact ? 'INSTALL' : 'INSTALL APP'}
        </span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Project K-DRIVER PWA"
            onClick={() => setShowGuide(false)}
            className="font-game-ui fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="game-chamfer game-panel-bezel relative w-full max-w-md border border-cyan-400/45 p-4 text-left shadow-[0_0_40px_rgba(6,182,212,0.28)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icons/icon-192.png"
                    alt="K-DRIVER App Icon"
                    className="h-10 w-10 rounded-lg ring-1 ring-cyan-400/50"
                  />
                  <div>
                    <span className="font-game-display text-[8.5px] font-black tracking-[0.24em] text-cyan-300 uppercase">
                      PWA FULLSCREEN INSTALL
                    </span>
                    <h3 className="font-game-display text-sm font-black tracking-wide text-white uppercase italic">
                      INSTALL PROJECT K-DRIVER
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Tutup"
                  className="game-chamfer-sm cursor-pointer bg-slate-900 px-2 py-1 font-mono text-xs font-black text-slate-300 ring-1 ring-white/15 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {isIos ? (
                <ol className="mt-3 space-y-2 text-xs text-slate-200">
                  <li className="game-chamfer-sm bg-slate-950/80 px-3 py-2 ring-1 ring-white/10">
                    <strong className="text-cyan-300">1.</strong> Ketuk ikon{' '}
                    <strong className="text-white">Share (⬆)</strong> pada toolbar Safari.
                  </li>
                  <li className="game-chamfer-sm bg-slate-950/80 px-3 py-2 ring-1 ring-white/10">
                    <strong className="text-cyan-300">2.</strong> Pilih{' '}
                    <strong className="text-amber-300">&ldquo;Add to Home Screen&rdquo;</strong>{' '}
                    / <strong className="text-amber-300">&ldquo;Tambah ke Layar Utama&rdquo;</strong>, lalu ketuk{' '}
                    <strong className="text-white">Add</strong>.
                  </li>
                </ol>
              ) : (
                <ol className="mt-3 space-y-2 text-xs text-slate-200">
                  <li className="game-chamfer-sm bg-slate-950/80 px-3 py-2 ring-1 ring-white/10">
                    <strong className="text-cyan-300">Android Chrome / Edge:</strong> Ketuk menu{' '}
                    <strong className="text-white">⋮</strong> di pojok kanan atas browser → pilih{' '}
                    <strong className="text-amber-300">&ldquo;Install app&rdquo;</strong> /{' '}
                    <strong className="text-amber-300">&ldquo;Tambahkan ke layar utama&rdquo;</strong>.
                  </li>
                  <li className="game-chamfer-sm bg-slate-950/80 px-3 py-2 ring-1 ring-white/10">
                    <strong className="text-cyan-300">Desktop Chrome / Edge:</strong> Klik ikon{' '}
                    <strong className="text-amber-300">Install (⊕)</strong> di sisi kanan address bar.
                  </li>
                </ol>
              )}

              <p className="mt-2.5 text-[10px] leading-relaxed text-slate-400">
                Mode aplikasi terpasang membuka arena dalam layar penuh Landscape tanpa address bar browser dan menyimpan aset 3D lebih cepat.
              </p>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="game-skew-cta mt-3 w-full cursor-pointer bg-gradient-to-r from-cyan-500 to-rose-500 py-2 font-game-display text-[11px] font-black tracking-[0.2em] text-white uppercase italic"
              >
                MENGERTI // SIAP HENSHIN
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

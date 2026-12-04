import { motion } from 'framer-motion';
import { PwaInstallButton } from './PwaInstallButton';
import { requestLandscapeFullscreen } from './useViewportMode';

interface LandscapeGuardProps {
  visible: boolean;
}

/**
 * Tokusatsu K-DRIVER orientation prompt displayed on mobile devices held in Portrait mode.
 * Encourages rotating to Landscape and provides a 1-tap Fullscreen Landscape trigger on supported devices.
 */
export function LandscapeGuard({ visible }: LandscapeGuardProps) {
  if (!visible) return null;

  return (
    <div className="font-game-ui safe-inset-hud fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/96 px-6 text-center backdrop-blur-md select-none">
      {/* Subtle Cyber Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 45%, rgba(6,182,212,0.18) 0%, rgba(2,6,23,0.96) 72%), linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 34px 34px, 34px 34px',
        }}
      />

      <div className="game-chamfer game-panel-bezel relative z-10 flex w-full max-w-sm flex-col items-center border border-cyan-400/40 p-6 shadow-[0_0_40px_rgba(6,182,212,0.22)]">
        <span className="game-skew-cta bg-rose-600 px-3 py-0.5 font-game-display text-[9px] font-black tracking-[0.26em] text-white uppercase">
          K-DRIVER // DISPLAY SYNC
        </span>

        {/* Animated Phone Rotation Glyph */}
        <div className="relative my-6 flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/40" />
          <motion.div
            animate={{ rotate: [0, 0, -90, -90, 0] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut', times: [0, 0.2, 0.55, 0.8, 1] }}
            className="flex h-16 w-10 flex-col items-center justify-between rounded-lg border-2 border-cyan-300 bg-slate-900/90 p-1.5 shadow-[0_0_20px_rgba(34,211,238,0.45)]"
          >
            <span className="h-0.5 w-3 rounded-full bg-cyan-300/70" />
            <span className="font-game-display text-xs font-black text-rose-400 italic">K</span>
            <span className="h-1 w-1 rounded-full bg-cyan-300" />
          </motion.div>
        </div>

        <h2 className="font-game-display text-xl font-black tracking-wider text-white uppercase italic">
          PUTAR KE LANDSCAPE
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Project K-DRIVER dirancang untuk layar <strong className="text-cyan-300">Mobile Landscape</strong>{' '}
          agar arena 3D, Armory Hub, dan kontrol sentuh tampil penuh dan nyaman dimainkan.
        </p>

        <button
          type="button"
          onClick={() => {
            void requestLandscapeFullscreen();
          }}
          className="game-skew-cta mt-5 w-full cursor-pointer bg-gradient-to-r from-cyan-500 via-sky-500 to-rose-500 px-5 py-3 font-game-display text-xs font-black tracking-[0.2em] text-white uppercase italic shadow-[0_0_24px_rgba(6,182,212,0.45)] active:scale-95"
        >
          ⟳ FULLSCREEN LANDSCAPE
        </button>

        <PwaInstallButton fullWidth className="mt-2.5" />

        <p className="mt-3 text-[10px] tracking-[0.16em] text-slate-400 uppercase">
          ROTATE DEVICE 90° TO ENGAGE DRIVER
        </p>
      </div>
    </div>
  );
}

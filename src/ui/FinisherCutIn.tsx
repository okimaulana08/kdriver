import { useState } from 'react';
import { motion } from 'framer-motion';
import { getElementConfig } from '../game/data/elements';
import type { ElementId, RiderId } from '../game/types/schema';
import { useViewportMode } from './useViewportMode';

interface FinisherCutInProps {
  elementId: ElementId;
  finisherTitle: string;
  fromUltimate: boolean;
  riderId?: RiderId;
}

const CUTIN_VISOR_ART_URL = '/assets/textures/cutin_rider_visor.jpg';
const CUTIN_PHANTOM_VISOR_ART_URL = '/assets/textures/cutin_phantom_visor.jpg';

/** Calibrated CSS hue-rotate degrees from native Pyro Crimson -> each of the 10 Element palettes */
const CUTIN_HUE_ROTATE_DEG: Readonly<Record<ElementId, number>> = {
  pyro: 0,
  volt: 46,
  aqua: 196,
  terra: 26,
  aero: 162,
  flora: 118,
  solar: 22,
  lunar: 238,
  umbra: 276,
  lux: 48,
};

/**
 * Hybrid 3-Beat Tokusatsu Ultimate Finisher Overlay (3.5s GPU-accelerated CSS timeline, ZERO per-frame React re-renders):
 * - Beat 1 (0.00s - 1.45s): Full-screen slanted Tokusatsu Cut-In (diagonal speedlines + Ultimate Visor close-up + giant angled typography)
 * - Beat 2 (1.45s - 2.45s): Diagonal white-hot energy slash wipe + 2-frame Anime Impact Flash unveiling the Domain-Dimmed 3D Arena Climax!
 * - Beat 3 (2.45s - 3.50s): Sleek cinema letterbox bars framing the Back-Turned Rider Explosion Pose.
 */
export function FinisherCutIn({
  elementId,
  finisherTitle,
  fromUltimate,
  riderId = 'nexus',
}: FinisherCutInProps) {
  const [hasCustomArt, setHasCustomArt] = useState(true);
  const { isMobileLandscape } = useViewportMode();
  const cfg = getElementConfig(elementId);
  const isPhantom = riderId === 'phantom';
  const primary = isPhantom ? '#06b6d4' : cfg.primaryColor;
  const emissive = isPhantom ? '#67e8f9' : cfg.emissiveColor;
  const hueDeg = isPhantom ? 186 : CUTIN_HUE_ROTATE_DEG[elementId];

  const borderAccent = isPhantom ? '#22d3ee' : fromUltimate ? '#fde047' : emissive;
  const displayTitle = isPhantom
    ? finisherTitle
    : fromUltimate
      ? `OMEGA ${finisherTitle}`
      : finisherTitle;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none">
      {/* Beat 1 (0.0s - 1.08s): Full-Screen Slanted Tokusatsu Cut-In Stage */}
      <div
        className="animate-cutin-stage absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{
          background: fromUltimate
            ? `radial-gradient(ellipse at 52% 48%, #f59e0bcc 0%, ${primary}99 38%, #020617f6 76%, #020617 100%)`
            : `radial-gradient(ellipse at 52% 48%, ${primary}cc 0%, #030712f2 68%, #020617 100%)`,
        }}
      >
        {/* High-Velocity Diagonal Tokusatsu Speedlines */}
        <div className="animate-cutin-speedlines absolute inset-[-10%] opacity-70 mix-blend-screen" />

        {/* Grand Ultimate Form ONLY: Imperial Golden Reality-Shatter Prism Rays */}
        {fromUltimate && (
          <div
            className="absolute inset-0 opacity-55 mix-blend-screen"
            style={{
              background: `conic-gradient(from 18deg at 64% 48%, transparent 0deg, #fef08a88 12deg, transparent 26deg, ${emissive}77 64deg, transparent 84deg, #fde047aa 142deg, transparent 165deg, ${emissive}66 220deg, transparent 250deg, #fef08a99 310deg, transparent 340deg)`,
            }}
          />
        )}

        {/* Elemental Energy Bands Framing the Cut-In Strip */}
        <div
          className="absolute inset-x-[-8%] top-[14%] h-[72%] -skew-y-3 overflow-hidden border-y-4 shadow-[0_0_80px_rgba(0,0,0,0.9)]"
          style={{
            borderColor: borderAccent,
            background: fromUltimate
              ? `linear-gradient(105deg, #020617f8 0%, #78350f66 36%, ${primary}66 62%, #020617f8 100%)`
              : `linear-gradient(105deg, #020617f5 0%, ${primary}55 48%, #020617f5 100%)`,
            boxShadow: fromUltimate
              ? `0 0 95px #f59e0baa, 0 0 45px ${emissive}99, inset 0 0 110px #fde04755`
              : `0 0 60px ${emissive}88, inset 0 0 90px ${primary}66`,
          }}
        >
          {/* Grand Ultimate Form ONLY: Inner Imperial Gold Rail Trim */}
          {fromUltimate && (
            <div className="pointer-events-none absolute inset-x-0 top-2 bottom-2 z-20 border-y border-amber-200/70" />
          )}
          {/* Layer A: Dedicated Photorealistic UNIT-02 PHANTOM Cyber Visor OR UNIT-01 Ultimate Visor */}
          <div className="animate-cutin-visor absolute inset-0 flex items-center justify-center">
            {isPhantom && hasCustomArt ? (
              <div className="relative h-full w-full">
                <motion.img
                  src={CUTIN_PHANTOM_VISOR_ART_URL}
                  alt="UNIT-02 PHANTOM Visor Cut-In"
                  onError={() => setHasCustomArt(false)}
                  initial={{ scale: 1.18, x: 36, opacity: 0.75 }}
                  animate={{ scale: 1.03, x: 0, opacity: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full object-cover object-right md:object-center"
                  style={{
                    filter: 'contrast(1.14) saturate(1.18)',
                  }}
                />
                {/* Electric-Cyan + Crimson Cyber Back-Rim & Anamorphic Katana Glint */}
                <div
                  className="absolute inset-0 opacity-32 mix-blend-screen"
                  style={{
                    background:
                      'radial-gradient(circle at 68% 44%, #22d3ee 0%, rgba(244,63,94,0.35) 38%, transparent 62%)',
                  }}
                />
                <motion.div
                  initial={{ scaleX: 0.2, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 0.92 }}
                  transition={{ duration: 0.34, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 top-[43%] h-2 origin-right mix-blend-screen"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 4%, #22d3ee 36%, #ffffff 66%, #38bdf8 86%, transparent 100%)',
                    boxShadow: '0 0 36px #22d3ee, 0 0 72px #ffffff',
                  }}
                />
                <motion.div
                  initial={{ scaleX: 0.2, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 0.65 }}
                  transition={{ duration: 0.38, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 top-[46.5%] h-0.5 origin-right mix-blend-screen"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 14%, #f43f5e 48%, #ffffff 70%, transparent 94%)',
                  }}
                />
              </div>
            ) : isPhantom ? (
              <svg
                viewBox="0 0 1600 680"
                className="h-full w-full object-cover"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <radialGradient id="phantomEyeGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="30%" stopColor="#67e8f9" />
                    <stop offset="72%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="phantomHelmMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="48%" stopColor="#1e293b" />
                    <stop offset="100%" stopColor="#020617" />
                  </linearGradient>
                  <linearGradient id="phantomBladeCrest" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#67e8f9" />
                    <stop offset="50%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                  <pattern id="phantomHexEye" width="16" height="14" patternUnits="userSpaceOnUse">
                    <polygon
                      points="8,0 16,3.5 16,10.5 8,14 0,10.5 0,3.5"
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity="0.4"
                      strokeWidth="1.2"
                    />
                  </pattern>
                </defs>

                {/* Cyber Clock-Up Radial Backburst + Diagonal Katana Slash Scars */}
                <circle cx="1040" cy="340" r="440" fill="url(#phantomEyeGlow)" opacity="0.34" />
                <polygon points="320,640 1560,55 1600,90 360,675" fill="#22d3ee" opacity="0.32" />
                <polygon points="440,35 1540,610 1510,645 410,70" fill="#f43f5e" opacity="0.28" />

                {/* Sleek Angular UNIT-02 PHANTOM Obsidian-Silver Helmet + Razor Cyber V-Crest */}
                <g transform="translate(150, 0)">
                  <polygon
                    points="575,55 1205,55 1295,305 1130,630 650,630 485,305"
                    fill="url(#phantomHelmMetal)"
                    stroke="#22d3ee"
                    strokeWidth="3.5"
                    strokeOpacity="0.72"
                  />
                  {/* Metallic Silver Cheek & Brow Blades */}
                  <polygon
                    points="520,220 710,275 660,545 505,335"
                    fill="#334155"
                    stroke="#94a3b8"
                    strokeWidth="2"
                  />
                  <polygon
                    points="1260,220 1070,275 1120,545 1275,335"
                    fill="#334155"
                    stroke="#94a3b8"
                    strokeWidth="2"
                  />
                  {/* Sharp Twin Cyber-Fox / Katana V-Crest */}
                  <polygon
                    points="890,265 615,28 710,36 890,178 1070,36 1165,28"
                    fill="url(#phantomBladeCrest)"
                  />
                  {/* Glowing Crimson Core Diamond */}
                  <polygon
                    points="890,176 922,240 890,302 858,240"
                    fill="#f43f5e"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  {/* Razor Slanted Electric-Cyan Compound Visor Eyes */}
                  <polygon
                    points="555,235 848,308 820,418 615,388"
                    fill="url(#phantomEyeGlow)"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  <polygon points="555,235 848,308 820,418 615,388" fill="url(#phantomHexEye)" />
                  <polygon
                    points="1225,235 932,308 960,418 1165,388"
                    fill="url(#phantomEyeGlow)"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  <polygon points="1225,235 932,308 960,418 1165,388" fill="url(#phantomHexEye)" />
                  {/* Sleek Cyber Mask Respirator */}
                  <polygon
                    points="755,465 890,515 1025,465 985,595 890,625 795,595"
                    fill="#020617"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    strokeOpacity="0.7"
                  />
                  <line x1="825" y1="500" x2="845" y2="585" stroke="#22d3ee" strokeWidth="3.5" />
                  <line x1="890" y1="515" x2="890" y2="608" stroke="#f43f5e" strokeWidth="4" />
                  <line x1="955" y1="500" x2="935" y2="585" stroke="#22d3ee" strokeWidth="3.5" />
                  {/* Blinding Cyan + Crimson Anamorphic Katana Glint */}
                  <rect x="220" y="336" width="1340" height="8" fill="#ffffff" opacity="0.82" />
                  <rect x="340" y="326" width="1100" height="28" fill="#22d3ee" opacity="0.38" />
                </g>
              </svg>
            ) : hasCustomArt ? (
              <div className="relative h-full w-full">
                <img
                  src={CUTIN_VISOR_ART_URL}
                  alt="Ultimate Rider Visor Cut-In"
                  onError={() => setHasCustomArt(false)}
                  className="h-full w-full object-cover object-right md:object-center"
                  style={{
                    filter:
                      hueDeg === 0
                        ? 'contrast(1.12) saturate(1.12)'
                        : `hue-rotate(${hueDeg}deg) contrast(1.14) saturate(1.22)`,
                  }}
                />
                {/* Subtle Elemental Back-Rim & Spark Accent (plus Imperial Gold Anamorphic Flare in Ultimate Form!) */}
                <div
                  className="absolute inset-0 mix-blend-screen opacity-28"
                  style={{
                    background: `radial-gradient(circle at 66% 45%, ${emissive} 0%, transparent 52%)`,
                  }}
                />
                {fromUltimate && (
                  <>
                    <div
                      className="absolute inset-x-0 top-[44%] h-2.5 mix-blend-screen opacity-90"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 5%, #fde047 38%, #ffffff 64%, #f59e0b 85%, transparent 100%)',
                        boxShadow: '0 0 38px #fde047, 0 0 72px #ffffff',
                      }}
                    />
                    <div
                      className="absolute inset-x-0 top-[47%] h-1 mix-blend-screen opacity-75"
                      style={{
                        background: `linear-gradient(90deg, transparent 10%, ${emissive} 50%, #ffffff 68%, transparent 95%)`,
                      }}
                    />
                  </>
                )}
              </div>
            ) : (
              <svg
                viewBox="0 0 1600 680"
                className="h-full w-full object-cover"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <radialGradient id={`eyeGlow-${elementId}`} cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="32%" stopColor={emissive} />
                    <stop offset="78%" stopColor={primary} />
                    <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id={`helmMetal-${elementId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="45%" stopColor={primary} stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#020617" />
                  </linearGradient>
                  <linearGradient id={`goldCrest-${elementId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fef08a" />
                  </linearGradient>
                  <pattern
                    id={`hexEye-${elementId}`}
                    width="18"
                    height="16"
                    patternUnits="userSpaceOnUse"
                  >
                    <polygon
                      points="9,0 18,4 18,12 9,16 0,12 0,4"
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                    />
                  </pattern>
                </defs>

                {/* Dramatic Backburst Halo */}
                <circle cx="980" cy="340" r="420" fill={`url(#eyeGlow-${elementId})`} opacity="0.35" />

                {/* Angular Tokusatsu Helmet Armor Plates (Hero Right-Offset Portrait Composition) */}
                <g transform="translate(110, 0)">
                  {/* Outer Helmet Brow & Cheek Silhouette */}
                  <polygon
                    points="540,40 1240,40 1320,310 1160,640 620,640 460,310"
                    fill={`url(#helmMetal-${elementId})`}
                    stroke={emissive}
                    strokeWidth="3"
                    strokeOpacity="0.55"
                  />
                  {/* Swept Golden Kuuga/Ultimate Horn Crest */}
                  <polygon
                    points="890,260 660,55 745,55 890,185 1035,55 1120,55"
                    fill={`url(#goldCrest-${elementId})`}
                    opacity="0.92"
                  />
                  {/* Central Forehead O-Signal Gem */}
                  <polygon
                    points="890,192 924,250 890,304 856,250"
                    fill="#ffffff"
                    stroke={emissive}
                    strokeWidth="4"
                  />

                  {/* Left Compound Eye Visor */}
                  <polygon
                    points="565,245 842,300 818,430 612,410"
                    fill={`url(#eyeGlow-${elementId})`}
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  <polygon
                    points="565,245 842,300 818,430 612,410"
                    fill={`url(#hexEye-${elementId})`}
                  />

                  {/* Right Compound Eye Visor */}
                  <polygon
                    points="1215,245 938,300 962,430 1168,410"
                    fill={`url(#eyeGlow-${elementId})`}
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  <polygon
                    points="1215,245 938,300 962,430 1168,410"
                    fill={`url(#hexEye-${elementId})`}
                  />

                  {/* Crusher Jaw / Vent Lines */}
                  <polygon
                    points="740,475 890,520 1040,475 1000,595 890,625 780,595"
                    fill="#0f172a"
                    stroke="#94a3b8"
                    strokeWidth="2.5"
                    strokeOpacity="0.6"
                  />
                  <line x1="820" y1="505" x2="840" y2="590" stroke={emissive} strokeWidth="3" strokeOpacity="0.65" />
                  <line x1="890" y1="520" x2="890" y2="610" stroke={emissive} strokeWidth="3.5" strokeOpacity="0.8" />
                  <line x1="960" y1="505" x2="940" y2="590" stroke={emissive} strokeWidth="3" strokeOpacity="0.65" />

                  {/* Intense Anamorphic Visor Lens Flare Streaks */}
                  <rect x="260" y="338" width="1260" height="7" fill="#ffffff" opacity="0.72" />
                  <rect x="420" y="330" width="940" height="22" fill={emissive} opacity="0.34" />
                </g>
              </svg>
            )}
          </div>

          {/* Dark Left Scrim so Angled Giant Typography Always Reads Razor-Sharp */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/55 to-transparent" />

          {/* Diagonal Tokusatsu Callout Typography Block (offset safely inside viewport past -8% skew bleed) */}
          <div
            className={`animate-cutin-title relative z-10 flex h-full flex-col justify-center ${
              isMobileLandscape ? 'pr-6 pl-[10%]' : 'pr-12 pl-[12%] md:pr-20 md:pl-[13%]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`game-skew-cta font-game-display font-black text-slate-950 uppercase ${
                  isMobileLandscape
                    ? 'px-2.5 py-0.5 text-[9px] tracking-[0.2em]'
                    : 'px-4 py-1 text-[11px] tracking-[0.28em]'
                }`}
                style={{
                  background: fromUltimate
                    ? 'linear-gradient(90deg, #fef08a, #f59e0b, #fef08a)'
                    : emissive,
                  boxShadow: fromUltimate ? '0 0 24px #fde047' : undefined,
                }}
              >
                {isPhantom
                  ? 'PHANTOM OVERCLOCK // UPGRADED FORM'
                  : fromUltimate
                    ? 'GRAND SOVEREIGN DRIVE // FINAL FORM'
                    : 'MAXIMUM OVERDRIVE'}
              </span>
              <span
                className={`font-game-ui font-bold text-slate-200 uppercase ${
                  isMobileLandscape ? 'text-[9.5px] tracking-[0.16em]' : 'text-xs tracking-[0.24em]'
                }`}
              >
                {isPhantom
                  ? 'UNIT-02 PHANTOM // CYBER ECLIPSE'
                  : fromUltimate
                    ? `${cfg.name} // TRINITY CONTRACT BEASTS`
                    : `${cfg.name} // ${cfg.pet.name}`}
              </span>
            </div>

            <h1
              className={`max-w-3xl font-game-display leading-none font-black tracking-wider uppercase italic ${
                isMobileLandscape ? 'mt-1.5 text-3xl' : 'mt-3 text-5xl md:text-7xl'
              }`}
              style={
                fromUltimate
                  ? {
                      color: '#fefce8',
                      textShadow: `0 0 32px #facc15, 0 0 58px ${emissive}, 0 6px 26px rgba(0,0,0,0.98)`,
                    }
                  : {
                      color: '#ffffff',
                      textShadow: `0 0 28px ${emissive}, 0 6px 24px rgba(0,0,0,0.95)`,
                    }
              }
            >
              {displayTitle}
            </h1>

            <div className={`flex items-center gap-3 ${isMobileLandscape ? 'mt-2' : 'mt-4'}`}>
              <div
                className={`rounded-full ${isMobileLandscape ? 'h-1 w-24' : 'h-1.5 w-48'}`}
                style={{
                  background: fromUltimate
                    ? `linear-gradient(90deg, #ffffff, #fde047, ${emissive}, transparent)`
                    : `linear-gradient(90deg, #ffffff, ${emissive}, transparent)`,
                }}
              />
              <span
                className={`font-game-display font-bold uppercase ${
                  isMobileLandscape ? 'text-[9px] tracking-[0.22em]' : 'text-xs tracking-[0.34em]'
                }`}
                style={{ color: borderAccent }}
              >
                {isPhantom
                  ? 'CLOCK-UP PHANTOM OMNISLASH ENGAGED'
                  : fromUltimate
                    ? 'ORBITAL CATACLYSM SUPERNOVA ENGAGED'
                    : 'SYNCHRONIZED FINISHER ENGAGED'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Beat 1 -> Beat 2 Diagonal Blazing Slash Wipe (Twin Golden X-Slash for Ultimate Form!) */}
      <div
        className="animate-cutin-slash fixed inset-x-[-20%] top-1/2 -mt-12 h-24"
        style={{
          background: fromUltimate
            ? `linear-gradient(180deg, transparent 0%, #f59e0b 24%, #ffffff 50%, #fde047 76%, transparent 100%)`
            : `linear-gradient(180deg, transparent 0%, ${emissive} 28%, #ffffff 50%, ${emissive} 72%, transparent 100%)`,
          boxShadow: fromUltimate
            ? `0 0 80px #fde047, 0 0 130px #ffffff`
            : `0 0 60px ${emissive}, 0 0 110px #ffffff`,
        }}
      />
      {(fromUltimate || isPhantom) && (
        <div
          className="animate-cutin-slash-counter fixed inset-x-[-20%] top-1/2 -mt-10 h-20"
          style={{
            background: isPhantom
              ? 'linear-gradient(180deg, transparent 0%, #f43f5e 25%, #ffffff 50%, #22d3ee 75%, transparent 100%)'
              : `linear-gradient(180deg, transparent 0%, ${emissive} 25%, #ffffff 50%, ${emissive} 75%, transparent 100%)`,
            boxShadow: isPhantom
              ? '0 0 70px #22d3ee, 0 0 120px #f43f5e'
              : `0 0 70px ${emissive}, 0 0 120px #fef08a`,
          }}
        />
      )}

      {/* Beat 2 Climax 2-Frame Anime Impact Flash (t = 1.47s - 1.75s) */}
      <div
        className="animate-cutin-impact-flash fixed inset-0 mix-blend-screen"
        style={{
          background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${emissive}dd 45%, ${primary}99 100%)`,
        }}
      />

      {/* Cinema Letterbox Top & Bottom Bars Across All 3 Beats */}
      <div
        className={`animate-cutin-letterbox fixed inset-x-0 top-0 flex origin-top items-center justify-between border-b border-white/15 bg-slate-950/95 ${
          isMobileLandscape ? 'safe-px h-9' : 'h-16 px-8'
        }`}
      >
        <span
          className={`font-game-display font-black uppercase ${
            isMobileLandscape ? 'text-[9px] tracking-[0.22em]' : 'text-[11px] tracking-[0.34em]'
          }`}
          style={{ color: emissive }}
        >
          ★{' '}
          {isPhantom
            ? 'UNIT-02 PHANTOM FINISHER'
            : fromUltimate
              ? 'GRAND ULTIMATE RIDER FINISHER'
              : 'ULTIMATE RIDER FINISHER'}{' '}
          ★
        </span>
        <span
          className={`font-game-ui truncate pl-3 font-bold text-slate-400 uppercase ${
            isMobileLandscape ? 'text-[9px] tracking-[0.16em]' : 'text-[11px] tracking-[0.26em]'
          }`}
        >
          {isPhantom
            ? 'UNIT-02 PHANTOM // KUROKAGE CYBER KATANA'
            : `K-DRIVER // ${cfg.weapon.name}`}
        </span>
      </div>

      <div
        className={`animate-cutin-letterbox fixed inset-x-0 bottom-0 flex origin-bottom items-center justify-between border-t border-white/15 bg-slate-950/95 ${
          isMobileLandscape ? 'safe-px h-9' : 'h-16 px-8'
        }`}
      >
        <span
          className={`font-game-ui truncate pr-3 font-bold text-slate-300 uppercase ${
            isMobileLandscape ? 'text-[9px] tracking-[0.16em]' : 'text-[11px] tracking-[0.26em]'
          }`}
        >
          CONTRACT BEAST:{' '}
          <strong style={{ color: emissive }}>
            {isPhantom ? 'Kitsune-02 Cyber Fox' : cfg.pet.name}
          </strong>
        </span>
        <div className="animate-cutin-climax-caption flex shrink-0 items-center gap-3">
          <span
            className={`font-game-display font-black tracking-[0.18em] uppercase italic ${
              isMobileLandscape ? 'text-xs' : 'text-lg'
            }`}
            style={{ color: emissive, textShadow: `0 0 18px ${emissive}` }}
          >
            ⚡ {finisherTitle}!
          </span>
        </div>
      </div>
    </div>
  );
}

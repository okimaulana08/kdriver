import { useEffect, useRef, type PointerEvent } from 'react';
import { getElementConfig } from '../game/data/elements';
import { getGemLevel, getPhantomCoreLevel } from '../game/ProgressionSystem';
import type { ElementId, FormTier, InputAction, SaveRecord } from '../game/types/schema';

export interface MobileTouchControlsProps {
  isPhantom: boolean;
  loadoutOrder: readonly [ElementId, ElementId, ElementId];
  activeElement: ElementId;
  formTier: FormTier;
  formSwitchCooldown: number;
  activeSkillCd: number;
  activePetCd: number;
  activeElementPetRemaining: number;
  riderKickCooldown: number;
  finisherCooldown: number;
  canActivateSuper: boolean;
  canActivateUltimateForm: boolean;
  canActivateUltimate: boolean;
  canBreakKick: boolean;
  warpCounterReady: boolean;
  isLockedOn: boolean;
  gaugePct: number;
  saveRecord: SaveRecord;
  onTouchMove: (x: number, z: number) => void;
  onTouchAction: (action: InputAction) => void;
}

const STICK_MAX_RADIUS = 38;
const STICK_DEADZONE = 0.12;

/**
 * Multi-touch ergonomic Mobile Landscape Combat Controls:
 * - Left thumb: Zero-React-rerender Analog Virtual Joystick (DOM transform via ref) + 1-tap [1][2][3] Element Swap strip
 * - Open canvas center/upper: 1-finger touch drag rotates 3D combat camera (handled directly by InputManager)
 * - Right thumb: Arc cluster (ATK / WARP, DODGE, SKILL, KICK / BREAK, PET, LOCK) + contextual HENSHIN [F] & FINISHER [R]
 */
export function MobileTouchControls({
  isPhantom,
  loadoutOrder,
  activeElement,
  formTier,
  formSwitchCooldown,
  activeSkillCd,
  activePetCd,
  activeElementPetRemaining,
  riderKickCooldown,
  finisherCooldown,
  canActivateSuper,
  canActivateUltimateForm,
  canActivateUltimate,
  canBreakKick,
  warpCounterReady,
  isLockedOn,
  gaugePct,
  saveRecord,
  onTouchMove,
  onTouchAction,
}: MobileTouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      onTouchMove(0, 0);
    };
  }, [onTouchMove]);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, STICK_MAX_RADIUS);
    const angle = dist > 0.0001 ? Math.atan2(dy, dx) : 0;
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;

    if (thumbRef.current) {
      thumbRef.current.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
    }

    const norm = clampedDist / STICK_MAX_RADIUS;
    if (norm <= STICK_DEADZONE) {
      onTouchMove(0, 0);
      return;
    }

    const scaled = (norm - STICK_DEADZONE) / (1 - STICK_DEADZONE);
    const moveX = (ox / Math.max(1, clampedDist)) * scaled;
    const moveZ = (-oy / Math.max(1, clampedDist)) * scaled;
    onTouchMove(moveX, moveZ);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    if (thumbRef.current) {
      thumbRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    onTouchMove(0, 0);
  };

  const handleStickDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (stickPointerIdRef.current !== null) return;
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    stickPointerIdRef.current = e.pointerId;
    centerRef.current.x = rect.left + rect.width / 2;
    centerRef.current.y = rect.top + rect.height / 2;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in tests
    }
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    resetStick();
  };

  const fireAction = (action: InputAction) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onTouchAction(action);
  };

  const phantomLv = getPhantomCoreLevel(saveRecord);
  const henshinReady = canActivateSuper || canActivateUltimateForm;

  return (
    <div className="pointer-events-none flex items-end justify-between gap-2 pb-0.5">
      {/* BOTTOM-LEFT: Element Swap Strip + Analog Virtual Joystick */}
      <div className="flex flex-col items-start gap-2">
        {/* 1-Tap Animation-Cancel Element Swap Strip (UNIT-01) OR Phantom Core Tag */}
        {isPhantom ? (
          <div className="game-chamfer-sm pointer-events-auto border border-cyan-400/50 bg-slate-950/82 px-2.5 py-1 font-mono text-[9px] font-black tracking-wider text-cyan-200 uppercase backdrop-blur-sm">
            PHANTOM CORE • L{phantomLv}
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-1.5">
            {loadoutOrder.map((gemId, idx) => {
              const cfg = getElementConfig(gemId);
              const gemLv = getGemLevel(saveRecord, gemId);
              const isActive = activeElement === gemId;
              const swapAction: InputAction =
                idx === 0 ? 'SWITCH_1' : idx === 1 ? 'SWITCH_2' : 'SWITCH_3';
              return (
                <button
                  key={gemId}
                  type="button"
                  onPointerDown={fireAction(swapAction)}
                  className={`game-chamfer-sm relative flex h-9 min-w-[58px] touch-none flex-col items-center justify-center border px-1.5 font-mono transition-transform active:scale-92 ${
                    isActive
                      ? 'bg-slate-900/95 text-white'
                      : 'border-slate-700/80 bg-slate-950/78 text-slate-300'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: cfg.emissiveColor,
                          boxShadow: `0 0 14px ${cfg.primaryColor}80`,
                        }
                      : undefined
                  }
                >
                  <span
                    className="h-0.5 w-full rounded-full"
                    style={{ backgroundColor: cfg.primaryColor }}
                  />
                  <span className="mt-0.5 text-[9px] leading-none font-black uppercase">
                    {idx + 1}:{gemId}
                  </span>
                  <span className="text-[7.5px] leading-none text-amber-300">L{gemLv}</span>
                  {!isActive && formSwitchCooldown > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/75 text-[9px] font-black text-white">
                      {formSwitchCooldown.toFixed(1)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Analog Virtual Joystick */}
        <div
          ref={baseRef}
          role="slider"
          aria-label="Virtual Movement Joystick"
          aria-valuenow={0}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          className="pointer-events-auto relative flex h-[106px] w-[106px] touch-none items-center justify-center rounded-full border-2 border-cyan-400/40 bg-slate-950/55 shadow-[inset_0_0_24px_rgba(6,182,212,0.18)] backdrop-blur-sm"
        >
          {/* Subtle Directional Crosshair Guides */}
          <span className="pointer-events-none absolute top-2 text-[8px] font-black text-cyan-300/45">
            ▲
          </span>
          <span className="pointer-events-none absolute bottom-2 text-[8px] font-black text-cyan-300/45">
            ▼
          </span>
          <span className="pointer-events-none absolute left-2 text-[8px] font-black text-cyan-300/45">
            ◀
          </span>
          <span className="pointer-events-none absolute right-2 text-[8px] font-black text-cyan-300/45">
            ▶
          </span>
          <div className="pointer-events-none h-11 w-11 rounded-full border border-white/10" />

          {/* Movable Thumb Knob (GPU translate3d, zero React state per move) */}
          <div
            ref={thumbRef}
            className="pointer-events-none absolute flex h-11 w-11 items-center justify-center rounded-full border-2 border-cyan-300/90 bg-gradient-to-br from-cyan-400/50 to-slate-900/90 shadow-[0_0_18px_rgba(34,211,238,0.55)]"
          >
            <span className="h-3 w-3 rounded-full bg-white/80" />
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Ergonomic Action Arc + Henshin [F] + Finisher [R] + Lock-On */}
      <div className="pointer-events-none relative flex flex-col items-end gap-1.5">
        {/* Top Utility & Ultimate Row: LOCK + HENSHIN [F] + FINISHER [R] */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {/* Lock-On Toggle */}
          <button
            type="button"
            onPointerDown={fireAction('LOCK_ON')}
            className={`game-chamfer-sm flex h-8 touch-none items-center gap-1 border px-2.5 font-game-display text-[9px] font-black tracking-wider uppercase active:scale-92 ${
              isLockedOn
                ? 'border-cyan-300 bg-cyan-500/30 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.55)]'
                : 'border-slate-600/80 bg-slate-950/78 text-slate-300'
            }`}
          >
            <span>{isLockedOn ? '◉' : '○'}</span>
            <span>LOCK</span>
          </button>

          {/* Henshin / Overclock [F] Trigger */}
          <button
            type="button"
            onPointerDown={fireAction('HENSHIN')}
            className={`game-chamfer-sm flex h-8 touch-none items-center gap-1 border px-2.5 font-game-display text-[9px] font-black tracking-wider uppercase active:scale-92 ${
              henshinReady
                ? canActivateUltimateForm
                  ? 'animate-pulse border-rose-300 bg-rose-600/85 text-white shadow-[0_0_20px_rgba(244,63,94,0.85)]'
                  : isPhantom
                    ? 'animate-pulse border-cyan-200 bg-cyan-500/85 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.85)]'
                    : 'animate-pulse border-amber-200 bg-amber-400/90 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.85)]'
                : 'border-slate-700/80 bg-slate-950/75 text-slate-400'
            }`}
          >
            <span>⚡</span>
            <span>
              {canActivateUltimateForm
                ? 'ULT [F]'
                : canActivateSuper
                  ? isPhantom
                    ? 'OVERCLK'
                    : 'HENSHIN'
                  : `F ${Math.round(gaugePct)}%`}
            </span>
          </button>

          {/* Ultimate Finisher [R] Trigger */}
          <button
            type="button"
            onPointerDown={fireAction('FINISHER')}
            className={`game-chamfer-sm flex h-8 touch-none items-center gap-1 border px-2.5 font-game-display text-[9px] font-black tracking-wider uppercase active:scale-92 ${
              canActivateUltimate
                ? 'animate-pulse border-amber-200 bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-[0_0_22px_rgba(244,63,94,0.9)]'
                : formTier !== 'BASIC' && finisherCooldown > 0
                  ? 'border-amber-500/40 bg-slate-950/80 text-amber-200'
                  : 'border-slate-700/80 bg-slate-950/75 text-slate-500'
            }`}
          >
            <span>🔥</span>
            <span>
              {canActivateUltimate
                ? 'FINISH!'
                : formTier !== 'BASIC' && finisherCooldown > 0
                  ? `${finisherCooldown.toFixed(1)}s`
                  : 'FIN'}
            </span>
          </button>
        </div>

        {/* Lower Ergonomic Thumb Arc (168x136px cluster) */}
        <div className="pointer-events-none relative h-[132px] w-[184px]">
          {/* KICK / BREAK KICK (Top-Left of Arc) */}
          <button
            type="button"
            onPointerDown={fireAction('RIDER_KICK')}
            className={`pointer-events-auto absolute top-0 left-[14px] flex h-12 w-12 touch-none flex-col items-center justify-center rounded-full border-2 font-game-display uppercase backdrop-blur-sm active:scale-90 ${
              canBreakKick
                ? 'animate-pulse border-amber-200 bg-amber-500/85 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.9)]'
                : riderKickCooldown <= 0
                  ? 'border-orange-400/85 bg-slate-950/82 text-orange-200 shadow-[0_0_12px_rgba(251,146,60,0.35)]'
                  : 'border-slate-700 bg-slate-950/70 text-slate-500'
            }`}
          >
            <span className="text-[9px] leading-none font-black">
              {canBreakKick ? 'BREAK' : 'KICK'}
            </span>
            <span className="mt-0.5 font-mono text-[8px] leading-none font-bold">
              {riderKickCooldown <= 0 ? 'RDY' : `${riderKickCooldown.toFixed(1)}`}
            </span>
          </button>

          {/* SKILL [Q] (Upper-Center of Arc) */}
          <button
            type="button"
            onPointerDown={fireAction('SKILL')}
            className={`pointer-events-auto absolute top-[4px] left-[72px] flex h-12 w-12 touch-none flex-col items-center justify-center rounded-full border-2 font-game-display uppercase backdrop-blur-sm active:scale-90 ${
              activeSkillCd <= 0
                ? 'border-amber-400/90 bg-slate-950/82 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                : 'border-slate-700 bg-slate-950/70 text-slate-500'
            }`}
          >
            <span className="text-[9px] leading-none font-black">SKILL</span>
            <span className="mt-0.5 font-mono text-[8px] leading-none font-bold">
              {activeSkillCd <= 0 ? 'RDY' : `${activeSkillCd.toFixed(1)}`}
            </span>
          </button>

          {/* PET ASSIST [E] (Directly Above ATK) */}
          <button
            type="button"
            onPointerDown={fireAction('PET')}
            className={`pointer-events-auto absolute top-[6px] right-[4px] flex h-11 w-11 touch-none flex-col items-center justify-center rounded-full border-2 font-game-display uppercase backdrop-blur-sm active:scale-90 ${
              activeElementPetRemaining > 0
                ? 'border-emerald-300 bg-emerald-950/85 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.55)]'
                : activePetCd <= 0
                  ? 'border-cyan-400/85 bg-slate-950/82 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                  : 'border-slate-700 bg-slate-950/70 text-slate-500'
            }`}
          >
            <span className="text-[8.5px] leading-none font-black">PET</span>
            <span className="mt-0.5 font-mono text-[7.5px] leading-none font-bold">
              {activeElementPetRemaining > 0
                ? `${activeElementPetRemaining.toFixed(0)}s`
                : activePetCd <= 0
                  ? 'RDY'
                  : `${activePetCd.toFixed(0)}s`}
            </span>
          </button>

          {/* DODGE / PERFECT EVADE (Left of ATK) */}
          <button
            type="button"
            onPointerDown={fireAction('DODGE')}
            className="pointer-events-auto absolute bottom-[6px] left-[42px] flex h-[52px] w-[52px] touch-none flex-col items-center justify-center rounded-full border-2 border-sky-300/85 bg-slate-950/82 font-game-display text-sky-200 uppercase shadow-[0_0_16px_rgba(56,189,248,0.35)] backdrop-blur-sm active:scale-90"
          >
            <span className="text-[9.5px] leading-none font-black">DODGE</span>
            <span className="mt-0.5 font-mono text-[7.5px] leading-none text-sky-300/80">
              EVADE
            </span>
          </button>

          {/* PRIMARY ATTACK / WARP COUNTER (Big Right-Thumb Anchor) */}
          <button
            type="button"
            onPointerDown={fireAction('ATTACK')}
            className={`pointer-events-auto absolute right-0 bottom-0 flex h-[68px] w-[68px] touch-none flex-col items-center justify-center rounded-full border-2 font-game-display uppercase backdrop-blur-sm active:scale-90 ${
              warpCounterReady
                ? 'animate-pulse border-cyan-200 bg-gradient-to-br from-cyan-400 to-sky-600 text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.9)]'
                : isPhantom
                  ? 'border-cyan-300 bg-gradient-to-br from-cyan-500/85 to-slate-950/90 text-white shadow-[0_0_20px_rgba(6,182,212,0.55)]'
                  : 'border-rose-300 bg-gradient-to-br from-rose-600/85 to-slate-950/90 text-white shadow-[0_0_20px_rgba(244,63,94,0.55)]'
            }`}
          >
            <span className="text-sm leading-none font-black italic">
              {warpCounterReady ? 'WARP!' : 'ATK'}
            </span>
            <span className="mt-0.5 font-mono text-[8px] leading-none opacity-85">
              {warpCounterReady ? 'CRIT' : 'STRIKE'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

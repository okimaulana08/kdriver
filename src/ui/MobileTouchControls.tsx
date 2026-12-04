import { useEffect, useRef, type PointerEvent, type TouchEvent as ReactTouchEvent } from 'react';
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

export const STICK_MAX_RADIUS = 38;
export const STICK_DEADZONE = 0.12;
const CENTER_SNAP_RADIUS = 14;

export interface JoystickVectorResult {
  ox: number;
  oy: number;
  moveX: number;
  moveZ: number;
}

export interface JoystickOriginResult {
  originX: number;
  originY: number;
  mode: 'fixed-ring' | 'touch-origin';
}

/**
 * Pure joystick origin resolver (unit-testable without DOM).
 * - Tapping near ring center (<= 14px) anchors to exact touch point for jitter-free 360° drag.
 * - Tapping a directional edge of the ring anchors to ring center so immediate press AND 360° rotation both work.
 * - If a mobile browser reports a shifted getBoundingClientRect() offset relative to touch.clientX/Y,
 *   automatically falls back to touch-start origin so movement can NEVER bias upward.
 */
export function resolveJoystickOrigin(
  startX: number,
  startY: number,
  rectLeft: number,
  rectTop: number,
  rectWidth: number,
  rectHeight: number
): JoystickOriginResult {
  const cx = rectLeft + rectWidth / 2;
  const cy = rectTop + rectHeight / 2;
  const maxSanityDist = Math.max(rectWidth, rectHeight) * 0.78;
  const distFromRing = Math.hypot(startX - cx, startY - cy);

  if (
    !Number.isFinite(distFromRing) ||
    distFromRing > maxSanityDist ||
    distFromRing <= CENTER_SNAP_RADIUS
  ) {
    return { originX: startX, originY: startY, mode: 'touch-origin' };
  }

  return { originX: cx, originY: cy, mode: 'fixed-ring' };
}

/**
 * Pure joystick math converting pointer/touch coordinates relative to origin into
 * visual knob offset (ox, oy) and normalized camera-space movement (moveX, moveZ).
 * +moveX = Right, +moveZ = Up/Forward, -moveZ = Down/Backward.
 */
export function computeJoystickOutput(
  clientX: number,
  clientY: number,
  originX: number,
  originY: number,
  maxRadius = STICK_MAX_RADIUS,
  deadzone = STICK_DEADZONE
): JoystickVectorResult {
  const dx = clientX - originX;
  const dy = clientY - originY;
  const dist = Math.hypot(dx, dy);
  if (!Number.isFinite(dist) || dist < 0.0001) {
    return { ox: 0, oy: 0, moveX: 0, moveZ: 0 };
  }

  const clampedDist = Math.min(dist, maxRadius);
  const ux = dx / dist;
  const uy = dy / dist;
  const ox = ux * clampedDist;
  const oy = uy * clampedDist;

  const norm = clampedDist / maxRadius;
  if (norm <= deadzone) {
    return { ox, oy, moveX: 0, moveZ: 0 };
  }

  const scaled = (norm - deadzone) / (1 - deadzone);
  return {
    ox,
    oy,
    moveX: ux * scaled,
    moveZ: -uy * scaled,
  };
}

/**
 * Multi-touch ergonomic Mobile Landscape Combat Controls:
 * - Left thumb: Native { passive: false } multi-touch Virtual Analog Joystick (zero React re-renders per move,
 *   tracked strictly by touch.identifier on window) + 1-tap [1][2][3] Element Swap strip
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
  const hitZoneRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const upChevronRef = useRef<HTMLSpanElement | null>(null);
  const downChevronRef = useRef<HTMLSpanElement | null>(null);
  const leftChevronRef = useRef<HTMLSpanElement | null>(null);
  const rightChevronRef = useRef<HTMLSpanElement | null>(null);

  const onTouchMoveRef = useRef(onTouchMove);
  onTouchMoveRef.current = onTouchMove;

  useEffect(() => {
    const hitZone = hitZoneRef.current;
    if (!hitZone || typeof window === 'undefined') return;

    let activeTouchId: number | null = null;
    let activePointerId: number | null = null;
    let originX = 0;
    let originY = 0;

    const setChevronGlow = (moveX: number, moveZ: number) => {
      if (upChevronRef.current) {
        upChevronRef.current.style.opacity = moveZ > 0.35 ? '1' : '0.45';
      }
      if (downChevronRef.current) {
        downChevronRef.current.style.opacity = moveZ < -0.35 ? '1' : '0.45';
      }
      if (leftChevronRef.current) {
        leftChevronRef.current.style.opacity = moveX < -0.35 ? '1' : '0.45';
      }
      if (rightChevronRef.current) {
        rightChevronRef.current.style.opacity = moveX > 0.35 ? '1' : '0.45';
      }
    };

    const applyClientPosition = (clientX: number, clientY: number) => {
      const out = computeJoystickOutput(clientX, clientY, originX, originY);
      if (thumbRef.current) {
        thumbRef.current.style.transform = `translate3d(${out.ox.toFixed(1)}px, ${out.oy.toFixed(1)}px, 0)`;
      }
      setChevronGlow(out.moveX, out.moveZ);
      onTouchMoveRef.current(out.moveX, out.moveZ);
    };

    const resetStick = () => {
      activeTouchId = null;
      activePointerId = null;
      if (thumbRef.current) {
        thumbRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      setChevronGlow(0, 0);
      onTouchMoveRef.current(0, 0);
    };

    const beginAt = (clientX: number, clientY: number) => {
      const rect = ringRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        const resolved = resolveJoystickOrigin(
          clientX,
          clientY,
          rect.left,
          rect.top,
          rect.width,
          rect.height
        );
        originX = resolved.originX;
        originY = resolved.originY;
      } else {
        originX = clientX;
        originY = clientY;
      }
      applyClientPosition(clientX, clientY);
    };

    // ===== NATIVE { passive: false } MULTI-TOUCH HANDLERS (iOS Safari / Android Chrome / WebView) =====
    const onTouchStart = (e: globalThis.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeTouchId !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      activeTouchId = touch.identifier;
      activePointerId = null;
      beginAt(touch.clientX, touch.clientY);
    };

    const onWindowTouchMove = (e: globalThis.TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i]!;
        if (t.identifier === activeTouchId) {
          e.preventDefault();
          applyClientPosition(t.clientX, t.clientY);
          return;
        }
      }
    };

    const onWindowTouchEnd = (e: globalThis.TouchEvent) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i]!.identifier === activeTouchId) {
          resetStick();
          return;
        }
      }
      // Safety check: if activeTouchId vanished from active touches list, reset cleanly
      let stillDown = false;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i]!.identifier === activeTouchId) {
          stillDown = true;
          break;
        }
      }
      if (!stillDown) {
        resetStick();
      }
    };

    // ===== NON-TOUCH POINTER FALLBACK (Mouse / Stylus / Desktop Testing) =====
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch') return; // Handled exclusively by native TouchEvents above!
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      beginAt(e.clientX, e.clientY);
    };

    const onWindowPointerMove = (e: globalThis.PointerEvent) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      e.preventDefault();
      applyClientPosition(e.clientX, e.clientY);
    };

    const onWindowPointerUp = (e: globalThis.PointerEvent) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      resetStick();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        resetStick();
      }
    };

    hitZone.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: true });

    hitZone.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);

    window.addEventListener('blur', resetStick);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      hitZone.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
      window.removeEventListener('touchcancel', onWindowTouchEnd);

      hitZone.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);

      window.removeEventListener('blur', resetStick);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      onTouchMoveRef.current(0, 0);
    };
  }, []);

  const stopTouchBubble = (e: ReactTouchEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  const fireAction = (action: InputAction) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onTouchAction(action);
  };

  const phantomLv = getPhantomCoreLevel(saveRecord);
  const henshinReady = canActivateSuper || canActivateUltimateForm;

  return (
    <div className="pointer-events-none flex items-end justify-between gap-2 pb-1">
      {/* BOTTOM-LEFT: Element Swap Strip + Generous Multi-Touch Analog Virtual Joystick */}
      <div className="flex flex-col items-start gap-1.5">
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
                  onTouchStart={stopTouchBubble}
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

        {/* Generous Invisible Touch Hit Zone (126x126px) wrapping the 106px Visual Joystick Ring */}
        <div
          ref={hitZoneRef}
          role="application"
          aria-label="Virtual Movement Joystick"
          className="pointer-events-auto relative -ml-1 mb-0.5 flex h-[126px] w-[126px] touch-none items-center justify-center select-none"
        >
          <div
            ref={ringRef}
            className="pointer-events-none relative h-[106px] w-[106px] rounded-full border-2 border-cyan-400/45 bg-slate-950/55 shadow-[inset_0_0_24px_rgba(6,182,212,0.18)] backdrop-blur-sm"
          >
            {/* Subtle Directional Crosshair Guides */}
            <span
              ref={upChevronRef}
              className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] font-black text-cyan-300 opacity-45"
            >
              ▲
            </span>
            <span
              ref={downChevronRef}
              className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-black text-cyan-300 opacity-45"
            >
              ▼
            </span>
            <span
              ref={leftChevronRef}
              className="pointer-events-none absolute top-1/2 left-1.5 -translate-y-1/2 text-[9px] font-black text-cyan-300 opacity-45"
            >
              ◀
            </span>
            <span
              ref={rightChevronRef}
              className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[9px] font-black text-cyan-300 opacity-45"
            >
              ▶
            </span>
            <div className="pointer-events-none absolute top-1/2 left-1/2 -mt-[22px] -ml-[22px] h-11 w-11 rounded-full border border-white/10" />

            {/* Explicitly Centered Movable Thumb Knob (GPU translate3d, zero React state per move) */}
            <div
              ref={thumbRef}
              className="pointer-events-none absolute top-1/2 left-1/2 -mt-[22px] -ml-[22px] flex h-11 w-11 items-center justify-center rounded-full border-2 border-cyan-300/90 bg-gradient-to-br from-cyan-400/50 to-slate-900/90 shadow-[0_0_18px_rgba(34,211,238,0.55)]"
            >
              <span className="h-3 w-3 rounded-full bg-white/85" />
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Ergonomic Action Arc + Henshin [F] + Finisher [R] + Lock-On */}
      <div className="pointer-events-none relative flex flex-col items-end gap-1.5 pb-1">
        {/* Top Utility & Ultimate Row: LOCK + HENSHIN [F] + FINISHER [R] */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {/* Lock-On Toggle */}
          <button
            type="button"
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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

        {/* Lower Ergonomic Thumb Arc (184x132px cluster) */}
        <div className="pointer-events-none relative h-[132px] w-[184px]">
          {/* KICK / BREAK KICK (Top-Left of Arc) */}
          <button
            type="button"
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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
            onTouchStart={stopTouchBubble}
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

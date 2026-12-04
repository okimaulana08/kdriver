import { describe, expect, it } from 'vitest';
import {
  STICK_MAX_RADIUS,
  computeJoystickOutput,
  resolveJoystickOrigin,
} from '../ui/MobileTouchControls';
import { classifyViewport } from '../ui/useViewportMode';

describe('Mobile Landscape Viewport Classifier', () => {
  it('classifies standard phones in landscape as mobile landscape with touch controls', () => {
    const iphoneSE = classifyViewport(667, 375, true);
    expect(iphoneSE.isMobileLandscape).toBe(true);
    expect(iphoneSE.isPortraitMobile).toBe(false);
    expect(iphoneSE.showTouchControls).toBe(true);

    const iphone14 = classifyViewport(844, 390, true);
    expect(iphone14.isMobileLandscape).toBe(true);
    expect(iphone14.isCompactHeight).toBe(true);
    expect(iphone14.isPortraitMobile).toBe(false);

    const pixelLandscape = classifyViewport(932, 430, false);
    expect(pixelLandscape.isMobileLandscape).toBe(true);
    expect(pixelLandscape.showTouchControls).toBe(true);
  });

  it('triggers Portrait Guard on mobile devices held vertically', () => {
    const portraitPhone = classifyViewport(390, 844, true);
    expect(portraitPhone.isPortraitMobile).toBe(true);
    expect(portraitPhone.isMobileLandscape).toBe(false);
  });

  it('keeps standard Desktop (>= 1024x541, non-touch) untouched in desktop mode', () => {
    const desktop = classifyViewport(1280, 720, false);
    expect(desktop.isMobileLandscape).toBe(false);
    expect(desktop.isPortraitMobile).toBe(false);
    expect(desktop.isCompactHeight).toBe(false);
    expect(desktop.showTouchControls).toBe(false);
  });

  it('enables touch overlay on large touch tablets without compressing desktop layout', () => {
    const ipadLandscape = classifyViewport(1180, 820, true);
    expect(ipadLandscape.isMobileLandscape).toBe(false);
    expect(ipadLandscape.isPortraitMobile).toBe(false);
    expect(ipadLandscape.showTouchControls).toBe(true);
  });
});

describe('Virtual Joystick Direction Math & Dynamic Origin Guard', () => {
  it('maps UP, DOWN, LEFT, RIGHT and diagonals accurately without upward bias', () => {
    const ox = 100;
    const oy = 300;

    // UP (negative screen Y -> +moveZ forward)
    const up = computeJoystickOutput(ox, oy - 40, ox, oy);
    expect(up.oy).toBeCloseTo(-STICK_MAX_RADIUS, 4);
    expect(up.moveX).toBeCloseTo(0, 4);
    expect(up.moveZ).toBeCloseTo(1, 4);

    // DOWN (positive screen Y -> -moveZ backward)
    const down = computeJoystickOutput(ox, oy + 40, ox, oy);
    expect(down.oy).toBeCloseTo(STICK_MAX_RADIUS, 4);
    expect(down.moveX).toBeCloseTo(0, 4);
    expect(down.moveZ).toBeCloseTo(-1, 4);

    // RIGHT (+moveX)
    const right = computeJoystickOutput(ox + 40, oy, ox, oy);
    expect(right.ox).toBeCloseTo(STICK_MAX_RADIUS, 4);
    expect(right.moveX).toBeCloseTo(1, 4);
    expect(right.moveZ).toBeCloseTo(0, 4);

    // LEFT (-moveX)
    const left = computeJoystickOutput(ox - 40, oy, ox, oy);
    expect(left.ox).toBeCloseTo(-STICK_MAX_RADIUS, 4);
    expect(left.moveX).toBeCloseTo(-1, 4);
    expect(left.moveZ).toBeCloseTo(0, 4);

    // Deadzone stays zero
    const dead = computeJoystickOutput(ox + 2, oy - 2, ox, oy);
    expect(dead.moveX).toBe(0);
    expect(dead.moveZ).toBe(0);
  });

  it('resolves ring-center origin for edge taps and falls back to touch-origin when rect is shifted', () => {
    // Ring centered at (63, 327), size 106x106
    const edgeDown = resolveJoystickOrigin(63, 362, 10, 274, 106, 106);
    expect(edgeDown.mode).toBe('fixed-ring');
    expect(edgeDown.originX).toBe(63);
    expect(edgeDown.originY).toBe(327);

    // Center tap anchors directly to finger point for smooth 360° spin
    const centerTap = resolveJoystickOrigin(65, 322, 10, 274, 106, 106);
    expect(centerTap.mode).toBe('touch-origin');
    expect(centerTap.originX).toBe(65);
    expect(centerTap.originY).toBe(322);

    // Simulated broken mobile viewport offset (rect shifted +120px below touch) -> auto-falls back to touch-origin!
    const shiftedRect = resolveJoystickOrigin(63, 327, 10, 394, 106, 106);
    expect(shiftedRect.mode).toBe('touch-origin');
    expect(shiftedRect.originX).toBe(63);
    expect(shiftedRect.originY).toBe(327);
    const draggedDown = computeJoystickOutput(63, 362, shiftedRect.originX, shiftedRect.originY);
    expect(draggedDown.moveZ).toBeLessThan(-0.85);
  });
});

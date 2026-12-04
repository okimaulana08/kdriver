import { describe, expect, it } from 'vitest';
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

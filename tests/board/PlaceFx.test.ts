import { describe, expect, it } from 'vitest';
import {
  breatheScale,
  brokenHeartPose,
  placeBurstPose,
  placeHappy,
  placePopScale,
  wrongMarkProgress,
  wrongPhase,
  wrongTileFill,
  wrongWhiteProgress,
  BREATHE_AMP,
  BREATHE_SEC,
  PLACE_HAPPY_END,
  PLACE_HAPPY_START,
  PLACE_POP_SEC,
  WRONG_FLASH_SEC,
  WRONG_FX_SEC,
  WRONG_HEART_SEC,
  WRONG_MARK_SEC,
  WRONG_SHRINK_SEC,
} from '../../assets/scripts/ui/board/PlaceFx';

describe('wrong-place timeline', () => {
  it('flashes, breaks the heart, shrinks the red tile, then draws the red ×', () => {
    expect(wrongPhase(0)).toBe('flash');
    expect(wrongWhiteProgress(0)).toBe(0);
    expect(wrongWhiteProgress(WRONG_FLASH_SEC * 0.4)).toBeGreaterThan(0.3);
    expect(wrongWhiteProgress(WRONG_FLASH_SEC)).toBe(0);
    expect(wrongTileFill(0.05)?.scale).toBe(1);

    expect(wrongPhase(WRONG_FLASH_SEC + 0.01)).toBe('heart');
    const pale = brokenHeartPose(WRONG_FLASH_SEC + 0.02);
    expect(pale?.pale).toBeGreaterThan(0.5);
    const split = brokenHeartPose(WRONG_FLASH_SEC + WRONG_HEART_SEC * 0.7);
    expect(split?.split).toBeGreaterThan(0.4);
    expect(brokenHeartPose(WRONG_FLASH_SEC - 0.01)).toBeNull();

    const shrinkAt = WRONG_FLASH_SEC + WRONG_HEART_SEC + WRONG_SHRINK_SEC * 0.8;
    expect(wrongPhase(shrinkAt)).toBe('shrink');
    expect(wrongTileFill(shrinkAt)!.scale).toBeLessThan(0.7);

    const markAt = WRONG_FLASH_SEC + WRONG_HEART_SEC + WRONG_SHRINK_SEC + WRONG_MARK_SEC * 0.5;
    expect(wrongPhase(markAt)).toBe('mark');
    expect(wrongTileFill(markAt)).toBeNull();
    expect(wrongMarkProgress(markAt, false)).toBeGreaterThan(0.4);
    expect(wrongMarkProgress(markAt, false)).toBeLessThan(0.7);
    expect(wrongPhase(WRONG_FX_SEC)).toBe('done');
    expect(wrongMarkProgress(WRONG_FX_SEC, true)).toBe(1);
  });
});

describe('correct-place timeline', () => {
  it('pops with overshoot, shows the happy face, then the star', () => {
    expect(placePopScale(0)).toBeLessThan(0.3);
    expect(placePopScale(PLACE_POP_SEC * 0.72)).toBeGreaterThan(1.05);
    expect(placePopScale(PLACE_POP_SEC)).toBe(1);
    expect(placeHappy(PLACE_HAPPY_START)).toBe(true);
    expect(placeHappy(PLACE_HAPPY_END)).toBe(false);
    expect(placeBurstPose(0.05)?.plusAlpha).toBeGreaterThan(0.8);
    expect(placeBurstPose(0.05)?.starAlpha).toBe(0);
    const star = placeBurstPose(0.7);
    expect(star?.starAlpha).toBeGreaterThan(0.5);
    expect(star?.starRise).toBeGreaterThan(0.2);
  });
});

describe('idle breathe', () => {
  it('loops between 1 and a small overshoot', () => {
    expect(breatheScale(0)).toBeCloseTo(1, 5);
    expect(breatheScale(BREATHE_SEC / 2)).toBeCloseTo(1 + BREATHE_AMP, 5);
    expect(breatheScale(BREATHE_SEC)).toBeCloseTo(1, 5);
  });
});

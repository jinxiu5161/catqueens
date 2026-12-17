import { describe, expect, it } from 'vitest';
import {
  excludeCellScale,
  excludeStrokeProgress,
  EXCLUDE_DRAW_SEC,
  EXCLUDE_SCALE_MIN,
  EXCLUDE_SCALE_SEC,
} from '../../assets/scripts/ui/board/ExcludeDraw';

describe('exclude draw timeline', () => {
  it('draws the first stroke before the second', () => {
    expect(EXCLUDE_DRAW_SEC).toBeCloseTo(0.28, 2);
    expect(excludeStrokeProgress(0)).toEqual({ first: 0, second: 0 });
    expect(excludeStrokeProgress(0.25).first).toBeCloseTo(0.5, 5);
    expect(excludeStrokeProgress(0.25).second).toBe(0);
    expect(excludeStrokeProgress(0.5)).toEqual({ first: 1, second: 0 });
    expect(excludeStrokeProgress(0.75).first).toBe(1);
    expect(excludeStrokeProgress(0.75).second).toBeCloseTo(0.5, 5);
    expect(excludeStrokeProgress(1)).toEqual({ first: 1, second: 1 });
  });
});

describe('exclude cell scale', () => {
  it('shrinks then settles without overshoot', () => {
    expect(excludeCellScale(0)).toBe(1);
    expect(excludeCellScale(EXCLUDE_SCALE_SEC)).toBe(1);
    expect(excludeCellScale(EXCLUDE_SCALE_SEC + 0.05)).toBe(1);
    const midShrink = excludeCellScale(EXCLUDE_SCALE_SEC * 0.45);
    expect(midShrink).toBeCloseTo(EXCLUDE_SCALE_MIN, 5);
    expect(midShrink).toBeLessThan(1);
    const recovering = excludeCellScale(EXCLUDE_SCALE_SEC * 0.7);
    expect(recovering).toBeGreaterThan(EXCLUDE_SCALE_MIN);
    expect(recovering).toBeLessThan(1);
    expect(EXCLUDE_SCALE_SEC).toBeLessThan(EXCLUDE_DRAW_SEC);
  });
});

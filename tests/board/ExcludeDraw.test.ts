import { describe, expect, it } from 'vitest';
import { excludeStrokeProgress, EXCLUDE_DRAW_SEC } from '../../assets/scripts/ui/board/ExcludeDraw';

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

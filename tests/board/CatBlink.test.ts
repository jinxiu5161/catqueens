import { describe, expect, it } from 'vitest';
import { BLINK_HOLD_SEC, BLINK_PERIOD_SEC, catBlinking } from '../../assets/scripts/ui/CatBlink';

describe('cat blink', () => {
  it('closes briefly at the start of each cycle and stays open after', () => {
    expect(catBlinking(0)).toBe(true);
    expect(catBlinking(BLINK_HOLD_SEC * 0.5)).toBe(true);
    expect(catBlinking(BLINK_HOLD_SEC)).toBe(false);
    expect(catBlinking(BLINK_PERIOD_SEC - 0.01)).toBe(false);
    expect(catBlinking(BLINK_PERIOD_SEC)).toBe(true);
    expect(catBlinking(BLINK_PERIOD_SEC + 0.4)).toBe(false);
  });
});

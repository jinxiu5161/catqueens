/** Idle blink: eyes closed for a short beat, then open again. */
export const BLINK_PERIOD_SEC = 3.4;
export const BLINK_HOLD_SEC = 0.12;

export function catBlinking(phaseSec: number, period = BLINK_PERIOD_SEC, hold = BLINK_HOLD_SEC): boolean {
  if (period <= 0 || hold <= 0) return false;
  const t = ((phaseSec % period) + period) % period;
  return t < hold;
}

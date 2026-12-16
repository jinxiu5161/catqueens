/** Reference clip: first stroke, then second; each grows from the cell center. */
export const EXCLUDE_DRAW_SEC = 0.28;

/** Cell shrink → settle, shorter than the × draw (clip: ~0.90 min scale). */
export const EXCLUDE_SCALE_SEC = 0.16;
export const EXCLUDE_SCALE_MIN = 0.9;

/** Split a 0–1 timeline into the two stroke lengths (each 0–1). */
export function excludeStrokeProgress(t: number): { first: number; second: number } {
  const p = Math.max(0, Math.min(1, t));
  if (p <= 0.5) return { first: p / 0.5, second: 0 };
  return { first: 1, second: (p - 0.5) / 0.5 };
}

/**
 * Scale for an excluding cell.
 * `elapsedSec` from the moment the cell becomes EXCLUDED.
 * Shrinks quickly to EXCLUDE_SCALE_MIN, then settles back to 1 with no overshoot.
 */
export function excludeCellScale(elapsedSec: number): number {
  if (elapsedSec <= 0) return 1;
  if (elapsedSec >= EXCLUDE_SCALE_SEC) return 1;
  const p = elapsedSec / EXCLUDE_SCALE_SEC;
  const down = 0.45;
  if (p < down) {
    const u = p / down;
    const e = 1 - (1 - u) * (1 - u); // ease-out
    return 1 + (EXCLUDE_SCALE_MIN - 1) * e;
  }
  const u = (p - down) / (1 - down);
  const e = u * u * (3 - 2 * u); // smoothstep
  return EXCLUDE_SCALE_MIN + (1 - EXCLUDE_SCALE_MIN) * e;
}

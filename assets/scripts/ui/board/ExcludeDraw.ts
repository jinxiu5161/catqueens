/** Reference clip: first stroke, then second; each grows from the cell center. */
export const EXCLUDE_DRAW_SEC = 0.28;

/** Split a 0–1 timeline into the two stroke lengths (each 0–1). */
export function excludeStrokeProgress(t: number): { first: number; second: number } {
  const p = Math.max(0, Math.min(1, t));
  if (p <= 0.5) return { first: p / 0.5, second: 0 };
  return { first: 1, second: (p - 0.5) / 0.5 };
}

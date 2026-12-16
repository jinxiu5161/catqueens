/** Wrong-place and correct-place timelines matched to the reference clip. */

export const WRONG_FLASH_SEC = 0.22;
export const WRONG_HEART_SEC = 0.62;
export const WRONG_SHRINK_SEC = 0.18;
export const WRONG_MARK_SEC = 0.28;
export const WRONG_FX_SEC =
  WRONG_FLASH_SEC + WRONG_HEART_SEC + WRONG_SHRINK_SEC + WRONG_MARK_SEC;

export const PLACE_POP_SEC = 0.22;
export const PLACE_HAPPY_START = 0.26;
export const PLACE_HAPPY_END = 0.92;
export const PLACE_PLUS_SEC = 0.72;
export const PLACE_STAR_START = 0.48;
export const PLACE_STAR_SEC = 0.58;
export const PLACE_FX_SEC = PLACE_STAR_START + PLACE_STAR_SEC;

export const BREATHE_SEC = 2;
export const BREATHE_AMP = 0.045;

export type WrongPhase = 'flash' | 'heart' | 'shrink' | 'mark' | 'done';

export type BrokenHeartPose = {
  /** 0–1 heart size. */
  grow: number;
  /** 0–1 separation of the two halves. */
  split: number;
  alpha: number;
  /** 1 = pale heart, 0 = pink. */
  pale: number;
};

export type PlaceBurstPose = {
  plusAlpha: number;
  /** 0 at the cell, 1 fully risen. */
  plusRise: number;
  starAlpha: number;
  starRise: number;
  starScale: number;
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smooth(u: number): number {
  const p = clamp01(u);
  return p * p * (3 - 2 * p);
}

export function wrongPhase(elapsedSec: number): WrongPhase {
  if (elapsedSec < 0) return 'flash';
  if (elapsedSec < WRONG_FLASH_SEC) return 'flash';
  if (elapsedSec < WRONG_FLASH_SEC + WRONG_HEART_SEC) return 'heart';
  if (elapsedSec < WRONG_FLASH_SEC + WRONG_HEART_SEC + WRONG_SHRINK_SEC) return 'shrink';
  if (elapsedSec < WRONG_FX_SEC) return 'mark';
  return 'done';
}

/** White × progress during the red flash (clip finishes the mark on the red cell). */
export function wrongWhiteProgress(elapsedSec: number): number {
  if (elapsedSec < 0) return 0;
  if (elapsedSec >= WRONG_FLASH_SEC) return 0;
  return clamp01(elapsedSec / (WRONG_FLASH_SEC * 0.85));
}

/**
 * Red tile coverage.
 * Flash/heart: full red. Shrink: tile scales down. Mark/done: gone.
 */
export function wrongTileFill(elapsedSec: number): { fill: number; scale: number } | null {
  const phase = wrongPhase(elapsedSec);
  if (phase === 'flash' || phase === 'heart') return { fill: 1, scale: 1 };
  if (phase === 'shrink') {
    const t0 = WRONG_FLASH_SEC + WRONG_HEART_SEC;
    const u = clamp01((elapsedSec - t0) / WRONG_SHRINK_SEC);
    return { fill: 1, scale: 1 - 0.58 * smooth(u) };
  }
  return null;
}

export function brokenHeartPose(elapsedSec: number): BrokenHeartPose | null {
  if (wrongPhase(elapsedSec) !== 'heart') return null;
  const t0 = WRONG_FLASH_SEC;
  const u = clamp01((elapsedSec - t0) / WRONG_HEART_SEC);
  if (u < 0.18) {
    return { grow: 0.35 + 0.65 * smooth(u / 0.18), split: 0, alpha: 0.55 + 0.45 * (u / 0.18), pale: 1 };
  }
  if (u < 0.42) {
    const v = (u - 0.18) / 0.24;
    return { grow: 1 + 0.18 * smooth(v), split: 0.08 * v, alpha: 1, pale: 1 - v };
  }
  if (u < 0.78) {
    const v = (u - 0.42) / 0.36;
    return { grow: 1.18 - 0.28 * v, split: 0.08 + 0.92 * smooth(v), alpha: 1 - 0.15 * v, pale: 0 };
  }
  const v = (u - 0.78) / 0.22;
  return { grow: 0.9 - 0.35 * v, split: 1, alpha: 0.85 * (1 - v), pale: 0 };
}

/** Persistent red × draw progress. 1 once the mark is finished. */
export function wrongMarkProgress(elapsedSec: number, finished: boolean): number {
  if (finished) return 1;
  if (wrongPhase(elapsedSec) !== 'mark') return 0;
  const t0 = WRONG_FLASH_SEC + WRONG_HEART_SEC + WRONG_SHRINK_SEC;
  return clamp01((elapsedSec - t0) / WRONG_MARK_SEC);
}

/** Pop: small → overshoot → settle. */
export function placePopScale(elapsedSec: number): number {
  if (elapsedSec <= 0) return 0.16;
  if (elapsedSec >= PLACE_POP_SEC) return 1;
  const p = elapsedSec / PLACE_POP_SEC;
  if (p < 0.72) {
    const u = smooth(p / 0.72);
    return 0.16 + (1.12 - 0.16) * u;
  }
  const u = smooth((p - 0.72) / 0.28);
  return 1.12 + (1 - 1.12) * u;
}

export function placeHappy(elapsedSec: number): boolean {
  return elapsedSec >= PLACE_HAPPY_START && elapsedSec < PLACE_HAPPY_END;
}

export function placeBurstPose(elapsedSec: number): PlaceBurstPose | null {
  if (elapsedSec < 0 || elapsedSec >= PLACE_FX_SEC) return null;
  const plusU = clamp01(elapsedSec / PLACE_PLUS_SEC);
  const plusAlpha = elapsedSec < PLACE_PLUS_SEC ? 1 - smooth(Math.max(0, (plusU - 0.72) / 0.28)) : 0;
  let starAlpha = 0;
  let starRise = 0;
  let starScale = 0.4;
  if (elapsedSec >= PLACE_STAR_START) {
    const u = clamp01((elapsedSec - PLACE_STAR_START) / PLACE_STAR_SEC);
    starRise = smooth(u);
    starScale = 0.55 + 0.55 * smooth(Math.min(1, u / 0.35));
    starAlpha = u < 0.72 ? 1 : 1 - smooth((u - 0.72) / 0.28);
  }
  if (plusAlpha <= 0.02 && starAlpha <= 0.02) return null;
  return {
    plusAlpha,
    plusRise: smooth(plusU) * 0.35,
    starAlpha,
    starRise,
    starScale,
  };
}

/** Shared idle breathe. `phaseSec` is a looping clock. */
export function breatheScale(phaseSec: number): number {
  const wave = 0.5 - 0.5 * Math.cos((phaseSec / BREATHE_SEC) * Math.PI * 2);
  return 1 + BREATHE_AMP * wave;
}

import { GameConfig } from './GameConfig';

export interface StaminaRegenState {
  stamina: number;
  staminaMax: number;
  /** Epoch ms when the current regen hour started. */
  staminaRegenAt: number;
}

/**
 * Offline-aware regen: +1 stamina per full hour while below max.
 * While at max, the clock resets to `now` so idle time is not banked.
 * A missing timestamp starts the clock without granting stamina.
 */
export function applyStaminaRegen(state: StaminaRegenState, now: number): StaminaRegenState {
  const max = Math.max(1, state.staminaMax | 0);
  let stamina = Math.max(0, Math.min(max, state.stamina | 0));
  let last = state.staminaRegenAt;
  if (!Number.isFinite(last) || last <= 0) {
    return { stamina, staminaMax: max, staminaRegenAt: now };
  }
  if (stamina >= max) {
    return { stamina: max, staminaMax: max, staminaRegenAt: now };
  }
  if (now <= last) {
    return { stamina, staminaMax: max, staminaRegenAt: last };
  }
  const gained = Math.floor((now - last) / GameConfig.staminaRegenMs);
  if (gained <= 0) {
    return { stamina, staminaMax: max, staminaRegenAt: last };
  }
  stamina = Math.min(max, stamina + gained);
  last = stamina >= max ? now : last + gained * GameConfig.staminaRegenMs;
  return { stamina, staminaMax: max, staminaRegenAt: last };
}

/** Add stamina and clamp to max. Overflow from a purchase is discarded. */
export function grantStamina(stamina: number, max: number, amount: number): number {
  return Math.min(max, Math.max(0, stamina) + Math.max(0, amount));
}

/** Stars for a clear: start at 3, lose 1 per heart used, floor 1. */
export function clearStars(heartsUsed: number): number {
  return Math.max(1, Math.min(3, 3 - Math.max(0, heartsUsed | 0)));
}

/** Perfect clear grants +1 stamina only when below the cap. */
export function perfectClearReward(stars: number, stamina: number, max: number): number {
  if (stars < 3) return 0;
  if (stamina >= max) return 0;
  return 1;
}

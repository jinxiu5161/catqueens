import { describe, expect, it } from 'vitest';
import { GameConfig } from '../../assets/scripts/core/meta/GameConfig';
import {
  applyStaminaRegen,
  clearStars,
  grantStamina,
  perfectClearReward,
} from '../../assets/scripts/core/meta/StaminaClock';

const HOUR = GameConfig.staminaRegenMs;

describe('stamina regen', () => {
  it('grants one point per full hour and keeps the leftover', () => {
    const start = 1_000_000;
    const next = applyStaminaRegen(
      { stamina: 2, staminaMax: 5, staminaRegenAt: start },
      start + HOUR * 2 + 15_000,
    );
    expect(next.stamina).toBe(4);
    expect(next.staminaRegenAt).toBe(start + HOUR * 2);
  });

  it('does not bank time while already at the cap', () => {
    const start = 5_000;
    const next = applyStaminaRegen(
      { stamina: 5, staminaMax: 5, staminaRegenAt: start },
      start + HOUR * 4,
    );
    expect(next.stamina).toBe(5);
    expect(next.staminaRegenAt).toBe(start + HOUR * 4);
  });

  it('starts the clock without a grant when the timestamp is missing', () => {
    const now = 42;
    const next = applyStaminaRegen({ stamina: 1, staminaMax: 5, staminaRegenAt: 0 }, now);
    expect(next.stamina).toBe(1);
    expect(next.staminaRegenAt).toBe(now);
  });

  it('clamps a purchase to the max', () => {
    expect(grantStamina(2, 5, 5)).toBe(5);
    expect(grantStamina(5, 5, 5)).toBe(5);
    expect(grantStamina(0, 5, 5)).toBe(5);
  });
});

describe('clear stars and perfect reward', () => {
  it('starts at 3 and subtracts one star per heart used, minimum 1', () => {
    expect(clearStars(0)).toBe(3);
    expect(clearStars(1)).toBe(2);
    expect(clearStars(2)).toBe(1);
    expect(clearStars(5)).toBe(1);
  });

  it('awards +1 stamina on 3 stars only when below the cap', () => {
    expect(perfectClearReward(3, 4, 5)).toBe(1);
    expect(perfectClearReward(3, 5, 5)).toBe(0);
    expect(perfectClearReward(2, 1, 5)).toBe(0);
  });
});

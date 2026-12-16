/** Runtime gameplay tuning — hearts / stamina / revive. */
export const GameConfig = {
  /** Red hearts at the start of each level attempt. */
  heartsPerLevel: 2,
  /** Max rewarded-ad revives per level attempt. */
  maxRevivesPerLevel: 2,
  /** Hearts restored after a successful revive ad. */
  heartsAfterRevive: 2,
  /** Stamina pool. */
  staminaMax: 5,
  /** Stamina consumed when starting a fresh level attempt or the next level. */
  staminaCostOnStart: 1,
  /** Kept for older copy; fail itself no longer spends stamina. */
  staminaCostOnFail: 0,
  /** One stamina regenerates after this many milliseconds. */
  staminaRegenMs: 60 * 60 * 1000,
  /** Preview IAP product. Real store billing is not wired. */
  staminaPackProductId: 'preview.stamina.pack5',
  staminaPackAmount: 5,
  staminaPackPriceUsd: 1,
} as const;

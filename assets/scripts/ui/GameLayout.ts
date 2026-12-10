/**
 * Shared game-frame layout (1080×1920 design space).
 * Vertical rhythm: safe top → brand → level → rules → progress → board → footer.
 */
export const GAME_UI = {
  designW: 1080,
  designH: 1920,
  contentW: 960,
  get left(): number {
    return -this.contentW / 2;
  },
  get right(): number {
    return this.contentW / 2;
  },

  /** Notch / status-bar clearance from screen top (+designH/2). */
  topSafe: 100,

  get brandY(): number {
    return this.designH / 2 - this.topSafe - 22;
  },
  brandIcon: 40,
  brandGap: 12,
  brandFont: 28,

  heartsPillMinW: 88,
  heartsPillH: 40,
  heartsPillPadX: 16,
  heartSize: 26,
  heartGap: 6,

  /** Gaps between major HUD blocks (center-to-center / edge-to-edge). */
  gapBrandToLevel: 82,
  get levelY(): number {
    return this.brandY - this.gapBrandToLevel;
  },
  levelFont: 60,
  badgeW: 100,
  badgeH: 34,
  badgeGap: 14,

  gapLevelToRules: 52,
  rulesH: 190,
  rulesPad: 12,
  get rulesY(): number {
    // Center of rules card: below level baseline + half card.
    return this.levelY - this.levelFont / 2 - this.gapLevelToRules - this.rulesH / 2;
  },

  gapRulesToProgress: 40,
  get progressY(): number {
    return this.rulesY - this.rulesH / 2 - this.gapRulesToProgress - 18;
  },
  progressIcon: 40,
  progressBarH: 16,

  /** Progress → board top. */
  boardGapBelowProgress: 64,

  /** Board bottom → first footer row (home / hint). */
  footerGapBelowBoard: 44,

  topBtnH: 92,
  bottomBtnH: 84,
  btnGapX: 16,
  btnGapY: 12,
  get btnW(): number {
    return (this.contentW - this.btnGapX) / 2;
  },
  get footerStackH(): number {
    return this.topBtnH + this.btnGapY + this.bottomBtnH;
  },
} as const;

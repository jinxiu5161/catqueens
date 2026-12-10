/**
 * Shared game-frame layout (1080×1920 design space), aligned to Figma 21:53.
 * Content column left edge aligns brand / level / rules / board.
 */
export const GAME_UI = {
  designW: 1080,
  designH: 1920,
  /** Inner content width; left = -contentW/2. Board must use this same width. */
  contentW: 960,
  get left(): number {
    return -this.contentW / 2;
  },
  get right(): number {
    return this.contentW / 2;
  },

  brandY: 910,
  brandIcon: 40,
  brandGap: 12,
  brandFont: 28,

  heartsPillMinW: 88,
  heartsPillH: 40,
  heartsPillPadX: 16,
  heartSize: 26,
  heartGap: 6,

  levelY: 848,
  levelFont: 50,
  badgeW: 100,
  badgeH: 34,
  badgeGap: 14,

  /** Rules card — sit closer under level+badge. */
  rulesY: 710,
  rulesH: 200,
  rulesPad: 14,
  rulesGapBelow: 24,

  /** Progress row center Y */
  get progressY(): number {
    return this.rulesY - this.rulesH / 2 - this.rulesGapBelow - 20;
  },
  progressIcon: 40,
  progressBarH: 16,

  /** Extra space between progress and board top. */
  boardGapBelowProgress: 52,

  footerY: -780,
  topBtnH: 72,
  bottomBtnH: 64,
  btnGapX: 16,
  btnGapY: 14,
  get btnW(): number {
    return (this.contentW - this.btnGapX) / 2;
  },
} as const;

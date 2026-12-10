/**
 * Shared game-frame layout (1080×1920 design space), aligned to Figma 21:53.
 * Content column left edge is the alignment guide for brand / level / board.
 */
export const GAME_UI = {
  designW: 1080,
  designH: 1920,
  /** Inner content width; left = -contentW/2. */
  contentW: 960,
  get left(): number {
    return -this.contentW / 2;
  },
  get right(): number {
    return this.contentW / 2;
  },

  brandY: 900,
  brandIcon: 40,
  brandGap: 12,
  brandFont: 28,

  heartsPillW: 96,
  heartsPillH: 40,
  heartSize: 28,
  heartGap: 8,

  levelY: 830,
  levelFont: 52,
  badgeW: 100,
  badgeH: 34,
  badgeGap: 16,

  /** Rules card */
  rulesY: 590,
  rulesH: 230,
  rulesPad: 16,
  rulesGapBelow: 36,

  /** Progress row center Y — rulesY - rulesH/2 - gap - rowH/2 */
  get progressY(): number {
    return this.rulesY - this.rulesH / 2 - this.rulesGapBelow - 22;
  },
  progressIcon: 44,
  progressBarH: 16,

  /** Board sits below progress with breathing room. */
  boardGapBelowProgress: 28,
  get boardTop(): number {
    return this.progressY - 28 - this.boardGapBelowProgress;
  },

  /** Footer (ActionBar root local). */
  footerY: -780,
  topBtnH: 72,
  bottomBtnH: 64,
  btnGapX: 16,
  btnGapY: 14,
  get btnW(): number {
    return (this.contentW - this.btnGapX) / 2;
  },
} as const;

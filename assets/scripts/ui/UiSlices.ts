/**
 * Figma frame `21:53` UI slices (PNG under assets/resources/ui).
 * Paths are `resources.load` keys (no extension). Creator regenerates
 * sprite-frame metas on first open if needed.
 */
export const UI_SLICES = {
  brandCat: 'ui/brand-cat',
  progressCat: 'ui/progress-cat',
  pieceCat: 'ui/piece-cat',
  /** Figma node 24:3 — placed cat on board. */
  placeCat: 'ui/place-cat',
  /** Open-mouth smile used at the peak of a correct placement. */
  placeCatHappy: 'ui/place-cat-happy',
  /** Yellow star that rises after a correct placement. */
  placeStar: 'ui/place-star',
  heart: 'ui/heart',
  exclude: 'ui/exclude',
  ruleColor: 'ui/rule-color',
  ruleRowCol: 'ui/rule-rowcol',
  ruleTouch: 'ui/rule-touch',
  iconHome: 'ui/icon-home',
  iconHint: 'ui/icon-hint',
  iconNext: 'ui/icon-next',
  /** Full frame reference export (not for in-game UI). */
  frameExport: 'ui/frame-export',
} as const;

export type UiSliceKey = keyof typeof UI_SLICES;

/**
 * Figma frame `21:53` UI slices (PNG under assets/resources/ui).
 * Paths are `resources.load` keys (no extension). Creator regenerates
 * sprite-frame metas on first open if needed.
 */
export const UI_SLICES = {
  brandCat: 'ui/brand-cat',
  brandCatBlink: 'ui/brand-cat-blink',
  progressCat: 'ui/progress-cat',
  progressCatBlink: 'ui/progress-cat-blink',
  pieceCat: 'ui/piece-cat',
  /** Photoreal placed cat on the board. */
  placeCat: 'ui/place-cat',
  placeCatBlink: 'ui/place-cat-blink',
  /** Open-mouth smile used at the peak of a correct placement. */
  placeCatHappy: 'ui/place-cat-happy',
  /** Sad crowned cat for the fail / revive modal. */
  failCat: 'ui/fail-cat',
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
  menuHeroCat: 'ui/menu-hero-cat',
  menuBolt: 'ui/menu-bolt',
  menuPlus: 'ui/menu-plus',
  menuCoin: 'ui/menu-coin',
  menuMusic: 'ui/menu-music',
  menuCircle: 'ui/menu-circle',
  menuRing: 'ui/menu-ring',
  menuSparkA: 'ui/menu-spark-a',
  menuSparkB: 'ui/menu-spark-b',
  menuSparkC: 'ui/menu-spark-c',
  menuSparkD: 'ui/menu-spark-d',
  menuPlay: 'ui/menu-play',
  menuBook: 'ui/menu-book',
  menuSliders: 'ui/menu-sliders',
  menuBack: 'ui/menu-back',
  menuLock: 'ui/menu-lock',
  menuToggleOn: 'ui/menu-toggle-on',
  menuToggleOff: 'ui/menu-toggle-off',
  menuNext: 'ui/menu-next',
} as const;

export type UiSliceKey = keyof typeof UI_SLICES;

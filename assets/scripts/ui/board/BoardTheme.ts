/**
 * Soft JP/KR candy palette — Figma frame 21:53.
 * Region fills deliberately avoid the orange cat hue (#F0A04A).
 */
export const REGION_COLORS: ReadonlyArray<string> = [
  '#F5D97D', // gold yellow
  '#B6A2DC', // lilac
  '#8CBCE2', // sky blue
  '#F2B8C8', // cool pink
  '#9BB8E8', // periwinkle
  '#D4C0E8', // lavender
  '#E8C4D0', // dusty rose
  '#A8D4E8', // pale aqua-blue
  '#C5B3E0', // soft violet
  '#F0D48A', // sand yellow
  '#B8C8E8', // mist blue
];

export const BOARD_THEME = {
  background: '#FBF6ED',
  boardFrame: '#FFFCF7',
  cellGutter: '#FFFCF7',
  gridLine: 'rgba(57, 40, 34, 0.08)',
  regionEdge: 'rgba(57, 40, 34, 0.12)',
  excluded: 'rgba(57, 40, 34, 0.35)',
  cat: '#F0A04A',
  catFace: '#FFF6EC',
  catEar: '#E8896A',
  /** Placed-cat fill (no stroke). */
  catCellFill: '#AED38C',
  catBorder: '#5F8C43',
  crown: '#E8B84A',
  conflict: '#E4572E',
  /** Hint / action-target stroke (clear terracotta). */
  hint: '#C44A2F',
  hintFill: 'rgba(196, 74, 47, 0.22)',
  /** Teaching-related focus (soft amber). */
  coachFocus: '#E0A020',
  coachFocusFill: 'rgba(224, 160, 32, 0.2)',
  highlight: 'rgba(196, 74, 47, 0.2)',
  text: '#392822',
  textMuted: '#76584A',
  brandText: '#76584A',
  levelTitle: '#392822',
  accent: '#A83D2F',
  danger: '#A83D2F',
  heart: '#E53935',
  heartPill: '#F8E2D8',
  badge: '#F8E2D8',
  badgeText: '#A83D2F',
  panel: '#FFFCF7',
  panelInset: '#F8EFE3',
  panelStroke: '#EBDCCB',
  progressTrack: '#EADDD0',
  progressFill: '#C26744',
  progressText: '#392822',
  button: '#392822',
  buttonPrimary: '#A83D2F',
  buttonHintBg: '#F8E2D8',
  buttonHintStroke: '#F0CDBF',
  buttonHomeBg: '#FFFCF7',
  buttonHomeStroke: '#EBDCCB',
  card: '#FFFCF7',
};

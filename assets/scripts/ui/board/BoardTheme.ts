/**
 * Soft JP/KR candy palette for ages 6–12.
 * Cream screen + pastel region tiles (reference Queens-style board).
 */
export const REGION_COLORS: ReadonlyArray<string> = [
  '#F6D96B', // soft yellow (large fields)
  '#A8D98A', // mint green
  '#F0A35E', // peach orange
  '#F07A72', // coral red
  '#B8BCC6', // cool gray
  '#F2A0C0', // pink
  '#B59BE0', // lilac
  '#7EB6E8', // sky blue
  '#6FCFB2', // teal
  '#6FAE78', // leaf green
  '#E8C27A', // sand
];

export const BOARD_THEME = {
  background: '#F6F1E8',
  boardFrame: '#FFFFFF',
  /** White gutter between rounded tiles. */
  cellGutter: '#FFFFFF',
  gridLine: 'rgba(120, 96, 72, 0.12)',
  regionEdge: 'rgba(120, 96, 72, 0.22)',
  excluded: 'rgba(180, 90, 90, 0.35)',
  cat: '#F4A261',
  catFace: '#FFF8F0',
  catEar: '#E8896A',
  conflict: '#E4572E',
  hint: '#F4C430',
  highlight: 'rgba(244, 196, 48, 0.28)',
  text: '#6B4F3A',
  textMuted: '#A08A78',
  accent: '#E8A05A',
  danger: '#E85D5D',
  badge: '#F07A72',
  badgeText: '#FFFFFF',
  panel: '#EFE8DC',
  panelStroke: 'rgba(140, 110, 80, 0.18)',
  progressTrack: '#E5DDD0',
  progressFill: '#F0A35E',
  button: '#6B4F3A',
};

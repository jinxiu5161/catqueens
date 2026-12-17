import { Color, Graphics } from 'cc';
import { BOARD_THEME } from './BoardTheme';
import { excludeStrokeProgress } from './ExcludeDraw';

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

function rgba(r: number, g: number, b: number, a: number): Color {
  return new Color(r, g, b, Math.round(a * 255));
}

/** Round kawaii cat with small gold crown (Figma game piece / brand). */
export function drawCatIcon(
  g: Graphics,
  cx: number,
  cy: number,
  cell: number,
  fill = BOARD_THEME.cat,
  accent = BOARD_THEME.catFace,
): void {
  const s = cell * 0.34;
  // crown
  g.fillColor = hex(BOARD_THEME.crown);
  g.moveTo(cx - s * 0.42, cy + s * 0.55);
  g.lineTo(cx - s * 0.42, cy + s * 0.88);
  g.lineTo(cx - s * 0.12, cy + s * 0.7);
  g.lineTo(cx, cy + s * 0.95);
  g.lineTo(cx + s * 0.12, cy + s * 0.7);
  g.lineTo(cx + s * 0.42, cy + s * 0.88);
  g.lineTo(cx + s * 0.42, cy + s * 0.55);
  g.close();
  g.fill();
  g.fillColor = hex('#F5D76A');
  g.circle(cx, cy + s * 0.78, s * 0.08);
  g.fill();
  // ears
  g.fillColor = hex(fill);
  g.moveTo(cx - s * 0.62, cy + s * 0.08);
  g.lineTo(cx - s * 0.28, cy + s * 0.72);
  g.lineTo(cx - s * 0.05, cy + s * 0.28);
  g.close();
  g.fill();
  g.moveTo(cx + s * 0.62, cy + s * 0.08);
  g.lineTo(cx + s * 0.28, cy + s * 0.72);
  g.lineTo(cx + s * 0.05, cy + s * 0.28);
  g.close();
  g.fill();
  g.fillColor = hex(BOARD_THEME.catEar);
  g.moveTo(cx - s * 0.48, cy + s * 0.14);
  g.lineTo(cx - s * 0.3, cy + s * 0.52);
  g.lineTo(cx - s * 0.14, cy + s * 0.26);
  g.close();
  g.fill();
  g.moveTo(cx + s * 0.48, cy + s * 0.14);
  g.lineTo(cx + s * 0.3, cy + s * 0.52);
  g.lineTo(cx + s * 0.14, cy + s * 0.26);
  g.close();
  g.fill();
  // head
  g.fillColor = hex(fill);
  g.circle(cx, cy - s * 0.02, s * 0.58);
  g.fill();
  g.fillColor = hex(accent);
  g.circle(cx, cy - s * 0.18, s * 0.26);
  g.fill();
  g.fillColor = hex('#3A2A22');
  g.circle(cx - s * 0.2, cy + s * 0.02, s * 0.085);
  g.fill();
  g.circle(cx + s * 0.2, cy + s * 0.02, s * 0.085);
  g.fill();
  g.fillColor = hex('#FFFFFF');
  g.circle(cx - s * 0.17, cy + s * 0.05, s * 0.03);
  g.fill();
  g.circle(cx + s * 0.23, cy + s * 0.05, s * 0.03);
  g.fill();
  g.fillColor = hex('#E8899A');
  g.circle(cx, cy - s * 0.12, s * 0.055);
  g.fill();
}

/**
 * White × on colored cells (readable on pastel regions).
 * `progress` 0–1 grows stroke 1 then stroke 2 from the center (reference clip).
 */
export function drawExcludeIcon(
  g: Graphics,
  cx: number,
  cy: number,
  cell: number,
  stroke = '#FFFFFF',
  progress = 1,
): void {
  const { first, second } = excludeStrokeProgress(progress);
  if (first <= 0 && second <= 0) return;

  const s = cell * 0.24;
  g.strokeColor = hex(stroke);
  g.lineWidth = Math.max(3, cell * 0.08);
  g.lineCap = Graphics.LineCap.ROUND;
  g.lineJoin = Graphics.LineJoin.ROUND;

  if (first > 0) {
    const h = s * first;
    g.moveTo(cx - h, cy - h);
    g.lineTo(cx + h, cy + h);
    g.stroke();
  }
  if (second > 0) {
    const h = s * second;
    g.moveTo(cx + h, cy - h);
    g.lineTo(cx - h, cy + h);
    g.stroke();
  }
  void rgba;
}

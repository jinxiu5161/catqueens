import type { Graphics } from 'cc';
import { Color } from 'cc';
import { BOARD_THEME } from './BoardTheme';

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

function rgba(r: number, g: number, b: number, a: number): Color {
  return new Color(r, g, b, Math.round(a * 255));
}

/**
 * Round kawaii cat face (Graphics-only, no atlas).
 * Soft orange body + cream muzzle for 6–12 / JP-KR look.
 */
export function drawCatIcon(
  g: Graphics,
  cx: number,
  cy: number,
  cell: number,
  fill = BOARD_THEME.cat,
  accent = BOARD_THEME.catFace,
): void {
  const s = cell * 0.36;
  // ears
  g.fillColor = hex(fill);
  g.moveTo(cx - s * 0.62, cy + s * 0.05);
  g.lineTo(cx - s * 0.28, cy + s * 0.78);
  g.lineTo(cx - s * 0.05, cy + s * 0.28);
  g.close();
  g.fill();
  g.moveTo(cx + s * 0.62, cy + s * 0.05);
  g.lineTo(cx + s * 0.28, cy + s * 0.78);
  g.lineTo(cx + s * 0.05, cy + s * 0.28);
  g.close();
  g.fill();
  // inner ear
  g.fillColor = hex(BOARD_THEME.catEar);
  g.moveTo(cx - s * 0.5, cy + s * 0.12);
  g.lineTo(cx - s * 0.3, cy + s * 0.58);
  g.lineTo(cx - s * 0.14, cy + s * 0.28);
  g.close();
  g.fill();
  g.moveTo(cx + s * 0.5, cy + s * 0.12);
  g.lineTo(cx + s * 0.3, cy + s * 0.58);
  g.lineTo(cx + s * 0.14, cy + s * 0.28);
  g.close();
  g.fill();
  // head
  g.fillColor = hex(fill);
  g.circle(cx, cy - s * 0.02, s * 0.58);
  g.fill();
  // muzzle
  g.fillColor = hex(accent);
  g.circle(cx, cy - s * 0.18, s * 0.28);
  g.fill();
  // eyes
  g.fillColor = hex('#3A2A22');
  g.circle(cx - s * 0.2, cy + s * 0.02, s * 0.09);
  g.fill();
  g.circle(cx + s * 0.2, cy + s * 0.02, s * 0.09);
  g.fill();
  g.fillColor = hex('#FFFFFF');
  g.circle(cx - s * 0.17, cy + s * 0.05, s * 0.035);
  g.fill();
  g.circle(cx + s * 0.23, cy + s * 0.05, s * 0.035);
  g.fill();
  // nose
  g.fillColor = hex('#E8899A');
  g.circle(cx, cy - s * 0.12, s * 0.06);
  g.fill();
}

/** Soft coral × — light enough for cream boards. */
export function drawExcludeIcon(
  g: Graphics,
  cx: number,
  cy: number,
  cell: number,
  stroke = BOARD_THEME.danger,
): void {
  const s = cell * 0.26;
  g.fillColor = rgba(232, 93, 93, 0.12);
  g.circle(cx, cy, s * 0.95);
  g.fill();
  g.strokeColor = hex(stroke);
  g.lineWidth = Math.max(2.5, cell * 0.055);
  g.moveTo(cx - s * 0.5, cy - s * 0.5);
  g.lineTo(cx + s * 0.5, cy + s * 0.5);
  g.stroke();
  g.moveTo(cx + s * 0.5, cy - s * 0.5);
  g.lineTo(cx - s * 0.5, cy + s * 0.5);
  g.stroke();
}

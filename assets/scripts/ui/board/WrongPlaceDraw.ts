import { Color, Graphics } from 'cc';
import type { BrokenHeartPose } from './PlaceFx';

function rgba(r: number, g: number, b: number, a: number): Color {
  return new Color(r, g, b, Math.round(Math.max(0, Math.min(1, a)) * 255));
}

function fillHeart(g: Graphics, cx: number, cy: number, s: number, color: Color): void {
  g.fillColor = color;
  g.circle(cx - s * 0.28, cy + s * 0.16, s * 0.34);
  g.fill();
  g.circle(cx + s * 0.28, cy + s * 0.16, s * 0.34);
  g.fill();
  g.moveTo(cx - s * 0.6, cy + s * 0.1);
  g.lineTo(cx, cy - s * 0.62);
  g.lineTo(cx + s * 0.6, cy + s * 0.1);
  g.close();
  g.fill();
}

function fillHalf(
  g: Graphics,
  cx: number,
  cy: number,
  s: number,
  side: -1 | 1,
  color: Color,
): void {
  g.fillColor = color;
  g.circle(cx + side * s * 0.28, cy + s * 0.16, s * 0.34);
  g.fill();
  g.moveTo(cx, cy + s * 0.42);
  g.lineTo(cx + side * s * 0.6, cy + s * 0.1);
  g.lineTo(cx, cy - s * 0.62);
  g.close();
  g.fill();
}

/** Pale → pink cracked heart, then halves slide apart and fade. */
export function drawBrokenHeart(
  g: Graphics,
  cx: number,
  cy: number,
  cell: number,
  pose: BrokenHeartPose,
): void {
  if (pose.alpha <= 0.02 || pose.grow <= 0.02) return;
  const s = cell * 0.34 * pose.grow;
  const pink = rgba(
    Math.round(255 - 20 * (1 - pose.pale)),
    Math.round(214 - 70 * (1 - pose.pale)),
    Math.round(214 - 50 * (1 - pose.pale)),
    pose.alpha,
  );
  const gap = cell * 0.16 * pose.split;

  if (pose.split < 0.12) {
    fillHeart(g, cx, cy, s, pink);
    if (pose.pale < 0.85) {
      g.strokeColor = rgba(232, 72, 78, pose.alpha);
      g.lineWidth = Math.max(2, cell * 0.035);
      g.lineJoin = Graphics.LineJoin.ROUND;
      g.moveTo(cx, cy + s * 0.42);
      g.lineTo(cx - s * 0.12, cy + s * 0.12);
      g.lineTo(cx + s * 0.1, cy - s * 0.08);
      g.lineTo(cx - s * 0.06, cy - s * 0.28);
      g.lineTo(cx + s * 0.04, cy - s * 0.55);
      g.stroke();
    }
    return;
  }

  fillHalf(g, cx - gap, cy - gap * 0.15, s, -1, pink);
  fillHalf(g, cx + gap, cy - gap * 0.15, s, 1, pink);
}

/** Light grey empty heart outline for a lost HUD heart. */
export function strokeEmptyHeart(g: Graphics, cx: number, cy: number, size: number): void {
  const s = size * 0.42;
  g.strokeColor = rgba(196, 196, 196, 1);
  g.lineWidth = 2.2;
  g.lineJoin = Graphics.LineJoin.ROUND;
  g.lineCap = Graphics.LineCap.ROUND;
  g.moveTo(cx, cy - s * 0.42);
  g.bezierCurveTo(cx - s * 0.08, cy - s * 0.08, cx - s * 0.95, cy - s * 0.02, cx - s * 0.52, cy + s * 0.42);
  g.bezierCurveTo(cx - s * 0.22, cy + s * 0.78, cx, cy + s * 0.28, cx, cy + s * 0.12);
  g.bezierCurveTo(cx, cy + s * 0.28, cx + s * 0.22, cy + s * 0.78, cx + s * 0.52, cy + s * 0.42);
  g.bezierCurveTo(cx + s * 0.95, cy - s * 0.02, cx + s * 0.08, cy - s * 0.08, cx, cy - s * 0.42);
  g.close();
  g.stroke();
}

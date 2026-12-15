import {
  _decorator,
  Color,
  Component,
  EventTouch,
  Graphics,
  Node,
  Tween,
  UITransform,
  Vec3,
  tween,
} from 'cc';
import type { SessionSnapshot } from '../../app/GameSession';
import { colOf, rowOf } from '../../core/puzzle/PuzzleTypes';
import { BOARD_THEME, REGION_COLORS } from './BoardTheme';
import { hitTestBoard } from './BoardHitTest';
import { drawCatIcon, drawExcludeIcon } from './CellIcons';
import { presentConflicts } from './ConflictPresenter';
import { mountUiSlice } from '../UiSpriteMount';

const { ccclass, property } = _decorator;

export type BoardCellHandler = (
  index: number,
  type: 'down' | 'move' | 'up',
  x: number,
  y: number,
) => void;

function hexColor(hex: string): Color {
  const c = new Color();
  c.fromHEX(hex);
  return c;
}

@ccclass('BoardView')
export class BoardView extends Component {
  @property
  boardSizePx = 900;

  private graphics: Graphics | null = null;
  private pieces: Graphics | null = null;
  private overlay: Graphics | null = null;
  private catLayer: Node | null = null;
  private catSprites = new Map<number, Node>();
  private snap: SessionSnapshot | null = null;
  private highlightIndex = -1;
  private hintCells = new Set<number>();
  private coachFocus = new Set<number>();
  private coachTargets = new Set<number>();
  private coachPointer = -1;
  private coachPulse = 0;
  private onPointer: BoardCellHandler | null = null;
  private tapFx: Node | null = null;
  private tapFxGfx: Graphics | null = null;
  /** While >= 0, hide the underlay candy so the scale bounce reads clearly. */
  private tapBounceIndex = -1;

  onLoad(): void {
    const ui = this.node.getComponent(UITransform) || this.node.addComponent(UITransform);
    ui.setContentSize(this.boardSizePx, this.boardSizePx);

    const gNode = new Node('BoardGraphics');
    gNode.layer = this.node.layer;
    gNode.addComponent(UITransform).setContentSize(this.boardSizePx, this.boardSizePx);
    this.graphics = gNode.addComponent(Graphics);
    this.node.addChild(gNode);

    const pNode = new Node('BoardPieces');
    pNode.layer = this.node.layer;
    pNode.addComponent(UITransform).setContentSize(this.boardSizePx, this.boardSizePx);
    this.pieces = pNode.addComponent(Graphics);
    this.node.addChild(pNode);

    const cNode = new Node('CatSprites');
    cNode.layer = this.node.layer;
    cNode.addComponent(UITransform).setContentSize(this.boardSizePx, this.boardSizePx);
    this.catLayer = cNode;
    this.node.addChild(cNode);

    const oNode = new Node('BoardOverlay');
    oNode.layer = this.node.layer;
    oNode.addComponent(UITransform).setContentSize(this.boardSizePx, this.boardSizePx);
    this.overlay = oNode.addComponent(Graphics);
    this.node.addChild(oNode);

    const fx = new Node('TapFx');
    fx.layer = this.node.layer;
    fx.addComponent(UITransform).setContentSize(100, 100);
    this.tapFxGfx = fx.addComponent(Graphics);
    fx.active = false;
    this.tapFx = fx;
    this.node.addChild(fx);

    this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
    this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
    this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
    this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  onDestroy(): void {
    this.node.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
    this.node.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
    this.node.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
    this.node.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  setPointerHandler(handler: BoardCellHandler): void {
    this.onPointer = handler;
  }

  setHighlight(index: number): void {
    this.highlightIndex = index;
    this.redrawOverlay();
  }

  clearHighlight(): void {
    this.highlightIndex = -1;
    this.redrawOverlay();
  }

  setHintCells(cells: number[]): void {
    this.hintCells = new Set(cells);
    this.redrawOverlay();
  }

  /** Kept for input wiring; tap feedback is scale-only (no pending outline). */
  setPendingTap(_index: number | null): void {
    /* no visual */
  }

  /**
   * Interactive technique coach: dim non-focus cells, glow targets, point at pointer.
   * Pass null to clear.
   */
  setCoachSpotlight(
    opts: { focus: number[]; targets: number[]; pointer: number } | null,
  ): void {
    if (!opts) {
      this.coachFocus = new Set();
      this.coachTargets = new Set();
      this.coachPointer = -1;
    } else {
      this.coachFocus = new Set(opts.focus);
      this.coachTargets = new Set(opts.targets);
      this.coachPointer = opts.pointer;
    }
    this.redrawOverlay();
  }

  update(dt: number): void {
    if (this.coachPointer < 0) return;
    this.coachPulse = (this.coachPulse + dt) % 1.2;
    this.redrawOverlay();
  }

  render(snap: SessionSnapshot): void {
    this.snap = snap;
    this.redrawBoard();
    this.redrawPieces();
    this.redrawOverlay();
  }

  hitTest(localX: number, localY: number): number {
    if (!this.snap) return -1;
    return hitTestBoard(localX, localY, this.snap.level.size, this.boardSizePx);
  }

  private redrawBoard(): void {
    if (!this.graphics || !this.snap) return;
    const g = this.graphics;
    g.clear();
    const { level } = this.snap;
    const size = level.size;
    const cell = this.boardSizePx / size;
    const origin = -this.boardSizePx / 2;
    // Generous gutters like the Figma candy board
    const gap = Math.max(4, cell * 0.09);
    const radius = Math.max(4, cell * 0.12);

    g.fillColor = hexColor(BOARD_THEME.boardFrame);
    g.roundRect(origin - 12, origin - 12, this.boardSizePx + 24, this.boardSizePx + 24, 20);
    g.fill();
    g.strokeColor = hexColor(BOARD_THEME.panelStroke);
    g.lineWidth = 3;
    g.roundRect(origin - 12, origin - 12, this.boardSizePx + 24, this.boardSizePx + 24, 20);
    g.stroke();

    const { board } = this.snap;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (idx === this.tapBounceIndex) continue; // tapFx is the visible candy
        const region = level.regions[idx] ?? 0;
        const x = origin + c * cell + gap / 2;
        const y = origin + (size - 1 - r) * cell + gap / 2;
        const w = cell - gap;
        const h = cell - gap;
        // Keep region color under the cat (no green fill); hint stroke is separate.
        void board;
        g.fillColor = hexColor(REGION_COLORS[region % REGION_COLORS.length]!);
        g.roundRect(x, y, w, h, radius);
        g.fill();
      }
    }
  }

  /** Cat sprites + exclude marks. Placed-cat cells have no border. */
  private redrawPieces(): void {
    if (!this.pieces || !this.snap) return;
    const g = this.pieces;
    g.clear();
    const { board, level } = this.snap;
    const size = level.size;
    const cell = this.boardSizePx / size;
    const origin = -this.boardSizePx / 2;
    const catSize = Math.max(28, cell * 0.78);
    const live = new Set<number>();

    for (let i = 0; i < size * size; i++) {
      if (i === this.tapBounceIndex) continue; // rides on tapFx during bounce
      const state = board[i];
      if (state !== 'CAT' && state !== 'EXCLUDED') continue;
      const r = rowOf(i, size);
      const c = colOf(i, size);
      const cx = origin + c * cell + cell / 2;
      const cy = origin + (size - 1 - r) * cell + cell / 2;
      if (state === 'CAT') {
        live.add(i);
        this.ensureCatSprite(i, cx, cy, catSize);
      } else {
        drawExcludeIcon(g, cx, cy, cell);
      }
    }

    for (const [idx, node] of this.catSprites) {
      if (!live.has(idx)) {
        node.destroy();
        this.catSprites.delete(idx);
      }
    }

    // Graphics fallback only when the slice failed to load (node deactivated).
    for (const idx of live) {
      const spr = this.catSprites.get(idx);
      if (spr?.active) continue;
      const r = rowOf(idx, size);
      const c = colOf(idx, size);
      const cx = origin + c * cell + cell / 2;
      const cy = origin + (size - 1 - r) * cell + cell / 2;
      drawCatIcon(g, cx, cy, cell);
    }
  }

  private ensureCatSprite(index: number, x: number, y: number, size: number): void {
    if (!this.catLayer) return;
    let n = this.catSprites.get(index);
    if (!n || !n.isValid) {
      n = mountUiSlice(this.catLayer, 'placeCat', x, y, size, `cat-${index}`);
      this.catSprites.set(index, n);
    } else {
      n.setPosition(x, y, 0);
      const ui = n.getComponent(UITransform);
      if (ui) ui.setContentSize(size, size);
      n.active = true;
    }
  }

  private strokeCell(
    g: Graphics,
    index: number,
    size: number,
    cell: number,
    origin: number,
    gap: number,
    radius: number,
    style: { fill: string; stroke: string; lineWidth: number },
  ): void {
    const r = rowOf(index, size);
    const c = colOf(index, size);
    const x = origin + c * cell + gap / 2;
    const y = origin + (size - 1 - r) * cell + gap / 2;
    const w = cell - gap;
    const h = cell - gap;
    const inset = Math.max(2, style.lineWidth * 0.35);
    if (style.fill && style.fill !== 'rgba(0,0,0,0)' && !style.fill.endsWith(',0)')) {
      g.fillColor = hexColor(style.fill);
      g.roundRect(x, y, w, h, radius);
      g.fill();
    }
    g.strokeColor = hexColor(style.stroke);
    g.lineWidth = style.lineWidth;
    g.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(2, radius - 1));
    g.stroke();
  }

  private redrawOverlay(): void {
    if (!this.overlay || !this.snap) return;
    const g = this.overlay;
    g.clear();
    const { level, validation } = this.snap;
    const size = level.size;
    const cell = this.boardSizePx / size;
    const origin = -this.boardSizePx / 2;
    const presented = presentConflicts(validation);

    // Keep gap in sync with redrawBoard so coach strokes match tiles.
    const gap = Math.max(4, cell * 0.09);
    const radius = Math.max(4, cell * 0.12);
    const strokeW = Math.max(5.5, cell * 0.12);
    /** Teaching tip ring — fixed 4px. */
    const coachStrokeW = 4;

    // Coach rings/hand only — black veil is TechniqueGuidePanel (not tile tint).
    if (this.coachFocus.size > 0 || this.coachTargets.size > 0) {
      for (const idx of this.coachTargets) {
        this.strokeCell(g, idx, size, cell, origin, gap, radius, {
          fill: 'rgba(0,0,0,0)',
          stroke: BOARD_THEME.hint,
          lineWidth: coachStrokeW,
        });
      }
      if (this.coachPointer >= 0) {
        this.drawCoachHand(g, this.coachPointer, size, cell, origin);
      }
    }

    // Long-press: only the pressed cell (not whole row/col/region).
    if (this.highlightIndex >= 0) {
      this.strokeCell(g, this.highlightIndex, size, cell, origin, gap, radius, {
        fill: BOARD_THEME.highlight,
        stroke: BOARD_THEME.hint,
        lineWidth: strokeW,
      });
    }

    // Hint ticket: only targetCells — thick terracotta ring + soft fill.
    for (const idx of this.hintCells) {
      this.strokeCell(g, idx, size, cell, origin, gap, radius, {
        fill: BOARD_THEME.hintFill,
        stroke: BOARD_THEME.hint,
        lineWidth: strokeW,
      });
    }

    for (const idx of presented.conflictedCells) {
      const r = rowOf(idx, size);
      const c = colOf(idx, size);
      const x = origin + c * cell + cell / 2;
      const y = origin + (size - 1 - r) * cell + cell / 2;
      g.strokeColor = hexColor(BOARD_THEME.conflict);
      g.lineWidth = 3;
      g.circle(x, y, cell * 0.38);
      g.stroke();
    }
  }

  /** Cartoon white glove + tap ripple (reference-style). */
  private drawCoachHand(
    g: Graphics,
    index: number,
    size: number,
    cell: number,
    origin: number,
  ): void {
    const r = rowOf(index, size);
    const c = colOf(index, size);
    const cx = origin + c * cell + cell * 0.55;
    const cy = origin + (size - 1 - r) * cell + cell * 0.22;
    const pulse = 0.82 + 0.18 * Math.sin((this.coachPulse / 1.2) * Math.PI * 2);
    const rad = cell * 0.2 * pulse;

    g.fillColor = hexColor('rgba(255,255,255,0.18)');
    g.circle(cx, cy, rad * 1.55);
    g.fill();
    g.strokeColor = hexColor('rgba(255,255,255,0.9)');
    g.lineWidth = 3;
    g.circle(cx, cy, rad * 1.15);
    g.stroke();
    g.circle(cx, cy, rad * 0.7);
    g.stroke();

    const palmX = cx + cell * 0.06;
    const palmY = cy - cell * 0.08;
    g.fillColor = hexColor('#FFFFFF');
    g.circle(palmX, palmY, cell * 0.17);
    g.fill();
    g.strokeColor = hexColor('rgba(40,40,40,0.25)');
    g.lineWidth = 1.5;
    g.circle(palmX, palmY, cell * 0.17);
    g.stroke();

    for (let i = -1; i <= 2; i++) {
      const fx = palmX + i * cell * 0.075 - cell * 0.04;
      const fy = palmY + cell * 0.1;
      g.fillColor = hexColor('#FFFFFF');
      g.roundRect(fx, fy, cell * 0.07, cell * 0.2, 5);
      g.fill();
    }
    g.fillColor = hexColor('#FFFFFF');
    g.roundRect(palmX - cell * 0.26, palmY - cell * 0.02, cell * 0.16, cell * 0.09, 5);
    g.fill();
  }

  /** Board frame in parent/root space — used to cut dim overlays around the grid. */
  getBoardFrameInParent(): { x: number; y: number; size: number } {
    return {
      x: this.node.position.x,
      y: this.node.position.y,
      size: this.boardSizePx,
    };
  }

  /**
   * Cell frames in parent/root space (bottom-left of each candy tile).
   * Used by TechniqueGuidePanel for hole-cut coach masking.
   */
  getCellFramesInParent(
    indices: number[],
  ): Array<{ x: number; y: number; w: number; h: number; radius: number }> {
    if (!this.snap) return [];
    const size = this.snap.level.size;
    const cell = this.boardSizePx / size;
    const gap = Math.max(4, cell * 0.09);
    const radius = Math.max(4, cell * 0.12);
    const origin = -this.boardSizePx / 2;
    const bx = this.node.position.x;
    const by = this.node.position.y;
    const out: Array<{ x: number; y: number; w: number; h: number; radius: number }> = [];
    const seen = new Set<number>();
    for (const i of indices) {
      if (i < 0 || i >= size * size || seen.has(i)) continue;
      seen.add(i);
      const r = rowOf(i, size);
      const c = colOf(i, size);
      out.push({
        x: bx + origin + c * cell + gap / 2,
        y: by + origin + (size - 1 - r) * cell + gap / 2,
        w: cell - gap,
        h: cell - gap,
        radius,
      });
    }
    return out;
  }

  /**
   * ~0.2s elastic shrink → overshoot → settle. No stroke flash.
   * Hides the underlay candy so the scale delta is obvious.
   */
  playTapBounce(index: number): void {
    if (!this.snap || !this.tapFx || !this.tapFxGfx) return;
    const size = this.snap.level.size;
    if (index < 0 || index >= size * size) return;
    const cell = this.boardSizePx / size;
    const gap = Math.max(4, cell * 0.09);
    const radius = Math.max(4, cell * 0.12);
    const origin = -this.boardSizePx / 2;
    const r = rowOf(index, size);
    const c = colOf(index, size);
    const w = cell - gap;
    const cx = origin + c * cell + cell / 2;
    const cy = origin + (size - 1 - r) * cell + cell / 2;
    const region = this.snap.level.regions[index] ?? 0;
    const fill = REGION_COLORS[region % REGION_COLORS.length]!;
    const state = this.snap.board[index];

    Tween.stopAllByTarget(this.tapFx);
    this.tapBounceIndex = index;
    this.redrawBoard();
    this.redrawPieces();

    const ui = this.tapFx.getComponent(UITransform)!;
    ui.setContentSize(w, w);
    this.tapFx.setPosition(cx, cy, 0);
    this.tapFx.setScale(1, 1, 1);
    this.tapFxGfx.clear();
    this.tapFxGfx.fillColor = hexColor(fill);
    this.tapFxGfx.roundRect(-w / 2, -w / 2, w, w, radius);
    this.tapFxGfx.fill();
    if (state === 'CAT') {
      drawCatIcon(this.tapFxGfx, 0, 0, cell);
    } else if (state === 'EXCLUDED') {
      drawExcludeIcon(this.tapFxGfx, 0, 0, cell);
    }
    this.tapFx.active = true;

    // Punchier shrink + clear overshoot, still ~0.2s total.
    tween(this.tapFx)
      .to(0.055, { scale: new Vec3(0.68, 0.68, 1) }, { easing: 'quadOut' })
      .to(0.095, { scale: new Vec3(1.14, 1.14, 1) }, { easing: 'quadOut' })
      .to(0.05, { scale: new Vec3(1, 1, 1) }, { easing: 'quadInOut' })
      .call(() => {
        this.tapBounceIndex = -1;
        if (this.tapFx) this.tapFx.active = false;
        this.redrawBoard();
        this.redrawPieces();
      })
      .start();
  }

  private localFromTouch(e: EventTouch): { x: number; y: number } {
    const transform = this.node.getComponent(UITransform)!;
    const ui = e.getUILocation();
    const local = transform.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
    const half = this.boardSizePx / 2;
    return {
      x: Math.max(-half, Math.min(half - 0.001, local.x)),
      y: Math.max(-half, Math.min(half - 0.001, local.y)),
    };
  }

  private onTouchStart(e: EventTouch): void {
    const { x, y } = this.localFromTouch(e);
    this.onPointer?.(this.hitTest(x, y), 'down', x, y);
  }

  private onTouchMove(e: EventTouch): void {
    const { x, y } = this.localFromTouch(e);
    this.onPointer?.(this.hitTest(x, y), 'move', x, y);
  }

  private onTouchEnd(e: EventTouch): void {
    const { x, y } = this.localFromTouch(e);
    this.onPointer?.(this.hitTest(x, y), 'up', x, y);
  }
}

import {
  _decorator,
  Color,
  Component,
  EventTouch,
  Graphics,
  Label,
  Node,
  UIOpacity,
  UITransform,
  Vec3,
} from 'cc';
import type { SessionSnapshot } from '../../app/GameSession';
import { colOf, rowOf } from '../../core/puzzle/PuzzleTypes';
import { BOARD_THEME, REGION_COLORS } from './BoardTheme';
import { hitTestBoard } from './BoardHitTest';
import { drawCatIcon, drawExcludeIcon } from './CellIcons';
import { EXCLUDE_DRAW_SEC, excludeCellScale } from './ExcludeDraw';
import {
  breatheScale,
  brokenHeartPose,
  placeBurstPose,
  placeHappy,
  placePopScale,
  PLACE_FX_SEC,
  wrongMarkProgress,
  wrongPhase,
  wrongTileFill,
  wrongWhiteProgress,
  WRONG_FX_SEC,
  type BrokenHeartPose,
  type PlaceBurstPose,
} from './PlaceFx';
import { drawBrokenHeart } from './WrongPlaceDraw';
import { presentConflicts } from './ConflictPresenter';
import { applyUiSlice, mountUiSlice } from '../UiSpriteMount';
import { catBlinking } from '../CatBlink';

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
  private fxLayer: Node | null = null;
  private catSprites = new Map<number, Node>();
  private starNodes = new Map<number, Node>();
  private plusNodes = new Map<number, Node>();
  private snap: SessionSnapshot | null = null;
  private highlightIndex = -1;
  private hintCells = new Set<number>();
  private coachFocus = new Set<number>();
  private coachTargets = new Set<number>();
  private coachPointer = -1;
  private coachPulse = 0;
  private onPointer: BoardCellHandler | null = null;
  /** Elapsed seconds of in-progress exclude draw, keyed by cell index. */
  private excludeAnim = new Map<number, number>();
  private seenBoard: SessionSnapshot['board'] | null = null;
  private seenLevelId = -1;
  private seenAttemptSeq = -1;
  private seenWrongSeq = 0;
  private wrongIndex = -1;
  private wrongElapsed = 0;
  private wrongActive = false;
  /** Cells showing the persistent red × after a rejected placement. */
  private wrongMarks = new Map<number, SessionSnapshot['board'][number]>();
  private placeAnim = new Map<number, number>();
  private breathePhase = 0;
  private suppressPlaceFx = false;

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

    const fx = new Node('PlaceFx');
    fx.layer = this.node.layer;
    fx.addComponent(UITransform).setContentSize(this.boardSizePx, this.boardSizePx);
    this.fxLayer = fx;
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

  /** Tutorial seed placements should appear settled, without the pop. */
  suppressNextPlaceFx(): void {
    this.suppressPlaceFx = true;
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
    this.breathePhase = (this.breathePhase + dt) % 1000;
    let piecesDirty = false;

    if (this.excludeAnim.size > 0) {
      for (const [idx, t] of this.excludeAnim) {
        const next = t + dt;
        if (next >= EXCLUDE_DRAW_SEC) this.excludeAnim.delete(idx);
        else this.excludeAnim.set(idx, next);
      }
      piecesDirty = true;
    }

    if (this.wrongActive) {
      this.wrongElapsed += dt;
      if (this.wrongElapsed >= WRONG_FX_SEC) {
        this.wrongActive = false;
        if (this.wrongIndex >= 0 && this.snap) {
          this.wrongMarks.set(this.wrongIndex, this.snap.board[this.wrongIndex] ?? 'EMPTY');
        }
      }
      piecesDirty = true;
    }

    if (this.placeAnim.size > 0) {
      for (const [idx, t] of this.placeAnim) {
        const next = t + dt;
        if (next >= PLACE_FX_SEC) this.placeAnim.delete(idx);
        else this.placeAnim.set(idx, next);
      }
      piecesDirty = true;
    }

    this.syncCatPoses();
    this.syncBurstNodes();
    if (piecesDirty) {
      this.redrawBoard();
      this.redrawPieces();
    }
    this.redrawOverlay();
    if (this.coachPointer >= 0) {
      this.coachPulse = (this.coachPulse + dt) % 1.2;
    }
  }

  /** 0–1 draw progress for an in-flight ×; 1 when complete or idle. */
  excludeDrawProgress(index: number): number {
    const t = this.excludeAnim.get(index);
    if (t == null) return 1;
    return Math.min(1, t / EXCLUDE_DRAW_SEC);
  }

  /** Scale for an excluding cell (1 when idle). */
  excludeTileScale(index: number): number {
    const t = this.excludeAnim.get(index);
    if (t == null) return 1;
    return excludeCellScale(t);
  }

  catVisualScale(index: number): number {
    const pop = this.placeAnim.get(index);
    const base = pop == null ? 1 : placePopScale(pop);
    if (pop != null && pop < PLACE_FX_SEC && pop < 0.22) return base;
    return base * breatheScale(this.breathePhase);
  }

  catHappy(index: number): boolean {
    const t = this.placeAnim.get(index);
    return t != null && placeHappy(t);
  }

  catBlinking(index: number): boolean {
    if (this.catHappy(index)) return false;
    return catBlinking(this.breathePhase + index * 0.41);
  }

  wrongTile(index: number): { fill: number; scale: number } | null {
    if (!this.wrongActive || index !== this.wrongIndex) return null;
    return wrongTileFill(this.wrongElapsed);
  }

  wrongWhite(index: number): number {
    if (!this.wrongActive || index !== this.wrongIndex) return 0;
    return wrongWhiteProgress(this.wrongElapsed);
  }

  wrongRed(index: number): number {
    if (this.wrongActive && index === this.wrongIndex) {
      return wrongMarkProgress(this.wrongElapsed, false);
    }
    return this.wrongMarks.has(index) ? 1 : 0;
  }

  brokenHeart(index: number): BrokenHeartPose | null {
    if (!this.wrongActive || index !== this.wrongIndex) return null;
    return brokenHeartPose(this.wrongElapsed);
  }

  placeBurst(index: number): PlaceBurstPose | null {
    const t = this.placeAnim.get(index);
    if (t == null) return null;
    return placeBurstPose(t);
  }

  render(snap: SessionSnapshot): void {
    const levelChanged = snap.level.id !== this.seenLevelId;
    const attemptChanged = snap.attemptSeq !== this.seenAttemptSeq;
    if (levelChanged || attemptChanged) {
      this.excludeAnim.clear();
      this.placeAnim.clear();
      this.wrongMarks.clear();
      this.wrongActive = false;
      this.wrongIndex = -1;
      this.seenWrongSeq = snap.wrongPlaceSeq;
      this.seenLevelId = snap.level.id;
      this.seenAttemptSeq = snap.attemptSeq;
      this.seenBoard = null;
    }

    const prev = this.seenBoard;
    this.snap = snap;
    if (prev && prev.length === snap.board.length) {
      for (let i = 0; i < snap.board.length; i++) {
        if (snap.board[i] === 'EXCLUDED' && prev[i] !== 'EXCLUDED') {
          this.excludeAnim.set(i, 0);
        } else if (snap.board[i] !== 'EXCLUDED') {
          this.excludeAnim.delete(i);
        }
        if (snap.board[i] === 'CAT' && prev[i] !== 'CAT' && !this.suppressPlaceFx) {
          this.placeAnim.set(i, 0);
        } else if (snap.board[i] !== 'CAT') {
          this.placeAnim.delete(i);
        }
        const marked = this.wrongMarks.get(i);
        if (marked != null && snap.board[i] !== marked) this.wrongMarks.delete(i);
      }
    } else if (!prev) {
      this.excludeAnim.clear();
    }
    this.suppressPlaceFx = false;
    this.seenBoard = [...snap.board];

    if (snap.wrongPlaceSeq !== this.seenWrongSeq) {
      this.seenWrongSeq = snap.wrongPlaceSeq;
      if (snap.lastWrongPlace && snap.lastWrongIndex >= 0) {
        this.wrongIndex = snap.lastWrongIndex;
        this.wrongElapsed = 0;
        this.wrongActive = true;
        this.wrongMarks.delete(snap.lastWrongIndex);
      }
    }

    this.redrawBoard();
    this.redrawPieces();
    this.syncCatPoses();
    this.syncBurstNodes();
    this.redrawOverlay();
  }

  hitTest(localX: number, localY: number): number {
    if (!this.snap) return -1;
    return hitTestBoard(localX, localY, this.snap.level.size, this.boardSizePx);
  }

  private cellCenter(index: number): { cx: number; cy: number; cell: number } {
    const size = this.snap!.level.size;
    const cell = this.boardSizePx / size;
    const origin = -this.boardSizePx / 2;
    const r = rowOf(index, size);
    const c = colOf(index, size);
    return {
      cx: origin + c * cell + cell / 2,
      cy: origin + (size - 1 - r) * cell + cell / 2,
      cell,
    };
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

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const region = level.regions[idx] ?? 0;
        const x = origin + c * cell + gap / 2;
        const y = origin + (size - 1 - r) * cell + gap / 2;
        const w = cell - gap;
        const h = cell - gap;
        const scale = this.excludeTileScale(idx);
        const dw = w * scale;
        const dh = h * scale;
        const dx = x + (w - dw) / 2;
        const dy = y + (h - dh) / 2;
        g.fillColor = hexColor(REGION_COLORS[region % REGION_COLORS.length]!);
        g.roundRect(dx, dy, dw, dh, Math.max(2, radius * scale));
        g.fill();

        const wrong = this.wrongTile(idx);
        if (wrong) {
          const rw = w * wrong.scale;
          const rh = h * wrong.scale;
          g.fillColor = hexColor('#F15A4A');
          g.roundRect(x + (w - rw) / 2, y + (h - rh) / 2, rw, rh, Math.max(2, radius * wrong.scale));
          g.fill();
        }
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
      const state = board[i];
      const r = rowOf(i, size);
      const c = colOf(i, size);
      const cx = origin + c * cell + cell / 2;
      const cy = origin + (size - 1 - r) * cell + cell / 2;
      const red = this.wrongRed(i);
      const white = this.wrongWhite(i);

      if (state === 'CAT') {
        live.add(i);
        this.ensureCatSprite(i, cx, cy, catSize);
        continue;
      }

      if (red > 0) {
        drawExcludeIcon(g, cx, cy, cell, '#E23B32', red);
        continue;
      }
      if (white > 0) {
        drawExcludeIcon(g, cx, cy, cell, '#FFFFFF', white);
        continue;
      }
      if (
        state === 'EXCLUDED' &&
        white <= 0 &&
        red <= 0 &&
        !(this.wrongActive && i === this.wrongIndex)
      ) {
        const scale = this.excludeTileScale(i);
        drawExcludeIcon(g, cx, cy, cell * scale, undefined, this.excludeDrawProgress(i));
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
      const { cx, cy } = this.cellCenter(idx);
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

  private syncCatPoses(): void {
    if (!this.snap) return;
    const size = this.snap.level.size;
    const cell = this.boardSizePx / size;
    const catSize = Math.max(28, cell * 0.78);
    for (const [idx, node] of this.catSprites) {
      if (!node.isValid) continue;
      const scale = this.catVisualScale(idx);
      node.setScale(scale, scale, 1);
      const key = this.catHappy(idx) ? 'placeCatHappy' : this.catBlinking(idx) ? 'placeCatBlink' : 'placeCat';
      applyUiSlice(node, key, catSize);
    }
  }

  private syncBurstNodes(): void {
    if (!this.fxLayer || !this.snap) return;
    const live = new Set<number>();
    for (const [idx, t] of this.placeAnim) {
      const pose = placeBurstPose(t);
      if (!pose) continue;
      live.add(idx);
      const { cx, cy, cell } = this.cellCenter(idx);
      if (pose.plusAlpha > 0.02) {
        const label = this.ensurePlus(idx);
        label.node.active = true;
        label.node.setPosition(cx, cy + cell * (0.42 + pose.plusRise), 0);
        label.color = new Color(255, 255, 255, Math.round(pose.plusAlpha * 255));
        const op = label.node.getComponent(UIOpacity) || label.node.addComponent(UIOpacity);
        op.opacity = Math.round(pose.plusAlpha * 255);
      } else {
        const plus = this.plusNodes.get(idx);
        if (plus) plus.active = false;
      }
      if (pose.starAlpha > 0.02) {
        const star = this.ensureStar(idx, cell);
        star.active = true;
        star.setPosition(cx, cy + cell * (0.55 + pose.starRise * 1.7), 0);
        star.setScale(pose.starScale, pose.starScale, 1);
        const op = star.getComponent(UIOpacity) || star.addComponent(UIOpacity);
        op.opacity = Math.round(pose.starAlpha * 255);
      } else {
        const star = this.starNodes.get(idx);
        if (star) star.active = false;
      }
    }
    for (const [idx, node] of this.starNodes) {
      if (!live.has(idx)) node.active = false;
    }
    for (const [idx, node] of this.plusNodes) {
      if (!live.has(idx)) node.active = false;
    }
  }

  private ensurePlus(index: number): Label {
    let node = this.plusNodes.get(index);
    if (!node || !node.isValid) {
      node = new Node(`plus-${index}`);
      node.layer = this.fxLayer!.layer;
      node.addComponent(UITransform).setContentSize(80, 36);
      const label = node.addComponent(Label);
      label.string = '+25';
      label.fontSize = 26;
      label.lineHeight = 30;
      label.isBold = true;
      label.color = Color.WHITE;
      label.enableOutline = true;
      label.outlineColor = new Color(232, 96, 42, 255);
      label.outlineWidth = 3;
      label.horizontalAlign = Label.HorizontalAlign.CENTER;
      label.verticalAlign = Label.VerticalAlign.CENTER;
      node.addComponent(UIOpacity);
      this.fxLayer!.addChild(node);
      this.plusNodes.set(index, node);
    }
    return node.getComponent(Label)!;
  }

  private ensureStar(index: number, cell: number): Node {
    let node = this.starNodes.get(index);
    if (!node || !node.isValid) {
      const size = Math.max(22, cell * 0.42);
      node = mountUiSlice(this.fxLayer!, 'placeStar', 0, 0, size, `star-${index}`);
      node.addComponent(UIOpacity);
      this.starNodes.set(index, node);
    }
    return node;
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

    if (this.wrongActive && this.wrongIndex >= 0) {
      const heart = this.brokenHeart(this.wrongIndex);
      if (heart) {
        const { cx, cy } = this.cellCenter(this.wrongIndex);
        drawBrokenHeart(g, cx, cy, cell, heart);
      }
      const burstTrail = this.placeBurst(this.wrongIndex);
      void burstTrail;
    }

    for (const [idx] of this.placeAnim) {
      const pose = this.placeBurst(idx);
      if (!pose || pose.starAlpha <= 0.05) continue;
      const { cx, cy, cell: c } = this.cellCenter(idx);
      const y1 = cy + c * 0.55;
      const y2 = cy + c * (0.55 + pose.starRise * 1.7);
      g.strokeColor = new Color(255, 214, 90, Math.round(pose.starAlpha * 180));
      g.lineWidth = Math.max(3, c * 0.06);
      g.lineCap = Graphics.LineCap.ROUND;
      g.moveTo(cx, y1);
      g.lineTo(cx, y2);
      g.stroke();
    }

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

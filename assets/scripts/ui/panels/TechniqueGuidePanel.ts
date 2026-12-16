import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UIOpacity,
  UITransform,
  view,
} from 'cc';
import { i18n } from '../../core/localization/I18n';
import type { CoachStep } from '../../core/level/TechniqueCoach';
import { BOARD_THEME, REGION_COLORS } from '../board/BoardTheme';
import { drawCatIcon, drawExcludeIcon } from '../board/CellIcons';
import { colOf, rowOf } from '../../core/puzzle/PuzzleTypes';
import {
  type BrokenHeartPose,
  type PlaceBurstPose,
} from '../board/PlaceFx';
import { drawBrokenHeart } from '../board/WrongPlaceDraw';
import { applyUiSlice, mountUiSlice } from '../UiSpriteMount';

const { ccclass } = _decorator;

/** Pure black veil — same overlay for HUD and board chrome. */
const MASK = new Color(0, 0, 0, 170);

export type SpotlightCellView = {
  index: number;
  color: string;
  state: 'EMPTY' | 'CAT' | 'EXCLUDED';
  isTarget: boolean;
};

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Coach chrome: continuous black veil over HUD + **entire** board, then
 * redraw spotlight candy tiles (exact rounded rects) above the veil so there
 * are no square holes / white scraps / black corner wedges.
 */
@ccclass('TechniqueGuidePanel')
export class TechniqueGuidePanel extends Component {
  private root: Node | null = null;
  private dimGfx: Graphics | null = null;
  private peekGfx: Graphics | null = null;
  private chromeGfx: Graphics | null = null;
  private peekCats: Node | null = null;
  private peekFx: Node | null = null;
  private catSprites = new Map<number, Node>();
  private starNodes = new Map<number, Node>();
  private plusNodes = new Map<number, Node>();
  private bubble: Node | null = null;
  private chipHost: Node | null = null;
  private bodyLabel: Label | null = null;
  private boardFrame: { x: number; y: number; size: number } = { x: 0, y: 40, size: 900 };
  private gridSize = 8;
  private spotlight: SpotlightCellView[] = [];
  private pointerIndex = -1;
  private pulse = 0;
  private excludeProgress: (index: number) => number = () => 1;
  private excludeScale: (index: number) => number = () => 1;
  private catScale: (index: number) => number = () => 1;
  private catHappy: (index: number) => boolean = () => false;
  private catBlink: (index: number) => boolean = () => false;
  private wrongTile: (index: number) => { fill: number; scale: number } | null = () => null;
  private wrongWhite: (index: number) => number = () => 0;
  private wrongRed: (index: number) => number = () => 0;
  private brokenHeart: (index: number) => BrokenHeartPose | null = () => null;
  private placeBurst: (index: number) => PlaceBurstPose | null = () => null;

  onLoad(): void {
    const visible = view.getVisibleSize();
    this.root = new Node('CoachRoot');
    this.root.layer = this.node.layer;
    this.root.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.node.addChild(this.root);

    const dimNode = new Node('ScreenDim');
    dimNode.layer = this.node.layer;
    dimNode.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.dimGfx = dimNode.addComponent(Graphics);
    this.root.addChild(dimNode);

    // Bright rounded tiles above the black veil (exact candy rounded rects).
    const peekNode = new Node('SpotlightPeek');
    peekNode.layer = this.node.layer;
    peekNode.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.peekGfx = peekNode.addComponent(Graphics);
    this.root.addChild(peekNode);

    const peekCats = new Node('SpotlightCats');
    peekCats.layer = this.node.layer;
    peekCats.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.root.addChild(peekCats);
    this.peekCats = peekCats;

    const peekFx = new Node('SpotlightFx');
    peekFx.layer = this.node.layer;
    peekFx.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.root.addChild(peekFx);
    this.peekFx = peekFx;

    // Tip stroke + hand above cat sprites.
    const chromeNode = new Node('SpotlightChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.chromeGfx = chromeNode.addComponent(Graphics);
    this.root.addChild(chromeNode);

    this.bubble = new Node('Bubble');
    this.bubble.layer = this.node.layer;
    this.bubble.addComponent(UITransform).setContentSize(600, 160);
    this.bubble.setPosition(0, 420, 0);
    this.root.addChild(this.bubble);

    const bg = new Node('BubbleBg');
    bg.layer = this.node.layer;
    bg.addComponent(UITransform).setContentSize(600, 160);
    const g = bg.addComponent(Graphics);
    g.fillColor = hex('#FFFDF8');
    g.roundRect(-300, -80, 600, 160, 20);
    g.fill();
    g.strokeColor = hex('#8B6914');
    g.lineWidth = 3;
    g.roundRect(-300, -80, 600, 160, 20);
    g.stroke();
    g.fillColor = hex('#FFFDF8');
    g.moveTo(-18, -80);
    g.lineTo(0, -104);
    g.lineTo(18, -80);
    g.close();
    g.fill();
    this.bubble.addChild(bg);

    this.chipHost = new Node('ChipHost');
    this.chipHost.layer = this.node.layer;
    this.chipHost.addComponent(UITransform).setContentSize(120, 40);
    this.chipHost.setPosition(-230, 10, 0);
    this.bubble.addChild(this.chipHost);

    const textNode = new Node('Body');
    textNode.layer = this.node.layer;
    textNode.addComponent(UITransform).setContentSize(460, 130);
    textNode.setPosition(40, 4, 0);
    this.bodyLabel = textNode.addComponent(Label);
    this.bodyLabel.fontSize = 24;
    this.bodyLabel.lineHeight = 34;
    this.bodyLabel.overflow = Label.Overflow.RESIZE_HEIGHT;
    this.bodyLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    this.bodyLabel.verticalAlign = Label.VerticalAlign.CENTER;
    this.bodyLabel.color = hex('#3A2F22');
    this.bubble.addChild(textNode);

    this.root.active = false;
  }

  setExcludeProgress(getter: (index: number) => number): void {
    this.excludeProgress = getter;
  }

  setExcludeScale(getter: (index: number) => number): void {
    this.excludeScale = getter;
  }

  setCatPose(
    scale: (index: number) => number,
    happy: (index: number) => boolean,
    blink: (index: number) => boolean = () => false,
  ): void {
    this.catScale = scale;
    this.catHappy = happy;
    this.catBlink = blink;
  }

  setWrongFx(opts: {
    tile: (index: number) => { fill: number; scale: number } | null;
    white: (index: number) => number;
    red: (index: number) => number;
    heart: (index: number) => BrokenHeartPose | null;
  }): void {
    this.wrongTile = opts.tile;
    this.wrongWhite = opts.white;
    this.wrongRed = opts.red;
    this.brokenHeart = opts.heart;
  }

  setPlaceBurst(getter: (index: number) => PlaceBurstPose | null): void {
    this.placeBurst = getter;
  }

  update(dt: number): void {
    if (!this.root?.active) return;
    if (this.pointerIndex >= 0) {
      this.pulse = (this.pulse + dt) % 1.2;
    }
    this.redrawPeek();
  }

  setBoardFrame(frame: { x: number; y: number; size: number }, gridSize = 8): void {
    this.boardFrame = frame;
    this.gridSize = Math.max(1, gridSize);
    if (this.root?.active) {
      this.redrawDim();
      this.redrawPeek();
    }
  }

  /** @deprecated use setSpotlight */
  setSpotlightHoles(_holes: unknown): void {
    /* no-op — legacy API */
  }

  /** @deprecated use setSpotlight */
  setSpotlightCellIndices(indices: number[]): void {
    this.spotlight = indices.map((index) => ({
      index,
      color: REGION_COLORS[0]!,
      state: 'EMPTY' as const,
      isTarget: false,
    }));
    if (this.root?.active) {
      this.redrawDim();
      this.redrawPeek();
    }
  }

  setSpotlight(opts: { cells: SpotlightCellView[]; pointer: number } | null): void {
    if (!opts) {
      this.spotlight = [];
      this.pointerIndex = -1;
    } else {
      this.spotlight = opts.cells;
      this.pointerIndex = opts.pointer;
    }
    if (this.root?.active) {
      this.redrawDim();
      this.redrawPeek();
    }
  }

  show(step: CoachStep): void {
    if (!this.root || !this.bodyLabel || !this.chipHost || !this.bubble) return;

    const ids =
      step.regionIds && step.regionIds.length > 0
        ? step.regionIds
        : step.regionId != null
          ? [step.regionId]
          : [];

    this.chipHost.removeAllChildren();
    const chipW = 32;
    const gap = 8;
    const totalW = ids.length > 0 ? ids.length * chipW + (ids.length - 1) * gap : 0;
    ids.forEach((rid, i) => {
      const color = REGION_COLORS[rid % REGION_COLORS.length]!;
      const chip = new Node(`Chip${i}`);
      chip.layer = this.chipHost!.layer;
      chip.addComponent(UITransform).setContentSize(chipW, chipW);
      chip.setPosition(-totalW / 2 + chipW / 2 + i * (chipW + gap), 0, 0);
      const cg = chip.addComponent(Graphics);
      cg.fillColor = hex(color);
      cg.roundRect(-chipW / 2, -chipW / 2, chipW, chipW, 5);
      cg.fill();
      cg.strokeColor = hex('#5A4630');
      cg.lineWidth = 2;
      cg.roundRect(-chipW / 2, -chipW / 2, chipW, chipW, 5);
      cg.stroke();
      this.chipHost!.addChild(chip);
    });

    const textNode = this.bodyLabel.node;
    if (ids.length >= 2) {
      textNode.setPosition(50, 4, 0);
      this.chipHost.setPosition(-220, 10, 0);
    } else {
      textNode.setPosition(40, 4, 0);
      this.chipHost.setPosition(-230, 10, 0);
    }

    this.bodyLabel.string = i18n.t(step.messageKey).replace(/\{region\}/g, '');

    const top = this.boardFrame.y + this.boardFrame.size / 2;
    this.bubble.setPosition(0, top + 110, 0);

    this.redrawDim();
    this.redrawPeek();
    this.root.active = true;
  }

  hide(): void {
    this.spotlight = [];
    this.pointerIndex = -1;
    this.clearCatSprites();
    this.clearBurstNodes();
    if (this.peekGfx) this.peekGfx.clear();
    if (this.chromeGfx) this.chromeGfx.clear();
    if (this.root) this.root.active = false;
  }

  private clearCatSprites(): void {
    for (const n of this.catSprites.values()) n.destroy();
    this.catSprites.clear();
  }

  private clearBurstNodes(): void {
    for (const n of this.starNodes.values()) n.destroy();
    for (const n of this.plusNodes.values()) n.destroy();
    this.starNodes.clear();
    this.plusNodes.clear();
  }

  isVisible(): boolean {
    return !!this.root?.active;
  }

  /** Continuous black veil: HUD + full board (no square hole scraps). */
  private redrawDim(): void {
    if (!this.dimGfx) return;
    const visible = view.getVisibleSize();
    const g = this.dimGfx;
    g.clear();
    g.fillColor = MASK;

    const halfW = visible.width / 2;
    const halfH = visible.height / 2;
    const { x, y, size } = this.boardFrame;
    const left = x - size / 2;
    const right = x + size / 2;
    const bottom = y - size / 2;
    const top = y + size / 2;
    const framePad = 12;

    // Outside board frame.
    g.rect(-halfW, top + framePad, visible.width, halfH - (top + framePad));
    g.fill();
    g.rect(-halfW, -halfH, visible.width, bottom - framePad + halfH);
    g.fill();
    if (left - framePad > -halfW) {
      g.rect(-halfW, bottom - framePad, left - framePad + halfW, size + framePad * 2);
      g.fill();
    }
    if (right + framePad < halfW) {
      g.rect(right + framePad, bottom - framePad, halfW - (right + framePad), size + framePad * 2);
      g.fill();
    }

    // Entire board (chrome + every cell + gaps) under one black sheet.
    g.rect(left - framePad, bottom - framePad, size + framePad * 2, size + framePad * 2);
    g.fill();
  }

  /**
   * Paint exact rounded candy tiles above the veil for spotlight cells.
   * Matches BoardView gap/radius so corners are clean (no hole-cut scraps).
   */
  private redrawPeek(): void {
    if (!this.peekGfx || !this.chromeGfx) return;
    const tiles = this.peekGfx;
    const chrome = this.chromeGfx;
    tiles.clear();
    chrome.clear();
    if (this.spotlight.length === 0) {
      this.clearCatSprites();
      this.clearBurstNodes();
      return;
    }

    const { x, y, size } = this.boardFrame;
    const left = x - size / 2;
    const bottom = y - size / 2;
    const n = this.gridSize;
    const cell = size / n;
    // Must match BoardView.redrawBoard exactly.
    const gap = Math.max(4, cell * 0.09);
    const radius = Math.max(4, cell * 0.12);
    const strokeW = 4;
    const catSize = Math.max(28, cell * 0.78);
    const liveCats = new Set<number>();

    for (const spot of this.spotlight) {
      const r = rowOf(spot.index, n);
      const c = colOf(spot.index, n);
      const tileX = left + c * cell + gap / 2;
      const tileY = bottom + (n - 1 - r) * cell + gap / 2;
      const w = cell - gap;
      const h = cell - gap;
      const cx = tileX + w / 2;
      const cy = tileY + h / 2;
      const scale = this.excludeScale(spot.index);
      const dw = w * scale;
      const dh = h * scale;
      const dx = tileX + (w - dw) / 2;
      const dy = tileY + (h - dh) / 2;

      tiles.fillColor = hex(spot.color);
      tiles.roundRect(dx, dy, dw, dh, Math.max(2, radius * scale));
      tiles.fill();

      const wrong = this.wrongTile(spot.index);
      if (wrong) {
        const rw = w * wrong.scale;
        const rh = h * wrong.scale;
        tiles.fillColor = hex('#F15A4A');
        tiles.roundRect(tileX + (w - rw) / 2, tileY + (h - rh) / 2, rw, rh, Math.max(2, radius * wrong.scale));
        tiles.fill();
      }

      if (spot.state === 'CAT') {
        liveCats.add(spot.index);
        this.ensurePeekCat(spot.index, cx, cy, catSize);
        const spr = this.catSprites.get(spot.index);
        if (!spr?.active) {
          drawCatIcon(tiles, cx, cy, cell);
        }
      } else {
        const red = this.wrongRed(spot.index);
        const white = this.wrongWhite(spot.index);
        if (red > 0) {
          drawExcludeIcon(tiles, cx, cy, cell, '#E23B32', red);
        } else if (white > 0) {
          drawExcludeIcon(tiles, cx, cy, cell, '#FFFFFF', white);
        } else if (spot.state === 'EXCLUDED' && red <= 0 && white <= 0 && !wrong) {
          drawExcludeIcon(
            tiles,
            cx,
            cy,
            cell * scale,
            undefined,
            this.excludeProgress(spot.index),
          );
        }
      }

      const heart = this.brokenHeart(spot.index);
      if (heart) drawBrokenHeart(chrome, cx, cy, cell, heart);

      const burst = this.placeBurst(spot.index);
      if (burst && burst.starAlpha > 0.05) {
        const y1 = cy + cell * 0.55;
        const y2 = cy + cell * (0.55 + burst.starRise * 1.7);
        tiles.strokeColor = new Color(255, 214, 90, Math.round(burst.starAlpha * 180));
        tiles.lineWidth = Math.max(3, cell * 0.06);
        tiles.lineCap = Graphics.LineCap.ROUND;
        tiles.moveTo(cx, y1);
        tiles.lineTo(cx, y2);
        tiles.stroke();
      }
      this.syncPeekBurst(spot.index, cx, cy, cell, burst);

      if (spot.isTarget) {
        chrome.strokeColor = hex(BOARD_THEME.hint);
        chrome.lineWidth = strokeW;
        const inset = Math.max(2, strokeW * 0.35);
        chrome.roundRect(
          tileX + inset,
          tileY + inset,
          w - inset * 2,
          h - inset * 2,
          Math.max(2, radius - 1),
        );
        chrome.stroke();
      }
    }

    for (const [idx, node] of this.catSprites) {
      if (!liveCats.has(idx)) {
        node.destroy();
        this.catSprites.delete(idx);
      } else {
        const scaleNow = this.catScale(idx);
        node.setScale(scaleNow, scaleNow, 1);
        const key = this.catHappy(idx) ? 'placeCatHappy' : this.catBlink(idx) ? 'placeCatBlink' : 'placeCat';
        applyUiSlice(node, key, catSize);
      }
    }

    const liveBurst = new Set(this.spotlight.map((s) => s.index));
    for (const [idx, node] of this.starNodes) {
      if (!liveBurst.has(idx) || !this.placeBurst(idx)) node.active = false;
    }
    for (const [idx, node] of this.plusNodes) {
      if (!liveBurst.has(idx) || !this.placeBurst(idx)) node.active = false;
    }

    if (this.pointerIndex >= 0) {
      this.drawHand(chrome, this.pointerIndex, n, cell, left, bottom);
    }
  }

  private ensurePeekCat(index: number, x: number, y: number, size: number): void {
    if (!this.peekCats) return;
    let n = this.catSprites.get(index);
    if (!n || !n.isValid) {
      n = mountUiSlice(this.peekCats, 'placeCat', x, y, size, `peek-cat-${index}`);
      this.catSprites.set(index, n);
    } else {
      n.setPosition(x, y, 0);
      const ui = n.getComponent(UITransform);
      if (ui) ui.setContentSize(size, size);
      n.active = true;
    }
  }

  private syncPeekBurst(
    index: number,
    cx: number,
    cy: number,
    cell: number,
    pose: PlaceBurstPose | null,
  ): void {
    if (!this.peekFx) return;
    if (!pose) {
      const star = this.starNodes.get(index);
      const plus = this.plusNodes.get(index);
      if (star) star.active = false;
      if (plus) plus.active = false;
      return;
    }
    if (pose.plusAlpha > 0.02) {
      let node = this.plusNodes.get(index);
      if (!node || !node.isValid) {
        node = new Node(`peek-plus-${index}`);
        node.layer = this.peekFx.layer;
        node.addComponent(UITransform).setContentSize(80, 36);
        const label = node.addComponent(Label);
        label.string = '+25';
        label.fontSize = 26;
        label.lineHeight = 30;
        label.isBold = true;
        label.enableOutline = true;
        label.outlineColor = new Color(232, 96, 42, 255);
        label.outlineWidth = 3;
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;
        node.addComponent(UIOpacity);
        this.peekFx.addChild(node);
        this.plusNodes.set(index, node);
      }
      node.active = true;
      node.setPosition(cx, cy + cell * (0.42 + pose.plusRise), 0);
      const label = node.getComponent(Label);
      if (label) label.color = new Color(255, 255, 255, 255);
      const op = node.getComponent(UIOpacity) || node.addComponent(UIOpacity);
      op.opacity = Math.round(pose.plusAlpha * 255);
    } else {
      const plus = this.plusNodes.get(index);
      if (plus) plus.active = false;
    }

    if (pose.starAlpha > 0.02) {
      let star = this.starNodes.get(index);
      if (!star || !star.isValid) {
        star = mountUiSlice(this.peekFx, 'placeStar', cx, cy, Math.max(22, cell * 0.42), `peek-star-${index}`);
        star.addComponent(UIOpacity);
        this.starNodes.set(index, star);
      }
      star.active = true;
      star.setPosition(cx, cy + cell * (0.55 + pose.starRise * 1.7), 0);
      star.setScale(pose.starScale, pose.starScale, 1);
      const op = star.getComponent(UIOpacity) || star.addComponent(UIOpacity);
      op.opacity = Math.round(pose.starAlpha * 255);
    } else {
      const star = this.starNodes.get(index);
      if (star) star.active = false;
    }
  }

  private drawHand(
    g: Graphics,
    index: number,
    n: number,
    cell: number,
    left: number,
    bottom: number,
  ): void {
    const r = rowOf(index, n);
    const c = colOf(index, n);
    const cx = left + c * cell + cell * 0.55;
    const cy = bottom + (n - 1 - r) * cell + cell * 0.22;
    const pulse = 0.82 + 0.18 * Math.sin((this.pulse / 1.2) * Math.PI * 2);
    const rad = cell * 0.2 * pulse;

    g.fillColor = new Color(255, 255, 255, 46);
    g.circle(cx, cy, rad * 1.55);
    g.fill();
    g.strokeColor = new Color(255, 255, 255, 230);
    g.lineWidth = 3;
    g.circle(cx, cy, rad * 1.15);
    g.stroke();
    g.circle(cx, cy, rad * 0.7);
    g.stroke();

    const palmX = cx + cell * 0.06;
    const palmY = cy - cell * 0.08;
    g.fillColor = hex('#FFFFFF');
    g.circle(palmX, palmY, cell * 0.17);
    g.fill();
    g.strokeColor = new Color(40, 40, 40, 64);
    g.lineWidth = 1.5;
    g.circle(palmX, palmY, cell * 0.17);
    g.stroke();

    for (let i = -1; i <= 2; i++) {
      const fx = palmX + i * cell * 0.075 - cell * 0.04;
      const fy = palmY + cell * 0.1;
      g.fillColor = hex('#FFFFFF');
      g.roundRect(fx, fy, cell * 0.07, cell * 0.2, 5);
      g.fill();
    }
    g.fillColor = hex('#FFFFFF');
    g.roundRect(palmX - cell * 0.26, palmY - cell * 0.02, cell * 0.16, cell * 0.09, 5);
    g.fill();
  }
}

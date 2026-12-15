import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UITransform,
  view,
} from 'cc';
import { i18n } from '../../core/localization/I18n';
import type { CoachStep } from '../../core/level/TechniqueCoach';
import { REGION_COLORS } from '../board/BoardTheme';

const { ccclass } = _decorator;

/** Pure black veil — same overlay for HUD and non-spotlight board. */
const MASK = new Color(0, 0, 0, 170);

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Coach chrome: one semi-transparent **black** overlay over HUD + board,
 * with rectangular hole-cuts for spotlight cells. Tip bubble sits above the
 * mask (unmasked). Does not recolor tiles — it literally paints a black veil.
 */
@ccclass('TechniqueGuidePanel')
export class TechniqueGuidePanel extends Component {
  private root: Node | null = null;
  private dimGfx: Graphics | null = null;
  private bubble: Node | null = null;
  private chipHost: Node | null = null;
  private bodyLabel: Label | null = null;
  private boardFrame: { x: number; y: number; size: number } = { x: 0, y: 40, size: 900 };
  /** Cell indices that stay unmasked (focus ∪ targets). */
  private holeIndices = new Set<number>();
  private gridSize = 8;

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

  setBoardFrame(frame: { x: number; y: number; size: number }, gridSize = 8): void {
    this.boardFrame = frame;
    this.gridSize = Math.max(1, gridSize);
    if (this.root?.active) this.redrawDim();
  }

  /**
   * Hole-cut cell indices (teaching-related + actionable). Empty = veil whole board.
   * @deprecated Prefer setSpotlightCellIndices — kept name for GameController call site.
   */
  setSpotlightHoles(
    holes: Array<{ x: number; y: number; w: number; h: number; radius: number }> | number[],
  ): void {
    if (holes.length > 0 && typeof holes[0] === 'number') {
      this.setSpotlightCellIndices(holes as number[]);
      return;
    }
    // Legacy rects ignored for mask geometry — indices must be set via setSpotlightCellIndices.
    if (this.root?.active) this.redrawDim();
  }

  setSpotlightCellIndices(indices: number[]): void {
    this.holeIndices = new Set(indices.filter((i) => i >= 0));
    if (this.root?.active) this.redrawDim();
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
    this.root.active = true;
  }

  hide(): void {
    this.holeIndices = new Set();
    if (this.root) this.root.active = false;
  }

  isVisible(): boolean {
    return !!this.root?.active;
  }

  /**
   * Paint one black semi-transparent veil: HUD/outside + board strips with
   * rectangular holes for spotlight cells (not tile recoloring).
   */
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

    // Outside the board — same black veil as on-board mask.
    g.rect(-halfW, top, visible.width, halfH - top);
    g.fill();
    g.rect(-halfW, -halfH, visible.width, bottom + halfH);
    g.fill();
    if (left > -halfW) {
      g.rect(-halfW, bottom, left + halfW, size);
      g.fill();
    }
    if (right < halfW) {
      g.rect(right, bottom, halfW - right, size);
      g.fill();
    }

    // Board: continuous black strips per row, skipping hole columns.
    const n = this.gridSize;
    const cell = size / n;
    for (let r = 0; r < n; r++) {
      const rowY = bottom + (n - 1 - r) * cell;
      let c = 0;
      while (c < n) {
        const idx = r * n + c;
        if (this.holeIndices.has(idx)) {
          c += 1;
          continue;
        }
        const start = c;
        while (c < n && !this.holeIndices.has(r * n + c)) c += 1;
        const segW = (c - start) * cell;
        if (segW > 0) {
          g.rect(left + start * cell, rowY, segW, cell);
          g.fill();
        }
      }
    }
  }
}

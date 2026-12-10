import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UITransform,
} from 'cc';
import type { SessionSnapshot } from '../../app/GameSession';
import { i18n } from '../../core/localization/I18n';
import { BOARD_THEME } from '../board/BoardTheme';
import { drawCatIcon } from '../board/CellIcons';

const { ccclass } = _decorator;

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Figma game HUD (from cut-frame screenshot):
 * brand TL + hearts TR → level + badge → 3 rule cards → 放置进度 bar.
 */
@ccclass('GameHUD')
export class GameHUD extends Component {
  private brandLabel: Label | null = null;
  private levelLabel: Label | null = null;
  private badgeLabel: Label | null = null;
  private heartsLabel: Label | null = null;
  private progressTitle: Label | null = null;
  private progressLabel: Label | null = null;
  private messageLabel: Label | null = null;
  private chrome: Graphics | null = null;
  private ruleCaptions: Array<Label | null> = [null, null, null];

  onLoad(): void {
    const chromeNode = new Node('HudChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(1080, 1920);
    this.chrome = chromeNode.addComponent(Graphics);
    this.node.addChild(chromeNode);

    this.brandLabel = this.makeLabel('Brand', -320, 910, 28, true, 360);
    if (this.brandLabel) {
      this.brandLabel.string = i18n.t('app.title');
      this.brandLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    }

    this.heartsLabel = this.makeLabel('Hearts', 380, 910, 30, false, 200);
    if (this.heartsLabel) {
      this.heartsLabel.color = hex(BOARD_THEME.heart);
      this.heartsLabel.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }

    this.levelLabel = this.makeLabel('Level', -120, 845, 52, true, 420);
    if (this.levelLabel) this.levelLabel.color = hex(BOARD_THEME.levelTitle);

    this.badgeLabel = this.makeLabel('Badge', 160, 845, 22, true, 110);
    if (this.badgeLabel) this.badgeLabel.color = hex(BOARD_THEME.badgeText);

    this.progressTitle = this.makeLabel('ProgTitle', -280, 548, 24, true, 200);
    if (this.progressTitle) {
      this.progressTitle.string = i18n.t('hud.place_progress');
      this.progressTitle.horizontalAlign = Label.HorizontalAlign.LEFT;
    }
    this.progressLabel = this.makeLabel('ProgCount', 300, 548, 26, true, 140);
    if (this.progressLabel) this.progressLabel.color = hex(BOARD_THEME.progressText);

    this.messageLabel = this.makeLabel('Message', 0, -880, 24, false, 900);
  }

  render(snap: SessionSnapshot, message = ''): void {
    if (this.levelLabel) {
      this.levelLabel.string = i18n.t('hud.level', { id: snap.level.id });
    }
    if (this.badgeLabel) {
      this.badgeLabel.string = snap.level.difficultyLabel ?? '';
      this.badgeLabel.node.active = !!snap.level.difficultyLabel;
    }
    if (this.heartsLabel) {
      this.heartsLabel.string = this.formatHearts(snap.hearts, snap.heartsMax);
    }
    if (this.progressLabel) {
      this.progressLabel.string = `${snap.validation.validCatCount} / ${snap.level.size}`;
    }
    if (this.messageLabel) {
      this.messageLabel.string = message;
    }
    this.drawChrome(snap);
  }

  private drawChrome(snap: SessionSnapshot): void {
    if (!this.chrome) return;
    const g = this.chrome;
    g.clear();

    // Brand cat mark
    drawCatIcon(g, -470, 910, 56);

    // White card behind mid content
    g.fillColor = hex(BOARD_THEME.card);
    g.roundRect(-500, 500, 1000, 430, 28);
    g.fill();
    g.strokeColor = hex(BOARD_THEME.panelStroke);
    g.lineWidth = 2;
    g.roundRect(-500, 500, 1000, 430, 28);
    g.stroke();

    if (snap.level.difficultyLabel) {
      g.fillColor = hex(BOARD_THEME.badge);
      g.roundRect(105, 828, 110, 34, 14);
      g.fill();
    }

    // Rules: three columns, diagram above caption
    const panelY = 620;
    const slots = [-300, 0, 300];
    for (let i = 0; i < slots.length; i++) {
      const x = slots[i]!;
      this.drawRuleMini(g, x, panelY + 70, i);
      this.ensureRuleCaption(i, x, panelY + 8);
    }

    // Progress row
    const barY = 535;
    const barX = -120;
    const barW = 380;
    const barH = 18;
    drawCatIcon(g, -340, barY + 6, 58);
    g.fillColor = hex(BOARD_THEME.progressTrack);
    g.roundRect(barX, barY, barW, barH, 9);
    g.fill();
    const ratio = snap.level.size > 0 ? snap.validation.validCatCount / snap.level.size : 0;
    const fillW = Math.max(0, Math.min(1, ratio)) * barW;
    if (fillW > 2) {
      g.fillColor = hex(BOARD_THEME.progressFill);
      g.roundRect(barX, barY, fillW, barH, 9);
      g.fill();
    }
  }

  private drawRuleMini(g: Graphics, cx: number, cy: number, kind: number): void {
    const cell = 15;
    const gap = 2;
    const originX = cx - (cell * 3 + gap * 2) / 2;
    const originY = cy - (cell * 3 + gap * 2) / 2;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const x = originX + c * (cell + gap);
        const y = originY + (2 - r) * (cell + gap);
        let fill = '#EFDE8D';
        if (kind === 0) fill = r === 1 || c === 1 ? '#E5A596' : '#EFDE8D';
        else if (kind === 1) fill = r === 1 || c === 1 ? '#99BBE2' : '#EFDE8D';
        g.fillColor = hex(fill);
        g.roundRect(x, y, cell, cell, 4);
        g.fill();
      }
    }
    drawCatIcon(g, cx, cy - 1, 32);
    g.strokeColor = hex('#5D4037');
    g.lineWidth = 1.8;
    const mark = (r: number, c: number): void => {
      const x = originX + c * (cell + gap) + cell / 2;
      const y = originY + (2 - r) * (cell + gap) + cell / 2;
      const s = 3.5;
      g.moveTo(x - s, y - s);
      g.lineTo(x + s, y + s);
      g.stroke();
      g.moveTo(x + s, y - s);
      g.lineTo(x - s, y + s);
      g.stroke();
    };
    if (kind === 0) {
      mark(0, 1);
      mark(1, 0);
      mark(1, 2);
      mark(2, 1);
    } else if (kind === 1) {
      mark(1, 0);
      mark(1, 2);
      mark(0, 1);
      mark(2, 1);
    } else {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        if (!(r === 1 && c === 1)) mark(r, c);
      }
    }
  }

  private ensureRuleCaption(kind: number, x: number, y: number): void {
    const keys = ['rules.color', 'rules.rowcol', 'rules.touch'] as const;
    let label = this.ruleCaptions[kind];
    if (!label) {
      label = this.makeLabel(`RuleCap${kind}`, x, y, 18, true, 220);
      label.color = hex(BOARD_THEME.text);
      this.ruleCaptions[kind] = label;
    }
    label.string = i18n.t(keys[kind]!).replace(' ', '\n');
    label.lineHeight = 24;
    label.node.setPosition(x, y, 0);
  }

  private formatHearts(hearts: number, max: number): string {
    return '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, max - hearts));
  }

  private makeLabel(
    name: string,
    x: number,
    y: number,
    fontSize: number,
    bold: boolean,
    width: number,
  ): Label {
    const n = new Node(name);
    n.layer = this.node.layer;
    n.addComponent(UITransform).setContentSize(width, 64);
    n.setPosition(x, y, 0);
    const label = n.addComponent(Label);
    label.fontSize = fontSize;
    label.isBold = bold;
    label.color = hex(BOARD_THEME.text);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    this.node.addChild(n);
    return label;
  }
}

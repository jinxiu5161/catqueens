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
 * Figma/reference game HUD:
 * level + difficulty pill, hearts, recessed rules strip (icon | copy), cat progress.
 */
@ccclass('GameHUD')
export class GameHUD extends Component {
  private levelLabel: Label | null = null;
  private badgeLabel: Label | null = null;
  private heartsLabel: Label | null = null;
  private progressLabel: Label | null = null;
  private ticketLabel: Label | null = null;
  private messageLabel: Label | null = null;
  private chrome: Graphics | null = null;
  private ruleCaptions: Array<Label | null> = [null, null, null];

  onLoad(): void {
    const chromeNode = new Node('HudChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(1080, 1920);
    this.chrome = chromeNode.addComponent(Graphics);
    this.node.addChild(chromeNode);

    // Title cluster: 「第 N 关」 then pill immediately to the right
    this.levelLabel = this.makeLabel('LevelLabel', -40, 900, 46, true, 360);
    if (this.levelLabel) this.levelLabel.color = hex(BOARD_THEME.levelTitle);

    this.badgeLabel = this.makeLabel('BadgeLabel', 170, 900, 22, true, 110);
    if (this.badgeLabel) this.badgeLabel.color = hex(BOARD_THEME.badgeText);

    this.heartsLabel = this.makeLabel('HeartsLabel', 0, 845, 36, false, 280);
    if (this.heartsLabel) this.heartsLabel.color = hex(BOARD_THEME.danger);

    this.progressLabel = this.makeLabel('ProgressLabel', 210, 548, 28, true, 140);
    if (this.progressLabel) this.progressLabel.color = hex(BOARD_THEME.progressText);

    this.ticketLabel = this.makeLabel('TicketLabel', 0, -820, 22, false, 500);
    if (this.ticketLabel) this.ticketLabel.color = hex(BOARD_THEME.textMuted);
    this.messageLabel = this.makeLabel('MessageLabel', 0, -870, 26, false, 900);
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
      this.progressLabel.string = `${snap.validation.validCatCount}/${snap.level.size}`;
    }
    if (this.ticketLabel) {
      this.ticketLabel.string = i18n.t('hud.tickets', { n: snap.tickets });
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

    if (snap.level.difficultyLabel) {
      g.fillColor = hex(BOARD_THEME.badge);
      g.roundRect(115, 882, 110, 34, 11);
      g.fill();
    }

    // Recessed rules panel (inner-shadow feel: outer + inset)
    const panelW = 960;
    const panelH = 150;
    const panelX = -panelW / 2;
    const panelY = 655;
    g.fillColor = hex(BOARD_THEME.panel);
    g.roundRect(panelX, panelY, panelW, panelH, 22);
    g.fill();
    g.fillColor = hex(BOARD_THEME.panelInset);
    g.roundRect(panelX + 6, panelY + 6, panelW - 12, panelH - 12, 18);
    g.fill();

    // Three slots: mini board left, caption right of icon
    const slots = [
      { iconX: -330, textX: -230 },
      { iconX: -20, textX: 80 },
      { iconX: 280, textX: 380 },
    ];
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]!;
      this.drawRuleMini(g, slot.iconX, panelY + panelH / 2 + 4, i);
      this.ensureRuleCaption(i, slot.textX, panelY + panelH / 2);
    }

    // Progress: cat + thick pill + count
    const barY = 545;
    const barX = -200;
    const barW = 360;
    const barH = 22;
    drawCatIcon(g, barX - 56, barY + 6, 78);
    g.fillColor = hex(BOARD_THEME.progressTrack);
    g.roundRect(barX, barY, barW, barH, 11);
    g.fill();
    const ratio = snap.level.size > 0 ? snap.validation.validCatCount / snap.level.size : 0;
    const fillW = Math.max(0, Math.min(1, ratio)) * barW;
    if (fillW > 2) {
      g.fillColor = hex(BOARD_THEME.progressFill);
      g.roundRect(barX, barY, fillW, barH, 11);
      g.fill();
    }
  }

  private drawRuleMini(g: Graphics, cx: number, cy: number, kind: number): void {
    const cell = 14;
    const gap = 2;
    const originX = cx - (cell * 3 + gap * 2) / 2;
    const originY = cy - (cell * 3 + gap * 2) / 2;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const x = originX + c * (cell + gap);
        const y = originY + (2 - r) * (cell + gap);
        let fill = '#F5D76E';
        if (kind === 0) {
          const onRegion = r === 1 || c === 1;
          fill = onRegion ? '#9DD16A' : '#F5D76E';
        } else if (kind === 1) {
          fill = r === 1 || c === 1 ? '#E8923A' : '#F5D76E';
        }
        g.fillColor = hex(fill);
        g.roundRect(x, y, cell, cell, 3.5);
        g.fill();
      }
    }
    drawCatIcon(g, cx, cy - 1, 30);
    g.strokeColor = hex(BOARD_THEME.danger);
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
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (r === 1 && c === 1) continue;
          mark(r, c);
        }
      }
    }
  }

  private ensureRuleCaption(kind: number, x: number, y: number): void {
    const keys = ['rules.color', 'rules.rowcol', 'rules.touch'] as const;
    let label = this.ruleCaptions[kind];
    if (!label) {
      label = this.makeLabel(`RuleCap${kind}`, x, y, 20, true, 200);
      label.color = hex(BOARD_THEME.text);
      label.horizontalAlign = Label.HorizontalAlign.LEFT;
      this.ruleCaptions[kind] = label;
    }
    // Two-line captions like the reference
    const raw = i18n.t(keys[kind]!);
    label.string = raw.replace(' ', '\n');
    label.lineHeight = 26;
    label.node.setPosition(x, y, 0);
  }

  private formatHearts(hearts: number, max: number): string {
    const filled = '♥'.repeat(Math.max(0, hearts));
    const empty = '♡'.repeat(Math.max(0, max - hearts));
    return filled + empty;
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

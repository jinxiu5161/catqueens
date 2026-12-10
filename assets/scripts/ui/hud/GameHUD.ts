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
 * Cream-theme HUD: level + difficulty pill, hearts, rules strip, cat progress.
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
  onLoad(): void {
    const chromeNode = new Node('HudChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(1080, 1920);
    this.chrome = chromeNode.addComponent(Graphics);
    this.node.addChild(chromeNode);

    this.levelLabel = this.makeLabel('LevelLabel', -80, 880, 44, true, 420);
    this.badgeLabel = this.makeLabel('BadgeLabel', 140, 880, 22, true, 120);
    if (this.badgeLabel) this.badgeLabel.color = hex(BOARD_THEME.badgeText);

    this.heartsLabel = this.makeLabel('HeartsLabel', 0, 820, 34, false, 400);
    if (this.heartsLabel) this.heartsLabel.color = hex(BOARD_THEME.danger);

    this.progressLabel = this.makeLabel('ProgressLabel', 200, 560, 26, true, 160);
    this.ticketLabel = this.makeLabel('TicketLabel', 0, -820, 24, false, 500);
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

    // Difficulty pill behind badge text
    if (snap.level.difficultyLabel) {
      g.fillColor = hex(BOARD_THEME.badge);
      g.roundRect(80, 862, 120, 36, 12);
      g.fill();
    }

    // Rules panel
    const panelW = 920;
    const panelH = 168;
    const panelX = -panelW / 2;
    const panelY = 620;
    g.fillColor = hex(BOARD_THEME.panel);
    g.roundRect(panelX, panelY, panelW, panelH, 20);
    g.fill();
    g.strokeColor = hex(BOARD_THEME.panelStroke);
    g.lineWidth = 2;
    g.roundRect(panelX, panelY, panelW, panelH, 20);
    g.stroke();

    const slots = [
      { x: -300, title: i18n.t('rules.color') },
      { x: 0, title: i18n.t('rules.rowcol') },
      { x: 300, title: i18n.t('rules.touch') },
    ];
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]!;
      this.drawRuleMini(g, slot.x, panelY + 98, i);
    }

    // Progress cat + bar
    const barY = 548;
    const barX = -180;
    const barW = 320;
    const barH = 18;
    drawCatIcon(g, barX - 48, barY + 4, 70);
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

  /** Tiny 3×3 diagram for each core rule. */
  private drawRuleMini(g: Graphics, cx: number, cy: number, kind: number): void {
    const cell = 16;
    const gap = 2;
    const originX = cx - (cell * 3 + gap * 2) / 2;
    const originY = cy - (cell * 3 + gap * 2) / 2;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const x = originX + c * (cell + gap);
        const y = originY + (2 - r) * (cell + gap);
        let fill = '#F6D96B';
        if (kind === 0) {
          // one color region (center 5 cells tinted green)
          const onRegion = r === 1 || c === 1;
          fill = onRegion ? '#A8D98A' : '#F6D96B';
        } else if (kind === 1) {
          fill = r === 1 || c === 1 ? '#F0A35E' : '#F6D96B';
        } else {
          fill = '#F6D96B';
        }
        g.fillColor = hex(fill);
        g.roundRect(x, y, cell, cell, 4);
        g.fill();
      }
    }
    // cat at center
    drawCatIcon(g, cx, cy - 2, 34);
    // X marks
    g.strokeColor = hex(BOARD_THEME.danger);
    g.lineWidth = 2;
    const mark = (r: number, c: number): void => {
      const x = originX + c * (cell + gap) + cell / 2;
      const y = originY + (2 - r) * (cell + gap) + cell / 2;
      const s = 4;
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

    // caption under diagram — drawn as labels once in onLoad would be better;
    // keep short text via Graphics-less Labels created lazily.
    this.ensureRuleCaption(kind, cx, cy - 58);
  }

  private ruleCaptions: Array<Label | null> = [null, null, null];

  private ensureRuleCaption(kind: number, x: number, y: number): void {
    const keys = ['rules.color', 'rules.rowcol', 'rules.touch'] as const;
    let label = this.ruleCaptions[kind];
    if (!label) {
      label = this.makeLabel(`RuleCap${kind}`, x, y, 20, true, 260);
      label.color = hex(BOARD_THEME.text);
      this.ruleCaptions[kind] = label;
    }
    label.string = i18n.t(keys[kind]!);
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
    n.addComponent(UITransform).setContentSize(width, 56);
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

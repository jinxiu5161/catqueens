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
import { mountUiSlice } from '../UiSpriteMount';

const { ccclass } = _decorator;

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Figma game HUD (frame 21:53): brand + hearts → level + badge → rules → 放置进度.
 * Prefers PNG slices under resources/ui; Graphics remains as soft fallback.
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
  private heartIcons: Node[] = [];
  private slicesMounted = false;

  onLoad(): void {
    const chromeNode = new Node('HudChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(1080, 1920);
    this.chrome = chromeNode.addComponent(Graphics);
    this.node.addChild(chromeNode);

    this.brandLabel = this.makeLabel('Brand', -300, 910, 28, true, 360);
    if (this.brandLabel) {
      this.brandLabel.string = i18n.t('app.title');
      this.brandLabel.color = hex(BOARD_THEME.brandText);
      this.brandLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    }

    this.heartsLabel = this.makeLabel('Hearts', 380, 910, 22, false, 200);
    if (this.heartsLabel) {
      this.heartsLabel.color = hex(BOARD_THEME.badgeText);
      this.heartsLabel.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }

    this.levelLabel = this.makeLabel('Level', -120, 845, 52, true, 420);
    if (this.levelLabel) this.levelLabel.color = hex(BOARD_THEME.levelTitle);

    this.badgeLabel = this.makeLabel('Badge', 160, 845, 22, true, 110);
    if (this.badgeLabel) this.badgeLabel.color = hex(BOARD_THEME.badgeText);

    this.progressTitle = this.makeLabel('ProgTitle', -220, 548, 24, true, 200);
    if (this.progressTitle) {
      this.progressTitle.string = i18n.t('hud.place_progress');
      this.progressTitle.color = hex(BOARD_THEME.brandText);
      this.progressTitle.horizontalAlign = Label.HorizontalAlign.LEFT;
    }
    this.progressLabel = this.makeLabel('ProgCount', 300, 548, 26, true, 140);
    if (this.progressLabel) this.progressLabel.color = hex(BOARD_THEME.progressText);

    this.messageLabel = this.makeLabel('Message', 0, -880, 24, false, 900);

    this.mountStaticSlices();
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
      // Heart PNGs handle icons; keep empty (or count fallback if slices missing).
      this.heartsLabel.string = this.slicesMounted ? '' : this.formatHearts(snap.hearts, snap.heartsMax);
    }
    this.syncHearts(snap.hearts, snap.heartsMax);
    if (this.progressLabel) {
      this.progressLabel.string = `${snap.validation.validCatCount} / ${snap.level.size}`;
    }
    if (this.messageLabel) {
      this.messageLabel.string = message;
    }
    this.drawChrome(snap);
  }

  private mountStaticSlices(): void {
    // Brand + progress cats
    mountUiSlice(this.node, 'brandCat', -470, 910, 48);
    mountUiSlice(this.node, 'progressCat', -400, 548, 44);

    // Three rule diagrams
    const slots = [-300, 0, 300];
    const keys = ['ruleColor', 'ruleRowCol', 'ruleTouch'] as const;
    for (let i = 0; i < slots.length; i++) {
      mountUiSlice(this.node, keys[i]!, slots[i]!, 690, 96, `rule-${keys[i]}`);
      this.ensureRuleCaption(i, slots[i]!, 610);
    }

    // Heart icons (up to 3 slots)
    for (let i = 0; i < 3; i++) {
      const h = mountUiSlice(this.node, 'heart', 420 - i * 36, 910, 28, `heart-${i}`);
      h.active = false;
      this.heartIcons.push(h);
    }
    this.slicesMounted = true;
  }

  private syncHearts(hearts: number, max: number): void {
    const n = Math.max(0, Math.min(this.heartIcons.length, max));
    for (let i = 0; i < this.heartIcons.length; i++) {
      const node = this.heartIcons[i]!;
      node.active = i < n && i < hearts;
      node.setPosition(420 - i * 36, 910, 0);
    }
  }

  private drawChrome(snap: SessionSnapshot): void {
    if (!this.chrome) return;
    const g = this.chrome;
    g.clear();

    // Soft fallback brand cat if slice inactive
    drawCatIcon(g, -470, 910, 56);

    // Heart pill
    g.fillColor = hex(BOARD_THEME.heartPill);
    g.roundRect(300, 888, 180, 44, 22);
    g.fill();

    // Rules card
    g.fillColor = hex(BOARD_THEME.card);
    g.roundRect(-500, 560, 1000, 240, 28);
    g.fill();
    g.strokeColor = hex(BOARD_THEME.panelStroke);
    g.lineWidth = 2;
    g.roundRect(-500, 560, 1000, 240, 28);
    g.stroke();

    // Rule column insets
    const slots = [-300, 0, 300];
    for (const x of slots) {
      g.fillColor = hex(BOARD_THEME.panelInset);
      g.roundRect(x - 140, 585, 280, 190, 16);
      g.fill();
    }

    if (snap.level.difficultyLabel) {
      g.fillColor = hex(BOARD_THEME.badge);
      g.roundRect(105, 828, 110, 34, 14);
      g.fill();
    }

    // Progress track + soft fallback cat
    const barY = 535;
    const barX = -120;
    const barW = 380;
    const barH = 18;
    drawCatIcon(g, -400, barY + 8, 50);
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

import {
  _decorator,
  Button,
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
import { GAME_UI } from '../GameLayout';
import { applyUiSlice, mountUiSlice } from '../UiSpriteMount';
import { catBlinking } from '../CatBlink';
import { strokeEmptyHeart } from '../board/WrongPlaceDraw';

const { ccclass } = _decorator;

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Figma game HUD (frame 21:53): brand + hearts → level + badge → rules → 放置进度.
 */
@ccclass('GameHUD')
export class GameHUD extends Component {
  private brandLabel: Label | null = null;
  private levelLabel: Label | null = null;
  private badgeLabel: Label | null = null;
  private heartsFallback: Label | null = null;
  private progressTitle: Label | null = null;
  private progressLabel: Label | null = null;
  private messageLabel: Label | null = null;
  private chrome: Graphics | null = null;
  private ruleCaptions: Array<Label | null> = [null, null, null];
  private heartIcons: Node[] = [];
  private badgeBgX = 0;
  private brandCat: Node | null = null;
  private progressCat: Node | null = null;
  private blinkPhase = 0;
  private staminaLabel: Label | null = null;
  private onBuy: (() => void) | null = null;

  onLoad(): void {
    const chromeNode = new Node('HudChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(GAME_UI.designW, GAME_UI.designH);
    this.chrome = chromeNode.addComponent(Graphics);
    this.node.addChild(chromeNode);

    const L = GAME_UI.left;
    const brandTextX = L + GAME_UI.brandIcon + GAME_UI.brandGap;
    this.brandLabel = this.makeLabel(
      'Brand',
      brandTextX,
      GAME_UI.brandY,
      GAME_UI.brandFont,
      true,
      320,
      true,
    );
    if (this.brandLabel) {
      this.brandLabel.string = i18n.t('app.title');
      this.brandLabel.color = hex(BOARD_THEME.brandText);
    }

    this.heartsFallback = this.makeLabel('HeartsFb', GAME_UI.right - 80, GAME_UI.brandY, 22, false, 160, false);
    if (this.heartsFallback) {
      this.heartsFallback.color = hex(BOARD_THEME.badgeText);
      this.heartsFallback.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }

    this.levelLabel = this.makeLabel('Level', L, GAME_UI.levelY, GAME_UI.levelFont, true, 480, true);
    if (this.levelLabel) this.levelLabel.color = hex(BOARD_THEME.levelTitle);

    this.badgeLabel = this.makeLabel('Badge', L + 200, GAME_UI.levelY, 22, true, GAME_UI.badgeW, false);
    if (this.badgeLabel) this.badgeLabel.color = hex(BOARD_THEME.badgeText);

    const progY = GAME_UI.progressY;
    const progTextX = L + GAME_UI.progressIcon + 14;
    this.progressTitle = this.makeLabel('ProgTitle', progTextX, progY, 24, true, 160, true);
    if (this.progressTitle) {
      this.progressTitle.string = i18n.t('hud.place_progress');
      this.progressTitle.color = hex(BOARD_THEME.brandText);
    }
    this.progressLabel = this.makeLabel('ProgCount', GAME_UI.right - 70, progY, 26, true, 120, false);
    if (this.progressLabel) this.progressLabel.color = hex(BOARD_THEME.progressText);

    this.messageLabel = this.makeLabel('Message', 0, -900, 24, false, 900, false);

    this.staminaLabel = this.makeLabel('Stamina', 8, GAME_UI.brandY, 24, true, 120, false);
    if (this.staminaLabel) this.staminaLabel.color = hex('#8A5A32');

    const buy = new Node('BuyStamina');
    buy.layer = this.node.layer;
    buy.addComponent(UITransform).setContentSize(44, 44);
    buy.setPosition(78, GAME_UI.brandY, 0);
    const buyBtn = buy.addComponent(Button);
    buyBtn.transition = Button.Transition.SCALE;
    buy.on(Button.EventType.CLICK, () => this.onBuy?.(), this);
    const buyLabel = new Node('Plus');
    buyLabel.layer = this.node.layer;
    buyLabel.addComponent(UITransform).setContentSize(44, 44);
    const plus = buyLabel.addComponent(Label);
    plus.string = '+';
    plus.fontSize = 28;
    plus.isBold = true;
    plus.color = hex('#FFFFFF');
    plus.horizontalAlign = Label.HorizontalAlign.CENTER;
    plus.verticalAlign = Label.VerticalAlign.CENTER;
    buy.addChild(buyLabel);
    this.node.addChild(buy);

    this.mountStaticSlices();
  }

  setBuyHandler(handler: () => void): void {
    this.onBuy = handler;
  }

  update(dt: number): void {
    this.blinkPhase += dt;
    if (this.brandCat?.isValid) {
      applyUiSlice(
        this.brandCat,
        catBlinking(this.blinkPhase) ? 'brandCatBlink' : 'brandCat',
        GAME_UI.brandIcon,
      );
    }
    if (this.progressCat?.isValid) {
      applyUiSlice(
        this.progressCat,
        catBlinking(this.blinkPhase + 1.3, 3.8) ? 'progressCatBlink' : 'progressCat',
        GAME_UI.progressIcon,
      );
    }
  }

  render(snap: SessionSnapshot, message = ''): void {
    if (this.levelLabel) {
      this.levelLabel.string = i18n.t('hud.level', { id: snap.level.id });
      // Place badge just after level text (approx by char count).
      const approx = Math.min(480, 28 + this.levelLabel.string.length * 30);
      this.badgeBgX = GAME_UI.left + approx + GAME_UI.badgeGap;
      if (this.badgeLabel) {
        this.badgeLabel.node.setPosition(this.badgeBgX + GAME_UI.badgeW / 2, GAME_UI.levelY, 0);
      }
    }
    if (this.badgeLabel) {
      this.badgeLabel.string = snap.level.difficultyLabel ?? '';
      this.badgeLabel.node.active = !!snap.level.difficultyLabel;
    }
    this.syncHearts(snap.hearts, snap.heartsMax);
    if (this.staminaLabel) {
      this.staminaLabel.string = i18n.t('hud.stamina', { n: snap.stamina, max: snap.staminaMax });
    }
    if (this.heartsFallback) {
      const anyHeart = this.heartIcons.some((n) => n.active);
      this.heartsFallback.string = anyHeart
        ? ''
        : '♥'.repeat(Math.max(0, snap.hearts)) + '♡'.repeat(Math.max(0, snap.heartsMax - snap.hearts));
    }
    if (this.progressLabel) {
      this.progressLabel.string = `${snap.validation.validCatCount} / ${snap.level.size}`;
    }
    if (this.messageLabel) {
      this.messageLabel.string = message;
    }
    this.drawChrome(snap);
  }

  private mountStaticSlices(): void {
    const L = GAME_UI.left;
    this.brandCat = mountUiSlice(
      this.node,
      'brandCat',
      L + GAME_UI.brandIcon / 2,
      GAME_UI.brandY,
      GAME_UI.brandIcon,
    );
    this.progressCat = mountUiSlice(
      this.node,
      'progressCat',
      L + GAME_UI.progressIcon / 2,
      GAME_UI.progressY,
      GAME_UI.progressIcon,
    );

    const rulesCy = GAME_UI.rulesY;
    const colW = (GAME_UI.contentW - GAME_UI.rulesPad * 2 - 16) / 3;
    const firstCx = L + GAME_UI.rulesPad + colW / 2;
    const keys = ['ruleColor', 'ruleRowCol', 'ruleTouch'] as const;
    for (let i = 0; i < 3; i++) {
      const cx = firstCx + i * (colW + 8);
      mountUiSlice(this.node, keys[i]!, cx, rulesCy + 16, 78, `rule-${keys[i]}`);
      this.ensureRuleCaption(i, cx, rulesCy - 48);
    }

    for (let i = 0; i < 3; i++) {
      const h = mountUiSlice(this.node, 'heart', 0, GAME_UI.brandY, GAME_UI.heartSize, `heart-${i}`);
      h.active = false;
      this.heartIcons.push(h);
    }
  }

  private heartPillMetrics(hearts: number): { pillW: number; pillX: number; startX: number; show: number } {
    const show = Math.max(0, hearts);
    const inner =
      show <= 0
        ? 0
        : show * GAME_UI.heartSize + Math.max(0, show - 1) * GAME_UI.heartGap;
    const pillW = Math.max(GAME_UI.heartsPillMinW, inner + GAME_UI.heartsPillPadX * 2);
    const pillX = GAME_UI.right - pillW;
    const startX = pillX + (pillW - inner) / 2 + GAME_UI.heartSize / 2;
    return { pillW, pillX, startX, show };
  }

  private syncHearts(hearts: number, max: number): void {
    const slots = Math.max(0, Math.min(this.heartIcons.length, max));
    const filled = Math.max(0, Math.min(slots, hearts));
    const { startX } = this.heartPillMetrics(slots);
    for (let i = 0; i < this.heartIcons.length; i++) {
      const node = this.heartIcons[i]!;
      node.setPosition(startX + i * (GAME_UI.heartSize + GAME_UI.heartGap), GAME_UI.brandY, 0);
      node.active = i < filled;
    }
  }

  private drawChrome(snap: SessionSnapshot): void {
    if (!this.chrome) return;
    const g = this.chrome;
    g.clear();
    const L = GAME_UI.left;
    const W = GAME_UI.contentW;

    // Stamina pill: lightning, n/5, buy affordance.
    g.fillColor = hex('#F8E7D4');
    g.roundRect(-108, GAME_UI.brandY - 22, 210, 44, 22);
    g.fill();
    g.fillColor = hex('#4C8DFF');
    const boltX = -88;
    const boltY = GAME_UI.brandY;
    g.moveTo(boltX, boltY + 14);
    g.lineTo(boltX + 16, boltY + 14);
    g.lineTo(boltX + 6, boltY + 1);
    g.lineTo(boltX + 20, boltY + 1);
    g.lineTo(boltX + 2, boltY - 16);
    g.lineTo(boltX + 10, boltY - 2);
    g.lineTo(boltX - 4, boltY - 2);
    g.close();
    g.fill();
    g.fillColor = hex('#3CB86A');
    g.circle(78, GAME_UI.brandY, 18);
    g.fill();

    // Hearts pill — icons centered inside
    const slots = Math.max(snap.heartsMax, this.heartIcons.length);
    const { pillW, pillX, startX } = this.heartPillMetrics(slots);
    const pillH = GAME_UI.heartsPillH;
    const pillY = GAME_UI.brandY - pillH / 2;
    g.fillColor = hex(BOARD_THEME.heartPill);
    g.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
    g.fill();
    const lostFrom = Math.max(0, snap.hearts);
    for (let i = lostFrom; i < slots; i++) {
      strokeEmptyHeart(
        g,
        startX + i * (GAME_UI.heartSize + GAME_UI.heartGap),
        GAME_UI.brandY,
        GAME_UI.heartSize,
      );
    }

    // Difficulty badge behind label
    if (snap.level.difficultyLabel) {
      const bx = this.badgeBgX || L + 280;
      g.fillColor = hex(BOARD_THEME.badge);
      g.roundRect(bx, GAME_UI.levelY - GAME_UI.badgeH / 2, GAME_UI.badgeW, GAME_UI.badgeH, 14);
      g.fill();
    }

    // Rules outer card + stroke
    const rulesX = L;
    const rulesY = GAME_UI.rulesY - GAME_UI.rulesH / 2;
    g.fillColor = hex(BOARD_THEME.card);
    g.roundRect(rulesX, rulesY, W, GAME_UI.rulesH, 22);
    g.fill();
    g.strokeColor = hex(BOARD_THEME.panelStroke);
    g.lineWidth = 3;
    g.roundRect(rulesX, rulesY, W, GAME_UI.rulesH, 22);
    g.stroke();

    // Rule column insets (no stroke — matches Figma)
    const colW = (W - GAME_UI.rulesPad * 2 - 16) / 3;
    const insetH = GAME_UI.rulesH - GAME_UI.rulesPad * 2;
    for (let i = 0; i < 3; i++) {
      const x = L + GAME_UI.rulesPad + i * (colW + 8);
      g.fillColor = hex(BOARD_THEME.panelInset);
      g.roundRect(x, rulesY + GAME_UI.rulesPad, colW, insetH, 14);
      g.fill();
    }

    // Progress track
    const progY = GAME_UI.progressY;
    const barX = L + GAME_UI.progressIcon + 14 + 150;
    const barW = GAME_UI.right - 90 - barX;
    const barH = GAME_UI.progressBarH;
    g.fillColor = hex(BOARD_THEME.progressTrack);
    g.roundRect(barX, progY - barH / 2, barW, barH, barH / 2);
    g.fill();
    const ratio = snap.level.size > 0 ? snap.validation.validCatCount / snap.level.size : 0;
    const fillW = Math.max(0, Math.min(1, ratio)) * barW;
    if (fillW > 2) {
      g.fillColor = hex(BOARD_THEME.progressFill);
      g.roundRect(barX, progY - barH / 2, fillW, barH, barH / 2);
      g.fill();
    }
  }

  private ensureRuleCaption(kind: number, x: number, y: number): void {
    const keys = ['rules.color', 'rules.rowcol', 'rules.touch'] as const;
    let label = this.ruleCaptions[kind];
    if (!label) {
      label = this.makeLabel(`RuleCap${kind}`, x, y, 22, true, 300, false);
      label.color = hex(BOARD_THEME.text);
      this.ruleCaptions[kind] = label;
    }
    label.string = i18n.t(keys[kind]!);
    label.lineHeight = 26;
    label.overflow = Label.Overflow.SHRINK;
    label.node.setPosition(x, y, 0);
  }

  private makeLabel(
    name: string,
    x: number,
    y: number,
    fontSize: number,
    bold: boolean,
    width: number,
    leftAnchor: boolean,
  ): Label {
    const n = new Node(name);
    n.layer = this.node.layer;
    const ui = n.addComponent(UITransform);
    ui.setContentSize(width, Math.max(40, fontSize + 16));
    if (leftAnchor) {
      ui.setAnchorPoint(0, 0.5);
      n.setPosition(x, y, 0);
    } else {
      n.setPosition(x, y, 0);
    }
    const label = n.addComponent(Label);
    label.fontSize = fontSize;
    label.isBold = bold;
    label.color = hex(BOARD_THEME.text);
    label.horizontalAlign = leftAnchor ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    this.node.addChild(n);
    return label;
  }
}

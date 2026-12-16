import {
  _decorator,
  Button,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UITransform,
  view,
} from 'cc';
import type { SessionSnapshot } from '../../app/GameSession';
import { GameConfig } from '../../core/meta/GameConfig';
import { i18n } from '../../core/localization/I18n';
import { mountUiSlice } from '../UiSpriteMount';

const { ccclass } = _decorator;

export interface FailReviveHandlers {
  onReviveAd: () => void;
  onRetry: () => void;
  onHome: () => void;
  onBuy: () => void;
}

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/** Warm cream fail / revive modal, matching the level-clear popup. */
@ccclass('FailRevivePanel')
export class FailRevivePanel extends Component {
  private handlers: FailReviveHandlers | null = null;
  private root: Node | null = null;
  private card: Node | null = null;
  private chrome: Graphics | null = null;
  private staminaLabel: Label | null = null;
  private subtitle: Label | null = null;
  private detail: Label | null = null;
  private retryBtn: Node | null = null;
  private reviveBtn: Node | null = null;
  private retryCost: Label | null = null;
  private reviveReward: Label | null = null;
  private buyBtn: Node | null = null;

  onLoad(): void {
    const visible = view.getVisibleSize();
    this.root = new Node('FailRoot');
    this.root.layer = this.node.layer;
    this.root.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.node.addChild(this.root);

    const dim = new Node('FailDim');
    dim.layer = this.node.layer;
    dim.addComponent(UITransform).setContentSize(visible.width, visible.height);
    const dimG = dim.addComponent(Graphics);
    dimG.fillColor = new Color(40, 28, 20, 150);
    dimG.rect(-visible.width / 2, -visible.height / 2, visible.width, visible.height);
    dimG.fill();
    this.root.addChild(dim);

    this.card = new Node('FailCard');
    this.card.layer = this.node.layer;
    this.card.addComponent(UITransform).setContentSize(760, 1080);
    this.card.setPosition(0, 10, 0);
    this.root.addChild(this.card);

    const chromeNode = new Node('FailChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(760, 1080);
    this.chrome = chromeNode.addComponent(Graphics);
    this.card.addChild(chromeNode);

    this.staminaLabel = this.label(this.card, 'Stamina', -150, 470, 32, true, 180, '#8A5A32');
    this.label(this.card, 'Left', 150, 470, 26, false, 200, '#A07850').string = i18n.t('hud.stamina_left');
    this.mkButton(this.card, 'Buy', 250, 470, 56, 56, '#3CB86A', '#3CB86A', () => this.handlers?.onBuy());
    this.setBtn(this.card.getChildByName('Buy'), '+', '#FFFFFF', 0);

    const title = this.label(this.card, 'Title', 0, 360, 64, true, 560, '#4C8DFF');
    title.string = i18n.t('fail.almost');

    mountUiSlice(this.card, 'failCat', 0, 150, 250, 'fail-cat');

    this.subtitle = this.label(this.card, 'Sub', 0, -20, 32, true, 560, '#6B4A32');
    this.detail = this.label(this.card, 'Detail', 0, -70, 26, false, 560, '#8A6A48');

    this.retryBtn = this.mkButton(this.card, 'Retry', 0, -180, 620, 108, '#8A4A32', '#8A4A32', () =>
      this.handlers?.onRetry(),
    );
    this.setBtn(this.retryBtn, i18n.t('fail.retry'), '#FFFFFF', 14);
    this.retryCost = this.label(this.retryBtn, 'Cost', 0, -28, 22, true, 120, '#FFE7C2');

    this.reviveBtn = this.mkButton(this.card, 'Revive', 0, -310, 620, 108, '#F0C14A', '#E0A830', () =>
      this.handlers?.onReviveAd(),
    );
    this.setBtn(this.reviveBtn, `▶  ${i18n.t('fail.revive')}`, '#6B4A12', 8);
    this.reviveReward = this.label(this.reviveBtn, 'Reward', 0, -28, 20, true, 280, '#6B4A12');

    this.buyBtn = this.mkButton(this.card, 'BuyPack', 0, -180, 620, 108, '#3CB86A', '#2E9A56', () =>
      this.handlers?.onBuy(),
    );
    this.setBtn(this.buyBtn, i18n.t('stamina.buy'), '#FFFFFF', 12);
    this.label(this.buyBtn, 'Price', 0, -28, 20, true, 220, '#E8FFE8').string = i18n.t('stamina.buy_price');

    this.mkButton(this.card, 'Home', 0, -450, 320, 84, '#FFFDF8', '#C4A484', () =>
      this.handlers?.onHome(),
    );
    this.setBtn(this.card.getChildByName('Home'), i18n.t('btn.home'), '#6B4A32', 0);

    this.root.active = false;
  }

  setHandlers(handlers: FailReviveHandlers): void {
    this.handlers = handlers;
  }

  render(snap: SessionSnapshot): void {
    if (!this.root) return;
    const show = snap.needsRevive || snap.levelFailed || snap.noStamina;
    this.root.active = show;
    if (!show) return;

    if (this.staminaLabel) {
      this.staminaLabel.string = i18n.t('hud.stamina', { n: snap.stamina, max: snap.staminaMax });
    }
    if (this.subtitle) {
      this.subtitle.string = snap.noStamina
        ? i18n.t('stamina.empty_title')
        : i18n.t('fail.subtitle', { id: snap.level.id });
    }
    if (this.detail) {
      this.detail.string = snap.noStamina ? i18n.t('stamina.empty_detail') : i18n.t('fail.encourage');
    }

    const canRetry = !snap.noStamina && snap.stamina >= GameConfig.staminaCostOnStart;
    if (this.retryBtn) this.retryBtn.active = canRetry || snap.needsRevive;
    if (this.retryCost) {
      this.retryCost.string = canRetry ? `⚡ -${GameConfig.staminaCostOnStart}` : '';
    }
    if (this.retryBtn && !canRetry) this.retryBtn.active = false;
    if (this.buyBtn) this.buyBtn.active = !canRetry;

    const revivesLeft = Math.max(0, snap.maxRevives - snap.revivesUsed);
    const canRevive = snap.needsRevive && revivesLeft > 0;
    if (this.reviveBtn) this.reviveBtn.active = canRevive;
    if (this.reviveReward) {
      this.reviveReward.string = canRevive
        ? i18n.t('fail.revive_reward', { n: GameConfig.heartsAfterRevive })
        : '';
    }
    this.drawCard();
  }

  private drawCard(): void {
    if (!this.chrome) return;
    const g = this.chrome;
    g.clear();
    g.fillColor = hex('#FFF8EE');
    g.roundRect(-380, -540, 760, 1080, 48);
    g.fill();
    g.strokeColor = hex('#F0D7B4');
    g.lineWidth = 4;
    g.roundRect(-380, -540, 760, 1080, 48);
    g.stroke();

    g.fillColor = hex('#F8E7D4');
    g.roundRect(-330, 438, 660, 72, 36);
    g.fill();

    g.fillColor = hex('#4C8DFF');
    g.moveTo(-292, 486);
    g.lineTo(-268, 486);
    g.lineTo(-280, 462);
    g.lineTo(-258, 462);
    g.lineTo(-286, 432);
    g.lineTo(-274, 456);
    g.lineTo(-296, 456);
    g.close();
    g.fill();
  }

  private label(
    parent: Node,
    name: string,
    x: number,
    y: number,
    size: number,
    bold: boolean,
    width: number,
    color: string,
  ): Label {
    const n = new Node(name);
    n.layer = parent.layer;
    n.addComponent(UITransform).setContentSize(width, size + 16);
    n.setPosition(x, y, 0);
    const label = n.addComponent(Label);
    label.fontSize = size;
    label.lineHeight = size + 8;
    label.isBold = bold;
    label.color = hex(color);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    label.overflow = Label.Overflow.SHRINK;
    parent.addChild(n);
    return label;
  }

  private mkButton(
    parent: Node,
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke: string,
    cb: () => void,
  ): Node {
    const n = new Node(name);
    n.layer = parent.layer;
    n.addComponent(UITransform).setContentSize(w, h);
    n.setPosition(x, y, 0);
    const g = n.addComponent(Graphics);
    g.fillColor = hex(fill);
    g.roundRect(-w / 2, -h / 2, w, h, 28);
    g.fill();
    g.strokeColor = hex(stroke);
    g.lineWidth = 3;
    g.roundRect(-w / 2, -h / 2, w, h, 28);
    g.stroke();
    const btn = n.addComponent(Button);
    btn.transition = Button.Transition.SCALE;
    n.on(Button.EventType.CLICK, cb, this);
    const labelNode = new Node('Label');
    labelNode.layer = n.layer;
    labelNode.addComponent(UITransform).setContentSize(w, h);
    labelNode.setPosition(0, name === 'Retry' || name === 'Revive' ? 12 : 0, 0);
    const label = labelNode.addComponent(Label);
    label.fontSize = name === 'Buy' ? 28 : 32;
    label.isBold = true;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    n.addChild(labelNode);
    parent.addChild(n);
    return n;
  }

  private setBtn(btn: Node | null, text: string, color: string, y: number): void {
    const labelNode = btn?.getChildByName('Label');
    const label = labelNode?.getComponent(Label);
    if (!label || !labelNode) return;
    label.string = text;
    label.color = hex(color);
    labelNode.setPosition(0, y, 0);
  }
}

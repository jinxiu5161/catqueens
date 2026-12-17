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
import { i18n } from '../../core/localization/I18n';
import { mountUiSlice } from '../UiSpriteMount';

const { ccclass } = _decorator;

export interface LevelClearHandlers {
  onHome: () => void;
  onNext: () => void;
  onBuy: () => void;
}

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/** Warm cream clear modal: stars, trophy cat, reward, home / next. */
@ccclass('LevelClearPanel')
export class LevelClearPanel extends Component {
  private handlers: LevelClearHandlers | null = null;
  private root: Node | null = null;
  private card: Node | null = null;
  private chrome: Graphics | null = null;
  private staminaLabel: Label | null = null;
  private subtitle: Label | null = null;
  private rewardLabel: Label | null = null;
  private nextCost: Label | null = null;
  private nextBtn: Node | null = null;
  private starLabels: Label[] = [];

  onLoad(): void {
    const visible = view.getVisibleSize();
    this.root = new Node('ClearRoot');
    this.root.layer = this.node.layer;
    this.root.addComponent(UITransform).setContentSize(visible.width, visible.height);
    this.node.addChild(this.root);

    const dim = new Node('ClearDim');
    dim.layer = this.node.layer;
    dim.addComponent(UITransform).setContentSize(visible.width, visible.height);
    const dimG = dim.addComponent(Graphics);
    dimG.fillColor = new Color(40, 28, 20, 150);
    dimG.rect(-visible.width / 2, -visible.height / 2, visible.width, visible.height);
    dimG.fill();
    this.root.addChild(dim);

    this.card = new Node('ClearCard');
    this.card.layer = this.node.layer;
    this.card.addComponent(UITransform).setContentSize(760, 1080);
    this.card.setPosition(0, 10, 0);
    this.root.addChild(this.card);

    const chromeNode = new Node('ClearChrome');
    chromeNode.layer = this.node.layer;
    chromeNode.addComponent(UITransform).setContentSize(760, 1080);
    this.chrome = chromeNode.addComponent(Graphics);
    this.card.addChild(chromeNode);

    this.staminaLabel = this.label(this.card, 'Stamina', -150, 470, 32, true, 180, '#8A5A32');
    this.label(this.card, 'Left', 150, 470, 26, false, 200, '#A07850').string = i18n.t('hud.stamina_left');

    const title = this.label(this.card, 'Title', 0, 360, 64, true, 520, '#E0A020');
    title.string = i18n.t('win.title');
    this.label(this.card, 'StarL', -250, 360, 36, true, 60, '#F0C14A').string = '✦';
    this.label(this.card, 'StarR', 250, 360, 36, true, 60, '#F0C14A').string = '✦';

    mountUiSlice(this.card, 'placeCat', 0, 150, 210, 'clear-cat');

    this.subtitle = this.label(this.card, 'Sub', 0, -10, 32, true, 560, '#6B4A32');

    for (let i = 0; i < 3; i++) {
      const star = this.label(this.card, `Rate${i}`, (i - 1) * 78, -80, 52, true, 70, '#F0B429');
      star.string = '★';
      this.starLabels.push(star);
    }

    this.label(this.card, 'RewardTitle', 0, -170, 26, false, 240, '#8A6A48').string = i18n.t('win.reward');
    this.rewardLabel = this.label(this.card, 'Reward', 0, -220, 32, true, 420, '#3D7BD9');

    this.mkButton(this.card, 'Home', -175, -400, 280, 108, '#FFFDF8', '#C4A484', () =>
      this.handlers?.onHome(),
    );
    this.setBtn(this.card.getChildByName('Home'), i18n.t('btn.home'), '#6B4A32');

    this.nextBtn = this.mkButton(this.card, 'Next', 175, -400, 300, 108, '#C4492C', '#C4492C', () =>
      this.handlers?.onNext(),
    );
    this.setBtn(this.nextBtn, i18n.t('btn.next'), '#FFFFFF');
    this.nextCost = this.label(this.nextBtn, 'Cost', 0, -28, 20, true, 80, '#FFE7C2');

    this.mkButton(this.card, 'Buy', 250, 470, 56, 56, '#3CB86A', '#3CB86A', () => this.handlers?.onBuy());
    this.setBtn(this.card.getChildByName('Buy'), '+', '#FFFFFF');

    this.root.active = false;
  }

  setHandlers(handlers: LevelClearHandlers): void {
    this.handlers = handlers;
  }

  render(snap: SessionSnapshot): void {
    if (!this.root) return;
    if (!snap.won) {
      this.root.active = false;
      return;
    }
    this.root.active = true;
    if (this.staminaLabel) {
      this.staminaLabel.string = i18n.t('hud.stamina', { n: snap.stamina, max: snap.staminaMax });
    }
    if (this.subtitle) this.subtitle.string = i18n.t('win.subtitle', { id: snap.level.id });
    for (let i = 0; i < this.starLabels.length; i++) {
      this.starLabels[i]!.color = hex(i < snap.clearStars ? '#F0B429' : '#E4D3BE');
    }
    if (this.rewardLabel) {
      if (snap.staminaReward > 0) this.rewardLabel.string = `⚡ ${i18n.t('win.reward_stamina')}`;
      else if (snap.clearStars >= 3) this.rewardLabel.string = i18n.t('win.reward_full');
      else this.rewardLabel.string = i18n.t('win.reward_none');
      this.rewardLabel.color = hex(snap.staminaReward > 0 ? '#3D7BD9' : '#A89880');
    }
    const canNext = snap.stamina >= 1;
    if (this.nextBtn) this.nextBtn.active = true;
    if (this.nextCost) {
      this.nextCost.string = canNext ? i18n.t('win.next_cost') : '';
      this.nextCost.node.active = canNext;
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

    // Lightning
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

    // Trophy cup behind the cat.
    g.fillColor = hex('#E2B34A');
    g.roundRect(-70, 78, 140, 90, 18);
    g.fill();
    g.fillColor = hex('#F0C85A');
    g.ellipse(0, 168, 78, 22);
    g.fill();
    g.fillColor = hex('#C9922E');
    g.rect(-16, 48, 32, 36);
    g.fill();
    g.roundRect(-48, 28, 96, 24, 8);
    g.fill();

    g.strokeColor = hex('#E4D0B4');
    g.lineWidth = 2;
    g.moveTo(-300, -170);
    g.lineTo(-90, -170);
    g.stroke();
    g.moveTo(90, -170);
    g.lineTo(300, -170);
    g.stroke();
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
    labelNode.setPosition(0, name === 'Next' ? 12 : 0, 0);
    const label = labelNode.addComponent(Label);
    label.fontSize = 32;
    label.isBold = true;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    n.addChild(labelNode);
    parent.addChild(n);
    return n;
  }

  private setBtn(btn: Node | null, text: string, color: string): void {
    const label = btn?.getChildByName('Label')?.getComponent(Label);
    if (!label) return;
    label.string = text;
    label.color = hex(color);
  }
}

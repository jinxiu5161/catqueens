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
import { i18n } from '../../core/localization/I18n';
import { BOARD_THEME } from '../board/BoardTheme';
import { mountUiSlice } from '../UiSpriteMount';
import type { UiSliceKey } from '../UiSlices';

const { ccclass } = _decorator;

export interface ActionBarHandlers {
  onHome: () => void;
  onHint: () => void;
  onApplyHint: () => void;
  onNext: () => void;
  /** Kept for undo/redo/clear if needed later; not shown in Figma footer. */
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
}

function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

/**
 * Figma footer: 2×2 — 返回主页 | 提示 / 应用提示(+券) | 下一关
 */
@ccclass('ActionBar')
export class ActionBar extends Component {
  private handlers: ActionBarHandlers | null = null;
  private applyBtn: Node | null = null;
  private ticketLabel: Label | null = null;
  private ticket = 0;

  onLoad(): void {
    const bar = new Node('BarRoot');
    bar.layer = this.node.layer;
    bar.addComponent(UITransform).setContentSize(1000, 220);
    bar.setPosition(0, -760, 0);
    this.node.addChild(bar);

    this.makeFilledButton(bar, 'home', i18n.t('btn.home'), -220, 55, 400, 78, {
      fill: BOARD_THEME.buttonHomeBg,
      stroke: BOARD_THEME.buttonHomeStroke,
      text: BOARD_THEME.button,
      icon: 'iconHome',
    }, () => this.handlers?.onHome());

    this.makeFilledButton(bar, 'hint', i18n.t('btn.hint'), 220, 55, 400, 78, {
      fill: BOARD_THEME.buttonHintBg,
      stroke: BOARD_THEME.buttonHintStroke,
      text: BOARD_THEME.accent,
      icon: 'iconHint',
    }, () => this.handlers?.onHint());

    this.applyBtn = this.makeFilledButton(bar, 'apply', i18n.t('btn.apply_hint'), -220, -55, 400, 78, {
      fill: BOARD_THEME.buttonHomeBg,
      stroke: BOARD_THEME.buttonHomeStroke,
      text: BOARD_THEME.accent,
    }, () => this.handlers?.onApplyHint());

    // Ticket pill on apply button
    const pill = new Node('TicketPill');
    pill.layer = this.applyBtn.layer;
    pill.addComponent(UITransform).setContentSize(120, 32);
    pill.setPosition(120, 18, 0);
    const pg = pill.addComponent(Graphics);
    pg.fillColor = hex(BOARD_THEME.badge);
    pg.roundRect(-60, -16, 120, 32, 12);
    pg.fill();
    const pl = new Node('T');
    pl.layer = pill.layer;
    pl.addComponent(UITransform).setContentSize(120, 32);
    this.ticketLabel = pl.addComponent(Label);
    this.ticketLabel.fontSize = 18;
    this.ticketLabel.isBold = true;
    this.ticketLabel.color = hex(BOARD_THEME.badgeText);
    this.ticketLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
    this.ticketLabel.verticalAlign = Label.VerticalAlign.CENTER;
    this.ticketLabel.string = i18n.t('hud.tickets', { n: 0 });
    pill.addChild(pl);
    this.applyBtn.addChild(pill);
    this.applyBtn.active = false;

    this.makeFilledButton(bar, 'next', i18n.t('btn.next'), 220, -55, 400, 78, {
      fill: BOARD_THEME.buttonPrimary,
      stroke: BOARD_THEME.buttonPrimary,
      text: '#FFFFFF',
      icon: 'iconNext',
      iconAfter: true,
    }, () => this.handlers?.onNext());
  }

  setHandlers(handlers: ActionBarHandlers): void {
    this.handlers = handlers;
  }

  setApplyVisible(visible: boolean): void {
    if (this.applyBtn) this.applyBtn.active = visible;
  }

  setTicketCount(n: number): void {
    this.ticket = n;
    if (this.ticketLabel) {
      this.ticketLabel.string = i18n.t('hud.tickets', { n });
    }
  }

  private makeFilledButton(
    parent: Node,
    name: string,
    text: string,
    x: number,
    y: number,
    w: number,
    h: number,
    colors: {
      fill: string;
      stroke: string;
      text: string;
      icon?: UiSliceKey;
      iconAfter?: boolean;
    },
    cb: () => void,
  ): Node {
    const n = new Node(name);
    n.layer = parent.layer;
    n.addComponent(UITransform).setContentSize(w, h);
    n.setPosition(x, y, 0);
    const g = n.addComponent(Graphics);
    g.fillColor = hex(colors.fill);
    g.roundRect(-w / 2, -h / 2, w, h, 18);
    g.fill();
    if (colors.stroke !== colors.fill) {
      g.strokeColor = hex(colors.stroke);
      g.lineWidth = 3;
      g.roundRect(-w / 2, -h / 2, w, h, 18);
      g.stroke();
    }
    const btn = n.addComponent(Button);
    btn.transition = Button.Transition.SCALE;
    n.on(Button.EventType.CLICK, cb, this);

    const hasIcon = !!colors.icon;
    const labelNode = new Node('Label');
    labelNode.layer = n.layer;
    labelNode.addComponent(UITransform).setContentSize(w - (hasIcon ? 40 : 0), h);
    labelNode.setPosition(hasIcon ? (colors.iconAfter ? -12 : 16) : 0, hasIcon && !colors.iconAfter ? -8 : 0, 0);
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = hasIcon && !colors.iconAfter ? 24 : 28;
    label.isBold = true;
    label.color = hex(colors.text);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    n.addChild(labelNode);

    if (colors.icon) {
      const ix = colors.iconAfter ? 70 : 0;
      const iy = colors.iconAfter ? 0 : 14;
      mountUiSlice(n, colors.icon, ix, iy, 28);
    }

    parent.addChild(n);
    return n;
  }
}

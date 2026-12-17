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
import { GAME_UI } from '../GameLayout';
import { mountUiSlice } from '../UiSpriteMount';
import type { UiSliceKey } from '../UiSlices';

const { ccclass } = _decorator;

export interface ActionBarHandlers {
  onHome: () => void;
  onHint: () => void;
  onApplyHint: () => void;
  onNext: () => void;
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
 * Footer 2×2 — taller home/hint/next; Y placed by GameController under the board.
 */
@ccclass('ActionBar')
export class ActionBar extends Component {
  private handlers: ActionBarHandlers | null = null;
  private applyBtn: Node | null = null;
  private ticketLabel: Label | null = null;
  private ticket = 0;
  private barRoot: Node | null = null;

  onLoad(): void {
    const bar = new Node('BarRoot');
    bar.layer = this.node.layer;
    bar.addComponent(UITransform).setContentSize(GAME_UI.contentW, GAME_UI.footerStackH + 8);
    bar.setPosition(0, -700, 0);
    this.barRoot = bar;
    this.node.addChild(bar);

    const w = GAME_UI.btnW;
    const gap = GAME_UI.btnGapX;
    const leftX = -w / 2 - gap / 2;
    const rightX = w / 2 + gap / 2;
    const topY = (GAME_UI.bottomBtnH + GAME_UI.btnGapY) / 2;
    const botY = -topY;

    this.makeFilledButton(bar, 'home', i18n.t('btn.home'), leftX, topY, w, GAME_UI.topBtnH, {
      fill: BOARD_THEME.buttonHomeBg,
      stroke: BOARD_THEME.buttonHomeStroke,
      text: BOARD_THEME.button,
      icon: 'iconHome',
      stacked: true,
    }, () => this.handlers?.onHome());

    this.makeFilledButton(bar, 'hint', i18n.t('btn.hint'), rightX, topY, w, GAME_UI.topBtnH, {
      fill: BOARD_THEME.buttonHintBg,
      stroke: BOARD_THEME.buttonHintStroke,
      text: BOARD_THEME.accent,
      icon: 'iconHint',
      stacked: true,
    }, () => this.handlers?.onHint());

    this.applyBtn = this.makeFilledButton(
      bar,
      'apply',
      i18n.t('btn.apply_hint'),
      leftX,
      botY,
      w,
      GAME_UI.bottomBtnH,
      {
        fill: BOARD_THEME.buttonHomeBg,
        stroke: BOARD_THEME.buttonHomeStroke,
        text: BOARD_THEME.accent,
      },
      () => this.handlers?.onApplyHint(),
    );

    const pill = new Node('TicketPill');
    pill.layer = this.applyBtn.layer;
    pill.addComponent(UITransform).setContentSize(110, 28);
    pill.setPosition(w * 0.28, 0, 0);
    const pg = pill.addComponent(Graphics);
    pg.fillColor = hex(BOARD_THEME.badge);
    pg.roundRect(-55, -14, 110, 28, 10);
    pg.fill();
    const pl = new Node('T');
    pl.layer = pill.layer;
    pl.addComponent(UITransform).setContentSize(110, 28);
    this.ticketLabel = pl.addComponent(Label);
    this.ticketLabel.fontSize = 16;
    this.ticketLabel.isBold = true;
    this.ticketLabel.color = hex(BOARD_THEME.badgeText);
    this.ticketLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
    this.ticketLabel.verticalAlign = Label.VerticalAlign.CENTER;
    this.ticketLabel.string = i18n.t('hud.tickets', { n: 0 });
    pill.addChild(pl);
    this.applyBtn.addChild(pill);
    this.applyBtn.active = false;

    this.makeFilledButton(bar, 'next', i18n.t('btn.next'), rightX, botY, w, GAME_UI.bottomBtnH, {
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

  /** Center Y of the 2-row footer stack (design space). */
  setBarY(y: number): void {
    if (this.barRoot) this.barRoot.setPosition(0, y, 0);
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
      stacked?: boolean;
    },
    cb: () => void,
  ): Node {
    const n = new Node(name);
    n.layer = parent.layer;
    n.addComponent(UITransform).setContentSize(w, h);
    n.setPosition(x, y, 0);
    const g = n.addComponent(Graphics);
    g.fillColor = hex(colors.fill);
    g.roundRect(-w / 2, -h / 2, w, h, 14);
    g.fill();
    g.strokeColor = hex(colors.stroke);
    g.lineWidth = 2.5;
    g.roundRect(-w / 2, -h / 2, w, h, 14);
    g.stroke();

    const btn = n.addComponent(Button);
    btn.transition = Button.Transition.SCALE;
    n.on(Button.EventType.CLICK, cb, this);

    const stacked = !!colors.stacked;
    const labelNode = new Node('Label');
    labelNode.layer = n.layer;
    labelNode.addComponent(UITransform).setContentSize(w - 24, stacked ? 28 : h);
    labelNode.setPosition(
      colors.iconAfter ? -10 : 0,
      stacked ? -14 : 0,
      0,
    );
    const label = labelNode.addComponent(Label);
    label.string = text;
    label.fontSize = stacked ? 22 : 26;
    label.isBold = true;
    label.color = hex(colors.text);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    n.addChild(labelNode);

    if (colors.icon) {
      const ix = colors.iconAfter ? 78 : 0;
      const iy = stacked ? 12 : 0;
      mountUiSlice(n, colors.icon, ix, iy, stacked ? 26 : 24);
    }

    parent.addChild(n);
    return n;
  }
}

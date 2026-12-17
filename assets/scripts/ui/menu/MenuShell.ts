import {
  Button,
  Color,
  Graphics,
  Label,
  Node,
  UITransform,
  view,
} from 'cc';
import { GameConfig } from '../../core/meta/GameConfig';
import { platformService } from '../../core/platform/PlatformService';
import { grantStamina } from '../../core/meta/StaminaClock';
import { saveService } from '../../core/save/SaveService';
import type { SaveDataV1 } from '../../core/save/SaveTypes';
import { mountUiSlice } from '../UiSpriteMount';
import type { UiSliceKey } from '../UiSlices';

/** Figma menu frames are 390 wide. Game design width is 1080. */
export function menuScale(): number {
  return view.getVisibleSize().width / 390;
}

export function hex(c: string): Color {
  const out = new Color();
  out.fromHEX(c);
  return out;
}

export function paintCreamDots(parent: Node): void {
  const size = view.getVisibleSize();
  const bg = new Node('CreamBg');
  bg.layer = parent.layer;
  bg.addComponent(UITransform).setContentSize(size.width, size.height);
  const g = bg.addComponent(Graphics);
  g.fillColor = hex('#FBF6ED');
  g.rect(-size.width / 2, -size.height / 2, size.width, size.height);
  g.fill();
  parent.addChild(bg);
}

export function label(
  parent: Node,
  name: string,
  text: string,
  x: number,
  y: number,
  size: number,
  bold: boolean,
  color: string,
  width = 640,
  align: 'left' | 'center' | 'right' = 'center',
): Label {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(width, size + 18);
  n.setPosition(x, y, 0);
  const lab = n.addComponent(Label);
  lab.string = text;
  lab.fontSize = size;
  lab.lineHeight = size + 8;
  lab.isBold = bold;
  lab.color = hex(color);
  lab.horizontalAlign =
    align === 'left'
      ? Label.HorizontalAlign.LEFT
      : align === 'right'
        ? Label.HorizontalAlign.RIGHT
        : Label.HorizontalAlign.CENTER;
  lab.verticalAlign = Label.VerticalAlign.CENTER;
  lab.overflow = Label.Overflow.SHRINK;
  parent.addChild(n);
  return lab;
}

export function icon(parent: Node, key: UiSliceKey, x: number, y: number, w: number, h = w): Node {
  const n = mountUiSlice(parent, key, x, y, w, key);
  n.getComponent(UITransform)?.setContentSize(w, h);
  return n;
}

export function button(
  parent: Node,
  name: string,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  textColor: string,
  cb: () => void,
  radius = 16,
  stroke = '#EADCCB',
): Node {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, h);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex(fill);
  g.roundRect(-w / 2, -h / 2, w, h, radius);
  g.fill();
  g.strokeColor = hex(stroke);
  g.lineWidth = 2;
  g.roundRect(-w / 2, -h / 2, w, h, radius);
  g.stroke();
  const btn = n.addComponent(Button);
  btn.transition = Button.Transition.SCALE;
  n.on(Button.EventType.CLICK, cb, parent);
  if (text) label(n, 'Label', text, 0, 0, Math.round(h * 0.36), true, textColor, w - 28);
  parent.addChild(n);
  return n;
}

export function card(
  parent: Node,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 20,
  fill = '#FFFCF7',
  stroke = '#EADCCB',
): Node {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, h);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex(fill);
  g.roundRect(-w / 2, -h / 2, w, h, radius);
  g.fill();
  if (stroke) {
    g.strokeColor = hex(stroke);
    g.lineWidth = 2;
    g.roundRect(-w / 2, -h / 2, w, h, radius);
    g.stroke();
  }
  parent.addChild(n);
  return n;
}

export interface HudHandles {
  stamina: Label;
  coins: Label;
  refresh: () => void;
}

/** Top stamina + ticket pills. Tickets stand in for the mock coin count. */
export function mountHud(
  parent: Node,
  opts: { back?: () => void; music?: boolean; onChanged?: () => void },
): HudHandles {
  const size = view.getVisibleSize();
  const s = menuScale();
  const top = size.height / 2 - 52 * s;
  const left = -size.width / 2 + 24 * s;

  const staminaW = 118 * s;
  const staminaPill = card(parent, 'StaminaPill', left + staminaW / 2, top, staminaW, 36 * s, 99);
  icon(staminaPill, 'menuBolt', -staminaW / 2 + 18 * s, 0, 16 * s);
  const stamina = label(staminaPill, 'N', '', -4 * s, 0, 13 * s, true, '#30221C', 52 * s);
  const plus = button(staminaPill, 'Plus', '', staminaW / 2 - 18 * s, 0, 22 * s, 22 * s, '#37754D', '#FFFFFF', () => {
    void buyStaminaPack().then(() => {
      hud.refresh();
      opts.onChanged?.();
    });
  }, 99, '#37754D');
  icon(plus, 'menuPlus', 0, 0, 13 * s);

  const coinW = 72 * s;
  const coinPill = card(parent, 'CoinPill', left + staminaW + 8 * s + coinW / 2, top, coinW, 36 * s, 99);
  icon(coinPill, 'menuCoin', -coinW / 2 + 18 * s, 0, 16 * s);
  const coins = label(coinPill, 'N', '', 10 * s, 0, 13 * s, true, '#30221C', 36 * s);

  if (opts.music) {
    const music = button(parent, 'Music', '', size.width / 2 - 24 * s - 22 * s, top, 44 * s, 44 * s, '#FFFCF7', '#30221C', () => {
      const save = saveService.load();
      save.settings.bgm = !save.settings.bgm;
      saveService.save(save);
      hud.refresh();
    }, 99);
    icon(music, 'menuMusic', 0, 0, 19 * s);
  }
  if (opts.back) {
    const back = button(parent, 'Back', '', size.width / 2 - 24 * s - 22 * s, top, 44 * s, 44 * s, '#FFFCF7', '#30221C', opts.back, 99);
    icon(back, 'menuBack', 0, 0, 19 * s);
  }

  const hud: HudHandles = {
    stamina,
    coins,
    refresh: () => {
      const save = saveService.load();
      stamina.string = `${save.economy.stamina}/${save.economy.staminaMax}`;
      coins.string = `${save.economy.tickets}`;
    },
  };
  hud.refresh();
  return hud;
}

export async function buyStaminaPack(): Promise<boolean> {
  const result = await platformService.purchase(GameConfig.staminaPackProductId);
  if (!result.ok) return false;
  const save = saveService.load();
  save.economy.stamina = grantStamina(
    save.economy.stamina,
    save.economy.staminaMax,
    GameConfig.staminaPackAmount,
  );
  if (save.economy.stamina >= save.economy.staminaMax) {
    save.economy.staminaRegenAt = Date.now();
  }
  saveService.save(save);
  return true;
}

export function progressBar(parent: Node, x: number, y: number, w: number, ratio: number): void {
  const s = menuScale();
  const h = 7 * s;
  const n = new Node('Bar');
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, h);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex('#F8EDDF');
  g.roundRect(-w / 2, -h / 2, w, h, h / 2);
  g.fill();
  const fill = Math.max(0, Math.min(1, ratio)) * w;
  if (fill > 2) {
    g.fillColor = hex('#A63E28');
    g.roundRect(-w / 2, -h / 2, fill, h, h / 2);
    g.fill();
  }
  parent.addChild(n);
}

export function toggleIcon(parent: Node, x: number, y: number, on: boolean, cb: () => void): Node {
  const s = menuScale();
  const n = button(parent, on ? 'On' : 'Off', '', x, y, 44 * s, 25 * s, '#00000000', '#FFFFFF', cb, 12, '#00000000');
  icon(n, on ? 'menuToggleOn' : 'menuToggleOff', 0, 0, 44 * s, 25 * s);
  return n;
}

export function stubNote(parent: Node, text: string): Label {
  return label(parent, 'Stub', text, 0, -view.getVisibleSize().height / 2 + 48, 22, false, '#775849', 800);
}

export function readSave(): SaveDataV1 {
  return saveService.load();
}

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
import { i18n } from '../../core/localization/I18n';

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
  g.fillColor = new Color(232, 214, 190, 90);
  const step = 36;
  for (let y = -size.height / 2; y < size.height / 2; y += step) {
    for (let x = -size.width / 2; x < size.width / 2; x += step) {
      g.circle(x + ((Math.round(y / step) % 2) * step) / 2, y, 2.2);
      g.fill();
    }
  }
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
  align: 'left' | 'center' = 'center',
): Label {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(width, size + 16);
  n.setPosition(x, y, 0);
  const lab = n.addComponent(Label);
  lab.string = text;
  lab.fontSize = size;
  lab.lineHeight = size + 8;
  lab.isBold = bold;
  lab.color = hex(color);
  lab.horizontalAlign = align === 'left' ? Label.HorizontalAlign.LEFT : Label.HorizontalAlign.CENTER;
  lab.verticalAlign = Label.VerticalAlign.CENTER;
  lab.overflow = Label.Overflow.SHRINK;
  parent.addChild(n);
  return lab;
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
): Node {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, h);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex(fill);
  g.roundRect(-w / 2, -h / 2, w, h, h / 2);
  g.fill();
  g.strokeColor = hex('#E7D3BA');
  g.lineWidth = 3;
  g.roundRect(-w / 2, -h / 2, w, h, h / 2);
  g.stroke();
  const btn = n.addComponent(Button);
  btn.transition = Button.Transition.SCALE;
  n.on(Button.EventType.CLICK, cb, parent);
  label(n, 'Label', text, 0, 0, 34, true, textColor, w - 24);
  parent.addChild(n);
  return n;
}

export function card(parent: Node, name: string, x: number, y: number, w: number, h: number): Node {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, h);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex('#FFFDF8');
  g.roundRect(-w / 2, -h / 2, w, h, 28);
  g.fill();
  parent.addChild(n);
  return n;
}

export interface HudHandles {
  stamina: Label;
  coins: Label;
  refresh: () => void;
}

/** Top stamina + ticket pills. Tickets stand in for the mock coin count; the game has no coin wallet. */
export function mountHud(
  parent: Node,
  opts: { back?: () => void; music?: boolean; onChanged?: () => void },
): HudHandles {
  const size = view.getVisibleSize();
  const top = size.height / 2 - 120;
  const left = -size.width / 2 + 48;

  const staminaPill = card(parent, 'StaminaPill', left + 150, top, 280, 72);
  const stamina = label(staminaPill, 'N', '', -20, 0, 30, true, '#8A5A32', 140);
  button(staminaPill, 'Plus', '+', 96, 0, 52, 52, '#3CB86A', '#FFFFFF', () => {
    void buyStaminaPack().then(() => {
      hud.refresh();
      opts.onChanged?.();
    });
  });

  const coinPill = card(parent, 'CoinPill', left + 430, top, 200, 72);
  const coins = label(coinPill, 'N', '', 16, 0, 30, true, '#8A5A32', 120);

  if (opts.music) {
    button(parent, 'Music', '♪', size.width / 2 - 70, top, 64, 64, '#FFFDF8', '#8A5A32', () => {
      const save = saveService.load();
      save.settings.bgm = !save.settings.bgm;
      saveService.save(save);
      hud.refresh();
    });
  }
  if (opts.back) {
    button(parent, 'Back', '‹', size.width / 2 - 70, top, 64, 64, '#FFFDF8', '#8A5A32', opts.back);
  }

  const hud: HudHandles = {
    stamina,
    coins,
    refresh: () => {
      const save = saveService.load();
      stamina.string = `⚡ ${save.economy.stamina}/${save.economy.staminaMax}`;
      coins.string = `● ${save.economy.tickets}`;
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
  const n = new Node('Bar');
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(w, 18);
  n.setPosition(x, y, 0);
  const g = n.addComponent(Graphics);
  g.fillColor = hex('#F3E6D4');
  g.roundRect(-w / 2, -9, w, 18, 9);
  g.fill();
  const fill = Math.max(0, Math.min(1, ratio)) * w;
  if (fill > 8) {
    g.fillColor = hex('#E08A4A');
    g.roundRect(-w / 2, -9, fill, 18, 9);
    g.fill();
  }
  parent.addChild(n);
}

export function toggleRow(
  parent: Node,
  name: string,
  title: string,
  x: number,
  y: number,
  on: boolean,
  cb: () => void,
): void {
  label(parent, `${name}T`, title, x - 180, y, 30, true, '#4A3728', 280, 'left');
  const knobX = on ? 28 : -28;
  const n = button(parent, name, '', x + 300, y, 92, 52, on ? '#7BC67E' : '#E4DDD4', '#FFFFFF', cb);
  const g = n.getComponent(Graphics);
  if (g) {
    g.fillColor = hex('#FFFFFF');
    g.circle(knobX, 0, 18);
    g.fill();
  }
}

export function stubNote(parent: Node, text: string): Label {
  return label(parent, 'Stub', text, 0, -view.getVisibleSize().height / 2 + 70, 24, false, '#A07850', 800);
}

export function readSave(): SaveDataV1 {
  return saveService.load();
}

void i18n;

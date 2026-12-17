import {
  _decorator,
  Color,
  Component,
  EventTouch,
  Label,
  Graphics,
  Mask,
  Node,
  UIOpacity,
  UITransform,
  view,
} from 'cc';
import { catBookService } from '../core/meta/CatBookService';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import {
  button,
  card,
  icon,
  label,
  menuScale,
  mountHud,
  paintCreamDots,
} from '../ui/menu/MenuShell';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

const NAMES: Array<[string, string, string]> = [
  ['橘后', 'ORANGE QUEEN', '传说'],
  ['奶油', 'CREAM', '稀有'],
  ['灰灰', 'CLOUD', '普通'],
  ['花花', 'CALICO', '史诗'],
  ['雪球', 'SNOWBALL', '史诗'],
  ['夜影', 'SHADOW', '传说'],
  ['橘白', 'ORANGE WHITE', '稀有'],
  ['银渐层', 'SILVER', '稀有'],
];

const RARITY: Record<string, { bg: string; fg: string }> = {
  传说: { bg: '#FAE8C4', fg: '#815008' },
  稀有: { bg: '#E5F2E8', fg: '#2F6B3C' },
  普通: { bg: '#E8EFF1', fg: '#32647C' },
  史诗: { bg: '#F0E8F6', fg: '#6B4A8A' },
};

@ccclass('CatBookController')
export class CatBookController extends Component {
  private content: Node | null = null;
  private viewport: Node | null = null;
  private collectedTab: Node | null = null;
  private lockedTab: Node | null = null;
  private showCollected = true;
  private dragY = 0;
  private contentY = 0;
  private minY = 0;
  private maxY = 0;
  private topY = 0;

  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());
    const save = saveService.load();
    catBookService.syncUnlocks(save);
    saveService.save(save);

    const size = view.getVisibleSize();
    const root = this.node;
    (root.getComponent(UITransform) || root.addComponent(UITransform)).setContentSize(
      size.width,
      size.height,
    );
    paintCreamDots(root);
    mountHud(root, { back: () => SceneRouter.load('MainMenu') });

    const s = menuScale();
    const contentW = size.width - 48 * s;
    const cats = catBookService.list();
    let y = size.height / 2 - 24 * s - 36 * s - 16 * s - 10 * s;
    y -= 22 * s;
    label(root, 'Title', '猫咪图鉴', -contentW / 2 + 160 * s, y, 34 * s, true, '#30221C', 320 * s, 'left');
    y -= 28 * s;
    label(root, 'En', `CAT COLLECTION · ${cats.length} CATS`, -contentW / 2 + 170 * s, y, 11 * s, true, '#A63E28', 360 * s, 'left');

    const tabH = 44 * s;
    const tabW = (contentW - 10 * s) / 2;
    y -= 18 * s + tabH / 2;
    this.collectedTab = button(root, 'Collected', '已收集', -tabW / 2 - 5 * s, y, tabW, tabH, '#A63E28', '#FFFFFF', () =>
      this.setTab(true), 14 * s, '#A63E28');
    this.lockedTab = button(root, 'Locked', '未收集', tabW / 2 + 5 * s, y, tabW, tabH, '#FFFCF7', '#30221C', () =>
      this.setTab(false), 14 * s);

    const viewTop = y - tabH / 2 - 14 * s;
    const viewBottom = -size.height / 2 + 24 * s;
    const viewH = Math.max(200, viewTop - viewBottom);
    const viewport = new Node('Viewport');
    viewport.layer = root.layer;
    viewport.addComponent(UITransform).setContentSize(contentW, viewH);
    viewport.setPosition(0, (viewTop + viewBottom) / 2, 0);
    viewport.addComponent(Mask);
    root.addChild(viewport);
    this.viewport = viewport;
    viewport.on(Node.EventType.TOUCH_START, this.onDragStart, this);
    viewport.on(Node.EventType.TOUCH_MOVE, this.onDragMove, this);

    this.renderGrid();
  }

  onDestroy(): void {
    const viewport = this.viewport;
    if (viewport?.isValid) {
      viewport.off(Node.EventType.TOUCH_START, this.onDragStart, this);
      viewport.off(Node.EventType.TOUCH_MOVE, this.onDragMove, this);
    }
    this.viewport = null;
    this.content = null;
  }

  private setTab(collected: boolean): void {
    this.showCollected = collected;
    this.paintTabs();
    this.renderGrid();
  }

  private paintTabs(): void {
    const paint = (node: Node | null, active: boolean) => {
      if (!node) return;
      const lab = node.getChildByName('Label')?.getComponent(Label);
      if (lab) {
        const c = new Color();
        c.fromHEX(active ? '#FFFFFF' : '#30221C');
        lab.color = c;
      }
      const g = node.getComponent(Graphics);
      const ui = node.getComponent(UITransform);
      if (!g || !ui) return;
      const w = ui.width;
      const h = ui.height;
      g.clear();
      const fill = new Color();
      fill.fromHEX(active ? '#A63E28' : '#FFFCF7');
      g.fillColor = fill;
      g.roundRect(-w / 2, -h / 2, w, h, 14 * menuScale());
      g.fill();
      const stroke = new Color();
      stroke.fromHEX(active ? '#A63E28' : '#EADCCB');
      g.strokeColor = stroke;
      g.lineWidth = 2;
      g.roundRect(-w / 2, -h / 2, w, h, 14 * menuScale());
      g.stroke();
    };
    paint(this.collectedTab, this.showCollected);
    paint(this.lockedTab, !this.showCollected);
  }

  private renderGrid(): void {
    const viewport = this.viewport;
    if (!viewport?.isValid) return;
    if (this.content?.isValid) this.content.destroy();

    const save = saveService.load();
    const s = menuScale();
    const contentW = viewport.getComponent(UITransform)!.width;
    const viewH = viewport.getComponent(UITransform)!.height;
    const cats = catBookService.list()
      .map((cat, i) => ({ cat, i }))
      .filter(({ cat }) => {
        const unlocked = save.collection.unlockedCatIds.includes(cat.id);
        return this.showCollected ? unlocked : !unlocked;
      });

    const gap = 10 * s;
    const cellW = (contentW - gap) / 2;
    const cellH = 123 * s;
    const rows = Math.max(1, Math.ceil(cats.length / 2));
    const contentH = Math.max(viewH, rows * (cellH + gap));
    const content = new Node('Content');
    content.layer = viewport.layer;
    content.addComponent(UITransform).setContentSize(contentW, contentH);
    viewport.addChild(content);
    this.content = content;

    const overflow = contentH - viewH;
    this.topY = overflow > 0 ? -overflow / 2 : (viewH - contentH) / 2;
    this.minY = this.topY;
    this.maxY = overflow > 0 ? overflow / 2 : this.topY;
    content.setPosition(0, this.topY, 0);

    if (cats.length === 0) {
      label(content, 'Empty', this.showCollected ? '还没有收集到猫咪' : '已经全部收集', 0, 0, 16 * s, false, '#775849', contentW);
      return;
    }

    cats.forEach(({ cat, i }, slot) => {
      const col = slot % 2;
      const row = Math.floor(slot / 2);
      const x = col === 0 ? -cellW / 2 - gap / 2 : cellW / 2 + gap / 2;
      const cy = contentH / 2 - cellH / 2 - row * (cellH + gap);
      const unlocked = save.collection.unlockedCatIds.includes(cat.id);
      const meta = NAMES[i] ?? [`小猫 ${i + 1}`, `CAT ${i + 1}`, i % 5 === 0 ? '传说' : '普通'];
      const cell = card(content, cat.id, x, cy, cellW, cellH, 16 * s);
      const art = icon(cell, 'menuHeroCat', 0, 16 * s, 76 * s, 75 * s);
      if (!unlocked) {
        const op = art.addComponent(UIOpacity);
        op.opacity = 84;
        const lock = card(cell, 'Lock', 0, -8 * s, 25 * s, 25 * s, 99, '#FFFCF7');
        icon(lock, 'menuLock', 0, 0, 14 * s);
      }
      const tone = RARITY[meta[2]!] ?? RARITY['普通']!;
      const tag = card(cell, 'Tag', -cellW / 2 + 28 * s, cellH / 2 - 16 * s, 46 * s, 20 * s, 99, tone.bg, '');
      label(tag, 'R', meta[2]!, 0, 0, 11 * s, true, tone.fg, 42 * s);
      label(cell, 'CN', unlocked ? meta[0]! : '未解锁', 0, -cellH / 2 + 28 * s, 13 * s, true, '#30221C', cellW - 16 * s);
      label(cell, 'EN', unlocked ? meta[1]! : 'LOCKED', 0, -cellH / 2 + 12 * s, 10 * s, true, '#775849', cellW - 16 * s);
    });
  }

  private onDragStart(e: EventTouch): void {
    this.dragY = e.getUILocation().y;
    this.contentY = this.content?.position.y ?? 0;
  }

  private onDragMove(e: EventTouch): void {
    if (!this.content) return;
    const dy = e.getUILocation().y - this.dragY;
    const next = Math.max(this.minY, Math.min(this.maxY, this.contentY + dy));
    this.content.setPosition(0, next, 0);
  }
}

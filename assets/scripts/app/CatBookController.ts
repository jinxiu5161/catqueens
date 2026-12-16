import {
  _decorator,
  Component,
  EventTouch,
  Mask,
  Node,
  UIOpacity,
  UITransform,
  view,
} from 'cc';
import { catBookService } from '../core/meta/CatBookService';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import { mountUiSlice } from '../ui/UiSpriteMount';
import { card, label, mountHud, paintCreamDots, progressBar } from '../ui/menu/MenuShell';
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

const RARITY_COLOR: Record<string, string> = {
  传说: '#E0A020',
  稀有: '#5AAA62',
  普通: '#7AA0C4',
  史诗: '#9A78C4',
};

@ccclass('CatBookController')
export class CatBookController extends Component {
  private content: Node | null = null;
  private viewport: Node | null = null;
  private dragY = 0;
  private contentY = 0;
  private minY = 0;
  private maxY = 0;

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

    label(root, 'Title', '猫咪图鉴', -180, 620, 64, true, '#3A2A22', 520, 'left');
    const cats = catBookService.list();
    const owned = save.collection.unlockedCatIds.length;
    label(root, 'En', `CAT COLLECTION · ${cats.length} CATS`, -80, 555, 24, true, '#C4A484', 640, 'left');

    const prog = card(root, 'Prog', 0, 450, 860, 120);
    label(prog, 'PT', '收集进度', -250, 22, 28, true, '#3A2A22', 280, 'left');
    label(prog, 'PN', `${owned} / ${cats.length}`, 280, 22, 28, true, '#C46A6A', 180);
    progressBar(prog, 0, -24, 760, owned / Math.max(1, cats.length));

    const viewport = new Node('Viewport');
    viewport.layer = root.layer;
    viewport.addComponent(UITransform).setContentSize(900, 980);
    viewport.setPosition(0, -80, 0);
    viewport.addComponent(Mask);
    root.addChild(viewport);
    this.viewport = viewport;

    const content = new Node('Content');
    content.layer = root.layer;
    const rows = Math.ceil(cats.length / 2);
    const contentH = rows * 280 + 40;
    content.addComponent(UITransform).setContentSize(900, contentH);
    viewport.addChild(content);
    this.content = content;
    this.maxY = 0;
    this.minY = Math.min(0, 980 - contentH);
    content.setPosition(0, this.maxY, 0);

    cats.forEach((cat, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = col === 0 ? -220 : 220;
      const y = contentH / 2 - 150 - row * 280;
      const unlocked = save.collection.unlockedCatIds.includes(cat.id);
      const meta = NAMES[i] ?? [`小猫 ${i + 1}`, `CAT ${i + 1}`, i % 5 === 0 ? '传说' : '普通'];
      const cell = card(content, cat.id, x, y, 400, 250);
      const art = mountUiSlice(cell, 'placeCat', 0, 28, 150, `${cat.id}-art`);
      if (!unlocked) {
        const op = art.addComponent(UIOpacity);
        op.opacity = 70;
      }
      label(cell, 'R', meta[2]!, -140, 95, 20, true, RARITY_COLOR[meta[2]!] ?? '#8A6A48', 90);
      label(cell, 'CN', unlocked ? meta[0]! : '未解锁', 0, -78, 30, true, '#3A2A22', 300);
      label(cell, 'EN', unlocked ? meta[1]! : 'LOCKED', 0, -112, 18, true, '#C4A484', 300);
    });

    viewport.on(Node.EventType.TOUCH_START, this.onDragStart, this);
    viewport.on(Node.EventType.TOUCH_MOVE, this.onDragMove, this);

    label(root, 'Hint', '向下滚动查看更多 · 未解锁的猫会显示为暗色', 0, -size.height / 2 + 56, 22, false, '#A07850', 860);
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

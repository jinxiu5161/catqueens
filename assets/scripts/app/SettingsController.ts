import {
  _decorator,
  Component,
  EventTouch,
  Mask,
  Node,
  UITransform,
  view,
} from 'cc';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import {
  button,
  card,
  label,
  mountHud,
  paintCreamDots,
  stubNote,
  icon,
  menuScale,
  toggleIcon,
} from '../ui/menu/MenuShell';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

function rowY(cardH: number, index: number, rowH: number): number {
  return cardH / 2 - 28 * (cardH / (28 + 48 * 4 + 16)) - rowH / 2 - index * rowH;
}

@ccclass('SettingsController')
export class SettingsController extends Component {
  private ui: Node | null = null;
  private content: Node | null = null;
  private note: ReturnType<typeof stubNote> | null = null;
  private dragY = 0;
  private contentY = 0;
  private minY = 0;
  private maxY = 0;

  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());
    this.rebuild();
  }

  onDestroy(): void {
    this.unscheduleAllCallbacks();
    this.dropUiEvents();
    this.ui = null;
    this.content = null;
    this.note = null;
  }

  /** Scene teardown can destroy the UI node before this component's onDestroy. */
  private dropUiEvents(): void {
    const ui = this.ui;
    if (!ui || !ui.isValid) return;
    ui.off(Node.EventType.TOUCH_START, this.onDragStart, this);
    ui.off(Node.EventType.TOUCH_MOVE, this.onDragMove, this);
  }

  private rebuild(): void {
    const size = view.getVisibleSize();
    const canvas = this.node;
    (canvas.getComponent(UITransform) || canvas.addComponent(UITransform)).setContentSize(
      size.width,
      size.height,
    );

    // Canvas owns the scene Camera. Clearing Canvas children would delete it and blank the page.
    this.dropUiEvents();
    if (this.ui?.isValid) this.ui.destroy();
    this.ui = null;
    const ui = new Node('SettingsUi');
    ui.layer = canvas.layer;
    ui.addComponent(UITransform).setContentSize(size.width, size.height);
    canvas.addChild(ui);
    this.ui = ui;

    paintCreamDots(ui);
    mountHud(ui, { back: () => SceneRouter.load('MainMenu') });

    const s = menuScale();
    const contentW = size.width - 48 * s;
    const viewH = Math.max(480, size.height - 150 * s);
    const viewport = new Node('SettingsScroll');
    viewport.layer = ui.layer;
    viewport.addComponent(UITransform).setContentSize(size.width, viewH);
    viewport.setPosition(0, -70 * s, 0);
    viewport.addComponent(Mask);
    ui.addChild(viewport);

    const contentH = 760 * s;
    const content = new Node('SettingsContent');
    content.layer = ui.layer;
    content.addComponent(UITransform).setContentSize(size.width, contentH);
    viewport.addChild(content);
    this.content = content;
    this.maxY = Math.max(0, (contentH - viewH) / 2);
    this.minY = -this.maxY;
    content.setPosition(0, this.maxY, 0);

    const save = saveService.load();
    let y = contentH / 2 - 28 * s;
    label(content, 'Title', '设置', -contentW / 2 + 80 * s, y, 34 * s, true, '#30221C', 200 * s, 'left');
    y -= 28 * s;
    label(content, 'En', 'SETTINGS', -contentW / 2 + 70 * s, y, 11 * s, true, '#A63E28', 200 * s, 'left');

    const rowH = 48 * s;
    const gameH = 28 * s + rowH * 4 + 16 * s;
    y -= 16 * s + gameH / 2;
    const game = card(content, 'Game', 0, y, contentW, gameH, 20 * s);
    label(game, 'H', '游戏设置', -contentW / 2 + 70 * s, gameH / 2 - 18 * s, 13 * s, true, '#A63E28', 160 * s, 'left');
    this.settingRow(game, '音效', rowY(gameH, 0, rowH), contentW, s, save.settings.sfx, () => this.flip('sfx'));
    this.settingRow(game, '背景音乐', rowY(gameH, 1, rowH), contentW, s, save.settings.bgm, () => this.flip('bgm'));
    this.settingRow(game, '震动反馈', rowY(gameH, 2, rowH), contentW, s, save.settings.haptic, () => this.flip('haptic'));
    const langY = rowY(gameH, 3, rowH);
    label(game, 'Lang', '游戏语言', -contentW / 2 + 90 * s, langY, 15 * s, false, '#30221C', 180 * s, 'left');
    const lang = button(game, 'LangBtn', '', contentW / 2 - 80 * s, langY, 140 * s, 32 * s, '#FFFCF7', '#775849', () => {
      const next = saveService.load();
      next.settings.language = next.settings.language === 'en' ? 'zh-CN' : 'en';
      saveService.save(next);
      this.scheduleRebuild();
    }, 8, '#FFFCF7');
    label(lang, 'LangVal', save.settings.language === 'en' ? 'English' : '简体中文', -8 * s, 0, 13 * s, false, '#775849', 100 * s, 'right');
    icon(lang, 'menuNext', 52 * s, 0, 16 * s);

    const accountH = 28 * s + rowH * 3 + 16 * s;
    y -= gameH / 2 + 12 * s + accountH / 2;
    const account = card(content, 'Account', 0, y, contentW, accountH, 20 * s);
    label(account, 'H', '账号与数据', -contentW / 2 + 78 * s, accountH / 2 - 18 * s, 13 * s, true, '#A63E28', 180 * s, 'left');
    this.settingRow(account, '云存档同步', rowY(accountH, 0, rowH), contentW, s, !!save.settings.cloudSync, () => this.flipCloud());
    this.linkRow(account, '隐私政策', rowY(accountH, 1, rowH), contentW, s, () => this.say('隐私政策尚未接入'));
    this.linkRow(account, '用户协议', rowY(accountH, 2, rowH), contentW, s, () => this.say('用户协议尚未接入'));

    const aboutH = 28 * s + rowH + 12 * s;
    y -= accountH / 2 + 12 * s + aboutH / 2;
    const about = card(content, 'About', 0, y, contentW, aboutH, 20 * s);
    label(about, 'H', '关于', -contentW / 2 + 50 * s, aboutH / 2 - 18 * s, 13 * s, true, '#A63E28', 120 * s, 'left');
    label(about, 'Ver', '版本信息', -contentW / 2 + 90 * s, -6 * s, 15 * s, false, '#30221C', 180 * s, 'left');
    label(about, 'Num', 'v1.0.0', contentW / 2 - 70 * s, -6 * s, 13 * s, true, '#775849', 120 * s, 'right');

    y -= aboutH / 2 + 12 * s + 25 * s;
    button(content, 'Logout', '退出登录', 0, y, contentW, 49 * s, '#FFFCF7', '#A63E28', () =>
      this.say('退出登录尚未接入'), 14 * s, '#E5C2B3');
    y -= 36 * s;
    label(content, 'Copy', '© 2026 Cat Queens', 0, y, 11 * s, true, '#775849', 280 * s);

    this.note = stubNote(ui, '');
    ui.on(Node.EventType.TOUCH_START, this.onDragStart, this);
    ui.on(Node.EventType.TOUCH_MOVE, this.onDragMove, this);
  }

  private settingRow(
    parent: Node,
    title: string,
    y: number,
    contentW: number,
    s: number,
    on: boolean,
    cb: () => void,
  ): void {
    label(parent, title, title, -contentW / 2 + 90 * s, y, 15 * s, false, '#30221C', 200 * s, 'left');
    toggleIcon(parent, contentW / 2 - 40 * s, y, on, cb);
  }

  private linkRow(
    parent: Node,
    title: string,
    y: number,
    contentW: number,
    s: number,
    cb: () => void,
  ): void {
    const row = button(parent, title, '', 0, y, contentW - 8 * s, 40 * s, '#FFFCF7', '#30221C', cb, 8, '#FFFCF7');
    label(row, 'T', title, -contentW / 2 + 90 * s, 0, 15 * s, false, '#30221C', 200 * s, 'left');
    icon(row, 'menuNext', contentW / 2 - 36 * s, 0, 16 * s);
  }

  private scheduleRebuild(): void {
    this.scheduleOnce(() => this.rebuild(), 0);
  }

  private flip(key: 'sfx' | 'bgm' | 'haptic'): void {
    const save = saveService.load();
    save.settings[key] = !save.settings[key];
    saveService.save(save);
    this.scheduleRebuild();
  }

  private flipCloud(): void {
    const save = saveService.load();
    save.settings.cloudSync = !save.settings.cloudSync;
    saveService.save(save);
    this.scheduleRebuild();
    this.scheduleOnce(() => this.say('云存档同步仅保存在本地，尚未连接服务器'), 0);
  }

  private say(text: string): void {
    if (this.note) this.note.string = text;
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

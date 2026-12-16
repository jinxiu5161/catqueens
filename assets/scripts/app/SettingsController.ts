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
  toggleRow,
} from '../ui/menu/MenuShell';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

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

    const viewH = Math.max(640, size.height - 280);
    const viewport = new Node('SettingsScroll');
    viewport.layer = ui.layer;
    viewport.addComponent(UITransform).setContentSize(size.width, viewH);
    viewport.setPosition(0, -80, 0);
    viewport.addComponent(Mask);
    ui.addChild(viewport);

    const contentH = 1280;
    const content = new Node('SettingsContent');
    content.layer = ui.layer;
    content.addComponent(UITransform).setContentSize(size.width, contentH);
    viewport.addChild(content);
    this.content = content;
    this.maxY = Math.max(0, (contentH - viewH) / 2);
    this.minY = -this.maxY;
    content.setPosition(0, this.maxY, 0);

    const top = contentH / 2 - 70;
    label(content, 'Title', '设置', -280, top, 64, true, '#3A2A22', 300, 'left');
    label(content, 'En', 'SETTINGS', -280, top - 64, 24, true, '#C4A484', 300, 'left');

    const save = saveService.load();
    const gameY = top - 280;
    const game = card(content, 'Game', 0, gameY, 860, 360);
    label(game, 'H', '游戏设置', -300, 140, 26, true, '#A07850', 240, 'left');
    toggleRow(game, 'Sfx', '音效', -40, 70, save.settings.sfx, () => this.flip('sfx'));
    toggleRow(game, 'Bgm', '背景音乐', -40, 0, save.settings.bgm, () => this.flip('bgm'));
    toggleRow(game, 'Hap', '震动反馈', -40, -70, save.settings.haptic, () => this.flip('haptic'));
    label(game, 'Lang', '游戏语言', -220, -140, 30, true, '#4A3728', 280, 'left');
    button(
      game,
      'LangBtn',
      save.settings.language === 'en' ? 'English ›' : '简体中文 ›',
      250,
      -140,
      220,
      56,
      '#FFF8EE',
      '#8A5A32',
      () => {
        const next = saveService.load();
        next.settings.language = next.settings.language === 'en' ? 'zh-CN' : 'en';
        saveService.save(next);
        this.scheduleRebuild();
      },
    );

    const accountY = gameY - 340;
    const account = card(content, 'Account', 0, accountY, 860, 280);
    label(account, 'H', '账号与数据', -300, 100, 26, true, '#A07850', 240, 'left');
    toggleRow(account, 'Cloud', '云存档同步', -40, 30, !!save.settings.cloudSync, () => this.flipCloud());
    button(account, 'Privacy', '隐私政策 ›', 0, -40, 760, 64, '#FFF8EE', '#4A3728', () =>
      this.say('隐私政策尚未接入'),
    );
    button(account, 'Terms', '用户协议 ›', 0, -110, 760, 64, '#FFF8EE', '#4A3728', () =>
      this.say('用户协议尚未接入'),
    );

    const aboutY = accountY - 220;
    const about = card(content, 'About', 0, aboutY, 860, 120);
    label(about, 'H', '关于', -300, 28, 26, true, '#A07850', 200, 'left');
    label(about, 'Ver', '版本信息', -180, -16, 30, true, '#4A3728', 240, 'left');
    label(about, 'Num', 'v1.0.0', 280, -16, 28, true, '#C4A484', 160);

    button(content, 'Logout', '退出登录', 0, aboutY - 150, 860, 96, '#FFF8EE', '#C46A6A', () =>
      this.say('退出登录尚未接入'),
    );
    label(content, 'Copy', '© 2026 Cat Queens', 0, aboutY - 230, 22, false, '#C4B29A', 500);

    this.note = stubNote(ui, '');
    ui.on(Node.EventType.TOUCH_START, this.onDragStart, this);
    ui.on(Node.EventType.TOUCH_MOVE, this.onDragMove, this);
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

import { _decorator, Component, UITransform, view } from 'cc';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import { card, label, mountHud, paintCreamDots, stubNote, toggleRow, button } from '../ui/menu/MenuShell';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

@ccclass('SettingsController')
export class SettingsController extends Component {
  private note: ReturnType<typeof stubNote> | null = null;

  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());
    this.rebuild();
  }

  private rebuild(): void {
    this.node.removeAllChildren();
    const size = view.getVisibleSize();
    const root = this.node;
    (root.getComponent(UITransform) || root.addComponent(UITransform)).setContentSize(
      size.width,
      size.height,
    );
    paintCreamDots(root);
    mountHud(root, { back: () => SceneRouter.load('MainMenu') });

    label(root, 'Title', '设置', -280, 640, 64, true, '#3A2A22', 300, 'left');
    label(root, 'En', 'SETTINGS', -280, 575, 24, true, '#C4A484', 300, 'left');

    const save = saveService.load();
    const game = card(root, 'Game', 0, 360, 860, 360);
    label(game, 'H', '游戏设置', -300, 140, 26, true, '#A07850', 240, 'left');
    toggleRow(game, 'Sfx', '音效', -40, 70, save.settings.sfx, () => this.flip('sfx'));
    toggleRow(game, 'Bgm', '背景音乐', -40, 0, save.settings.bgm, () => this.flip('bgm'));
    toggleRow(game, 'Hap', '震动反馈', -40, -70, save.settings.haptic, () => this.flip('haptic'));
    label(game, 'Lang', '游戏语言', -220, -140, 30, true, '#4A3728', 280, 'left');
    button(game, 'LangBtn', save.settings.language === 'en' ? 'English ›' : '简体中文 ›', 250, -140, 220, 56, '#FFF8EE', '#8A5A32', () => {
      const next = saveService.load();
      next.settings.language = next.settings.language === 'en' ? 'zh-CN' : 'en';
      saveService.save(next);
      this.rebuild();
    });

    const account = card(root, 'Account', 0, -40, 860, 280);
    label(account, 'H', '账号与数据', -300, 100, 26, true, '#A07850', 240, 'left');
    toggleRow(account, 'Cloud', '云存档同步', -40, 30, !!save.settings.cloudSync, () => this.flipCloud());
    button(account, 'Privacy', '隐私政策 ›', 0, -40, 760, 64, '#FFF8EE', '#4A3728', () =>
      this.say('隐私政策尚未接入'),
    );
    button(account, 'Terms', '用户协议 ›', 0, -110, 760, 64, '#FFF8EE', '#4A3728', () =>
      this.say('用户协议尚未接入'),
    );

    const about = card(root, 'About', 0, -280, 860, 120);
    label(about, 'H', '关于', -300, 28, 26, true, '#A07850', 200, 'left');
    label(about, 'Ver', '版本信息', -180, -16, 30, true, '#4A3728', 240, 'left');
    label(about, 'Num', 'v1.0.0', 280, -16, 28, true, '#C4A484', 160);

    button(root, 'Logout', '退出登录', 0, -430, 860, 96, '#FFF8EE', '#C46A6A', () =>
      this.say('退出登录尚未接入'),
    );
    label(root, 'Copy', '© 2026 Cat Queens', 0, -520, 22, false, '#C4B29A', 500);
    this.note = stubNote(root, '');
  }

  private flip(key: 'sfx' | 'bgm' | 'haptic'): void {
    const save = saveService.load();
    save.settings[key] = !save.settings[key];
    saveService.save(save);
    this.rebuild();
  }

  private flipCloud(): void {
    const save = saveService.load();
    save.settings.cloudSync = !save.settings.cloudSync;
    saveService.save(save);
    this.say('云存档同步仅保存在本地，尚未连接服务器');
    this.rebuild();
  }

  private say(text: string): void {
    if (this.note) this.note.string = text;
  }
}

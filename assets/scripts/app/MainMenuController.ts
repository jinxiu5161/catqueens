import { _decorator, Component, UITransform, view } from 'cc';
import { catBookService } from '../core/meta/CatBookService';
import { LevelRepository } from '../core/level/LevelRepository';
import { STARTER_LEVELS } from '../data/StarterLevels';
import { i18n } from '../core/localization/I18n';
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
  progressBar,
} from '../ui/menu/MenuShell';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

@ccclass('MainMenuController')
export class MainMenuController extends Component {
  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());
    const size = view.getVisibleSize();
    const root = this.node;
    (root.getComponent(UITransform) || root.addComponent(UITransform)).setContentSize(
      size.width,
      size.height,
    );
    paintCreamDots(root);
    mountHud(root, { music: true });

    const s = menuScale();
    const contentW = size.width - 48 * s;
    let y = size.height / 2 - 28 * s - 36 * s - 19 * s;

    const heroH = 306 * s;
    y -= heroH / 2;
    const hero = card(root, 'Hero', 0, y, contentW, heroH, 28 * s, '#F5DCC3', '');
    icon(hero, 'menuCircle', 0, 4 * s, 247 * s);
    icon(hero, 'menuRing', 0, 2 * s, 270 * s);
    icon(hero, 'menuSparkA', -contentW / 2 + 58 * s, heroH / 2 - 84 * s, 27 * s);
    icon(hero, 'menuSparkC', contentW / 2 - 68 * s, heroH / 2 - 66 * s, 16 * s);
    icon(hero, 'menuSparkB', contentW / 2 - 52 * s, heroH / 2 - 123 * s, 14 * s);
    icon(hero, 'menuSparkD', -contentW / 2 + 74 * s, heroH / 2 - 143 * s, 12 * s);
    icon(hero, 'menuHeroCat', 0, -8 * s, 259 * s, 257 * s);
    y -= heroH / 2 + 14 * s;

    y -= 28 * s;
    label(root, 'Brand', i18n.t('app.title'), 0, y, 42 * s, true, '#30221C', contentW);
    y -= 36 * s;
    label(root, 'Sub', 'CAT QUEENS', 0, y, 12 * s, true, '#A63E28', contentW);
    y -= 28 * s;

    const save = saveService.load();
    catBookService.syncUnlocks(save);
    saveService.save(save);
    const levels = new LevelRepository();
    levels.load(STARTER_LEVELS, { requireUnique: false });
    const levelId = save.progress.currentLevelId || 1;
    const level = levels.getById(levelId);
    const total = Math.max(1, levels.count());
    const cleared = save.progress.clearedLevelIds.length;
    const cats = catBookService.list().length;
    const owned = save.collection.unlockedCatIds.length;

    const panelH = 92 * s;
    y -= panelH / 2;
    const panel = card(root, 'Progress', 0, y, contentW, panelH, 20 * s);
    label(panel, 'Level', i18n.t('hud.level', { id: levelId }), -contentW / 2 + 150 * s, 22 * s, 22 * s, true, '#30221C', 240 * s, 'left');
    const badge = card(panel, 'Badge', contentW / 2 - 52 * s, 22 * s, 56 * s, 24 * s, 99, '#FAE8D4', '');
    label(badge, 'BadgeText', level?.difficultyLabel || '入门', 0, 0, 12 * s, true, '#87451A', 52 * s);
    progressBar(panel, 0, -2 * s, contentW - 32 * s, cleared / total);
    label(panel, 'Prog', '当前旅程进度', -contentW / 2 + 150 * s, -28 * s, 12 * s, false, '#775849', 240 * s, 'left');
    label(panel, 'Cats', `已收集 ${owned} / ${cats} 只猫`, contentW / 2 - 150 * s, -28 * s, 12 * s, false, '#775849', 240 * s, 'right');
    y -= panelH / 2 + 19 * s;

    const playH = 58 * s;
    y -= playH / 2;
    const play = button(root, 'Play', '', 0, y, contentW, playH, '#A63E28', '#FFFFFF', () => SceneRouter.load('Game'), 16 * s, '#A63E28');
    icon(play, 'menuPlay', -78 * s, 0, 20 * s);
    label(play, 'PlayText', '继续游戏', 16 * s, 0, 18 * s, true, '#FFFFFF', 180 * s);
    y -= playH / 2 + 10 * s;

    const subH = 50 * s;
    const subW = (contentW - 10 * s) / 2;
    y -= subH / 2;
    const book = button(root, 'Book', '', -subW / 2 - 5 * s, y, subW, subH, '#FFFCF7', '#30221C', () => SceneRouter.load('CatBook'), 14 * s);
    icon(book, 'menuBook', -52 * s, 0, 17 * s);
    label(book, 'BookText', '猫咪图鉴', 12 * s, 0, 15 * s, true, '#30221C', 140 * s);
    const settings = button(root, 'Settings', '', subW / 2 + 5 * s, y, subW, subH, '#FFFCF7', '#30221C', () => SceneRouter.load('Settings'), 14 * s);
    icon(settings, 'menuSliders', -40 * s, 0, 17 * s);
    label(settings, 'SetText', '设置', 16 * s, 0, 15 * s, true, '#30221C', 100 * s);
  }
}

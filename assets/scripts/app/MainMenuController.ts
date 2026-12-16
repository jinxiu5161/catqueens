import { _decorator, Component, Node, UITransform, view } from 'cc';
import { catBookService } from '../core/meta/CatBookService';
import { LevelRepository } from '../core/level/LevelRepository';
import { STARTER_LEVELS } from '../data/StarterLevels';
import { i18n } from '../core/localization/I18n';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import { mountUiSlice } from '../ui/UiSpriteMount';
import {
  button,
  card,
  label,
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

    mountUiSlice(root, 'placeCat', 0, 430, 420, 'hero-cat');
    label(root, 'Brand', i18n.t('app.title'), 0, 150, 84, true, '#3A2A22', 800);
    label(root, 'Sub', 'CAT QUEENS', 0, 78, 28, true, '#C4A484', 500);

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

    const panel = card(root, 'Progress', 0, -80, 860, 200);
    label(panel, 'Level', i18n.t('hud.level', { id: levelId }), -180, 48, 40, true, '#3A2A22', 360, 'left');
    const badge = level?.difficultyLabel || '普通';
    label(panel, 'Badge', badge, 300, 48, 24, true, '#C46A6A', 140);
    progressBar(panel, 0, 0, 760, cleared / total);
    label(panel, 'Prog', '当前旅程进度', -180, -52, 24, false, '#8A6A48', 320, 'left');
    label(panel, 'Cats', `已收集 ${owned} / ${cats} 只猫`, 200, -52, 24, false, '#8A6A48', 320);

    button(root, 'Play', '▶  继续游戏', 0, -280, 860, 112, '#A33B2B', '#FFFFFF', () =>
      SceneRouter.load('Game'),
    );
    button(root, 'Book', '猫咪图鉴', 0, -420, 860, 100, '#FFFDF8', '#8A4A32', () =>
      SceneRouter.load('CatBook'),
    );
    button(root, 'Settings', '设置', 0, -550, 860, 100, '#FFFDF8', '#8A4A32', () =>
      SceneRouter.load('Settings'),
    );
  }
}

void Node;

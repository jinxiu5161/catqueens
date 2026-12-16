import { _decorator, Color, Component, Graphics, Node, UITransform, view } from 'cc';
import { LevelRepository } from '../core/level/LevelRepository';
import { BoardInputController } from '../core/input/BoardInputController';
import { i18n } from '../core/localization/I18n';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import { BoardView } from '../ui/board/BoardView';
import { BOARD_THEME, REGION_COLORS } from '../ui/board/BoardTheme';
import { GAME_UI } from '../ui/GameLayout';
import { GameHUD } from '../ui/hud/GameHUD';
import { ActionBar } from '../ui/panels/ActionBar';
import { FailRevivePanel } from '../ui/panels/FailRevivePanel';
import { LevelClearPanel } from '../ui/panels/LevelClearPanel';
import { platformService } from '../core/platform/PlatformService';
import { GameConfig } from '../core/meta/GameConfig';
import {
  TechniqueGuidePanel,
  type SpotlightCellView,
} from '../ui/panels/TechniqueGuidePanel';
import { coachGuideKeyForLevel } from '../core/level/LevelTechniques';
import {
  findLevelCoachPlan,
  nextCoachPointer,
  type CoachStep,
} from '../core/level/TechniqueCoach';
import { GameSession, type SessionSnapshot } from './GameSession';
import { SceneRouter } from './SceneRouter';

import { STARTER_LEVELS } from '../data/StarterLevels';

const { ccclass } = _decorator;

interface CoachRuntime {
  /** Save key: L1 / L3 / T1… */
  guideKey: string;
  steps: CoachStep[];
  stepIndex: number;
  /** Targets completed on the current step. */
  done: Set<number>;
}

@ccclass('GameController')
export class GameController extends Component {
  private session!: GameSession;
  private boardView!: BoardView;
  private hud!: GameHUD;
  private actionBar!: ActionBar;
  private failPanel!: FailRevivePanel;
  private clearPanel!: LevelClearPanel;
  private techniqueGuide!: TechniqueGuidePanel;
  private input!: BoardInputController;
  private message = '';
  private levels = new LevelRepository();
  private reviveBusy = false;
  private buyBusy = false;
  private staminaTick = 0;
  private coach: CoachRuntime | null = null;

  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());

    const reports = this.levels.load(STARTER_LEVELS, { requireUnique: true });
    const failed = reports.filter((r) => !r.ok);
    if (failed.length) {
      console.error(
        `[CatQueens] ${failed.length} levels failed unique-solution gate`,
        failed.slice(0, 10),
      );
    }
    console.log(
      `[CatQueens] loaded ${this.levels.count()} uniquely-solvable levels`,
    );

    this.buildUi();
    this.session = new GameSession(this.levels);
    this.session.subscribe((snap) => this.onSession(snap));

    this.input = new BoardInputController({
      hitTest: (x, y) => this.boardView.hitTest(x, y),
      onTap: (i) => {
        if (!this.session.canAcceptInput()) return;
        if (this.coach) {
          this.handleCoachTap(i);
          return;
        }
        this.message = '';
        this.boardView.setPendingTap(null);
        this.session.applyTap(i);
      },
      onDoubleTap: (i) => {
        if (!this.session.canAcceptInput()) return;
        if (this.coach) {
          this.handleCoachDoubleTap(i);
          return;
        }
        this.message = '';
        this.boardView.setPendingTap(null);
        this.session.applyDoubleTap(i);
      },
      onSwipeBegin: () => {
        if (!this.session.canAcceptInput()) return;
        const step = this.currentCoachStep();
        if (this.coach && step?.action !== 'EXCLUDE') return;
        this.message = '';
        this.boardView.setPendingTap(null);
        this.session.beginSwipeExclude();
      },
      onSwipePaint: (i) => {
        if (this.coach) {
          const step = this.currentCoachStep();
          if (!step || step.action !== 'EXCLUDE') return;
          if (!step.targetCells.includes(i)) return;
          if (this.coach.done.has(i)) return;
        }
        this.session.paintSwipeExclude(i);
        if (this.coach) this.syncCoachAfterBoard();
      },
      onSwipeEnd: () => {
        this.session.endSwipeExclude();
        if (this.coach) this.syncCoachAfterBoard();
      },
      onLongPress: (i) => {
        if (this.coach) return;
        this.boardView.setHighlight(i);
      },
      onLongPressEnd: () => this.boardView.clearHighlight(),
      onPendingTap: (i) => this.boardView.setPendingTap(i),
    });

    this.boardView.setPointerHandler((index, type, x, y) => {
      const t = Date.now();
      if (type === 'down') this.input.pointerDown(index, x, y, t);
      else if (type === 'move') this.input.pointerMove(index, x, y, t);
      else this.input.pointerUp(index, x, y, t);
    });

    this.actionBar.setHandlers({
      onHome: () => {
        if (this.coach) this.clearCoach();
        SceneRouter.load('MainMenu');
      },
      onHint: () => {
        if (this.coach) return;
        this.handleHint();
      },
      onNext: () => {
        if (this.coach) return;
        this.goNext();
      },
      onApplyHint: () => {
        if (this.coach) return;
        const snap = this.session.confirmApplyHint();
        this.boardView.setHintCells([]);
        this.actionBar.setApplyVisible(false);
        this.message = '';
        this.onSession(snap);
      },
      onUndo: () => {
        if (this.coach) return;
        this.message = '';
        this.session.undo();
      },
      onRedo: () => {
        if (this.coach) return;
        this.session.redo();
      },
      onClear: () => {
        if (this.coach) return;
        this.message = '';
        this.boardView.setHintCells([]);
        this.session.clearBoard();
      },
    });

    this.hud.setBuyHandler(() => void this.buyStamina());
    this.clearPanel.setHandlers({
      onHome: () => SceneRouter.load('MainMenu'),
      onNext: () => this.goNext(),
      onBuy: () => void this.buyStamina(),
    });

    this.failPanel.setHandlers({
      onReviveAd: () => void this.handleReviveAd(),
      onRetry: () => this.retryFromFail(),
      onHome: () => SceneRouter.load('MainMenu'),
      onBuy: () => void this.buyStamina(),
      onLeaderboard: () => {
        void platformService.submitLeaderboard('level_progress', this.session.getSave().progress.maxUnlockedLevel);
        this.message = i18n.t('fail.leaderboard_stub');
        this.hud.render(this.session.getSnapshot(), this.message);
      },
    });

    const save = saveService.load();
    const startId = save.progress.currentLevelId || 1;
    const snap = this.session.start(this.levels.getById(startId) ? startId : 1, save);
    this.message = this.defaultTipFor(snap);
    this.hud.render(snap, this.message);
    this.failPanel.render(snap);
    this.clearPanel.render(snap);
    this.maybeStartTechniqueCoach(snap.level.id);
  }

  update(dt: number): void {
    if (!this.session) return;
    this.staminaTick += dt;
    if (this.staminaTick < 1) return;
    this.staminaTick = 0;
    const before = this.session.getSnapshot().stamina;
    const snap = this.session.refreshStamina();
    if (snap.stamina !== before) this.onSession(snap);
  }

  onDestroy(): void {
    this.input?.dispose();
  }

  private async buyStamina(): Promise<void> {
    if (this.buyBusy) return;
    this.buyBusy = true;
    try {
      const result = await platformService.purchase(GameConfig.staminaPackProductId);
      if (!result.ok) {
        this.message = i18n.t('stamina.buy_fail');
        this.hud.render(this.session.getSnapshot(), this.message);
        return;
      }
      let snap = this.session.grantStaminaPack();
      this.message = i18n.t('stamina.buy_ok');
      if (snap.noStamina && snap.stamina > 0) {
        snap = this.session.start(snap.level.id, this.session.getSave());
        this.message = this.defaultTipFor(snap);
        this.maybeStartTechniqueCoach(snap.level.id);
      }
      this.onSession(snap);
    } finally {
      this.buyBusy = false;
    }
  }

  /** Retry from the fail prompt. A revive prompt ends the attempt first, then spends stamina on the new start. */
  private retryFromFail(): void {
    this.message = '';
    this.boardView.setHintCells([]);
    this.actionBar.setApplyVisible(false);
    if (this.session.getSnapshot().needsRevive) this.session.giveUp();
    const snap = this.session.retryLevel();
    this.message = this.defaultTipFor(snap);
    this.maybeStartTechniqueCoach(snap.level.id);
    this.onSession(snap);
  }

  private async handleReviveAd(): Promise<void> {
    if (this.reviveBusy) return;
    this.reviveBusy = true;
    try {
      await this.session.reviveWithAd();
    } finally {
      this.reviveBusy = false;
    }
  }

  private handleHint(): void {
    const { hint } = this.session.requestHint();
    if (hint.status === 'AVAILABLE') {
      this.boardView.setHintCells(hint.targetCells);
      this.actionBar.setApplyVisible(true);
      this.message = i18n.t(hint.explanationKey, hint.explanationArgs);
      if (this.session.getSave().economy.tickets <= 0) {
        this.message = i18n.t('hint.no_ticket');
        this.actionBar.setApplyVisible(false);
      }
    } else {
      this.boardView.setHintCells([]);
      this.actionBar.setApplyVisible(false);
      this.message = i18n.t(hint.explanationKey);
    }
    this.hud.render(this.session.getSnapshot(), this.message);
  }

  private goNext(): void {
    const snap = this.session.getSnapshot();
    const next = this.levels.nextId(snap.level.id);
    if (next == null) {
      this.message = '已通关全部已导入关卡';
      this.hud.render(snap, this.message);
      return;
    }
    this.boardView.setHintCells([]);
    this.actionBar.setApplyVisible(false);
    const nextSnap = this.session.start(next, this.session.getSave());
    this.message = this.defaultTipFor(nextSnap);
    this.hud.render(nextSnap, this.message);
    this.failPanel.render(nextSnap);
    this.maybeStartTechniqueCoach(nextSnap.level.id);
  }

  /** Interactive on-board coach (L1/L3 onboarding + T1–T6 teach); once per guide key. */
  private maybeStartTechniqueCoach(levelId: number): void {
    this.clearCoach();
    const guideKey = coachGuideKeyForLevel(levelId);
    if (!guideKey) return;
    if (this.hasSeenTechniqueGuide(guideKey)) return;
    const level = this.levels.getById(levelId);
    if (!level) return;
    const plan = findLevelCoachPlan(level);
    if (!plan) return;
    const steps = plan.steps.filter((s) => s.targetCells.length > 0);
    if (steps.length === 0) return;

    // Don't interrupt a resumed mid-level run (except L3 seed on a still-empty board).
    const board = this.session.getSnapshot().board;
    const isEmpty = board.every((c) => c === 'EMPTY');
    if (!isEmpty) return;

    if (plan.prePlaceCats.length) {
      this.boardView.suppressNextPlaceFx();
      this.session.seedTutorialCats(plan.prePlaceCats);
    }

    this.coach = { guideKey, steps, stepIndex: 0, done: new Set() };
    const frame = this.boardView.getBoardFrameInParent();
    this.techniqueGuide.setBoardFrame(frame, this.session.getSnapshot().level.size);
    this.techniqueGuide.show(steps[0]!);
    this.refreshCoachSpotlight();
  }

  private hasSeenTechniqueGuide(guideKey: string): boolean {
    const seen = this.session.getSave().progress.seenTechniqueGuides ?? [];
    return seen.includes(guideKey);
  }

  private markTechniqueGuideSeen(guideKey: string): void {
    const save = this.session.getSave();
    const seen = save.progress.seenTechniqueGuides ?? [];
    if (seen.includes(guideKey)) return;
    save.progress.seenTechniqueGuides = [...seen, guideKey];
    saveService.save(save);
  }

  private clearCoach(): void {
    this.coach = null;
    this.techniqueGuide?.hide();
    this.boardView?.setCoachSpotlight(null);
  }

  private currentCoachStep(): CoachStep | null {
    if (!this.coach) return null;
    return this.coach.steps[this.coach.stepIndex] ?? null;
  }

  private refreshCoachSpotlight(): void {
    const step = this.currentCoachStep();
    if (!this.coach || !step) {
      this.boardView.setCoachSpotlight(null);
      this.techniqueGuide.setSpotlight(null);
      return;
    }
    const { done } = this.coach;
    const pending = step.targetCells.filter((i) => !done.has(i));
    const pendingSet = new Set(pending);
    // Bright peek tiles above continuous black veil (no square hole-cuts).
    const holeIdx = [...new Set([...step.focusCells, ...step.targetCells])];
    const snap = this.session.getSnapshot();
    const cells: SpotlightCellView[] = holeIdx.map((index) => {
      const region = snap.level.regions[index] ?? 0;
      return {
        index,
        color: REGION_COLORS[region % REGION_COLORS.length]!,
        state: snap.board[index] ?? 'EMPTY',
        isTarget: pendingSet.has(index),
      };
    });
    const frame = this.boardView.getBoardFrameInParent();
    this.techniqueGuide.setBoardFrame(frame, snap.level.size);
    this.techniqueGuide.setSpotlight({
      cells,
      pointer: nextCoachPointer(step.targetCells, done),
    });
    // Stroke + hand live on TechniqueGuidePanel above the veil.
    this.boardView.setCoachSpotlight(null);
  }

  private handleCoachTap(index: number): void {
    const step = this.currentCoachStep();
    if (!this.coach || !step || step.action !== 'EXCLUDE') return;
    if (!step.targetCells.includes(index)) return;
    if (this.coach.done.has(index)) return;
    this.boardView.setPendingTap(null);
    this.session.applyTap(index);
    this.syncCoachAfterBoard();
  }

  private handleCoachDoubleTap(index: number): void {
    const step = this.currentCoachStep();
    if (!this.coach || !step || step.action !== 'PLACE_CAT') return;
    if (!step.targetCells.includes(index)) return;
    this.boardView.setPendingTap(null);
    this.session.applyDoubleTap(index);
    this.syncCoachAfterBoard();
  }

  /** Mark completed targets; advance multi-step coach or finish. */
  private syncCoachAfterBoard(): void {
    if (!this.coach) return;
    const step = this.currentCoachStep();
    if (!step) return;
    const board = this.session.getSnapshot().board;
    const { done } = this.coach;
    for (const idx of step.targetCells) {
      if (done.has(idx)) continue;
      if (step.action === 'EXCLUDE' && board[idx] === 'EXCLUDED') done.add(idx);
      if (step.action === 'PLACE_CAT' && board[idx] === 'CAT') done.add(idx);
    }
    if (!step.targetCells.every((i) => done.has(i))) {
      this.refreshCoachSpotlight();
      return;
    }

    // Advance to next step of the lesson, or finish and remember.
    if (this.coach.stepIndex + 1 < this.coach.steps.length) {
      this.coach.stepIndex += 1;
      this.coach.done = new Set();
      const next = this.coach.steps[this.coach.stepIndex]!;
      this.techniqueGuide.show(next);
      this.refreshCoachSpotlight();
      return;
    }

    this.markTechniqueGuideSeen(this.coach.guideKey);
    this.clearCoach();
    this.message = '';
    this.hud.render(this.session.getSnapshot(), this.message);
  }

  /** HUD tip; active coach levels leave tip empty (bubble owns copy). */
  private defaultTipFor(snap: SessionSnapshot): string {
    if (snap.noStamina || snap.levelFailed) return this.message;
    const id = snap.level.id;
    const guideKey = coachGuideKeyForLevel(id);
    if (guideKey && !this.hasSeenTechniqueGuide(guideKey)) return '';
    if (id === 2) return i18n.t('tutorial.2');
    const hasMarks = snap.board.some((c) => c !== 'EMPTY');
    if (!hasMarks) return i18n.t('board.tip_exclude');
    return '';
  }

  private onSession(snap: SessionSnapshot): void {
    this.boardView.render(snap);
    let msg = this.message;
    if (snap.won) msg = i18n.t('win.title');
    else if (snap.needsRevive) msg = i18n.t('revive.title');
    else if (snap.noStamina) msg = i18n.t('stamina.empty_title');
    else if (snap.levelFailed) msg = i18n.t('fail.title');
    else if (snap.lastWrongPlace) msg = i18n.t('heart.lost', { n: snap.hearts });
    else if (snap.validation.conflicts[0]) msg = i18n.t(snap.validation.conflicts[0].messageKey);
    this.message = msg;
    this.hud.render(snap, msg);
    this.actionBar.setTicketCount(snap.tickets);
    this.failPanel.render(snap);
    this.clearPanel?.render(snap);
    if (this.coach) this.refreshCoachSpotlight();
  }

  private buildUi(): void {
    const visible = view.getVisibleSize();
    const root = this.node;
    const ui = root.getComponent(UITransform) || root.addComponent(UITransform);
    ui.setContentSize(visible.width, visible.height);

    const bg = new Node('Background');
    bg.layer = root.layer;
    bg.addComponent(UITransform).setContentSize(visible.width, visible.height);
    const bgG = bg.addComponent(Graphics);
    const cream = new Color();
    cream.fromHEX(BOARD_THEME.background);
    bgG.fillColor = cream;
    bgG.rect(-visible.width / 2, -visible.height / 2, visible.width, visible.height);
    bgG.fill();
    root.addChild(bg);
    void Color;

    const hudNode = new Node('HUD');
    hudNode.layer = root.layer;
    this.hud = hudNode.addComponent(GameHUD);
    root.addChild(hudNode);

    const boardNode = new Node('Board');
    boardNode.layer = root.layer;
    // Fit board between progress and footer; keep width = content column when possible.
    const boardTop = GAME_UI.progressY - 16 - GAME_UI.boardGapBelowProgress;
    const bottomSafe = 40;
    const footerH = GAME_UI.footerStackH;
    const boardBottomMax =
      -visible.height / 2 + bottomSafe + footerH + GAME_UI.footerGapBelowBoard;
    const maxSide = Math.max(480, boardTop - boardBottomMax);
    const side = Math.min(GAME_UI.contentW, maxSide, Math.max(560, visible.width - 80));
    const boardY = boardTop - side / 2;
    boardNode.setPosition(0, boardY, 0);
    this.boardView = boardNode.addComponent(BoardView);
    this.boardView.boardSizePx = side;
    root.addChild(boardNode);

    const barNode = new Node('ActionBar');
    barNode.layer = root.layer;
    this.actionBar = barNode.addComponent(ActionBar);
    root.addChild(barNode);
    const boardBottom = boardY - side / 2;
    const footerY = boardBottom - GAME_UI.footerGapBelowBoard - footerH / 2;
    this.actionBar.setBarY(footerY);

    const failNode = new Node('FailRevive');
    failNode.layer = root.layer;
    this.failPanel = failNode.addComponent(FailRevivePanel);
    root.addChild(failNode);

    const clearNode = new Node('LevelClear');
    clearNode.layer = root.layer;
    this.clearPanel = clearNode.addComponent(LevelClearPanel);
    root.addChild(clearNode);

    const guideNode = new Node('TechniqueGuide');
    guideNode.layer = root.layer;
    this.techniqueGuide = guideNode.addComponent(TechniqueGuidePanel);
    this.techniqueGuide.setExcludeProgress((i) => this.boardView.excludeDrawProgress(i));
    this.techniqueGuide.setExcludeScale((i) => this.boardView.excludeTileScale(i));
    this.techniqueGuide.setCatPose(
      (i) => this.boardView.catVisualScale(i),
      (i) => this.boardView.catHappy(i),
      (i) => this.boardView.catBlinking(i),
    );
    this.techniqueGuide.setWrongFx({
      tile: (i) => this.boardView.wrongTile(i),
      white: (i) => this.boardView.wrongWhite(i),
      red: (i) => this.boardView.wrongRed(i),
      heart: (i) => this.boardView.brokenHeart(i),
    });
    this.techniqueGuide.setPlaceBurst((i) => this.boardView.placeBurst(i));
    root.addChild(guideNode);
  }

  /** Optional: jump menu */
  backToMenu(): void {
    SceneRouter.load('MainMenu');
  }
}

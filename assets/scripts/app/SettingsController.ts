import { _decorator, Button, Color, Component, Graphics, Label, Node, UITransform, view } from 'cc';
import { CocosStorageAdapter } from '../core/save/CocosStorageAdapter';
import { saveService } from '../core/save/SaveService';
import { BOARD_THEME } from '../ui/board/BoardTheme';
import { SceneRouter } from './SceneRouter';

const { ccclass } = _decorator;

@ccclass('SettingsController')
export class SettingsController extends Component {
  private softLabel: Label | null = null;

  onLoad(): void {
    saveService.setStorage(new CocosStorageAdapter());
    const size = view.getVisibleSize();
    const root = this.node;
    (root.getComponent(UITransform) || root.addComponent(UITransform)).setContentSize(
      size.width,
      size.height,
    );
    const bg = new Node('Background');
    bg.layer = root.layer;
    bg.addComponent(UITransform).setContentSize(size.width, size.height);
    const bgG = bg.addComponent(Graphics);
    const cream = new Color();
    cream.fromHEX(BOARD_THEME.background);
    bgG.fillColor = cream;
    bgG.rect(-size.width / 2, -size.height / 2, size.width, size.height);
    bgG.fill();
    root.addChild(bg);

    const title = this.mkLabel('设置', 0, 300, 48);
    title.color = (() => {
      const c = new Color();
      c.fromHEX(BOARD_THEME.text);
      return c;
    })();

    this.softLabel = this.mkLabel('', 0, 80, 28);
    this.refresh();

    this.mkButton('切换软引导 / 严判', 0, -40, () => {
      const save = saveService.load();
      save.settings.softMode = !save.settings.softMode;
      saveService.save(save);
      this.refresh();
    });

    this.mkButton('返回菜单', 0, -180, () => SceneRouter.load('MainMenu'));
  }

  private refresh(): void {
    const save = saveService.load();
    if (this.softLabel) {
      this.softLabel.string = save.settings.softMode
        ? '当前：软引导（错放不扣红心）'
        : '当前：严判（默认，错放扣红心）';
    }
  }

  private mkLabel(text: string, x: number, y: number, size: number): Label {
    const n = new Node('Label');
    n.layer = this.node.layer;
    n.addComponent(UITransform).setContentSize(800, 60);
    n.setPosition(x, y, 0);
    const label = n.addComponent(Label);
    label.string = text;
    label.fontSize = size;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    const textColor = new Color();
    textColor.fromHEX(BOARD_THEME.text);
    label.color = textColor;
    this.node.addChild(n);
    return label;
  }

  private mkButton(text: string, x: number, y: number, cb: () => void): void {
    const n = new Node('Btn');
    n.layer = this.node.layer;
    n.addComponent(UITransform).setContentSize(520, 80);
    n.setPosition(x, y, 0);
    n.addComponent(Button);
    n.on(Button.EventType.CLICK, cb, this);
    const l = new Node('L');
    l.layer = n.layer;
    l.addComponent(UITransform).setContentSize(520, 80);
    const label = l.addComponent(Label);
    label.string = text;
    label.fontSize = 28;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    const btnColor = new Color();
    btnColor.fromHEX(BOARD_THEME.button);
    label.color = btnColor;
    n.addChild(l);
    this.node.addChild(n);
  }
}

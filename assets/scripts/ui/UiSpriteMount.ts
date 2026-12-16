import { Node, resources, Sprite, SpriteFrame, UITransform } from 'cc';
import { UI_SLICES, type UiSliceKey } from './UiSlices';

/**
 * Mount a Figma PNG slice as a Sprite child. Returns the Sprite node, or null
 * if the asset is missing (Creator must import resources/ui first).
 */
export function mountUiSlice(
  parent: Node,
  key: UiSliceKey,
  x: number,
  y: number,
  size: number,
  name = key,
): Node {
  const n = new Node(name);
  n.layer = parent.layer;
  n.addComponent(UITransform).setContentSize(size, size);
  n.setPosition(x, y, 0);
  const sprite = n.addComponent(Sprite);
  sprite.sizeMode = Sprite.SizeMode.CUSTOM;
  parent.addChild(n);
  sliceKey.set(n, key);

  const path = `${UI_SLICES[key]}/spriteFrame`;
  resources.load(path, SpriteFrame, (err, frame) => {
    if (err || !frame || !n.isValid) {
      // Fallback path without /spriteFrame (some Creator imports)
      resources.load(UI_SLICES[key], SpriteFrame, (err2, frame2) => {
        if (!err2 && frame2 && n.isValid) {
          sprite.spriteFrame = frame2;
          n.getComponent(UITransform)?.setContentSize(size, size);
        } else {
          n.active = false;
        }
      });
      return;
    }
    sprite.spriteFrame = frame;
    n.getComponent(UITransform)?.setContentSize(size, size);
  });
  return n;
}

const sliceKey = new WeakMap<Node, UiSliceKey>();

/** Swap the sprite on a mounted slice (happy face / idle face). */
export function applyUiSlice(node: Node, key: UiSliceKey, size: number): void {
  if (sliceKey.get(node) === key) return;
  sliceKey.set(node, key);
  const sprite = node.getComponent(Sprite);
  if (!sprite) return;
  const path = `${UI_SLICES[key]}/spriteFrame`;
  resources.load(path, SpriteFrame, (err, frame) => {
    if (!err && frame && node.isValid) {
      sprite.spriteFrame = frame;
      node.getComponent(UITransform)?.setContentSize(size, size);
      return;
    }
    resources.load(UI_SLICES[key], SpriteFrame, (err2, frame2) => {
      if (!err2 && frame2 && node.isValid) {
        sprite.spriteFrame = frame2;
        node.getComponent(UITransform)?.setContentSize(size, size);
      }
    });
  });
}

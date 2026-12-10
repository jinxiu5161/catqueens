# Cocos Creator 打开 · 挂场景 · 预览 · 出包

目标引擎：**Cocos Creator 3.8.5**（`package.json` → `creator.version`；3.8.x 一般可打开）。

> 场景文件（`.scene`）需在本机编辑器里创建一次；脚本与运行时 UI 已就绪，挂上组件即可预览。

---

## 1. 打开工程

1. 安装 [Cocos Creator 3.8.5](https://www.cocos.com/creator-download)
2. 拉取最新 `main`（已含合并后的游戏代码）
3. Creator 仪表盘 → **打开其他** → 选本仓库**根目录**（含 `assets/`、`settings/`、`package.json`）
4. 首次打开会生成 `library/`、`temp/`、大量 `.meta`（已在 `.gitignore`，勿提交）

若提示脚本编译错误：菜单 **开发者 → 编译**，看控制台；`core/puzzle/**` 禁止依赖 `cc`。

---

## 2. 创建并挂载 5 个场景（首次必需）

设计分辨率已在 `settings` 里设为 **1080×1920**（竖屏）。

| 场景文件 | 根节点挂载组件（脚本） |
|---|---|
| `assets/scenes/Boot.scene` | `AppRoot` |
| `assets/scenes/MainMenu.scene` | `MainMenuController` |
| `assets/scenes/Game.scene` | `GameController` |
| `assets/scenes/CatBook.scene` | `CatBookController` |
| `assets/scenes/Settings.scene` | `SettingsController` |

### 建议步骤（以 `Game` 为例，其余同理）

1. **文件 → 新建 → Scene**（或空 2D 场景）
2. 确保有 **Canvas**（没有就添加）；Canvas 下可再建空节点 `Root`
3. 把 `assets/scripts/app/GameController.ts` **拖到** Canvas（或 `Root`）上  
   - 属性检查器应出现 `GameController` 组件  
   - **不要**再手动摆棋盘 UI：`GameController` 会在运行时创建棋盘 / HUD / 操作栏
4. **文件 → 保存场景为** `assets/scenes/Game.scene`
5. 同样创建并挂载：`Boot`→`AppRoot`，`MainMenu`→`MainMenuController`，`CatBook`→`CatBookController`，`Settings`→`SettingsController`

### 启动场景

**项目 → 项目设置 → 项目数据**（或「通用」里的启动场景）→ 启动场景选 **`Boot`**。

`AppRoot` 会按存档跳到 `MainMenu` 或 `Game`；场景名必须与上表一致（`SceneRouter` 按名字 `loadScene`）。

---

## 3. 预览（本机）

1. 确认启动场景为 `Boot`
2. 点编辑器上方 **预览**（浏览器 / 模拟器）
3. 预期：
   - 首次进入主菜单；点开始进入第 1 关
   - 棋盘可单击 ×、双击放猫、滑动批量 ×
   - L1 / L3 等引导关会出棋盘高亮气泡（完成一次后写入存档不再弹）

调试：打开浏览器/模拟器控制台，应看到类似  
`[CatQueens] loaded 500 uniquely-solvable levels`。

---

## 4. 出包（构建发布）

1. 菜单 **项目 → 构建发布**
2. 新建构建任务，平台选：
   - **Web Mobile**：最快验证出包流程  
   - **Android** / **iOS**：真机包（需本机 Android SDK / Xcode）
3. 构建路径默认在仓库外的 `build/`（已 gitignore）
4. 广告 / IAP 当前为 `MockPlatformAdapter`，出包可玩核心关卡；上架前再换真适配器

常见注意：

- iOS：用 Xcode 打开生成的工程再 Archive  
- Android：按构建面板勾选包名、签名；首次需配置 SDK 路径  
- 竖屏：确认构建选项 / 原生工程里方向为 Portrait

---

## 5. 关卡数据

- 运行时：`assets/scripts/data/StarterLevels.ts`（已打进脚本）
- 同源 JSON：`assets/resources/data/levels.json`（约 **500** 关）
- 本机 Node 重新生成（可选）：

```bash
npm install
npm run generate:levels          # 默认按脚本 LEVEL_COUNT
LEVEL_COUNT=500 npm run generate:levels
npx vitest run
```

---

## 6. 模块边界（勿破坏）

- `assets/scripts/core/puzzle/**`：**禁止** `import` from `cc`
- UI 只调用 `GameSession` / `PuzzleValidator`，不要复制规则
- 存档字段按现有 `SaveTypes`；不要写入临时冲突态

---

## 7. 本机检查清单

- [ ] Creator 3.8.5 能打开仓库根目录  
- [ ] 五个 `.scene` 已保存到 `assets/scenes/` 且组件已挂  
- [ ] 启动场景 = `Boot`  
- [ ] 预览能进主菜单并开第 1 关  
- [ ] （可选）Web Mobile / Android / iOS 构建成功  

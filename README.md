# 交互彩蛋 · Interaction delights

给 DeepSeek Harness 加一点人情味：不抢活、不发网络请求、不改草稿，只在合适的地方冒一下泡。

[源码仓库](https://github.com/SulerPociato/dsh-interaction-delights) · [English](README.en.md) · [更新日志](CHANGELOG.md)

想做新的彩蛋？先看 [CONTRIBUTING.md](CONTRIBUTING.md)。1.3.0 还只有内置效果，创作者彩蛋包（manifest / 预览 GIF / 审核上架）是下一阶段计划。

> 社区开源插件，不是 DeepSeek 官方产品。当前版本 **1.3.0**，npm 包名 **`dsh-interaction-delights`**。

![四层交互彩蛋示意动画](docs/demo.gif)

*示意图：手绘演示，不是界面录屏。*

## 四层，一层一个舞台

| 层 | 挂载点 | 效果 |
| --- | --- | --- |
| 消息级 | `conversation.chat.turnTail` | 按回复内容盖一枚红色/绿色/蓝色/黄色小印章，失败/取消/空回合不盖 |
| 会话级 | `conversation.session.header.actions` | 标题旁 `✦ 宜聊天 / 宜写码 / 宜摸鱼 / 宜收工 / 宜灵感` 小签，点一下换签并转星 |
| 全局浮层 | `shell.overlay` | 点印章撒彩纸；右下角弹运行回执胶囊 |
| 运行事件 | `tools/result`、`agent/status` → 客户端 700ms 轮询 | `工具收工`、`工具翻车`、`运功中`、`收功了`，按当前会话过滤 |

另有原有的 **10 个输入框草稿触发动画**，见下方触发词表。

## 一分钟试玩

1. 给助手随便发一条消息。回复结束后，底部会出现一枚按内容选章的小印章。
2. 点那枚印章，顶部落下一阵彩纸。
3. 点标题旁的 `✦ 宜…` 会话签，会换下一签。
4. 让助手调用一个工具。右下角会弹出 `工具收工`；命令非零退出、工具报错时弹红色 `工具翻车`，停留更久。
5. 点输入框右下的 `⚙ 彩蛋设置`，可以逐层开关、开安静模式、改彩蛋时长。

## 回复选章规则

默认中文；界面切到英文时用英文标签。

| 回复里出现的信号 | 印章 | 颜色（`data-tone`） |
| --- | --- | --- |
| 测试全过、`全部通过`、`全绿`、typecheck pass | `全绿` / All green | 绿 `green` |
| 抓到 bug、根因、问题出在、定位到 | `抓到了` / Caught it | 红 `red` |
| 已改、已修复、修好、已更新 | `已改` / Patched | 蓝 `blue` |
| 不确定、无法确认、待验证、存疑 | `存疑` / Unsure | 黄 `amber` |
| 交卷、完成、已安装、已启用、做好了 | `交卷` / Done | 传统红章 `classic` |
| 记下了、收到、已记录 | `记下了` / Noted | 传统红章 `classic` |
| 以上都没有 | `已阅` / `收工` / `下一把` 按 `seq` 轮换 | 传统红章 |

只看该回合最后一个真实助手回复的文本块；纯工具调用、推理块、失败和空回合不会盖章。

## 设置面板（1.3.0）

入口在输入框工具行右侧的 `⚙ 彩蛋设置`，由 `conversation.input.right` 槽位渲染。设置保存在本地 `localStorage`：

```text
dsh-interaction-delights:settings:v1
```

可调项：

- **安静模式**：一键暂停所有彩蛋（设置入口仍保留，方便再打开）。
- **输入框彩蛋**、**回合印章**、**会话签**、**运行回执**、**点击印章撒彩纸**：逐层独立开关。
- **彩蛋时长**：短（0.7×）/ 标准（1×）/ 长（1.5×），影响彩纸时长与回执停留时长。

关闭「点击印章撒彩纸」后，印章仍显示，但变成不可点击的静态标记。设置只存本机浏览器，不上传。

## 触发词动画（输入框）

输入框（`[data-composer-input]`）的草稿末尾出现以下触发词时播放，不区分大小写；必须正好位于草稿末尾；带空格的触发词中间只能是一个普通空格或不换行空格。

| 触发词 | 效果 |
| --- | --- |
| `swarm it` | 一群彩色鼠标指针聚到文字上，点一下再散开 |
| `zerg it` | 一队小虫从字里爬出来乱窜 |
| `megacook` | 文字被烤成橙红色，冒热气和火星 |
| `tokens` | 文字闪成金色，金币般的 token 从字上蹦出来 |
| `hallucinate` | 青、粉重影，幽灵字母和问号乱飘 |
| `ship it` | 一枚小火箭从字旁点火升空 |
| `context window` | 字上弹出迷你窗口，容量条越撑越满后亮红灯 |
| `eureka` | 字上弹出一只亮起的小灯泡，光芒四射 |
| `whale` | 小鲸鱼喷着水花、吐着泡泡横游过去 |
| `deja vu`（`déjà vu` 也可） | 文字周围荡开似曾相识的回声轮廓 |

触发词仍是普通文字，会原样发出；动画只存在于本地草稿上，不改写草稿、不保存状态、不发网络请求。`megacook`、`tokens`、`hallucinate`、`context window` 的变色文字用 CSS Custom Highlight API，不改编辑器 DOM。

## 运行事件是怎么来的

Host 侧 `index.js` 只监听两个运行事件：

- `tools/result`：记录工具成功与否。**非零退出码也算翻车**（`result.value.exitCode !== 0`），工具报错和取消同样算翻车。只保存 `{ kind, ok, sessionId, seq, at }`，不保存工具参数或输出。
- `agent/status`：记录 `running` / `idle`。

Host 通过本机 `webServer` 注册只读路由：

```text
GET /api/dsh-interaction-delights/runtime
```

返回 `{ seq, last, recent, stats }`，`recent` 保留最近 16 条无内容事件。客户端每 700ms 轮询一次，并按当前会话的 `sessionId` 过滤；Host 重载导致 `seq` 归零时，客户端会自动重新对齐基线，不重放旧事件。

## 安装

### 本地目录 / ZIP

1. 解压 `dsh-interaction-delights-1.3.0.zip`，得到包含 `package.json` 的插件目录。
2. DSH → **插件** → **添加插件** → 选择该目录。
3. 确认 **交互彩蛋 / Interaction delights** 已启用；如果界面没立刻更新，重新打开 DSH 或新开会话。

也可以命令行（自行替换 profile）：

```powershell
dsh plugin --profile desktop add C:\path\to\dsh-interaction-delights
```

### npm（发布后）

```powershell
npm publish --access public
dsh plugin --profile desktop add dsh-interaction-delights
```

当前工作区版已完成包名、LICENSE、CHANGELOG、issue 模板和打包元数据；公开发布前仍需账号登录与创建公开仓库，见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。

## 兼容与边界

- 只支持 Web / Desktop 的 Web UI；没有 CLI / TUI 特效。
- Windows / Electron 下已验证 Host 路由和客户端轮询；其他平台未单独验证。
- 运行回执只区分当前活动会话；多窗口同时显示不同会话时以最后渲染的会话签为准。
- `prefers-reduced-motion: reduce`：输入框动画静止、印章不可点击静止、彩纸隐藏、回执不飘动；设置开关单切只改透明度。
- 彩纸/回执元素 `pointer-events: none`，不拦截点击；设置弹层是唯一会拦截交互的临时层，点击遮罩 / 关闭 / Esc 退出。
- 设置面板用宿主主题 token（`--dsw-alias-*`），支持亮/暗主题；窄屏隐藏会话签文字与按钮文字。
- **未验证的视觉项**：当前会话的截图接口返回 `WINDOW_CHANGED`，因此没有真实截图/录屏；亮暗主题像素效果、390px 手机布局与设置面板视觉仍需真机确认。

## 开发与测试

```bash
node --check client.js
node --check index.js
node --test test/delights.test.mjs
```

测试覆盖：设置默认值/清洗/持久化、按回复选章与颜色、无回复/工具-only 回合、开关门控、减少动态效果、运行快照与 `seq` 重置、会话过滤、Host 非零退出与错误计数、最近事件上限。

仓库结构：

```text
index.js              Host：事件监听 + /api/dsh-interaction-delights/runtime
client.js             Client：五槽位注册、动画、设置、轮询
cordis.patch.yml      Bundle patch
locale/{zh,en}.json   插件页面标题与描述
docs/demo.gif         手绘示意动画
docs/PUBLISHING.md    发布清单
test/delights.test.mjs
```

## License

[MIT](LICENSE)

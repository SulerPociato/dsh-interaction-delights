# 创作与贡献 · Creator guide

## 制作彩蛋包

在「彩蛋设置 → 彩蛋包」下载模板，或复制 [packs/desk.json](packs/desk.json)。改成自己的 ID、名称、作者和触发词后，用 UTF-8 保存。选「导入 JSON」检查内容，确认后点击「安装并启用」。每个包可独立开关、导出或移除。更新同一 ID 请提高版本号，保留作者与许可证，直接导入新版即可。

```json
{
  "id": "example.teabreak",
  "name": "茶歇",
  "author": "Example",
  "version": "1.0.0",
  "license": "MIT",
  "effects": [
    { "trigger": "喝杯茶", "effect": "coffee" },
    { "trigger": "茶歇时间", "effect": "personal", "stamp": "稍后回来", "tone": "green" }
  ]
}
```

- 顶层仅接受上面 6 个字段。ID 最多 48 字，使用小写英文和数字，至少两段，用点号或连字符分隔。版本号为三段数字。名称最多 30 字，作者和许可证各不超过 32 字。
- 单个文件最多 16 KB，每包 1 至 12 个效果，最多安装 8 个包。每条触发词最多 24 字，位于草稿末尾，前面必须是开头或非文字字符。请避免内置词、重复词和会遮盖其他触发词的后缀。已停用的包仍保留其触发词。
- 社区投稿中，仅 `personal` 要求 `stamp`（1 至 12 个字）及 `tone`（classic、blue、green、amber）。其他效果只提供 `trigger` 和 `effect`。
- 1.9.0 本地作品可加 `captions` 和 `tone`。每项最多 6 行，包括文字印章首句，每行 1 至 12 字。为兼容旧版社区目录，投稿时请点「复制兼容版」去掉附加文案。本地下载仍保留所有文案。
- 内置效果名为 coffee、lamp、fish、bug、wrench、firework、buoy、stop、ship、tokens、swarm、zerg、megacook、hallucinate、window、eureka、whale、deja。
- 彩蛋包只提供文字和效果名称，不能添加脚本、样式或外部资源。可离线分享文件或向社区投稿。请标明原创内容的许可证和作者。

## 投稿到彩蛋工坊

1. 打开「彩蛋包 → 创作投稿」，用模板或粘贴 JSON，点击「校验并预览」。点击触发词试播。退出前下载备份，导入后可在实际草稿里测试。也可以在「我的彩蛋包」展开「试播与管理」，点击「投稿到 GitHub」。
2. 填写自己的作者名、唯一 ID、名称和版本号。投稿支持 `MIT`、`CC0-1.0`、`CC-BY-4.0`、`Apache-2.0`。三段版本号不能有多余的前导零。请仅提交有权分享的内容。
3. 点击「复制兼容版」（无附加文案时点「复制 JSON」），打开 [GitHub 投稿表单](https://github.com/SulerPociato/dsh-interaction-delights/issues/new?template=pack.yml)。保留标题前缀 `[Pack]`，补充名称与版本。在 Pack JSON 栏粘贴纯 JSON，勾选授权后提交。**Issue、作者、触发词及收录后的投稿账号数字 ID 公开可见。** 请勿粘贴隐私内容、聊天记录或令牌。
4. 机器人校验格式、大小、许可证、版本、ID、内置与社区触发词。收到错误提示后编辑原 Issue 即可重新检查。审核通过后刷新社区广场，GitHub 缓存可能稍有延迟。更新请用原 GitHub 账号开新投稿，沿用原 ID、作者、许可证并提高版本号。

## 维护者审核

- 在 Issue 里核对 `github-actions[bot]` 最新回复的规范化 JSON、署名、许可和实际效果。自动检查只能验证声明格式，内容与授权需要人工判断。若不同意收录，直接关闭 Issue。
- 确认后，由仓库所有者单独评论机器人提供的完整 `/approve-pack <摘要>` 命令。摘要绑定 Issue 编号、投稿账号、标题和正文。机器人会重新读取并校验，已关闭的 Issue、PR、非所有者评论和旧稿指令均不能发布。
- 收录会在 main 的同一提交中写入 `packs/<id>.json`、`community/owners.json` 和 `community/index.json`，然后回复并关闭 Issue。并发推送失败时检查 main 上的最新记录，再决定是否重新审核。插件安装数上限 8 个，社区索引最多 64 个包、512 KB。
- 手工维护目录时，同步更新投稿账号记录，运行 `npm run catalog`、`npm run check` 和 `npm test`。内置模板 `suler.desk` 在 `packs/desk.json`，随插件源码更新，需要重新构建客户端。

## Submit in English

Under **Packs → Create**, edit and validate the JSON, try each trigger and save a local backup. Use **Copy compatible JSON** for packs with extra captions, or **Copy JSON** for basic packs. Open the GitHub form. Keep `[Pack]` in the title, add the name and version, paste plain JSON into Pack JSON, and confirm your rights. The issue and accepted submitter's numeric GitHub ID are public. Supported licenses are MIT, CC0-1.0, CC-BY-4.0 and Apache-2.0. Edit the issue to recheck corrections. After owner approval, refresh Community. For updates, submit a higher three-part version from the same account with the same ID, author and license.

## Contribute code

Use Node.js 22+. Run `npm ci`, edit `src/` or the Host in `index.js`, then run `npm run build`, `npm run check` and `npm test`. Include the generated bundle and regression tests. The runtime uses DSH's React. esbuild runs only at build time.

Keep effects local, respect reduced motion and quiet mode, leave drafts intact, and keep decorative overlays transparent to clicks. Test light, dark and narrow layouts. Avoid recording drafts, replies, raw trigger text or tool messages in the habit store. Include reproduction steps and redact private content when reporting bugs.

Code contributions are licensed under [MIT](LICENSE). Each pack declares its own license.

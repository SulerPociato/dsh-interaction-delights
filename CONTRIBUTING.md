# 创作与贡献 · Creator guide

## 制作彩蛋包

在「彩蛋设置 → 彩蛋包」下载模板，或复制 [packs/desk.json](packs/desk.json)。改成自己的 ID、名称、作者和触发词后，用 UTF-8 保存。选「导入 JSON」检查内容，确认后点击「安装并启用」。每个包可独立开关、导出或移除。更新同一 ID 时，建议先导出备份，再移除旧包并导入新版。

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
- 仅 `personal` 要求 `stamp`（1 至 12 个字）及 `tone`（classic、blue、green、amber）。其他效果只能提供 `trigger` 和 `effect`。
- 内置效果名为 coffee、lamp、fish、bug、wrench、firework、buoy、stop、ship、tokens、swarm、zerg、megacook、hallucinate、window、eureka、whale、deja。
- 彩蛋包只提供文字和效果名称，不能添加脚本、样式或外部资源。文件由用户自行分享。请标明原创内容的许可证和作者。

## Contribute code

Use Node.js 22+. Run `npm ci`, edit `src/` or the Host in `index.js`, then run `npm run build`, `npm run check` and `npm test`. Include the generated bundle and regression tests. The runtime uses DSH's React. esbuild runs only at build time.

Keep effects local, respect reduced motion and quiet mode, leave drafts intact, and keep decorative overlays transparent to clicks. Test light, dark and narrow layouts. Avoid recording drafts, replies, raw trigger text or tool messages in the habit store. Include reproduction steps and redact private content when reporting bugs.

Contributions are licensed under [MIT](LICENSE).

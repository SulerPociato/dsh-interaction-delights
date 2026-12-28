# Interaction delights

A local-first community plugin for DeepSeek Harness (DSH). It adds small, dismissible moments of feedback without changing drafts, blocking clicks, or making network requests.

> Community project, not an official DeepSeek product. Version **1.4.1**, npm package **`dsh-interaction-delights`**.

![Animated schematic of the delight layers](docs/demo.gif)

*Hand-drawn schematic, not a screen recording.*

## Four layers

- **Messages** — `conversation.chat.turnTail` stamps each real assistant reply based on its text. Passing tests → green `All green`; finding a bug → red `Caught it`; fixes → blue `Patched`; uncertainty → amber `Unsure`; finished → `Done`; noted → `Noted`; otherwise `Reviewed` / `Wrapped` / `Next up`. Failed, cancelled, and empty turns get no stamp.
- **Session** — `conversation.session.header.actions` adds a fortune chip: `宜聊天 / 宜写码 / 宜摸鱼 / 宜收工 / 宜灵感`. Click to redraw it.
- **Frame overlay** — click a stamp for confetti through `shell.overlay`. Runtime receipts appear at the bottom right.
- **Runtime events** — Host watches `tools/result` and `agent/status`, exposes a content-free summary at `GET /api/dsh-interaction-delights/runtime`, and the Client polls it every 700ms. Events carry `sessionId` and are filtered to the active session. Non-zero exit codes and tool errors both produce a red `Tool tripped` receipt.

The original ten composer triggers are still included (`swarm it`, `zerg it`, `megacook`, `tokens`, `hallucinate`, `ship it`, `context window`, `eureka`, `whale`, `deja vu`). They only fire for the exact trailing token and are sent as ordinary text.

## Settings

Open `⚙ 彩蛋设置` (Delight settings) from the right side of the composer tool row. The dialog lets you:

- enable quiet mode;
- switch the composer, stamps, fortune chip, runtime receipts, and click-to-confetti independently;
- choose short / normal / long effect duration.

Settings persist in `localStorage` under `dsh-interaction-delights:settings:v1`. Quiet mode pauses every layer but keeps the settings button available.

The dialog uses one fixed height on both tabs: header, tabs, and footer stay anchored while only the middle panel scrolls.

## Local habits and personal eggs

The settings dialog's **My eggs** tab stores only local action counts under `dsh-interaction-delights:habits:v1`: days seen, visits, stamp clicks, fortune redraws, settings opens, quiet-mode entries, trigger counts, and 24-hour activity. No message text or tool content is read.

Six signature stamps unlock from those counts (Regular, Stamp happy, Rice refill, Egg hunter, Night owl, Break detective). An unlocked stamp can be chosen as your signature stamp and replaces only neutral fallback stamps—not outcome stamps such as All green, Patched, Unsure, or Caught it. **Clear habit data** resets everything.

You can also create a **custom personal delight**: a trigger (up to 24 characters, not one of the built-ins) plus badge text (up to 12 characters) and one of four colors. End a draft with that trigger to print your own badge above the text. The trigger follows the same trailing-word boundary rule as the built-ins.

## Install

From a release archive, extract it and use **Plugins → Add plugin** in DSH, selecting the folder containing `package.json`. After the npm release:

```bash
node --test test/delights.test.mjs
npm publish --access public
dsh plugin --profile desktop add dsh-interaction-delights
```

See [docs/PUBLISHING.md](docs/PUBLISHING.md) for the release checklist.

## Verification

```bash
node --check client.js
node --check index.js
node --test test/delights.test.mjs
```

The automated suite (11 tests) covers settings sanitization/persistence, reply-aware stamp selection and tones, no-reply gating, layer switches, reduced motion, personal-trigger validation and matching, habit counting/streaks/unlocks/reset, signature-stamp replacement, runtime sequence resets, session filtering, and Host result classification. Actual screenshot capture was unavailable in the build session (`WINDOW_CHANGED`), so pixel-level light/dark and narrow-screen checks are listed as remaining manual checks in the publishing guide.

## License

[MIT](LICENSE)

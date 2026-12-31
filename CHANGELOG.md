# Changelog

## 2.3.0

- Prioritize approvals, questions and reviews on the sign. Warnings and recent completions get their own counts on the board. An optional request-only mode silences passive signs.
- Filter sessions by workspace, mute a workspace for the current window or jump to the next pending request. Opening a request never approves or retries it.
- Open a completed session’s turn receipt with flagged files first. Copy totals or save a PNG without names or paths. Historical tracking remains opt-in.
- Choose Buddy, Work or Minimal mode. Companion expressions follow alerts, and switching modes preserves effect preferences.
- Refresh both READMEs, package keywords and localized plugin descriptions.

## 2.0.0

- Right-click Star whale to open the work center. Filter sessions by waiting, running or done, then open a session in DSH. Hover for a brief status or try the sample board when idle.
- Buddy signs flag approvals, questions, plan reviews, unread failures and recent unread completions across sessions. Long calls, repeated failures and long gaps between steps get separate reminders. Requests remain under user control.
- The Changes tab shows the current session's latest file summary, line counts, scope warnings and file flags. Copying hides names flagged as sensitive or outside the workspace.
- Back off polling when idle, skip unchanged runtime responses and stop refreshing settled reports. Minify the client and styles.
- Reuse the current skin across the dock, preview and theater to prevent flashes of the default whale. Existing settings and saved images need no migration.

## 1.9.1

- Reduced the 350 ms delay for Chinese draft stickers to 90 ms for complete phrases and repeats, or 155 ms for sentence openings and prompts with trailing text. The timer starts after input composition ends.
- Stickers fade in faster. Animation duration, per-scene cooldowns, the 90-second story window and theater controls are unchanged.

## 1.9.0

- Play 10 original stories with 44 scenes and 12 standalone coding jokes. In **Packs → My packs → Original skits**, play a whole story, stop, or replay the current scene with your chosen companion and outfit.
- Repeat a phrase within one draft to skip ahead, or clear the draft and repeat it within 90 seconds to continue. Previews leave draft progress, counters and saved images unchanged.
- Added local Chinese prompt effects with Simplified and Traditional variants. Custom triggers and installed packs take priority. Quiet mode, text composition and reduced motion are respected.
- Added six accessories, seven work props and improved dragging for Star whale and custom images. Active tasks and approval prompts take priority over temporary outfits.
- Added an opt-in growth diary with six dated stamps and optional receipt highlights.
- Create packs visually or in JSON. Try up to six random lines per effect, install locally or export. The workshop uses a compatible copy so 1.8 clients can still load the public catalog.

## 1.8.1

- Reduced the main settings navigation to General, Buddy, Receipt and Packs. General shows three switches and links to more effects, custom triggers and the stamp gallery.
- Moved opt-in habit tracking into Stamps. Grouped buddy previews, appearance options, receipt data management and installed pack actions into expandable sections.
- Preserved local settings, custom images, installed packs and their on/off states. Added regression coverage for settings navigation.

## 1.8.0

- Added the bilingual pack workshop with a JSON editor, in-panel animation playback, local export and a public GitHub submission form.
- Added on-demand catalog browsing, search, installation and explicit version upgrades that preserve per-pack switches.
- Added validation and revision-specific owner approval for GitHub Issues. Approved packs, account records and the community index ship together.
- Added CI checks for invalid manifests, stale catalogs and generated client changes.

## 1.7.0

- Meet Star whale, an original SVG companion with expressive poses, a moving tail, flippers and a keyboard.
- Choose a single PNG, WebP or JPEG image or a 3 × 2 sprite sheet. Preview, apply or restore the default directly from Buddy. Custom images stay in IndexedDB on the current device.
- Added a ready-to-import [six-pose example](docs/whale-poses.png) and bilingual setup instructions.
- Follow live chat state from submission to the final response. After all simultaneous tools settle, the companion resumes thinking. Only a successful turn end triggers a celebration.
- Added a draggable six-pose whale companion with three sizes, glow colors, activity states, a rest timer and reduced-motion support.
- Added session-scoped subagent signals, separate completion, cancellation and failure states, and a local preview that launches no jobs.
- Added opt-in, local work receipts for the day, session, week or month, plus two paper colors, private exports, PNG download and separate controls for clearing history.
- Required DSH authentication on the runtime summary endpoint and corrected dark theme button contrast.

## 1.5.0

- Added eight Chinese effects, adjustable repeat delays, a stamp gallery with a local text preview, two rare stamps and two secret achievements.
- Added local creator packs with schema validation, preview, per-pack switches, JSON import/export and an example.
- Fixed false success stamps on negative, uncertain and hypothetical replies. Added a red failure stamp.
- Filtered runtime events by session before display limits, retained failures, increased the recent buffer to 64, and added idle backoff and hidden-window suspension.
- Made local habits opt-in. Quiet mode suspends collection. Existing progress and custom settings survive upgrades.
- Split client sources into modules with a reproducible build and included the ready-to-load bundle, DSH Web recording and regression tests.

## 1.4.1 — 2026-12-28

- Settings dialog now uses one fixed height for both tabs and keeps the header, tabs, and footer anchored. Only the tab body scrolls vertically (`dshg-body`), so switching between Layers and My eggs no longer changes the dialog size.

## 1.4.0 — 2026-12-28

Local habit profile + personal eggs.

### Added

- **My eggs** tab in the settings dialog: local profile summary, six habit-unlocked signature stamps, progress hints, selectable signature stamp, reset button.
- Habit counters in `localStorage` under `dsh-interaction-delights:habits:v1`: days seen, visits, stamp clicks, fortune redraws, settings opens, quiet-mode entries, per-trigger counts, 24-hour activity. No message or tool content is stored.
- Unlockable signature stamps: Regular (3 days), Stamp happy (3 stamp clicks), Rice refill (3 `tokens` triggers), Egg hunter (5 total triggers), Night owl (3 actions after 19:00), Break detective (2 quiet-mode entries).
- **Custom personal trigger**: personal trigger text + badge text + color (vermilion / green / blue / amber). A trailing personal trigger renders a floating badge above the draft and counts as a local trigger. Built-in trigger words are reserved.
- Built-in triggers take precedence over a custom suffix (custom `it` never replaces `ship it` / `swarm it`).
- Signature stamps replace only neutral fallback stamps (`已阅 / 收工 / 下一把`); outcome-aware stamps (`全绿 / 已改 / 存疑 / 抓到了 / 交卷 / 记下了`) keep priority.
- New tests for personal-trigger boundary rules, reserved-word rejection, pair-only settings, habits/streak/unlocks/reset, and signature-stamp fallback replacement (11 tests total).

## 1.3.0 — 2026-12-28

P0 productization pass.

### Added

- Persistent settings panel in the composer tool row: quiet mode, per-layer switches (composer, stamps, fortune, runtime receipts, confetti), and short / normal / long effect duration. Settings live in local browser storage under `dsh-interaction-delights:settings:v1`.
- Runtime receipts now carry `sessionId`; the client filters them to the active session.
- Automated `node:test` suite for settings persistence, reply-aware stamps, reduced-motion and layer gates, runtime snapshot/reset handling, session filtering, and Host result classification.
- npm-facing package name `dsh-interaction-delights`, MIT LICENSE, package metadata, CHANGELOG, issue templates, and an explicit `test` script.
- Start-here quick test section in README.

### Fixed

- Non-zero foreground exit codes (`value.exitCode !== 0`) now count as `工具翻车`, in addition to canonical tool errors and cancellations.
- Runtime polling resets its baseline when Host sequence numbers restart after a reload instead of ignoring newer-but-lower events.
- Tool-error receipts stay visible for about 6 seconds; other receipts stay about 2.4 seconds.

## 1.2.3

- Fixed tool-error classification for non-zero command exits and reset-safe runtime polling.
- Added 6-second error receipts.

## 1.2.0

- Added session fortune chip in `conversation.session.header.actions`.
- Added Host runtime watcher (`tools/result`, `agent/status`) and frame-wide runtime receipt pills.

## 1.1.2

- Semantic stamp colors: green for 全绿 / All green, blue for 已改 / Patched, amber for 存疑 / Unsure, red for 抓到了 / Caught it, classic red for the rest.

## 1.1.1

- Reply-aware stamp labels: 全绿 / 抓到了 / 已改 / 存疑 / 交卷 / 记下了 with neutral fallback rotation.

## 1.1.0

- Added turn-tail stamps in `conversation.chat.turnTail`.
- Added click-to-replay confetti in `shell.overlay`.

## 1.0.0

- Initial composer trigger animations (`swarm it`, `zerg it`, `megacook`, `tokens`, `hallucinate`, `ship it`, `context window`, `eureka`, `whale`, `deja vu`).

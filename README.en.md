# Interaction delights

Community plugin for DeepSeek Harness Web and Desktop · **v1.9.1** · [中文](README.md) · [MIT code](LICENSE)

<img src="docs/whale-poses.png" width="496" alt="Six Star whale poses for idle, typing, thinking, done, error and sleep">

[Watch the v1.5.0 stamp and creator pack demo](docs/demo.mp4)

## New in 1.9

Under **Packs → My packs → Chinese prompts and skits**, preview or disable the built-in stickers. Try 继续 by itself, or start a short request with 帮我写. After text composition ends, complete phrases like 回滚 and repeated prompts trigger after 90 ms. Openings like 帮我写 and prompts with text after the match allow 155 ms for edits. Stickers also fade in faster. Personal triggers and packs take priority. The list draws on a sample of 7,823 Chinese-containing user messages from [WildChat-Chinese](https://huggingface.co/datasets/benchang1110/WildChat-Chinese) plus curated variants. The sample covers only GPT-3.5 and GPT-4 conversations, with no user deduplication. It cannot represent all Chinese prompts or DSH usage. See the [WildChat paper](https://arxiv.org/abs/2405.01470).

**Packs → My packs → Original skits** has 10 stories with 44 scenes and 12 standalone coding jokes. Star whale takes the stage by default. Applied single images and six-pose sheets work here too. Pick a title to preview a scene with your current buddy. Click it again to advance. **Play all** runs a story once from the first scene. Stop it, replay a scene or leave the panel at any time. Previews keep your saved skin, draft progression and counters intact.

Type 你来做，你来做！ and pause to see scene two without sending. Repeated phrases can touch or use spaces and punctuation. Each pause plays one scene, stopping at the finale within a single draft. Clear and retype within 90 seconds to continue. Each scene has its own cooldown. Switching sessions or triggering another group resets the story.

Try 你来做 to take the keyboard back. Start a request with 等一下, 我是说 or 说人话, or end one with 你懂我意思吗, 你懂我意思么 or 我自己找吧. The original 你确定吗, 最后改一次, 继续 and 深度思考 stories also support repeats. A full 怎么又报错了 triggers a skit while 又报错了 keeps its original effect.

**Buddy → Appearance** adds six accessories. Select Original to clear an accessory. Single images use a corner badge and sheets use fixed anchors. Try 喵 or 汪 for a temporary outfit. Activities and approval prompts have priority. Skin files stay untouched.

Drag the buddy to reposition it. Preview seven props under Buddy. Search, edits, approval, questions, agent reports and errors have separate cues. Ten seconds of thinking brings up a formula. A tool result cannot end a turn.

In General → Stamps, enable habit tracking for the whale diary. Earn six dated stamps for night work, five consecutive coffee days, three simultaneous helpers, recovering from a tool error, 100 fishing breaks or publishing a pack. Dated receipts feature a new stamp unless masked. Local data includes unlock dates, the last coffee date, its streak and up to eight submission fingerprints. On manual Community refresh, an exact manifest match earns the publishing stamp. This is a local keepsake without account verification.

## Install

Download the plugin ZIP from [GitHub Releases](https://github.com/SulerPociato/dsh-interaction-delights/releases/latest) and extract it. In DSH, choose **Plugins → Add plugin** and select the directory containing `package.json`. The client bundle is ready to use. To upgrade a linked directory, back it up, update the files in place and reopen DSH after saving your work. Verify the version in Delight settings.

## Choose your companion

Click Star whale or go to **Delight settings → Buddy**, then expand **Appearance**. Select a layout, choose a file and use **Preview poses** before pressing **Apply**. Cancel keeps the existing image.

- **Single** uses one image for every pose. Bubbles, gear, stars and status cues still change.
- **6 poses** uses three columns and two rows of square cells. The top row shows idle, typing and thinking. The bottom row shows done, error and sleep. [Try this transparent example](docs/whale-poses.png). Tools reuse the typing pose and cancellation reuses thinking.

Use PNG, WebP or JPEG up to 8 MB and 4096 px per side. A transparent background works best. The image stays on this device in the current DSH site's IndexedDB under `dsh-interaction-delights:buddy:v1`. It is never uploaded or included in receipts, creator packs or source files. **Restore whale** removes the saved image. Keep a copy before clearing site data.

## Pack workshop

Open **Packs → Community** and select **Load community packs**. Search by author, name or trigger. Expand **Preview**, click a trigger to play the effect, then install. **Check for updates** puts newer versions first. Updating preserves disabled packs. Local import and export still work offline.

In **Create**, use the visual editor or JSON. Set a trigger, effect, color and up to six random lines of 12 characters per effect. Preview locally, install or save before leaving Packs. Local exports keep all captions in 1.9.0. To keep the catalog readable by 1.8 clients, GitHub submissions use a compatible copy with only the animation or first stamp line. Opening the link sends the pack to GitHub by URL or copies a long manifest for manual pasting. Submitting the form makes the Issue public.

## Explore

- Drag the companion next to the composer or open **Buddy** to change the glow and size, reset its position or preview poses. The whale starts thinking on send, shows a gear during tool execution, and resumes thinking after the last pending tool returns. Only a successful turn end triggers a celebration. It naps after 90 seconds of inactivity.
- Choose **Preview poses → Preview teamwork** to rehearse locally without a model call or a receipt entry. Live animations follow the current session’s direct child runs. Up to three appear alongside an overflow count.
- In **Receipt**, enable tracking and then type 下班了 to open the receipt shortcut. Choose today, the current session, the week starting Monday, or the current month. Use **Hide figures** to redact the date, amounts and title before saving a PNG. Tracking is off by default and independent of habits. Date ranges count all sessions observed while visible. Concurrent turn times can overlap. Token totals use reported usage only. A dash means unavailable and an asterisk means partial.

- End a draft with `ship it`, `whale`, `tokens`, `context window`, `swarm it`, `zerg it`, `megacook`, `hallucinate`, `eureka` or `deja vu`. English triggers need a word boundary. The eight Chinese endings are 开工, 下班了, 再改一次, 终于好了, 救命, 别再改了, 摸鱼 and 又报错了. The words remain in the draft.
- **General** has three switches for quiet mode, typing effects and reply stamps. Open **More effects** for session fortunes, tool activity, confetti, repeat delay and duration. Quiet mode pauses effects, tracking and polling. Your preferences are preserved.
- Use **General → My trigger** to create a trigger and badge. Habit tracking is in **General → Stamps** and stays off by default. Previous progress is retained.
- Open **General → Stamps** to preview reply labels locally. Compare “Not all tests passed” with “All tests passed”. These are text heuristics. Check the actual test output for certainty. Pick an unlocked signature stamp to replace neutral labels. Collect six regular, two rare and two secret stamps.
- Open **Packs** to preview, install, disable, export or remove local JSON packs. Expand **Preview and manage** for export and removal. Install the example, then type 休息一下 in a new draft. See the [creator guide](CONTRIBUTING.md).

## Local data and runtime

The plugin examines draft text and the latest visible reply on the client. Loading or refreshing Community fetches a public JSON catalog from raw.githubusercontent.com with api.github.com as fallback. These requests omit credentials, referrers, settings and chat content. Search and version checks run locally. Opening the submission form takes you to GitHub, where submitted issues are public. Settings, custom phrases and installed JSON packs are stored in localStorage under `dsh-interaction-delights:settings:v1`. Opt-in habit counters under `dsh-interaction-delights:habits:v1` cover visit dates, action counts and hourly activity. They exclude chat text and tool payloads.

The receipt ledger stores at most 35 recorded local dates under `dsh-interaction-delights:receipts:v1` with a host generation and sequence number for deduplication. Session totals are kept only in memory for up to 80 sessions in this window. Reloading clears them. A separate, authenticated Host route reports up to 64 recent events, active phases and child runs in memory with session IDs, times, counts, reported usage and outcomes. The client polls the same-origin endpoint `GET /api/dsh-interaction-delights/runtime` at 700 ms during activity and up to 2.8 seconds while idle (5 seconds for runtime badges alone). Quiet mode, a hidden page or disabling badges, the companion and receipt tracking together suspends polling. Session filtering precedes the two-receipt display limit. Failures take priority. Missing session IDs fall back to unfiltered events, and older events can fall out of the bounded buffer.

## Development

Use Node.js 22+ and `npm ci`. Edit `src/`, run `npm run build`, `npm run check` and `npm test`, and include the generated `client.js` with source changes. [Release checklist](docs/PUBLISHING.md) · [Changes](CHANGELOG.md)

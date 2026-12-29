# Interaction delights

Community plugin for DeepSeek Harness Web and Desktop · **v1.8.1** · [中文](README.md) · [MIT code](LICENSE)

<img src="docs/whale-poses.png" width="496" alt="Six Star whale poses for idle, typing, thinking, done, error and sleep">

[Watch the v1.5.0 stamp and creator pack demo](docs/demo.mp4)

## Install

[Download the ZIP](https://github.com/SulerPociato/dsh-interaction-delights/archive/refs/heads/main.zip) and extract it. In DSH, choose **Plugins → Add plugin** and select the directory containing `package.json`. The client bundle is ready to use. To upgrade a linked directory, back it up, update the files in place and reopen DSH after saving your work. Verify the version in Delight settings.

## Choose your companion

Click Star whale or go to **Delight settings → Buddy**, then expand **Appearance**. Select a layout, choose a file and use **Preview poses** before pressing **Apply**. Cancel keeps the existing image.

- **Single** uses one image for every pose. Bubbles, gear, stars and status cues still change.
- **6 poses** uses three columns and two rows of square cells. The top row shows idle, typing and thinking. The bottom row shows done, error and sleep. [Try this transparent example](docs/whale-poses.png). Tools reuse the typing pose and cancellation reuses thinking.

Use PNG, WebP or JPEG up to 8 MB and 4096 px per side. A transparent background works best. The image stays on this device in the current DSH site's IndexedDB under `dsh-interaction-delights:buddy:v1`. It is never uploaded or included in receipts, creator packs or source files. **Restore whale** removes the saved image. Keep a copy before clearing site data.

## Pack workshop

Open **Packs → Community** and select **Load community packs**. Search by author, name or trigger. Expand **Preview**, click a trigger to play the effect, then install. **Check for updates** puts newer versions first. Updating preserves disabled packs. Local import and export still work offline.

In **Create**, edit a template, validate, preview and download a backup. Copy the JSON into the [GitHub form](https://github.com/SulerPociato/dsh-interaction-delights/issues/new?template=pack.yml). Submissions are public and require both automated checks and owner approval. See the [guide](CONTRIBUTING.md).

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

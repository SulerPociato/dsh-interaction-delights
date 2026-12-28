# Interaction delights

Community plugin for DeepSeek Harness Web and Desktop · **v1.5.0** · [中文](README.md) · [MIT](LICENSE)

[![DSH Web recording showing draft effects, local stamp preview, a creator pack and a secret stamp](docs/demo.gif)](docs/demo.mp4)

## Install

Extract the ZIP. In DSH, choose **Plugins → Add plugin** and select the directory containing `package.json`. The client bundle is ready to use. To upgrade a linked directory, back it up, update the files in place and reopen DSH after saving your work. Verify the version in Delight settings.

## Explore

- End a draft with `ship it`, `whale`, `tokens`, `context window`, `swarm it`, `zerg it`, `megacook`, `hallucinate`, `eureka` or `deja vu`. English triggers need a word boundary. The eight Chinese endings are 开工, 下班了, 再改一次, 终于好了, 救命, 别再改了, 摸鱼 and 又报错了. The words remain in the draft.
- Choose **Layers** to enable quiet mode, adjust the delay between repeats of the same effect or confetti (off, 3 or 10 seconds), toggle individual layers or adjust receipt and confetti duration. Reduced motion keeps stamps static.
- Use **My eggs** to create a trigger and badge, opt into habit tracking or clear progress. Tracking is off by default, including after upgrade. Old progress is retained. Enabling quiet mode pauses tracking and polling.
- Open **Stamps** to preview reply labels locally. Compare “Not all tests passed” with “All tests passed”. These are text heuristics. Check the actual test output for certainty. Pick an unlocked signature stamp to replace neutral labels. Collect six regular, two rare and two secret stamps.
- Open **Packs** to preview, install, disable, export or remove local JSON packs. Install the example, then type 休息一下 in a new draft. See the [creator guide](CONTRIBUTING.md).

## Local data and runtime

The plugin examines draft text and the latest visible reply on the client. It makes no third-party requests. Settings, custom phrases and installed JSON packs are stored in localStorage under `dsh-interaction-delights:settings:v1`. Opt-in habit counters under `dsh-interaction-delights:habits:v1` cover visit dates, action counts and hourly activity. They exclude chat text and tool payloads.

The Host keeps up to 64 recent content-free events in memory. The client polls the same-origin endpoint `GET /api/dsh-interaction-delights/runtime` at 700 ms during activity and up to 5 seconds while idle. It suspends polling when hidden. Session filtering precedes the two-receipt display limit. Failures take priority. Missing session IDs fall back to unfiltered events, and older events can fall out of the bounded buffer.

## Development

Use Node.js 22+ and `npm ci`. Edit `src/`, run `npm run build`, `npm run check` and `npm test`, and include the generated `client.js` with source changes. [Release checklist](docs/PUBLISHING.md) · [Changes](CHANGELOG.md)

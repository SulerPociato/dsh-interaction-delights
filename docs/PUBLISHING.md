# Publishing checklist

The package is prepared for npm as `dsh-interaction-delights` and for GitHub as a normal source repo. Nothing here publishes automatically.

## Before publishing

1. Keep the public repo `SulerPociato/dsh-interaction-delights` root aligned with this directory. Keep `LICENSE`, `CHANGELOG.md`, `README.md`, `docs/demo.gif`, and `.github/ISSUE_TEMPLATE/` in the repo.
2. `package.json` already points `repository`, `homepage`, and `bugs` at `https://github.com/SulerPociato/dsh-interaction-delights`; update them if the repo moves.
3. Run:

   ```bash
   node --check client.js
   node --check index.js
   node --test test/delights.test.mjs
   npm pack --dry-run
   ```

4. Look at the dry-run file list: it should contain `index.js`, `client.js`, `cordis.patch.yml`, `locale/`, `docs/`, `LICENSE`, and `CHANGELOG.md`, but not `package-lock.json` or local temp files.
5. Confirm the package name is still available:

   ```bash
   npm view dsh-interaction-delights version
   ```

   A 404 means the name is available; if it now exists, pick a new name and update `package.json`, `cordis.patch.yml`, the loader id at the top of `client.js`, and the runtime route string in both halves.

6. Sign in with `npm login`, then:

   ```bash
   npm publish --access public
   ```

7. Add a README badge and the exact install command after the first publish. Test the npm install in a fresh DSH profile:

   ```bash
   dsh plugin --profile test-profile add dsh-interaction-delights
   ```

## Release smoke test

- Open Settings → Plugins and verify the title/description/icon appear in the plugin row.
- In a new session, send a message and check the colored reply stamp.
- Open `⚙ 彩蛋设置`; toggle quiet mode, one layer, and each duration; reload the window and confirm the settings persisted.
- Open **My eggs**: confirm visit count is at least 1, **Clear habit data** returns the profile and unlocked list to zero, click stamps three times to unlock `One more` / `再来一章`, then end a draft with a custom trigger and confirm the custom badge appears without changing the draft.
- Trigger a passing test command, a non-zero exit, and a tool error; watch for `全绿`, `工具收工`, and `工具翻车`.
- Toggle dark/light themes and narrow the window to about 390px. Confirm the settings dialog fits and the fortune chip collapses to a star.
- Disable the plugin; confirm no stale overlays, timers, highlights, or habits subscriptions remain. Re-enable and confirm settings and habits are still present.

## Known release gaps

- The current working session's screenshot API returns `WINDOW_CHANGED`; real screenshots and a screen-recorded demo video still need to be captured on a machine where the window capture works.
- `docs/demo.gif` is an original hand-drawn schematic, not a UI recording.
- No npm account token is stored in this workspace; the maintainer must run the publish step.

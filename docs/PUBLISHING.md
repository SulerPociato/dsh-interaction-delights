# Publishing checklist

The package is prepared for npm as `dsh-interaction-delights` and for GitHub as a normal source repo. npm releases remain manual. The [workshop](../CONTRIBUTING.md) publishes approved packs to main using the repository token. Enable Issues and Actions, allow the publish job to write contents and issues, and keep main as the default branch. For forks, update REPO in src/catalog.js and the guide links. Run npm run catalog when editing manifests and owner records, then commit the generated community/index.json.

## Before publishing

Keep personal imports outside the repository. Build the client from source and check the staged files, bundled assets and any demo media. The only skin example distributed here is the original Star whale sheet in `docs/whale-poses.png`.

1. Keep the public repo `SulerPociato/dsh-interaction-delights` root aligned with this directory. Keep `LICENSE`, `CHANGELOG.md`, `README.md`, `docs/demo.gif`, and `.github/ISSUE_TEMPLATE/` in the repo.
2. `package.json` already points `repository`, `homepage`, and `bugs` at `https://github.com/SulerPociato/dsh-interaction-delights`; update them if the repo moves.
3. Run:

   ```bash
   npm ci
   npm run build
   npm run check
   npm test
   npm pack --dry-run
   ```

4. Look at the dry-run file list: it should contain `index.js`, `client.js`, `cordis.patch.yml`, `locale/`, `docs/`, `LICENSE`, and `CHANGELOG.md`, but not `package-lock.json` or local temp files.
5. Confirm the package name is still available:

   ```bash
   npm view dsh-interaction-delights version
   ```

   A 404 means the name is available; if it now exists, pick a new name and update `package.json`, `cordis.patch.yml`, the loader id in `src/client.js`, and the runtime route string in both halves.

6. Sign in with `npm login`, then:

   ```bash
   npm publish --access public
   ```

7. Add a README badge and the exact install command after the first publish. Test the npm install in a fresh DSH profile:

   ```bash
   dsh plugin --profile test-profile add dsh-interaction-delights
   ```

## Release smoke test

Follow [the DSH verification guide](VERIFY.md). The GIF and MP4 in docs are recordings of the web client with local preview input. Verify actual responses and tool receipts in an authorized desktop session before publishing.

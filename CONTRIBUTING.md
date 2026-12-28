# Contributing

Thanks for wanting to add a little delight. The goal is a small, local, polite plugin — not another noisy overlay.

## Ways to contribute today (1.3.0)

1. **Report a rough edge** with the bug template.
2. **Propose a trigger or effect** with the feature template. Include the trigger text, language(s), reduced-motion fallback, and why it is fun on its own without changing the draft or interrupting a click.
3. **Send a pull request for a built-in effect**: update `client.js` (and the README trigger table) plus a test in `test/delights.test.mjs`.

Run before opening a PR:

```bash
node --check client.js
node --check index.js
node --test test/delights.test.mjs
```

Keep changes local: no network requests, no telemetry, no background writes to the conversation, and always honor `prefers-reduced-motion`. Do not make a decorative layer capture pointer events. Habit counters are local-only: do not read message content, tool arguments/output, or export raw habit data from the plugin.

## Creator packs (planned, not shipped in 1.3.0)

The next step after P0 is a pack system so other creators can publish trigger/effect bundles without editing core. The current version has only built-in effects; a pack loader, gallery, install button, and trust/safety review are not implemented yet.

A minimal pack proposal for discussion:

```json
{
  "id": "creator-name.pack-name",
  "name": "节日彩蛋包",
  "version": "1.0.0",
  "author": "creator-name",
  "minPluginVersion": "1.4.0",
  "license": "MIT",
  "preview": "./preview.gif",
  "effects": [
    {
      "id": "firework",
      "trigger": "firework",
      "layer": "composer",
      "durationMs": 700
    }
  ]
}
```

Planned requirements for published packs:

- a manifest with id, author, version, license, and preview GIF;
- declarative effects with no arbitrary network or filesystem access;
- reduced-motion fallback and an opt-in toggle;
- a moderation/report path and a way to delist a pack;
- clear attribution for artwork and code.

If you are a creator and want to shape this format, open a feature request titled `[pack RFC] ...` with one ideal effect and one preview.

## License

By contributing, you agree that your contribution is licensed under the repository's MIT license.

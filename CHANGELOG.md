# Changelog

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

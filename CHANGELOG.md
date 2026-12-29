# Changelog

## 3.2.0 (2026-12-24)

**Upgrading from 3.1:** run `install.mjs` on the project again, then `node .claude/harness/harness.mjs repair` once inside it. The installer keeps your config, so if `.claude/harness.config.json` has `"read_max_bytes": 65536`, change it to `16384` yourself.

### Added
- `regress` re-runs every finished feature after new work. `unlock` frees a dead worker's lock. `repair` restores damaged records.
- `role-reader`, a ninth skill: reads big files and returns only the answer.
- Optional kickoff skill in `kickoff/`: idea to ready project.
- Empty stubs, so tests can be written for a module that doesn't exist yet.
- Session logs that record commands, workers, rule firings and failures.

### Changed
- `dig` no longer depends on a personal `dig` skill, and says why it comes first.
- `accept`, `reopen-red`, `repair` and `unlock` ask for your approval.
- The installer merges `.claude/settings.json`, detects the stack, and installs into the folder you name.
- Audit findings on a verified feature can go back to `feature-dev`. A mistaken reopen can be cancelled.
- The project `CLAUDE.md` template moved to `templates/`.

### Fixed
- A missing config, a hook crash or a damaged record now blocks the action instead of letting it through.
- Commands that fail are checked too, so a locked test changed by one is caught.
- Test config added after the freeze, and reworded acceptance lines, can no longer weaken locked tests.
- Medium-sized files no longer flood the main chat: a read is measured by what it would load, capped at 16 KB (was 64 KB), and a large `limit` can't get round it.
- `.env` can't be read or printed. More kinds of key are recognised, including in shell writes.
- Switching branches no longer marks a feature invalid.

## 3.1.0 (2026-12-23)

- First version in this repo: hooks, command-line tool, eight skills, Python/pytest and Node/Vitest presets.

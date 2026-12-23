# Solo Harness v3.1 — core + full skill set (project-agnostic)

Spec-driven harness for Claude Code: one orchestrator, one worker at a time, acceptance tests frozen by hooks, feature status written only by the harness from real test runs. Spec: "Solo Harness v3 — Spec, Pilot, Hook Check" doc.

**Plain version:** you write what each feature must do; the agent writes failing acceptance tests; the harness locks them; the agent builds in small unit-test slices until they pass; only the harness can mark it verified.

## Install into a project
```
node install.mjs <project-dir> --stack python   # or --stack node
```
Adds `.claude/` (hooks, CLI, skills, settings), `CLAUDE.md`, `docs/` templates and `.claude/harness.config.json` from a preset. Never overwrites an existing doc or config. Gitignores `.harness/`.

Then: fill `docs/SPEC.md` (Terminology required), `docs/ARCHITECTURE.md`, `docs/features/FEAT-001.md`, and run `node .claude/harness/harness.mjs analyze`.

## Feature loop
| Step | Command | Who |
|---|---|---|
| Clarify + analyze | `analyze` | orchestrator |
| Red: acceptance tests | `brief FEAT-001 test-writer` → worker → `record-red FEAT-001` | worker writes `tests/acceptance/**` |
| Freeze | `freeze FEAT-001` | harness (hash + snapshot + chmod) |
| Green: unit slices | `brief FEAT-001 feature-dev` → worker | worker writes `src/**` + `tests/unit/**`, one slice at a time |
| Verify | commit, then `verify FEAT-001` | harness (acceptance frozen set + unit suite) |
| Accept | `accept FEAT-001 --answer=REQ-001.b="..."` | you |
| Bug | `reopen-red FEAT-001 --iss ISS-001 --reason ".." --confirm [--broken REQ-001.b]` | you |
| Tamper recovery | `restore FEAT-001` | orchestrator |

## Layout
| Path | What |
|---|---|
| `.claude/settings.json` | Hook wiring |
| `.claude/hooks/` | `scope` (packet tools/paths, no shell chaining), `edit_guard` (guarded, frozen, invalid, branch, secrets), `bash_guard` (hard stops, pre-check, post-diff → invalid), `read_guard`, `spill` (updatedToolOutput), `packet` (one-worker lock on Agent, packet injection, return.v1 size/schema/content), `session` (handoff, resume, smoke) |
| `.claude/harness/` | `harness.mjs` (only writer of state, baselines, status), `features.mjs` (doc parser) |
| `.claude/skills/` | See Skills below |
| `CLAUDE.md` | Template: rules with their checks, Claude Responses block, docs map |
| `templates/` | `harness.config.python.json`, `harness.config.node.json`, `docs/` (SPEC with Terminology, FEAT, ARCHITECTURE, DECISIONS, PHASES, CHANGELOG, HANDOFF) |
| `test/` | Self-test kit: `drive.mjs` sends Claude Code hook payloads to two dummy projects; `live-check.sh` runs checks that need a real Claude Code session |
| `research/pocock-comparison.md` | Matt Pocock workflow comparison and what was adopted |

## Skills
| Skill | Who runs it | When |
|---|---|---|
| `dig` | Orchestrator | New feature, change request or bug report → feature file or ISS line → `analyze` |
| `slice-loop` | Orchestrator | The build loop: orient → slice → prove → audit → deliver → next |
| `brief` | Orchestrator | Writes the packet, spawns one worker |
| `role-test-writer` | Worker | Red: acceptance tests |
| `role-feature-dev` | Worker | Green: unit slices + code |
| `role-verifier` | Worker (`brief FEAT verifier`) | Audit: spec pass + standards pass → `findings.md` |
| `role-debugger` | Worker (`brief FEAT debugger`) | Diagnosis of a red verify or bug → `diagnosis.md`, never fixes |
| `retro` | Orchestrator (`retro start`/`done`) | Feature set closed: repeated mistakes → checks, judgement → CODING_STANDARDS, unused rules → retire |

`dig` is the project procedure your personal `dig` reads in a Claude Code checkout. `slice-loop` is a copy of the account skill plus one Solo Harness routing line.

## Verified
| Check | Result |
|---|---|
| `test/drive.mjs` on Python/pytest dummy project | 86/86 |
| `test/drive.mjs` on Node/Vitest dummy project | 86/86 |
| Inside a live Claude Code session (`test/live-check.sh`) | Not yet run |

## Changes in v3.1
- Added skills: `dig`, `slice-loop`, `role-verifier`, `role-debugger`, `retro`.
- CLI: `retro start|done` (opens session logs to the retro only); `brief` refuses while a retro is open.
- Presets: verifier and debugger may write only to their own out_dir and run read-only git; `planner` role removed (no skill).
- Templates: `docs/CODING_STANDARDS.md` (read by the reviewer only), `docs/reviews/`.

## Not in this version
The kickoff skill (`solo-harness`: grill → spec → install) lives on your claude.ai account, not in this repo.

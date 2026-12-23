# Solo Harness

A harness for building software with Claude Code on your own, where **the agent can't mark its own work as done**.

You write down what each feature must do. The agent turns that into failing tests, the harness locks those tests, and the agent then writes code until they pass. The harness runs the tests itself and records the result against that exact version of the code.

*Plain version:* it's a referee. The agent plays, the harness keeps score, and the agent can't move the goalposts.

**Version:** 3.1 · **Presets:** Python/pytest, Node/Vitest · **Needs:** Claude Code, Node 20+, git · **Dependencies:** none

## What it does

| Problem with a bare coding agent | What the harness does |
|---|---|
| Weakens or skips a test to get to green | Locks acceptance tests once they've failed properly. If one changes, the feature becomes `invalid` until it's restored |
| Says "done" without proof | Only `harness verify` can mark a feature verified, from a real test run on a committed version |
| An old pass gets trusted after the code changed | A pass is tied to a hash of the code. Change the code and it reads as stale |
| Wanders into unrelated files | Each worker gets a brief listing the files and tools it may use. Hooks refuse everything else |
| The main chat fills up with logs and file dumps | A separate worker does the heavy work and returns at most 2 KB. Large command output is saved to disk and replaced by a preview |
| Forgets everything between sessions | Writes a handoff note after every turn and a resume note before memory is compacted |
| Uses three names for the same thing | Every project term is defined once in the spec |

## Quick start

```bash
git clone https://github.com/Tunasmelt/solo-harness
node solo-harness/install.mjs <your-project> --stack python   # or: --stack node
```

This adds `.claude/` (hooks, command-line tool, skills), `CLAUDE.md`, and templates in `docs/`. An existing `CLAUDE.md`, doc or config is kept. Files under `.claude/` that share a name with the harness's own, **including `settings.json`, are overwritten**, so back yours up first.

Then, in your project:

1. Fill in `docs/SPEC.md` (the Terminology table is required), `docs/ARCHITECTURE.md` and `docs/features/FEAT-001.md`.
2. Run `node .claude/harness/harness.mjs analyze` and fix the docs until it says `analyze clean`.
3. Commit, then switch to a branch: `git switch -c feat/feat-001`. Code edits on `main` are blocked.
4. Open Claude Code there and run `/slice-loop`.

> **The config file is required.** `--stack` writes `.claude/harness.config.json`. Without it, most hooks crash instead of blocking, so nothing is protected. For another stack, copy the nearest file from `templates/` and edit the test command, test folders and role tools.

## How it works

### Four parts

| Part | Where | Job |
|---|---|---|
| **Docs** | `docs/`, `CLAUDE.md` | What to build. Every requirement has an ID that tests trace back to |
| **Command-line tool** | `.claude/harness/` | Runs the tests, locks them, and keeps the record of where each feature stands |
| **Hooks** | `.claude/hooks/` | Small scripts Claude Code runs before and after each action. They allow, refuse, or ask you |
| **Skills** | `.claude/skills/` | Instructions for each job, loaded only when that job comes up |

Skills are guidance, and an agent can ignore guidance. The rules that matter most are therefore backed by a hook or by the command-line tool.

### One manager, one worker

The main Claude Code session is the **orchestrator**: it plans, writes briefs and runs the harness commands. A **worker** is a fresh subagent that does one job and is then thrown away. Only one worker runs at a time.

1. `brief` writes a **packet** of at most 6 KB: the goal, the acceptance lines, and the allowed files and tools.
2. The worker starts without the main conversation. A hook gives it the packet.
3. It works inside those limits and saves details to its own folder.
4. It returns one small JSON summary. A return that is too long or malformed is sent back, up to twice. A third bad one is recorded as failed.

### The life of a feature

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> red_running: brief test-writer
    red_running --> red_recorded: record-red
    red_recorded --> frozen: freeze
    frozen --> verified: verify
    verified --> accepted: accept
    frozen --> invalid: locked test changed
    verified --> invalid: locked test changed
    invalid --> frozen: restore
    verified --> red_running: reopen-red
    accepted --> red_running: reopen-red
```

| Step | Command | What happens |
|---|---|---|
| **1. Check the docs** | `analyze` | Every requirement needs a known component and at least one acceptance line. IDs must be unique, and no open question may touch an acceptance line |
| **2. Red** | `brief FEAT-001 test-writer`, then `record-red FEAT-001` | A worker writes one acceptance test per line, edge case and issue. The harness runs them: each new test must **fail**, and not because of a typo or a bad import |
| **3. Freeze** | `freeze FEAT-001` | Hashes the tests, saves a copy and makes them read-only |
| **4. Green** | `brief FEAT-001 feature-dev` | A worker writes code in small slices: one unit test, just enough code, repeat |
| **5. Verify** | commit, then `verify FEAT-001` | Runs the locked tests and the unit suite with the command from your config. Everything must pass, with no locked test skipped or missing |
| **6. Audit** | `brief FEAT-001 verifier` | A worker that didn't write the code reviews it |
| **7. Accept** | `accept FEAT-001` | Your decision. You answer any line marked `[review]`, which only a person can judge |

All commands start with `node .claude/harness/harness.mjs`.

**Two kinds of tests.** Acceptance tests (`tests/acceptance/`) say what you asked for, so they are locked. Unit tests (`tests/unit/`) help build the code, so they stay editable but must pass at verify.

**When a bug turns up:** add an `ISS-001` line to the feature file, then run `reopen-red FEAT-001 --iss ISS-001 --reason "..." --confirm`. The new test must fail while the existing ones still pass. If the bug also breaks an existing test, name it with `--broken REQ-001.b`.

**When a locked test gets changed:** `restore FEAT-001` puts the saved copy back.

**To see where things stand:** `status` lists each feature, its state, and whether its last pass is still current.

### What the hooks enforce

| Hook | When it runs | What it does |
|---|---|---|
| `scope` | Before every worker action | Refuses tools and files outside the packet, and chained or piped shell commands |
| `edit_guard` | Before a file edit | Refuses edits to locked tests, harness files and `.env`, code on `main`, and text that looks like an API key |
| `bash_guard` | Before and after a shell command | **Asks you** before a force push, push to `main`, `reset --hard` or `rm -rf`. Refuses `curl \| sh`. Afterwards, checks whether a locked test or harness file changed |
| `read_guard` | Before a file read | Keeps session logs closed except during a retro, and workers out of each other's folders |
| `packet` | When a worker starts or stops | Allows one worker at a time, delivers the packet, checks the return |
| `spill` | After a shell command or MCP call in the main session | Saves output over 4 KB to disk and shows a short preview |
| `session` | Session start, end of turn, before compaction, session end | Loads and writes the handoff and resume notes. Runs `init.sh` as a smoke test if your project has one |

## The skills

Eight skills ship with the harness. The orchestrator uses four. The other four are worker roles, named in the packet.

### Orchestrator skills

**`dig`: decide what to build.** For a new feature, change request or bug report. It reads the spec, architecture and past decisions, checks whether something simpler would do, and recommends a scope. Once you agree, it writes the feature file or issue line and runs `analyze`. It never writes code, and it stops if the request conflicts with a non-goal.

**`slice-loop`: run the build.** The main loop: get oriented, take one small slice, prove it with a real check, audit it, commit or open a PR, move on. It stops and asks when the spec is unclear, a test looks wrong, or the same check fails twice. Settings live in `.loop.json`, which it creates with you on the first run.

**`brief`: hand over one job.** Builds the packet for one feature and one role, then starts one worker. If the packet is refused, the feature file gets fixed, not the packet.

**`retro`: learn from it.** Run when a set of features is finished, not after every session. Mistakes that happened twice become automatic checks, matters of judgement go into `docs/CODING_STANDARDS.md`, and rules that never fired are suggested for removal. You approve each change.

### Worker skills

| Skill | Job | Can change | Hands back |
|---|---|---|---|
| **`role-test-writer`** | Writes the acceptance tests. Expected values come from the spec, never from the code | The feature's acceptance tests | Failing tests |
| **`role-feature-dev`** | Writes code until the locked tests pass, one slice at a time. If a locked test looks wrong, it stops and says so | The feature's listed files and `tests/unit/` | Working code |
| **`role-verifier`** | Reviews the change twice: against the spec, then against your coding standards | Nothing but its own report | `findings.md` |
| **`role-debugger`** | Finds why something fails by ruling out causes one at a time. Never fixes it | Nothing but its own report | `diagnosis.md` with the cause and file and line |

### Which one do I use?

| You want to | Use |
|---|---|
| Add or change something, or report a bug | `/dig` |
| Build what's in the spec | `/slice-loop` |
| Run a single step by hand | `/brief` |
| Look back over finished work | `/retro` |

## The docs it uses

| File | Holds |
|---|---|
| `docs/SPEC.md` | Purpose, tech stack, terminology, features, non-goals |
| `docs/features/FEAT-NNN.md` | One feature: requirements (`REQ-`), acceptance lines (`REQ-001.a`), edge cases (`EC-`), issues (`ISS-`), files it touches |
| `docs/ARCHITECTURE.md` | Components (`COMP-`) and what each may import |
| `docs/DECISIONS.md` | Why things are the way they are. Add to it, never rewrite |
| `docs/PHASES.md` | The order features get built |
| `docs/CHANGELOG.md` | What changed |
| `docs/HANDOFF.md` | Where the last session stopped. Updated automatically |
| `docs/CODING_STANDARDS.md` | Style and structure rules, meant for the reviewer only |
| `docs/reviews/` | One file per retro |

The harness keeps its own records in `.harness/`, which git ignores.

## Limits

- **It stops mistakes, not attackers.** Everything runs under your user account. A disguised shell command can still change a locked test. The harness detects that afterwards, and `verify` checks the hashes again, so the changed test can't produce a pass.
- **Some rules rely on the agent.** The audit, `accept` and `reopen-red` are yours to call by convention. Hooks stop workers from running those commands, but not the main session.
- **"Failed for the right reason" is partly your call.** The harness rejects typos, bad imports and setup errors. Whether the failure matches the intent needs a person.
- **The secret check is narrow.** It matches Anthropic and GitHub key patterns in file edits, not in shell commands. Add more under `secret_patterns`.
- **`verify` needs everything committed,** including `docs/HANDOFF.md`, which is rewritten after each turn.
- **Session logs are thin.** They only record when sessions ended, so a retro relies mostly on rule firings, findings and diagnoses.
- **Tested on Linux only.** On Windows, use WSL.

## Testing the harness

| Check | Result |
|---|---|
| Python/pytest dummy project | 86/86 |
| Node/Vitest dummy project | 86/86 |
| Inside a live Claude Code session | **Not run yet** |

The first two send the hooks the same messages Claude Code would, using real git, real test runs and real tampering attempts. They don't prove how a live session behaves; `live-check.sh` is for that.

```bash
node test/drive.mjs test/scenario-pricecalc.mjs /tmp/pricecalc   # needs pytest
node test/drive.mjs test/scenario-slugkit.mjs /tmp/slugkit       # installs Vitest
bash test/live-check.sh                                          # needs Claude Code, logged in
```

The target folder is deleted and recreated on each run.

## What's in this repo

| Path | Contents |
|---|---|
| `.claude/` | Hooks, command-line tool, skills and hook wiring that get installed |
| `CLAUDE.md` | The template copied into your project |
| `templates/` | Config presets and doc templates |
| `install.mjs` | The installer |
| `test/` | Self-tests and the two dummy projects |
| `research/` | Notes comparing this with Matt Pocock's workflow |

## Credits

`brief`, `role-test-writer` and `role-feature-dev` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT). Locking only acceptance tests and building in slices came out of comparing the harness with Matt Pocock's workflow.

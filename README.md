# Solo Harness

A harness for building software with Claude Code on your own, where **the agent can't mark its own work as done**.

You write down what each feature must do. The agent turns that into failing tests, the harness locks those tests, and the agent then writes code until they pass. The harness runs the tests itself and records the result against that exact version of the code.

*Plain version:* it's a referee. The agent plays, the harness keeps score, and the agent can't move the goalposts.

**Version:** 3.2 · **Presets:** Python/pytest, Node/Vitest · **Needs:** Claude Code, Node 20+, git · **Dependencies:** none

## What it does

| Problem with a bare coding agent | What the harness does |
|---|---|
| Weakens or skips a test to get to green | Locks acceptance tests once they've failed properly. If one changes, the feature becomes `invalid` until it's restored |
| Says "done" without proof | Only `harness verify` can mark a feature verified, from a real test run on a committed version |
| An old pass gets trusted after the code changed | A pass is tied to a hash of the code. Change the code and it reads as stale |
| Wanders into unrelated files | Each worker gets a brief listing the files and tools it may use. Hooks refuse everything else |
| The main chat fills up with logs and file dumps | A separate worker does the heavy work and returns at most 2 KB. Large command output is saved to disk and replaced by a preview |
| Forgets everything between sessions | Writes a handoff note after every turn and a resume note before memory is compacted |
| New work quietly breaks an old feature | `regress` re-runs every finished feature against the new code |
| Reads or writes secrets | Refuses to open or print `.env`, and to write anything that looks like a real key |
| Builds the wrong thing, perfectly | `dig` checks a request against the spec, past decisions and simpler options before any test is written |
| Uses three names for the same thing | Every project term is defined once in the spec |

## Quick start

```bash
git clone https://github.com/Tunasmelt/solo-harness
node solo-harness/install.mjs <your-project>   # add --stack python or --stack node if it can't tell
```

This adds `.claude/` (hooks, command-line tool, skills), `CLAUDE.md`, and templates in `docs/`. Your existing `CLAUDE.md`, docs and config are kept, and the hooks are merged into your `.claude/settings.json` alongside your own. Run it again to upgrade.

Then, in your project:

1. Fill in `docs/SPEC.md` (the Terminology table is required), `docs/ARCHITECTURE.md` and `docs/features/FEAT-001.md`.
2. Run `node .claude/harness/harness.mjs analyze` and fix the docs until it says `analyze clean`.
3. Commit, then switch to a branch: `git switch -c feat/feat-001`. Code edits on `main` are blocked.
4. Open Claude Code there and run `/slice-loop`.

**Starting from just an idea?** The optional [kickoff skill](kickoff/SKILL.md) interviews you, writes the docs from your answers, installs the harness and stops once `analyze` is clean. To add it: `mkdir -p ~/.claude/skills/solo-harness && cp solo-harness/kickoff/SKILL.md ~/.claude/skills/solo-harness/`.

**Another stack?** Copy the nearest file from `templates/` to `.claude/harness.config.json` and edit the test command (it must write a JUnit report), test folders and role tools. Until that file exists, code edits are refused.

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
4. It returns one small JSON summary. A return that is too long, malformed, or points to a file that doesn't exist is sent back, up to twice. A third bad one is saved to disk and kept out of the main chat.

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
    verified --> frozen: regress finds a failure
    verified --> red_running: reopen-red
    accepted --> red_running: reopen-red
```

| Step | Command | What happens |
|---|---|---|
| **0. Dig** | `/dig` | For any new feature, change or bug: is it worth building, for whom, and what does it touch? Ends in a feature file or issue line you agreed to |
| **1. Check the docs** | `analyze` | Every requirement needs a known component and at least one acceptance line. IDs must be unique, no template text may be left, and no open question may touch an acceptance line |
| **2. Red** | `brief FEAT-001 test-writer`, then `record-red FEAT-001` | A worker writes one acceptance test per line, edge case and issue. The harness runs them: each new test must **fail**, and not because of a typo or a bad import. For a module that doesn't exist yet, the worker first adds an empty stub |
| **3. Freeze** | `freeze FEAT-001` | Hashes the tests, saves a copy and makes them read-only |
| **4. Green** | `brief FEAT-001 feature-dev` | A worker writes code in small slices: one unit test, just enough code, repeat |
| **5. Verify** | commit, then `verify FEAT-001` | Runs the locked tests and the unit suite with the command from your config. Everything must pass, with no locked test skipped or missing |
| **6. Audit** | `brief FEAT-001 verifier` | A worker that didn't write the code reviews it. Findings go back to `feature-dev`, then verify again |
| **7. Regress** | `regress` | Re-runs every earlier finished feature against the new code |
| **8. Accept** | `accept FEAT-001` | Your decision. You answer any line marked `[review]`, which only a person can judge |

All commands start with `node .claude/harness/harness.mjs`.

**Two kinds of tests.** Acceptance tests (`tests/acceptance/`) say what you asked for, so they are locked. Unit tests (`tests/unit/`) help build the code, so they stay editable but must pass at verify.

**When a bug turns up:** add an `ISS-001` line to the feature file, then run `reopen-red FEAT-001 --iss ISS-001 --reason "..." --confirm`. The new test must fail while the existing ones still pass. If the bug also breaks an existing test, name it with `--broken REQ-001.b`.

**When a locked test gets changed:** `restore FEAT-001` puts the saved copy back. It also cancels a reopen you didn't mean to start.

**When something gets stuck:** `unlock` frees the lock of a dead worker. `repair` brings back harness records that were damaged or edited by hand.

**To see where things stand:** `status` lists each feature, its state, whether its last pass is still current, and the next command.

### What the hooks enforce

| Hook | When it runs | What it does |
|---|---|---|
| `scope` | Before every worker action | Refuses tools and files outside the packet, and chained or piped shell commands |
| `edit_guard` | Before a file edit | Refuses edits to locked tests, new test config that could switch them off, harness files and `.env`, code on `main`, and text that looks like a real key |
| `bash_guard` | Before and after a shell command | **Asks you** before `accept`, `reopen-red`, `repair` and `unlock`, and before risky commands: force push, push to `main`, `reset --hard`, `rm -r`, database resets, production deploys, publishing. Refuses `curl \| sh` and printing `.env`. Afterwards, even if the command failed, checks what really changed: locked tests, harness files, secrets, code on `main`, files outside a worker's brief |
| `read_guard` | Before a file read | Keeps `.env` closed, session logs closed except during a retro, and workers out of each other's folders. Refuses a read that would load more than 16 KB into the main chat |
| `packet` | When a worker starts or stops | Allows one worker at a time, delivers the packet, checks the return, frees the lock if a start fails |
| `spill` | After a shell command or MCP call in the main session | Saves output over 4 KB to disk and shows a short preview. Replaces a worker's bad return |
| `session` | Session start, end of turn, before compaction, session end | Loads and writes the handoff and resume notes. Runs `init.sh` as a smoke test if your project has one |

**If a hook breaks, it blocks.** A crash, a missing config or a damaged record stops the action instead of letting it through.

## The skills

Nine skills ship with the harness. The orchestrator uses four. The other five are worker roles, named in the packet.

### Orchestrator skills

**`dig`: decide what to build.** For a new feature, change request or bug report. It reads the spec, architecture and past decisions, checks whether something simpler would do, and recommends a scope. Once you agree, it writes the feature file or issue line and runs `analyze`. It never writes code, and it stops if the request conflicts with a non-goal.

> **Why `dig` matters most.** Everything after it proves the code matches the spec. Nothing after it asks whether the spec is right. If an acceptance line describes the wrong thing, the harness will lock it, build it, verify it and audit it, and every check will be green.
>
> `dig` is also the cheapest place to change your mind. Before the freeze, a wrong line is a text edit. After it, you have to reopen the feature, record a new red and freeze again.
>
> No hook forces this step, so it's a habit to keep: **no new feature, change or bug fix without `/dig` first.** For a brand-new project, the kickoff interview does this job.

**`slice-loop`: run the build.** The main loop: get oriented, take one small slice, prove it with a real check, audit it, commit or open a PR, move on. It stops and asks when the spec is unclear, a test looks wrong, or the same check fails twice. Settings live in `.loop.json`, which it creates with you on the first run.

**`brief`: hand over one job.** Builds the packet for one feature and one role, then starts one worker. If the packet is refused, the feature file gets fixed, not the packet.

**`retro`: learn from it.** Run when a set of features is finished, not after every session. Mistakes that happened twice become automatic checks, matters of judgement go into `docs/CODING_STANDARDS.md`, and rules that never fired are suggested for removal. You approve each change.

### Worker skills

| Skill | Job | Can change | Hands back |
|---|---|---|---|
| **`role-test-writer`** | Writes the acceptance tests. Expected values come from the spec, never from the code | The feature's acceptance tests, plus empty stubs for new modules | Failing tests |
| **`role-feature-dev`** | Writes code until the locked tests pass, one slice at a time. If a locked test looks wrong, it stops and says so | The feature's listed files and `tests/unit/` | Working code |
| **`role-verifier`** | Reviews the change twice: against the spec, then against your coding standards | Nothing but its own report | `findings.md` |
| **`role-debugger`** | Finds why something fails by ruling out causes one at a time. Never fixes it | Nothing but its own report | `diagnosis.md` with the cause and file and line |
| **`role-reader`** | Reads big files, logs or many files and answers one question, so the main chat stays small | Nothing but its own report | `answer.md` with quotes and line numbers |

### Which one do I use?

| You want to | Use |
|---|---|
| Add or change something, or report a bug | `/dig` |
| Build what's in the spec | `/slice-loop` |
| Run a single step by hand | `/brief` |
| Ask about a huge file or log | `/brief` with the `reader` role |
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

The harness keeps its own records in `.harness/`, which git ignores. They stay on your machine: a fresh clone starts without them.

## Limits

- **It stops mistakes and shortcuts, not attackers.** Everything runs under your user account. A disguised shell command can still change a locked test, but the change is caught right after and `verify` checks the hashes again. Harness records carry a checksum, which someone determined could recompute.
- **Some steps rely on the agent.** Running `dig`, the audit, `regress` and `retro` is an instruction in a skill, not something a hook forces.
- **"Failed for the right reason" is partly your call.** The harness rejects typos, bad imports and setup errors. Whether the failure matches the intent needs a person.
- **Secrets are matched by pattern.** Ten common kinds of key are covered. Add your own under `secret_patterns`.
- **`verify` needs your code committed.** Bookkeeping docs such as `HANDOFF.md` and `CHANGELOG.md` don't count.
- **Tested on Linux only.** On Windows, use WSL.

## Testing the harness

| Check | Result |
|---|---|
| Python/pytest dummy project | 150/150 |
| Node/Vitest dummy project | 150/150 |
| Installer | 9/9 |
| Inside a live Claude Code session | **Not run yet** |

The two projects send the hooks the same messages Claude Code would, using real git, real test runs and real tampering attempts. They don't prove how a live session behaves; `live-check.sh` is for that.

```bash
node test/drive.mjs test/scenario-pricecalc.mjs /tmp/pricecalc   # needs pytest
node test/drive.mjs test/scenario-slugkit.mjs /tmp/slugkit       # installs Vitest
node test/install.test.mjs
bash test/live-check.sh                                          # needs Claude Code, logged in
```

For `drive.mjs`, the target folder is deleted and recreated on each run.

## What's in this repo

| Path | Contents |
|---|---|
| `.claude/` | Hooks, command-line tool, skills and hook wiring that get installed |
| `templates/` | What your project gets: `CLAUDE.md`, docs and config presets |
| `CLAUDE.md`, `.harness-source` | For working on this repo only. Not installed |
| `install.mjs` | The installer |
| `kickoff/` | Optional skill for turning an idea into a ready project. Installed by hand, not by `install.mjs` |
| `CHANGELOG.md` | What changed in each version |
| `test/` | Self-tests and the two dummy projects |
| `research/` | Notes comparing this with Matt Pocock's workflow |

## Credits

`brief`, `role-test-writer` and `role-feature-dev` are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, see `THIRD_PARTY_NOTICES.md`). Locking only acceptance tests and building in slices came out of comparing the harness with Matt Pocock's workflow.

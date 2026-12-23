---
name: "solo-harness"
description: "Start a new project on Solo Harness v3: grill the idea one question at a time, write the spec with every term in Terminology, install the harness from Tunasmelt/solo-harness, stop at analyze clean."
---

# Solo Harness kickoff

Idea → grill → spec → harness installed → `analyze` clean → stop. Nothing gets built in this skill. The build happens later, in Claude Code, through the harness loop.

*Plain version:* you talk the idea through until nothing is fuzzy, the agreed words become the project's dictionary, and the harness gets dropped in ready for the first feature.

## 0. Where the project goes

Ask once, before grilling: (a) a folder on the user's computer (device bridge), (b) a GitHub repo, pushed to a `kickoff` branch, or (c) a zip sent in chat. If the user isn't around to answer, use (c).

## 1. Grill

If a grill-me skill is listed, load it and follow its interview rules; the rules below add to it.

- Ask **one question at a time**, each with your recommended answer. Look up facts yourself (code, docs, the web). Decisions are the user's.
- Walk every branch in this order: problem and users → must / should / won't → tech stack (fixed from here on) → features → for each feature: REQs, observable behaviour, edge cases → non-goals → open questions.
- **Terminology runs the whole time.** When a noun is vague, overloaded, or the user uses two words for one thing, stop and settle it: propose a term, a one-line meaning, and the near-synonym that won't be used. When two candidates compete, test them with 3–4 scenario sentences in a small table and let the user pick. Keep a running term list and show it whenever it changes.
- A term that clashes with a framework word (component, service, model, session) gets a prefix (for example "diagram component").
- Record a decision as an ADR only if it is hard to reverse, would surprise someone without the context, and came from a real trade-off. Propose it; the user approves.
- The user decides when the grill ends. When every branch is closed, read back one summary: terms, features with their REQs, stack, non-goals. Continue only once the user confirms it.

## 2. Get the harness

1. Clone `https://github.com/Tunasmelt/solo-harness` (in a Claude cloud session, attach it first with `add_repo`, access `read`): `git clone --depth 1 --branch v3.2.0 <url> /tmp/solo-harness`. If the tag is missing, clone the default branch (`main`, v3.2 or later) and say so in the report.
2. If that fails, ask the user to attach a zip of the repo (GitHub → Code → Download ZIP) and unzip it to `/tmp/solo-harness`. Older `solo-harness-v3.zip` files predate the v3.2 fixes, so don't use them.

## 3. Create the project

```bash
mkdir -p <project> && cd <project> && git init -q -b main
node /tmp/solo-harness/install.mjs . --stack python   # or --stack node
```

Pass `--stack` here, because an empty project has nothing to detect the stack from. In an existing project the installer keeps the user's `CLAUDE.md`, docs and config, and merges its hooks into `.claude/settings.json`. If the project already ran an older harness, run `node .claude/harness/harness.mjs repair` once after installing, with the user's yes.

Presets exist only for `python` (pytest) and `node` (Vitest). For any other stack, start from the nearest preset, write `.claude/harness.config.json` by hand (test command, `roles.*.tools` Bash patterns, `invalid_red_pattern`, lockfiles), and say in the report that this config hasn't been checked by the self-test.

## 4. Write the docs from the grill

Fill the templates `install.mjs` created. The harness parses these files, so keep the exact shapes below.

| File | What goes in |
|---|---|
| `docs/SPEC.md` | Intent (one paragraph), Tech stack, **Terminology** (every term agreed in the grill, one row each: Term · Meaning · Not to be confused with), Features list, Non-goals |
| `docs/features/FEAT-NNN.md` | One per feature, from `FEAT-001.md` (see the format below) |
| `docs/ARCHITECTURE.md` | `COMP-NN` table: component, allowed imports. Every REQ's COMP must be listed here |
| `docs/DECISIONS.md` | The ADRs the user approved (replace the placeholder ADR-001) |
| `docs/PHASES.md` | Features grouped by phase |
| `CLAUDE.md` | Replace `<Project> — <one-line purpose>` only. Keep the rules table and the **Claude Responses** block exactly as they are |

Feature file format:
- `## REQs` is a table: `| REQ-001 | <requirement> | COMP-01 |`. REQ numbers are unique across the project.
- `## Acceptance` has bullets `- REQ-001.a: <observable behaviour>`, and every REQ needs at least one. Each line becomes one **locked** acceptance test. Keep it to a few per REQ, covering intent only, because unit tests come later, one slice at a time, and stay editable. A line only a human can judge ends with `[review]`.
- `## Edge cases` has bullets `- EC-1: <case>`, and each one also becomes a locked test.
- `## Paths` lists the files the feature will touch, marked `(planned)` if they don't exist yet, including `tests/acceptance/<file> (planned)`.
- `## Open questions` is either `- none` or questions that don't name any acceptance ID.
- Use only Terminology words in REQs, acceptance lines and paths.
- Leave no template text (`<...>`) behind and keep every line in the exact shape above. `analyze` rejects both.
- Get the acceptance wording right now. Once the tests are frozen, rewording an acceptance line makes `verify` refuse until the feature is reopened.

## 5. Check

Run `node .claude/harness/harness.mjs analyze`. Fix the **docs** until it reports `analyze clean`, and never edit the harness. A finding that changes what the user agreed (a REQ with no acceptance line, an open question on an acceptance line) goes back to the user as one question.

## 6. Hand over

1. Commit on `main`: `kickoff: spec + harness` (docs and `.claude/` only, which the branch guard allows).
2. Deliver it to where the user chose in step 0. For a folder, write the files there. For GitHub, use `add_repo` with `push` access and push the `kickoff` branch. For a zip, use `SendUserFile`.
3. Report in a table: terms defined, features, REQs, locked acceptance lines, review lines, ADRs, and the `analyze` result.
4. Before stopping, ask the two loop questions and write `.loop.json` (see the `slice-loop` skill): delivery (`commit`, `pr-per-feature` or `pr-per-slice`) and freeze (`auto` or `human`). Set `work_source` to `harness`, `docs` to `docs/SPEC.md` and `docs/HANDOFF.md`, and the checks to the stack's test command.
5. Stop. The next step happens in Claude Code: run `/slice-loop`, or by hand `node .claude/harness/harness.mjs brief FEAT-001 test-writer`. Tell the user that `accept`, `reopen-red`, `repair` and `unlock` will ask for approval there, and that `status` always shows the next command.

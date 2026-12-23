# Reference: Matt Pocock's workflow vs Solo Harness

Source: the "Matt Pocock video research" chat (26 Nov 2026). It covers his channel list (49 long videos, about 25 on AI coding), 8 workflow transcripts and his 38 skill files. That chat compared his workflow against an earlier build (v2.3 plus manager/worker) because it could not see v3. Re-check its verdicts against the v3 code in this zip.

## His dev style

| Area | How he works | Plain version |
|---|---|---|
| CLAUDE.md | Never runs `/init`. His is one line plus links. Models follow about 300–500 instructions | Every always-loaded line costs something |
| Rules | Hooks (for example PreToolUse blocks npm and points to pnpm), lint rules, on-demand skills. Avoids "don't" lines in prompts | If code can enforce it, don't prompt it |
| Main flow | `/grill-with-docs` (CONTEXT.md glossary + ADRs) → `/prototype` → `/to-spec` → `/to-tickets` → `/implement` → `/code-review` → commit | Agree the words, see it, write it down, slice it, build, review |
| Tickets | Thin end-to-end slices sized for one fresh session, with blocked-by links. Clears context between tickets | Small complete pieces |
| TDD | One test, then just enough code, then repeat, only through agreed interfaces. Writing all tests first is an anti-pattern | Red then green, one slice at a time |
| Review | Two parallel subagents: coding standards and spec. Standards applied at review, not during implementation | Fresh reviewer |
| Context | Reasoning degrades past about 140–150k tokens ("smart zone"). At a phase boundary: continue, clear, handoff, subagent or compact | Work while the model is sharp |
| Unattended | Sandcastle (Docker sandbox, planner, parallel implementers in worktrees, reviewer, merger). Ralph loop (prd.json with a passes flag, append-only progress.txt, one feature per loop, commit each time) | Sandbox plus a simple loop |
| Codebase | Deep modules with small interfaces | Good structure beats a good prompt |
| Learning | `/retro`: mechanical mistakes become a ratcheting lint rule, hook or CI check; judgement calls go into CODING_STANDARDS.md | Each mistake becomes a check where possible |
| Setup | One home repo for skills, settings, wiki and tooling | One copy, not one per project |
| Habits | `research.md` per feature, deleted after. Prototypes on a `prototype/` branch. Few comments. Expand–contract refactors. Hooks block `git push` and `reset --hard` | |

## Changes chosen, and their status in this zip

| # | Change | Status |
|---|---|---|
| 1 | Lock only acceptance tests (a few per REQ, `tests/acceptance/**`). Unit tests (`tests/unit/**`) are written one slice at a time, stay editable, and must be green at verify | **Applied** and tested (checks U1–U3 in both dummy projects) |
| 2a | Every project term defined once in `docs/SPEC.md` → Terminology | **Applied**: `harness analyze` fails if the table is empty; template in `templates/docs/SPEC.md` |
| 2b | Package as one skill in its own GitHub repo that starts with grill-me, writes the spec, then installs this harness | **Not applied**: this zip is the source that skill will copy |

## Considered, not chosen (for now)

| Change | Why it came up |
|---|---|
| `/prototype` step on a branch | Cheaper alignment for UI-heavy REQs |
| Two-axis review (standards + spec subagents) | Author is blind to its own code |
| Parallel workers for tickets with no shared blockers, plus a merger | Speed |
| Token nudge at about 150k | Turns the smart-zone habit into a rule |
| Docker with egress filtering for unattended runs | Closes the network gap |
| `/retro` sorting findings into checks vs standards | Feeds `sunset` |
| Per-feature `research.md` deleted at close | Research stays current |
| Agent-written QA plan after verify | Closes the build loop |

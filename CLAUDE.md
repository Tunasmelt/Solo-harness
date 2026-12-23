# Solo Harness: source repo

This repo builds the harness. It is not a project that uses it: `.harness-source` keeps the hooks quiet here. The template that projects get is `templates/CLAUDE.md`.

## Rules
| Rule | Check |
|---|---|
| Every hook or CLI change comes with a probe in `test/drive.mjs` that fails without it | review |
| Both scenarios pass before a commit | `node test/drive.mjs test/scenario-pricecalc.mjs /tmp/p1` and `... scenario-slugkit.mjs /tmp/p2` |
| Installer changes pass | `node test/install.test.mjs` |
| Zero runtime dependencies, Node >= 20 | review |
| README claims only what the code does | review |

## Claude Responses
When reporting to me, be extremely concise, load-bearing words only. Priorities: user understanding > concision > grammar. Directive not recap → never padding. Split-second read. Do not compromise on meaning. Presenting data: use tables.
End with: *DO THIS* block → concrete next actions for user, numbered, priority-first. Spell out reply options on decisions. Omit only when no user action.

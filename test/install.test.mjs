#!/usr/bin/env node
// Installer checks: right folder, your files kept, safe to repeat.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import url from 'node:url'; import { spawnSync } from 'node:child_process';
const src = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-install-'));
let bad = 0, n = 0;
const t = (what, ok, d = '') => { n++; if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${ok ? '' : ` ${d}`}`); };
const run = (args, cwd = tmp) => spawnSync('node', [path.join(src, 'install.mjs'), ...args], { cwd, encoding: 'utf8' });
const mk = (name, files = {}) => { const d = path.join(tmp, name); for (const [f, c] of Object.entries({ '.keep': '', ...files })) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); } return d; };
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');

const cwd = mk('cwd'), a = mk('a', { 'package.json': '{}' });
let o = run([a], cwd);
t('installs into the folder you name, not the current one', o.status === 0 && fs.existsSync(path.join(a, '.claude/hooks/lib.mjs')) && !fs.existsSync(path.join(cwd, '.claude')), o.stderr);
t('detects the stack', read(a, '.claude/harness.config.json').includes('vitest'));
const e = mk('e'); o = run([e]);
t('unknown stack: refuses and changes nothing', o.status === 1 && !fs.existsSync(path.join(e, '.claude')), o.stdout);
const mine = { permissions: { allow: ['Bash(ls:*)'] }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] }], Notification: [{ hooks: [{ type: 'command', command: 'say hi' }] }] } };
const s = mk('s', { '.claude/settings.json': JSON.stringify(mine), 'CLAUDE.md': '# mine\n', 'docs/SPEC.md': 'my spec\n', '.claude/skills/own/SKILL.md': 'own' });
run([s, '--stack', 'python']);
let j = JSON.parse(read(s, '.claude/settings.json'));
t('keeps your settings and hooks', j.permissions.allow[0] === 'Bash(ls:*)' && j.hooks.PreToolUse[0].hooks[0].command === 'echo mine' && j.hooks.Notification.length === 1);
t('adds the harness hooks', JSON.stringify(j.hooks.PreToolUse).includes('edit_guard') && Boolean(j.hooks.PostToolUseFailure));
t('keeps your CLAUDE.md, spec and skills', read(s, 'CLAUDE.md') === '# mine\n' && read(s, 'docs/SPEC.md') === 'my spec\n' && read(s, '.claude/skills/own/SKILL.md') === 'own');
const before = read(s, '.claude/settings.json') + read(s, '.gitignore'); run([s]);
t('running it again changes nothing', before === read(s, '.claude/settings.json') + read(s, '.gitignore'));
const x = mk('x', { '.claude/settings.json': '{ nope' }); o = run([x, '--stack', 'node']);
t('broken settings.json: refuses and leaves it alone', o.status === 1 && read(x, '.claude/settings.json') === '{ nope' && !fs.existsSync(path.join(x, '.claude/hooks')));
t('the source-repo marker is not copied', !fs.existsSync(path.join(a, '.harness-source')));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`installer: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);

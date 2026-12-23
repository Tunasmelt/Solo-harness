#!/usr/bin/env node
// node install.mjs <project-dir> [--stack python|node]
// Adds the harness to a project. Your own CLAUDE.md, docs, config and settings are kept. Safe to run again to upgrade.
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const src = path.dirname(url.fileURLToPath(import.meta.url));
const die = m => { console.error(m); process.exit(1); };
if (Number(process.versions.node.split('.')[0]) < 20) die(`Node 20 or newer is needed (this is ${process.version})`);

let stack = null; const pos = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--stack') stack = args[++i];
  else if (args[i].startsWith('--stack=')) stack = args[i].slice(8);
  else if (args[i].startsWith('-')) die(`unknown option ${args[i]}\nusage: node install.mjs <project-dir> [--stack python|node]`);
  else pos.push(args[i]);
}
if (pos.length !== 1) die('usage: node install.mjs <project-dir> [--stack python|node]');
const dst = path.resolve(pos[0]);
if (dst === src) die("that's the harness's own folder; give your project's folder");
const has = f => fs.existsSync(path.join(dst, f));

// Check everything first, so a refusal leaves the project untouched.
const cfg = path.join(dst, '.claude', 'harness.config.json');
if (!fs.existsSync(cfg)) {
  if (!stack) {
    const node = has('package.json'), py = ['pyproject.toml', 'requirements.txt', 'setup.py', 'pytest.ini'].some(has);
    if (node === py) die(`can't tell the stack${node ? ' (found both Node and Python files)' : ''}. Add --stack python or --stack node`);
    stack = node ? 'node' : 'python';
    console.log(`stack: ${stack} (detected)`);
  }
  if (!fs.existsSync(path.join(src, 'templates', `harness.config.${stack}.json`))) die(`no preset for stack "${stack}" (have: python, node)`);
}
const settingsFile = path.join(dst, '.claude', 'settings.json');
let mine = {};
if (fs.existsSync(settingsFile)) { try { mine = JSON.parse(fs.readFileSync(settingsFile, 'utf8')); } catch (e) { die(`${settingsFile} is not valid JSON (${e.message}). Fix it first; nothing was changed`); } }

// Hooks, CLI, skills. Other files in .claude/ are left alone.
const report = [];
for (const d of ['harness', 'hooks', 'skills']) fs.cpSync(path.join(src, '.claude', d), path.join(dst, '.claude', d), { recursive: true, force: true });

// settings.json: drop our old entries, keep yours, add ours.
const ours = JSON.parse(fs.readFileSync(path.join(src, '.claude', 'settings.json'), 'utf8')).hooks;
const names = fs.readdirSync(path.join(src, '.claude', 'hooks'));
const isOurs = h => names.some(n => String(h.command || '').replaceAll('\\', '/').includes(`.claude/hooks/${n}`));
const hooks = {};
for (const [ev, groups] of Object.entries(mine.hooks || {})) {
  const kept = groups.map(g => ({ ...g, hooks: (g.hooks || []).filter(h => !isOurs(h)) })).filter(g => g.hooks.length);
  if (kept.length) hooks[ev] = kept;
}
if (Object.keys(hooks).length || Object.keys(mine).some(k => k !== 'hooks')) report.push('merged into your existing .claude/settings.json');
for (const [ev, groups] of Object.entries(ours)) hooks[ev] = [...(hooks[ev] || []), ...groups];
fs.writeFileSync(settingsFile, JSON.stringify({ ...mine, hooks }, null, 2) + '\n');

if (!fs.existsSync(cfg)) fs.copyFileSync(path.join(src, 'templates', `harness.config.${stack}.json`), cfg);
else report.push('kept your .claude/harness.config.json');

const copyIfAbsent = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { if (e.name !== 'features' || !fs.existsSync(b)) copyIfAbsent(a, b); }
    else if (!fs.existsSync(b)) fs.copyFileSync(a, b);
  }
};
copyIfAbsent(path.join(src, 'templates', 'docs'), path.join(dst, 'docs'));
if (!has('CLAUDE.md')) fs.copyFileSync(path.join(src, 'templates', 'CLAUDE.md'), path.join(dst, 'CLAUDE.md'));
else if (!fs.readFileSync(path.join(dst, 'CLAUDE.md'), 'utf8').includes('harness.mjs')) report.push('kept your CLAUDE.md, which doesn\'t mention the harness: copy the Rules, Commands and Skills tables from templates/CLAUDE.md');

const gi = path.join(dst, '.gitignore');
const lines = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
const known = lines.split(/\r?\n/).map(l => l.trim().replace(/^\/|\/$/g, ''));
const add = ['.harness/', '.env', '.env.*', '!.env.example', ...(stack === 'node' || has('package.json') ? ['node_modules/', 'coverage/'] : []), ...(stack === 'python' || has('pytest.ini') ? ['__pycache__/', '.pytest_cache/', '.venv/'] : [])].filter(l => !known.includes(l.replace(/^\/|\/$/g, '')));
if (add.length) fs.appendFileSync(gi, (lines && !lines.endsWith('\n') ? '\n' : '') + add.join('\n') + '\n');

console.log(`installed into ${dst}`);
for (const l of report) console.log(`- ${l}`);
if (!has('.git')) console.log('- this folder is not a git repo yet: run git init, the harness needs it');
console.log('NEXT: fill docs/SPEC.md (Terminology is required), docs/ARCHITECTURE.md and docs/features/FEAT-001.md, then: node .claude/harness/harness.mjs analyze');

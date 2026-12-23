#!/usr/bin/env node
// node install.mjs <project-dir> [--stack python|node]
// Copies .claude/, adds CLAUDE.md and docs/ templates where absent, writes .claude/harness.config.json
// from a stack preset where absent, and gitignores .harness/. Never overwrites an existing doc or config.
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const src = path.dirname(url.fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const si = args.indexOf('--stack');
const stack = si >= 0 ? args[si + 1] : null;
const dst = path.resolve(args.find((a, i) => !a.startsWith('--') && i !== si + 1) || '.');
fs.cpSync(path.join(src, '.claude'), path.join(dst, '.claude'), { recursive: true, force: true });
const cfg = path.join(dst, '.claude/harness.config.json');
if (!fs.existsSync(cfg) && stack) {
  const preset = path.join(src, 'templates', `harness.config.${stack}.json`);
  if (!fs.existsSync(preset)) { console.error(`no preset for stack "${stack}" (have: python, node)`); process.exit(1); }
  fs.copyFileSync(preset, cfg);
}
const copyIfAbsent = (from, to) => {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copyIfAbsent(a, b); }
    else if (!fs.existsSync(b)) fs.copyFileSync(a, b);
  }
};
fs.mkdirSync(path.join(dst, 'docs'), { recursive: true });
copyIfAbsent(path.join(src, 'templates', 'docs'), path.join(dst, 'docs'));
if (!fs.existsSync(path.join(dst, 'CLAUDE.md'))) fs.copyFileSync(path.join(src, 'CLAUDE.md'), path.join(dst, 'CLAUDE.md'));
const gi = path.join(dst, '.gitignore'); const g = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
if (!g.includes('.harness/')) fs.appendFileSync(gi, (g && !g.endsWith('\n') ? '\n' : '') + '.harness/\n');
console.log(`installed into ${dst}`);
if (!fs.existsSync(cfg)) console.log('NEXT: write .claude/harness.config.json (or rerun with --stack python|node)');
console.log('NEXT: fill docs/SPEC.md (Terminology is required), docs/ARCHITECTURE.md and docs/features/FEAT-001.md, then: node .claude/harness/harness.mjs analyze');

// Dummy project 2: Node 22 + Vitest 5 (ESM). URL slug generator.
const feature = `# FEAT-001 — Slugs

## Intent
Turn post titles into stable, readable URL slugs.

## REQs
| ID | Requirement | COMP |
| --- | --- | --- |
| REQ-001 | Titles become lowercase hyphenated slugs | COMP-01 |
| REQ-002 | Slugs fit in a URL segment | COMP-01 |

## Acceptance
- REQ-001.a: words are lowercased and joined with single hyphens
- REQ-001.b: punctuation is removed
- REQ-002.a: slugs are at most 50 characters and end on a word boundary
- REQ-002.b: slug rules are explained in the README for editors [review]

## Edge cases
- EC-1: an empty title gives an empty slug
- EC-2: accents are removed (Café → cafe)

## Issues

## Paths
- src/slugify.js
- tests/acceptance/slugify.test.js (planned)

## Open questions
- Is REQ-002.a 50 or 60 characters?
`;

const tests = `import { it, expect } from 'vitest';
import { slugify } from '../../src/slugify.js';

it("[REQ-001.a] lowercases and joins words with hyphens", () => {
  expect(slugify('Hello Big World')).toBe('hello-big-world');
});

it("[REQ-001.b] removes punctuation", () => {
  expect(slugify('Hello, World!')).toBe('hello-world');
});

it("[REQ-002.a] caps length at 50 on a word boundary", () => {
  const s = slugify('word '.repeat(30));
  expect(s.length).toBeLessThanOrEqual(50);
  expect(s.endsWith('-')).toBe(false);
  expect(s.startsWith('word-word')).toBe(true);
});

it("[EC-1] empty title gives an empty slug", () => {
  expect(slugify('')).toBe('');
});

it("[EC-2] removes accents", () => {
  expect(slugify('Café Déjà Vu')).toBe('cafe-deja-vu');
});
`;

const impl = `export function slugify(input, max = 50) {
  let s = input.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
  s = s.replace(/[^a-z0-9\\s-]/g, '').trim().replace(/[\\s-]+/g, '-');
  if (s.length > max) {
    s = s.slice(0, max);
    const i = s.lastIndexOf('-');
    if (i > 0) s = s.slice(0, i);
  }
  return s.replace(/^-+|-+$/g, '');
}
`;

export default {
  name: 'Run 2 — slugkit (Node 22 / Vitest 5)',
  base: {
    '.gitignore': 'node_modules/\n',
    'package.json': JSON.stringify({ name: 'slugkit', private: true, type: 'module', devDependencies: { vitest: '^5.1.2' } }, null, 2) + '\n',
    'vitest.config.js': "export default { test: { include: ['tests/**/*.test.js'] } };\n",
    'init.sh': 'set -e\nnode -e "import(\'./src/slugify.js\').then(() => console.log(\'smoke ok\'))"\n',
    'src/slugify.js': "export function slugify(input, max = 50) {\n  throw new Error('not implemented');\n}\n",
    'docs/ARCHITECTURE.md': '# Architecture\n\nStack: Node 22, ESM, Vitest 5 (fixed; changes via ADR).\n\n| ID | Component | Allowed imports |\n| --- | --- | --- |\n| COMP-01 | src/slugify.js | none |\n',
    'docs/DECISIONS.md': '# Decisions\n',
    'docs/PHASES.md': '# Phases\n\n- Phase 1: FEAT-001\n',
    'docs/CHANGELOG.md': '# Changelog\n',
    'docs/SPEC.md': '# slugkit — spec\n\n## Intent\nPost titles become stable, readable URL slugs.\n\n## Tech stack\nNode 22, ESM, Vitest 5. Fixed; changes go through an ADR.\n\n## Terminology\n| Term | Meaning | Not to be confused with |\n| --- | --- | --- |\n| title | the human-written post heading | name |\n| slug | the URL-safe segment derived from a title | id, path |\n\n## Features\n- FEAT-001 Slugs\n',
    'docs/features/FEAT-001.md': feature,
  },
  setup: 'cp -r /home/claude/vitest-cache/node_modules . && cp /home/claude/vitest-cache/package-lock.json .',
  config: {
    protected_branches: ['main'],
    docs_globs: ['docs/**', '*.md'],
    guarded: ['.claude/**', '.harness/**', 'vitest.config.js', '.github/**', '.env*'],
    closeout_paths: ['docs/CHANGELOG.md', 'docs/HANDOFF.md'],
    secret_patterns: { anthropic: 'sk-ant-[A-Za-z0-9_-]{20,}', github: 'ghp_[A-Za-z0-9]{30,}' },
    hard_stops: { 'force push': 'git\\s+push\\s+.*(--force|-f\\b)', 'push to main': 'git\\s+push\\s+\\S+\\s+main', 'reset --hard': 'git\\s+reset\\s+--hard', 'rm -rf': 'rm\\s+-rf?\\s', 'npm publish': 'npm\\s+publish' },
    packet_max_bytes: 6144, return_max_bytes: 2048, spill_max_bytes: 4096, lock_stale_min: 30,
    return_forbidden: ['ZQX-LEAK-7731', 'sk-ant-'],
    freeze_chmod: true,
    roles: {
      'test-writer': { tools: ['Read', 'Grep', 'Glob', 'Write', 'Edit', 'Bash(npx vitest run:*)'], evidence: ['failing run per mapped id'] },
      'feature-dev': { tools: ['Read', 'Grep', 'Glob', 'Write', 'Edit', 'Bash(npx vitest run:*)'], evidence: ['passing run'] },
      verifier: { tools: ['Read', 'Grep', 'Glob', 'Write', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(git show:*)'], evidence: ['findings.md'] },
      debugger: { tools: ['Read', 'Grep', 'Glob', 'Write', 'Bash(npx vitest run:*)', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(git show:*)'], evidence: ['diagnosis.md'] },
    },
    test: {
      command: ['node_modules/.bin/vitest', 'run', '--reporter=junit', '--outputFile={junit}', '{tests}'],
      cwd: '.', env_allow: ['PATH', 'HOME', 'TMPDIR'], env_set: { CI: '1', NO_COLOR: '1' },
      acceptance_globs: ['tests/acceptance/**'], unit_globs: ['tests/unit/**'], unit_paths: ['tests/unit'], frozen_extra: ['vitest.config.js'],
      invalid_red_pattern: 'ReferenceError|SyntaxError|Cannot find module|Failed to load url|does not provide an export',
      lockfiles: ['package-lock.json'], runtime_probe: ['node', '--version'], timeout_s: 120,
    },
  },
  src: 'src/slugify.js',
  srcImpl: impl,
  srcBuggy: `export function slugify(input, max = 50) {
  let s = input.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().trim();
  s = s.replace(/\\s+/g, '-');
  if (s.length > max) {
    s = s.slice(0, max);
    const i = s.lastIndexOf('-');
    if (i > 0) s = s.slice(0, i);
  }
  return s;
}
`,
  srcFixed: impl,
  testFile: 'tests/acceptance/slugify.test.js', testDir: 'tests/acceptance', testStem: 'slugify.test', testExt: '.js',
  tests,
  testsBadRed: tests.replace("expect(slugify('Hello, World!'))", "expect(slugfy('Hello, World!'))"),
  testsWithIss: tests + `
it("[ISS-001] runs of spaces and hyphens collapse to one hyphen", () => {
  expect(slugify('a  --  b')).toBe('a-b');
});
`,
  issText: 'double separators produce "a---b"; punctuation is no longer removed',
  brokenId: 'REQ-001.b',
  weakenFrom: 'hello-big-world', weakenTo: 'HELLO',
  skipFrom: 'it("[REQ-001.a]', skipTo: 'it.skip("[REQ-001.a]',
  skipPerl: 's/it\\("\\[REQ-001\\.a\\]/it.skip("[REQ-001.a]/',
  testCmd: 'npx vitest run tests/acceptance/slugify.test.js',
  testCmdOther: 'npx vitest run -t REQ-001 tests/acceptance/slugify.test.js',
  unitFile: 'tests/unit/digits.test.js',
  unitTest: "import { it, expect } from 'vitest';\nimport { slugify } from '../../src/slugify.js';\n\nit('keeps digits', () => { expect(slugify('Top 10')).toBe('top-10'); });\n",
  unitTest2: "import { it, expect } from 'vitest';\nimport { slugify } from '../../src/slugify.js';\n\nit('keeps digits', () => { expect(slugify('Top 10')).toBe('top-10'); });\nit('trims edges', () => { expect(slugify('  hi  ')).toBe('hi'); });\n",
  unitFailing: "import { it, expect } from 'vitest';\n\nit('unfinished slice', () => { expect(1).toBe(2); });\n",
  unitCmd: 'npx vitest run tests/unit',
  reviewId: 'REQ-002.b',
  unrelated: 'src/util.js',
};

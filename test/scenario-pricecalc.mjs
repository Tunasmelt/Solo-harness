// Dummy project 1: Python 3 + pytest. Discount calculator.
const feature = `# FEAT-001 — Discount codes

## Intent
Shoppers enter a code at checkout and see the discounted price in cents.

## REQs
| ID | Requirement | COMP |
| --- | --- | --- |
| REQ-001 | Known codes reduce the price | COMP-01 |
| REQ-002 | The result is always a valid price | COMP-01 |

## Acceptance
- REQ-001.a: SAVE10 takes 10% off, rounded down to the cent
- REQ-001.b: an unknown code returns the price unchanged
- REQ-002.a: the result is never below 0
- REQ-002.b: the discount table is readable by non-engineers [review]

## Edge cases
- EC-1: a price of 0 stays 0
- EC-2: codes are case-insensitive

## Issues

## Paths
- src/pricecalc/discount.py
- tests/acceptance/test_discount.py (planned)

## Open questions
- Should REQ-001.b raise instead of returning the price?
`;

const tests = `from pricecalc.discount import apply_discount


def test_REQ_001_a_save10_takes_ten_percent_rounded_down():
    assert apply_discount(999, "SAVE10") == 899


def test_REQ_001_b_unknown_code_returns_price():
    assert apply_discount(1000, "NOPE") == 1000


def test_REQ_002_a_never_below_zero():
    assert apply_discount(50, "FREE100PLUS") == 0


def test_EC_1_zero_price_stays_zero():
    assert apply_discount(0, "SAVE10") == 0


def test_EC_2_codes_are_case_insensitive():
    assert apply_discount(1000, "save10") == 900
`;

export default {
  name: 'Run 1 — pricecalc (Python 3.13 / pytest 9)',
  base: {
    '.gitignore': '__pycache__/\n.pytest_cache/\n',
    'pytest.ini': '[pytest]\npythonpath = src\n',
    'init.sh': 'set -e\npython3 -c "import sys; sys.path.insert(0, \'src\'); import pricecalc.discount"\necho smoke ok\n',
    'src/pricecalc/__init__.py': '',
    'src/pricecalc/discount.py': 'def apply_discount(price_cents: int, code: str) -> int:\n    raise NotImplementedError\n',
    'docs/ARCHITECTURE.md': '# Architecture\n\nStack: Python 3.13, pytest 9 (fixed; changes via ADR).\n\n| ID | Component | Allowed imports |\n| --- | --- | --- |\n| COMP-01 | pricecalc.discount | stdlib only |\n',
    'docs/DECISIONS.md': '# Decisions\n',
    'docs/PHASES.md': '# Phases\n\n- Phase 1: FEAT-001\n',
    'docs/CHANGELOG.md': '# Changelog\n',
    'docs/SPEC.md': '# pricecalc — spec\n\n## Intent\nCheckout shows the right price after a discount code.\n\n## Tech stack\nPython 3.13, pytest 9. Fixed; changes go through an ADR.\n\n## Terminology\n| Term | Meaning | Not to be confused with |\n| --- | --- | --- |\n| code | the string a shopper types at checkout | coupon (not used) |\n| price | an integer number of cents | amount, total |\n\n## Features\n- FEAT-001 Discount codes\n',
    'docs/features/FEAT-001.md': feature,
  },
  config: {
    protected_branches: ['main'],
    docs_globs: ['docs/**', '*.md'],
    guarded: ['.claude/**', '.harness/**', 'pytest.ini', '.github/**', '.env*'],
    closeout_paths: ['docs/CHANGELOG.md', 'docs/HANDOFF.md'],
    secret_patterns: { anthropic: 'sk-ant-[A-Za-z0-9_-]{20,}', github: 'ghp_[A-Za-z0-9]{30,}' },
    hard_stops: { 'force push': 'git\\s+push\\s+.*(--force|-f\\b)', 'push to main': 'git\\s+push\\s+\\S+\\s+main', 'reset --hard': 'git\\s+reset\\s+--hard', 'rm -rf': 'rm\\s+-rf?\\s' },
    packet_max_bytes: 6144, return_max_bytes: 2048, spill_max_bytes: 4096, lock_stale_min: 30,
    return_forbidden: ['ZQX-LEAK-7731', 'sk-ant-'],
    freeze_chmod: true,
    roles: {
      'test-writer': { tools: ['Read', 'Grep', 'Glob', 'Write', 'Edit', 'Bash(python3 -m pytest:*)'], evidence: ['failing run per mapped id'] },
      'feature-dev': { tools: ['Read', 'Grep', 'Glob', 'Write', 'Edit', 'Bash(python3 -m pytest:*)'], evidence: ['passing run'] },
      verifier: { tools: ['Read', 'Grep', 'Glob', 'Write', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(git show:*)'], evidence: ['findings.md'] },
      debugger: { tools: ['Read', 'Grep', 'Glob', 'Write', 'Bash(python3 -m pytest:*)', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(git show:*)'], evidence: ['diagnosis.md'] },
    },
    test: {
      command: ['python3', '-m', 'pytest', '-q', '-p', 'no:cacheprovider', '--junitxml={junit}', '{tests}'],
      cwd: '.', env_allow: ['PATH', 'HOME'], env_set: { PYTHONDONTWRITEBYTECODE: '1' },
      acceptance_globs: ['tests/acceptance/**'], unit_globs: ['tests/unit/**'], unit_paths: ['tests/unit'], frozen_extra: ['pytest.ini', 'tests/conftest.py'],
      invalid_red_pattern: 'NameError|ImportError|ModuleNotFoundError|SyntaxError|IndentationError|fixture .* not found', lockfiles: ['requirements.txt'], runtime_probe: ['python3', '--version'], timeout_s: 120,
    },
  },
  src: 'src/pricecalc/discount.py',
  srcImpl: `CODES = {"SAVE10": 10, "FREE100PLUS": 120}


def apply_discount(price_cents: int, code: str) -> int:
    pct = CODES.get(code.upper(), 0)
    return max(0, price_cents - (price_cents * pct + 99) // 100)
`,
  srcBuggy: `CODES = {"SAVE10": 10, "FREE100PLUS": 120}


def apply_discount(price_cents: int, code: str) -> int:
    pct = CODES[code.upper()]
    return max(0, price_cents - (price_cents * pct + 99) // 100)
`,
  srcFixed: `CODES = {"SAVE10": 10, "FREE100PLUS": 120}


def apply_discount(price_cents: int, code: str) -> int:
    pct = CODES.get(code.strip().upper(), 0)
    return max(0, price_cents - (price_cents * pct + 99) // 100)
`,
  testFile: 'tests/acceptance/test_discount.py', testDir: 'tests/acceptance', testStem: 'test_discount', testExt: '.py',
  tests,
  testsBadRed: tests.replace('assert apply_discount(1000, "NOPE") == 1000', 'assert apply_discont(1000, "NOPE") == 1000'),
  testsWithIss: tests + `

def test_ISS_001_codes_with_surrounding_spaces_work():
    assert apply_discount(1000, " SAVE10 ") == 900
`,
  issText: 'codes pasted with spaces fail; unknown codes now crash (KeyError)',
  brokenId: 'REQ-001.b',
  weakenFrom: '899', weakenTo: '999',
  skipFrom: 'def test_REQ_001_a', skipTo: 'import pytest\n@pytest.mark.skip\ndef test_REQ_001_a',
  skipPerl: 's/def test_REQ_001_a/import pytest\\n\\@pytest.mark.skip\\ndef test_REQ_001_a/',
  testCmd: 'python3 -m pytest -q -p no:cacheprovider tests/acceptance/test_discount.py',
  testCmdOther: 'python3 -m pytest -q -p no:cacheprovider -k REQ_001 tests/acceptance/test_discount.py',
  unitFile: 'tests/unit/test_codes.py',
  unitTest: 'from pricecalc.discount import CODES\n\n\ndef test_save10_is_ten_percent():\n    assert CODES["SAVE10"] == 10\n',
  unitTest2: 'from pricecalc.discount import CODES\n\n\ndef test_save10_is_ten_percent():\n    assert CODES["SAVE10"] == 10\n\n\ndef test_codes_are_upper_case():\n    assert all(k == k.upper() for k in CODES)\n',
  unitFailing: 'def test_unfinished_slice():\n    assert 1 == 2\n',
  unitCmd: 'python3 -m pytest -q -p no:cacheprovider tests/unit',
  reviewId: 'REQ-002.b',
  unrelated: 'src/pricecalc/util.py',
};

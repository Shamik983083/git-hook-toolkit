# git-hook-toolkit

A portable, zero-dependency git pre-commit hook system for web engineers. Catches common mistakes before they enter git history — no costly rollbacks, no accidentally committed secrets.

Built with **bash + Node.js ≥ 18**. No npm install required. Works on any project.

---

## What it catches

### Blocking (commit aborted)

| Check | What it prevents |
|---|---|
| **Conflict markers** | `<<<<<<<`, `=======`, `>>>>>>>` left in files after a merge |
| **Forbidden files** | `.env`, `*.pem`, `*.key`, `id_rsa`, `credentials.json` being staged |
| **Secret detection** | AWS keys, GitHub tokens, Stripe keys, private key headers, DB URLs with credentials, API key assignments |
| **Debug statements** | `console.log`, `debugger`, `print()`, `pdb.set_trace()`, `die()`, `var_dump()`, `binding.pry` |
| **Large files** | Files over 500 KB (configurable) accidentally staged |
| **Branch protection** | Direct commits to `main`, `master`, `production`, `release/*` |
| **Lint gate** | ESLint / Biome / Oxlint failures on staged JS/TS files (auto-detected) |
| **TypeScript** | `tsc --noEmit` type errors (auto-detected if `tsconfig.json` exists) |
| **Commit message** | Enforces [Conventional Commits](https://www.conventionalcommits.org/) format |

### Warning only (commit proceeds, yellow output)

| Check | What it flags |
|---|---|
| **Whitespace** | Trailing whitespace, CRLF line endings in Unix repos |
| **Formatting** | Prettier / Biome formatting drift on staged files (auto-detected) |
| **TODO guard** | New `TODO`, `FIXME`, `HACK`, `XXX` lines added in this commit |

All severities are configurable — any check can be promoted to `"block"` or demoted to `"warn"`.

---

## Requirements

- **Git** ≥ 2.x
- **Node.js** ≥ 18 (no npm install needed — uses only built-in modules)
- **Bash** (Git Bash on Windows, native on macOS/Linux)

---

## Installation

### 1. Clone the toolkit

```bash
git clone https://github.com/Shamik983083/git-hook-toolkit.git ~/git-hook-toolkit
```

### 2. Install into your project

```bash
# Install into current directory
bash ~/git-hook-toolkit/install.sh

# Or install into a specific project
bash ~/git-hook-toolkit/install.sh /path/to/your/project
```

The install script:
- Symlinks (or copies) `hooks/pre-commit` into your project's `.git/hooks/`
- Backs up any existing `pre-commit` hook automatically
- Scaffolds a `.hookrc.json` config file in your project root

### 3. Done

The hook is now active. Every `git commit` in that project will run the checks.

---

## Uninstalling

```bash
# Remove from current project
bash ~/git-hook-toolkit/uninstall.sh

# Remove from specific project
bash ~/git-hook-toolkit/uninstall.sh /path/to/your/project
```

The uninstall script removes the hook and restores any previous backup.

---

## Configuration

Copy `.hookrc.json` into your project root (the install script does this automatically) and customize:

```json
{
  "checks": {
    "branchProtection": {
      "enabled": true,
      "severity": "block",
      "protectedBranches": ["^main$", "^master$", "^production$"]
    },
    "secrets": {
      "enabled": true,
      "severity": "block",
      "customPatterns": ["MY_CUSTOM_SECRET_PATTERN"],
      "excludeFiles": ["**/*.test.*", "**/__fixtures__/**"]
    },
    "debugStatements": {
      "enabled": true,
      "severity": "block",
      "excludeFiles": ["**/*.test.*", "**/*.spec.*"]
    },
    "largeFiles": {
      "enabled": true,
      "severity": "block",
      "maxSizeKB": 500
    },
    "commitMessage": {
      "enabled": true,
      "severity": "block",
      "pattern": "^(feat|fix|chore|docs|style|refactor|perf|test|build|ci|revert)(\\(.+\\))?(!)?: .{1,72}",
      "exampleMessage": "feat(auth): add OAuth2 login flow"
    },
    "lint": {
      "enabled": true,
      "severity": "block",
      "tool": "auto"
    },
    "format": {
      "enabled": true,
      "severity": "warn",
      "tool": "auto"
    },
    "typecheck": {
      "enabled": true,
      "severity": "block"
    },
    "todoGuard": {
      "enabled": true,
      "severity": "warn"
    }
  }
}
```

### Config rules

| Setting | Values | Description |
|---|---|---|
| `enabled` | `true` / `false` | Toggle a check on or off |
| `severity` | `"block"` / `"warn"` | Block aborts the commit; warn prints but allows it |
| `tool` | `"auto"` / `"eslint"` / `"prettier"` / `"biomejs"` / `"oxlint"` | Force a specific tool instead of auto-detecting |
| `customPatterns` | `string[]` | Extra regex patterns for the secrets check |
| `excludeFiles` | `string[]` | Glob patterns for files to skip in a check |
| `protectedBranches` | `string[]` | Regex patterns matched against the current branch name |
| `maxSizeKB` | `number` | File size limit in kilobytes for the large-files check |

**Arrays in `.hookrc.json` replace the defaults entirely** (they are not merged/appended). This gives you full control.

---

## Commit message format

The `commitMessage` check enforces [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>
```

**Valid types:** `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`

```bash
# Valid
git commit -m "feat(auth): add OAuth2 login"
git commit -m "fix: handle null user in profile page"
git commit -m "chore!: drop Node 16 support"

# Invalid (will be blocked)
git commit -m "updated stuff"
git commit -m "WIP"
git commit -m "fixed bug"
```

---

## Linter / formatter auto-detection

The `lint` and `format` checks detect your tooling automatically by looking for config files:

| Tool | Detected by |
|---|---|
| **Biome** | `biome.json` or `biome.jsonc` |
| **Oxlint** | `oxlint.json` or `.oxlintrc` |
| **ESLint** | `eslint.config.js`, `.eslintrc.*`, `.eslintrc` |
| **Prettier** | `.prettierrc`, `.prettierrc.*`, `prettier.config.*` |

Detection order for lint: **Biome → Oxlint → ESLint**

If no config is found, the check is automatically skipped (not a failure).

---

## Escape hatches

```bash
# Skip all hooks for one commit (emergency use only)
SKIP_HOOKS=1 git commit -m "fix: hotfix"

# Git's built-in bypass (also skips this hook)
git commit --no-verify -m "fix: hotfix"

# Disable color output (e.g. in CI)
NO_COLOR=1 git commit -m "feat: something"
```

---

## Terminal output

```
──────────────────────────────────────────────────
  git-hook-toolkit
──────────────────────────────────────────────────

  ▸ Conflict Markers             ✓ (1ms)
  ▸ Forbidden Files              ✓ (1ms)
  ▸ Branch Protection            ✓ (0ms)
  ▸ Large Files                  ✓ (0ms)
  ▸ Secret Detection             ✗ (2ms)
  Potential secrets detected:
  src/api/client.js:14 — AWS Access Key ID

  ▸ Debug Statements             ✓ (1ms)
  ▸ Whitespace                   ✓ (1ms)
  ▸ Commit Message               ✓ (1ms)
  ▸ TODO Guard                   ⚠ (0ms)
  New TODO/FIXME/HACK/XXX comments added (consider resolving before merging):
  src/utils/parser.js — new TODO: // TODO: handle edge case

──────────────────────────────────────────────────
  8 passed  1 failed  1 warned  3 skipped

 BLOCKED  Commit blocked. Fix the issues above or use SKIP_HOOKS=1 to bypass.
```

---

## How it works

```
git commit
  └─ .git/hooks/pre-commit  (bash)
       ├── check SKIP_HOOKS=1 → exit early if set
       ├── verify Node.js ≥ 18 is available
       ├── resolve project root (walks up to find .git/)
       └─ exec node runner/index.js
            ├── load .hookrc.json (project overrides toolkit defaults)
            ├── fetch staged files via git show :path  ← staged content, not working tree
            ├── FAST TIER: cheap checks (conflict markers → secrets → branch protection → ...)
            │    └── exit immediately if any fail (skips slow lint/typecheck)
            ├── SLOW TIER: subprocess checks (lint → format → typecheck)
            └── exit 1 if blocked, exit 0 if clean
```

**Key design decisions:**

- `git show :path` (with colon) reads the **staged version** of each file — what actually goes into the commit, not what's on disk
- Checks run **sequentially** — linters already saturate CPU; running concurrently causes contention and garbled output
- The **fast tier exits early** — if a conflict marker or secret is found, the 20-second TypeScript check is skipped
- **Zero npm dependencies** — uses only Node.js built-in modules (`node:fs`, `node:child_process`, `node:util`)
- ANSI color output respects the `NO_COLOR` environment variable and non-TTY environments

---

## Project structure

```
git-hook-toolkit/
├── hooks/
│   └── pre-commit              # Bash entry point (symlinked into .git/hooks/)
├── runner/
│   ├── index.js                # Orchestrator: config → git context → checks → exit
│   ├── config.js               # Loads and deep-merges .hookrc.json
│   ├── reporter.js             # ANSI terminal output engine
│   ├── git.js                  # getStagedFiles(), getCurrentBranch(), getStagedDiff()
│   ├── glob-match.js           # Dependency-free glob matching for excludeFiles
│   └── checks/
│       ├── index.js            # Registry with fast/slow tier separation
│       ├── conflict-markers.js
│       ├── forbidden-files.js
│       ├── branch-protection.js
│       ├── large-files.js
│       ├── secrets.js
│       ├── debug-statements.js
│       ├── whitespace.js
│       ├── commit-message.js
│       ├── todo-guard.js
│       ├── lint.js
│       ├── format.js
│       └── typecheck.js
├── install.sh                  # Installs hook + scaffolds .hookrc.json
├── uninstall.sh                # Removes hook, restores backup
├── .hookrc.json                # Default config (copied to project on install)
└── package.json
```

---

## Secrets detected

The `secrets` check looks for:

- AWS Access Key IDs (`AKIA...`)
- GitHub tokens (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`)
- Stripe live/test keys (`sk_live_*`, `sk_test_*`)
- Slack bot tokens (`xox*`)
- Private key headers (`-----BEGIN RSA PRIVATE KEY-----` etc.)
- Database URLs with embedded credentials (`postgres://user:pass@host`)
- Hardcoded bearer tokens
- Generic `api_key = "..."` / `password = "..."` / `secret = "..."` assignments

Add custom patterns via `.hookrc.json`:

```json
{
  "checks": {
    "secrets": {
      "customPatterns": ["MY_INTERNAL_TOKEN_[A-Z0-9]{32}"]
    }
  }
}
```

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Add your check in `runner/checks/your-check.js` following the [check contract](#how-it-works)
4. Register it in `runner/checks/index.js` in the appropriate tier
5. Submit a PR with a test case in the PR description

### Check module contract

```js
// runner/checks/your-check.js
export const id = 'yourCheck';       // key in config.checks
export const name = 'Your Check';    // shown in terminal output

export async function run(context) {
  const { stagedFiles, branch, stagedDiff, projectRoot, config } = context;
  // ...
  return {
    status: 'pass' | 'fail' | 'warn' | 'skip' | 'error',
    messages: ['  file.js:10 — description of the issue'],
    files: ['file.js'],
  };
}
```

---

## License

MIT

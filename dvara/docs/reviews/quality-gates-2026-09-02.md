# Quality Gates Review — Dvara · 2026-09-02

**Skill:** `.agents/skills/quality-gates/SKILL.md` (4-layer architecture)
**Scope:** `package.json` scripts, `eslint.config.mjs`, `tsconfig.json`, `.git/hooks/`, `.pre-commit-config.yaml`, `.husky/`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, branch protection
**Mode:** Project-local static audit — no remote GitHub API (gh not installed, no git remote), no live DB
**Repo:** `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara` — single commit `b79171af` on `main`, no remote configured

## Summary

| Layer | Area | Verdict | Severity |
|-------|------|---------|----------|
| 1 | Pre-commit hooks | **FAIL — not installed** | **High** |
| 2 | Pre-push coverage | **FAIL — defined but unenforceable** | **High** |
| 3 | CI (`ci.yml`) | **PASS with gaps** | **Medium** |
| 3b | Release (`release.yml`) | **PASS** | Low |
| 4 | Branch protection | **UNVERIFIED — no remote / no evidence** | **High** |
| — | Coverage thresholds | **FAIL — `c8` not installed** | **High** |
| — | Lint / Typecheck / Build gates | **PASS** | Low |

**Overall:** **RED — quality gates do not block defects locally.** CI is the only effective remote gate. Layers 1, 2, and 4 provide zero enforcement today. Coverage threshold is declared but not runnable.

---

## Layer 1: Pre-commit Hooks — FAIL

**Skill contract:** `.pre-commit-config.yaml` runs on every `git commit` — 10 hooks:

| Hook | Purpose |
|------|---------|
| `ruff-format` | formatting (auto-fix) |
| `ruff` | linting |
| `badge-validation` | README badge accuracy |
| `adr-lint` | ADR numbering/status |
| `validate-agent-yaml` | Agent YAML schema |
| `arch-review` | architectural anti-patterns |
| `check-yaml` | YAML validity |
| `check-json` | JSON validity |
| `check-added-large-files` | >1 MB guard |
| `check-merge-conflict` | conflict markers |

Installation: `pre-commit install --install-hooks` + `pre-commit install --hook-type pre-push`.

**Evidence (Dvara):**

- `.pre-commit-config.yaml` — **absent** (`ls .pre-commit*` → No such file)
- `.husky/` — **absent** (no husky, no lint-staged)
- `.git/hooks/pre-commit` — **absent** (only `*.sample` files present, `ls -la .git/hooks/` 2026-08-31)
- `.git/hooks/pre-push` — **absent**
- `package.json` has `lint` (`eslint`) and `typecheck` (`tsc --noEmit`) but no `prepare` / `husky` / `lint-staged` wiring
- `eslint.config.mjs:1-35` — valid flat config (nextVitals + nextTs, connector guard at `:12-18`, globalIgnores `.next/**`, `out/**`, `build/**`)
- `package.json` scripts `quality:check` (`lint && typecheck && test:unit && test:contract && openapi:check && ingest:check`) and `quality:gate` (+ `build` + `security:scan`) exist but are **manual only** — never invoked by a git hook

**Fail — why:**

- Zero local commit blocking. A malformed YAML/JSON, a >1 MB asset, a merge-conflict marker, or a lint failure can be committed and pushed — CI catches it ~5 min later (skill red flag: "Pre-commit hooks not installed").
- The skill's Python-centric hooks (`ruff`, `ruff-format`) are not applicable to this Next.js/TS repo as-is, but the TS equivalents (`eslint --fix`, `prettier`/`eslint format`, `check-yaml`, `check-json`, `check-merge-conflict`, `check-added-large-files`) were not substituted — the layer was deleted, not adapted.

**Recommendations:**

1. Pick one local hook runner and commit it — either `husky + lint-staged` (idiomatic for pnpm/Next) or `pre-commit` framework. Do not add both.
2. Minimal `husky` replacement that satisfies the skill's intent:
   ```json
   // package.json
   "lint-staged": {
     "*.{ts,tsx,js}": ["eslint --fix", "tsc --noEmit --skipLibCheck false"],
     "*.{yaml,yml}": ["prettier --check"],
     "*.json": ["prettier --check"]
   }
   ```
   `.husky/pre-commit`: `npx lint-staged` + `check-merge-conflict` equivalent.
3. Add `prepare: "husky"` script so `pnpm install` installs hooks (skill verification: `.git/hooks/pre-commit` exists and runs).
4. If keeping `pre-commit` framework, add `.pre-commit-config.yaml` with `eslint`, `check-yaml`, `check-json`, `check-merge-conflict`, `check-added-large-files` (1 MB limit).

---

## Layer 2: Pre-push Coverage — FAIL (unenforceable)

**Skill contract:** `git push` runs `pytest` with coverage, `>80%` required. Currently in `[manual]` stage while coverage is built up (51% → 80% target).

**Evidence (Dvara):**

- `package.json:26` `test:coverage`: `c8 --check-coverage --lines 80 --functions 80 --branches 70 --statements 80 node --import tsx --test 'tests/unit/**/*.test.ts' 'tests/contract/**/*.test.ts'`
- `c8` — **not in `devDependencies`** (`python3 -c` check → `False`), `pnpm test:coverage` → `sh: c8: command not found` (verified 2026-09-02), `npx c8 --help` requires network fetch (no local binary)
- `.git/hooks/pre-push` — **absent** (no hook invokes `test:coverage`)
- `tests/unit/` — 4 files (`db.test.ts`, `db-adversarial.test.ts`, `spatial.test.ts`, `spatial-adversarial.test.ts`); `tests/contract/` — 1 file; `tests/visual/`, `tests/e2e/`, `tests/a11y/` exist but excluded from coverage glob
- `tsconfig.json:27-34` `exclude: ["playwright.config.ts", "tests/visual", "tests/e2e", "tests/a11y", "playwright-report", "test-results"]` — correctly excludes visual/e2e from typecheck, but coverage glob also omits them (intentional — unit+contract only)
- No coverage badge, no `coverage/` artifact, no `c8` config file

**Fail — why:**

- Threshold is declared (80/80/70/80) but the tool that enforces it is not installed, so `test:coverage` is a dead script. Any `git push` succeeds regardless of coverage (skill red flag: "Coverage threshold lowered" / "We can skip coverage for now" — here it's not lowered, it's not runnable, which is worse — decay is silent).
- Even if `c8` were installed, no pre-push hook calls it, so the "blocks push" contract is not met. `quality:check` and `quality:gate` invoke `test:unit`/`test:contract` **without** coverage, so a local `pnpm quality:gate` can pass at 0% coverage.

**Recommendations:**

1. Add `c8` to `devDependencies` (e.g. `pnpm add -D c8@10`) and pin it — `pnpm-lock.yaml` must contain it so CI can run it reproducibly.
2. Wire pre-push: `.husky/pre-push` → `pnpm test:coverage` (or `pre-commit` `pre-push` stage with `manual` → `always` once coverage is stable).
3. Decide on coverage scope: current thresholds (lines 80, functions 80, branches 70, statements 80) apply only to `tests/unit` + `tests/contract`. Document that `visual/e2e/a11y` are excluded and why. Skill target is 80% lines — Dvara's 80/80/70/80 is stricter on branches (70 vs implied 80) — either align to 80 or document the 70% branches exception.
4. CI should also enforce coverage (see Layer 3) — do not rely on local pre-push alone (skill: pre-push is `[manual]` while building up, but CI must still gate).

---

## Layer 3: GitHub Actions CI (`ci.yml`) — PASS with gaps

**Skill contract:** `.github/workflows/quality-tests.yml` on PRs to `main` — ruff format, ruff check, pytest matrix (Python 3.11, 3.12), bandit scan.

**Dvara adaptation:** `.github/workflows/ci.yml` (Node/Next, not Python — skill template language is expected to diverge).

**Evidence — `.github/workflows/ci.yml`:**

- Trigger: `on: push branches [main]`, `pull_request branches [main]`, `workflow_dispatch` — correct (skill says PRs to main; Dvara also runs on push to main, which is stricter — good)
- `concurrency: group: ci-${{ github.ref }}, cancel-in-progress: true` — present (good)
- `permissions: contents: read` — minimal (good)
- `runs-on: ubuntu-latest`, `timeout-minutes: 20` — present
- `services.postgres: postgis/postgis:17-3.5` with `POSTGRES_USER/DATABASE` + healthcheck `pg_isready` (10s/5s/5) — correct
- Steps (single `ci` job, all blocking):
  - `pnpm/action-setup@v4` 9.15.3 + `actions/setup-node@v4` node 22 + `pnpm install --frozen-lockfile` — pinned (good)
  - **Lint:** `pnpm lint` (`eslint` via `eslint.config.mjs`) — PASS
  - **Typecheck:** `pnpm typecheck` (`tsc --noEmit`) — PASS, `tsconfig.json:7-15` `strict: true`, `noEmit: true`, `moduleResolution: bundler`, `jsx: react-jsx`, paths `@/* → ./src/*`
  - **Build:** `pnpm build` (`next build`) with `DATABASE_URL`, `NEXTAUTH_SECRET`, `ALLOW_DEV_BYPASS=false` — PASS (build is a merge-blocking gate, skill says "Quality checks + tests" — Dvara adds build, which is correct for Next)
  - **DB:** `pnpm db:migrate` + `pnpm db:seed` against service Postgres — present
  - **Tests:** `pnpm test:contract` + `pnpm test:unit` — present
  - **Contract checks:** `pnpm openapi:check` (`src/lib/contracts/check-openapi.ts`) + `pnpm ingest:check` (`src/lib/ingest/registry.ts`) — present, domain-specific gates (good)
  - **Security & infra:** `pnpm security:scan` (`pnpm audit`) + `gitleaks/gitleaks-action@v2` + `pnpm terraform:validate` — present

**Gaps:**

| Gap | Impact | Fix |
|-----|--------|-----|
| **No coverage enforcement in CI** — `test:coverage` never runs; `test:unit`/`test:contract` run without `--check-coverage` | Coverage can be 0% and CI still passes — Layer 2 failure is not caught remotely | Add step `pnpm test:coverage` (after `c8` is installed) or `pnpm exec c8 --check-coverage ...` as a blocking step. Keep `test:unit`/`test:contract` for speed, but add one coverage-gated step. |
| **No test matrix** — single Node 22 job, no matrix | Skill mentions Python 3.11/3.12 matrix; for Node, a matrix is optional but useful if supporting multiple Node versions. Current single-version is acceptable for a Next 16 app — document as intentional. | Optional: add `strategy.matrix.node: [20, 22]` if Node 20 support is required. |
| **No format gate** — `ruff format` equivalent missing | `eslint` checks lint but not formatting; no `prettier --check` or `eslint --fix` dry-run in CI | Add `pnpm exec prettier --check .` or `eslint --max-warnings=0` already covers some format; ensure `eslint.config.mjs` is the single source of truth. |
| **Single `ci` job** — all steps in one job, no fan-out | Simpler but slower feedback; not a correctness issue. | Optional: split `lint/typecheck` and `tests` into parallel jobs with `needs:` if CI time grows. |
| `gitleaks` runs without `fetch-depth: 0` override | Default `actions/checkout@v4` is `fetch-depth: 1` — gitleaks history scan is shallow | Either set `fetch-depth: 0` on checkout or configure `gitleaks` to scan only the diff (current is likely diff-only by default — verify with a test secret in a PR). |

**Pass — why:** Lint, typecheck, build, DB migrate/seed, unit+contract tests, openapi+ingest checks, security audit + secret scan, terraform validate all run as blocking steps on PR/push to main with correct service, concurrency, and permissions. The only blocking gap is coverage.

### Layer 3b: Release (`release.yml`) — PASS

**Evidence — `.github/workflows/release.yml`:**

- Trigger: `workflow_run workflows: [CI] types: [completed] branches: [main]` + `push tags: v*.*.*` + `workflow_dispatch` — correct per `.agents/skills/github-actions-release-pipeline/references/release-pattern.md`
- Gate: `if: github.event_name == 'workflow_dispatch' || github.event_name == 'push' || (workflow_run.conclusion == 'success' && workflow_run.event == 'push')` — correctly blocks release when CI fails (good)
- `Resolve workflow_run context` → `Checkout release SHA` via `workflow_run.head_sha`/`head_branch` — correct (not `github.sha` for workflow_run)
- `Skip chore(release): commits` — feedback-loop guard present (good)
- `pnpm/action-setup` + `setup-node` + `pnpm install --frozen-lockfile` — pinned, gated on `skip == false`
- `Import GPG key` via `secrets.GPG_PRIVATE_KEY`/`GPG_PASSPHRASE`, `git config commit.gpgsign true` + `user.signingkey` — present
- `npx semantic-release` with `GITHUB_TOKEN` + `NPM_TOKEN` — runs only here, never in CI (good)
- `Create signed release PR` (`release/<version>`) with `[skip ci]`, `force-with-lease`, `gh pr create` → fallback `AUTO_APPROVE_TOKEN` → `gh pr review --approve` + `gh pr merge --auto --squash` — matches skill reference (GITHUB_TOKEN for approve/merge, PAT only for create fallback)
- `publish-tagged-assets` job separate, `if: startsWith(github.ref, 'refs/tags/v')`, `gh release create` — correctly separated from version bump

**No issues found.** Minor note: `CREATE_TOKEN` variable is set but unused (dead code) — harmless.

---

## Layer 4: Branch Protection — UNVERIFIED (no remote)

**Skill contract:** GitHub settings on `main` — Require PR with 1 approval, Require CI status checks to pass, Require branch up-to-date, Dismiss stale approvals on new commits.

**Evidence (Dvara):**

- `gh` CLI — **not installed** (`gh: command not found`)
- `git remote -v` — **empty** (no remote configured)
- `git branch -a` — only `* main`, no `origin/main`
- `git log --oneline` — single commit `b79171af Initial commit from Create Next App` — no history to audit for `--no-verify` bypasses
- No `.github/settings.yml` (probot/settings) or branch-protection-as-code file
- `ci.yml` header comment correctly notes: `# Branch protection on main should require this workflow's ci job` — intent documented, but not verifiable locally

**Verdict: UNVERIFIED — treat as FAIL until a remote exists.** With no remote, branch protection cannot be active. Once a GitHub remote is added, enable:

- Require pull request before merging (1 approval, dismiss stale approvals)
- Require status checks: `ci` (the single job in `ci.yml` — require the job name `ci`, not individual steps)
- Require branches to be up to date before merging
- Do not allow bypassing the above settings (no admin bypass)
- Optional: require conversation resolution, require linear history

**Verification once remote exists:**
```bash
gh api repos/{owner}/{repo}/branches/main/protection --jq .
# expect: required_status_checks.contexts contains "ci", required_pull_request_reviews.required_approving_review_count == 1
```

---

## Coverage Thresholds, Lint/Typecheck/Build Gates — Detail

**Coverage thresholds (declared):**

- `package.json:test:coverage` — `c8 --check-coverage --lines 80 --functions 80 --branches 70 --statements 80` — lines 80, functions 80, branches 70, statements 80
- Skill target: `>80%` (Python `pytest --cov`, ratchet 51% → 80%). Dvara's 80/80/70/80 is **equivalent except branches 70%** — document whether 70% is intentional (common for TS where branch coverage is noisy) or should be 80%.
- **Status: NOT ENFORCEABLE** — `c8` not installed, CI does not run coverage, no pre-push hook. Threshold is a string in `package.json`, not a gate.

**Lint gate:**

- `eslint.config.mjs` — uses `eslint-config-next/core-web-vitals` + `typescript`, `no-restricted-imports` guard for `src/lib/ingest/connectors/**` (kysely / @/lib/db banned), `no-unused-vars` warn, `no-explicit-any` warn. `pnpm lint` runs in CI — **PASS**.

**Typecheck gate:**

- `tsconfig.json` — `strict: true`, `noEmit: true`, `skipLibCheck: true`, `isolatedModules: true`, `moduleResolution: bundler`. `pnpm typecheck` (`tsc --noEmit`) runs in CI — **PASS**. Note: `playwright.config.ts`, `tests/visual`, `tests/e2e`, `tests/a11y` are excluded from typecheck (correct — they use separate `tsconfig.visual.check.tsbuildinfo`).

**Build gate:**

- `next.config.ts` + `pnpm build` runs in CI with `DATABASE_URL` + `NEXTAUTH_SECRET` + `ALLOW_DEV_BYPASS=false` — **PASS**. Build is correctly blocking in CI (prevents type/runtime errors from merging).

---

## Prioritized Fixes

| # | Priority | Fix | Effort |
|---|----------|-----|--------|
| 1 | **P0** | Add `c8` to `devDependencies` and run `pnpm test:coverage` in CI as blocking step | 15 min |
| 2 | **P0** | Install local git hooks — `husky + lint-staged` (or `pre-commit`) wiring `lint` + `typecheck` on pre-commit and `test:coverage` on pre-push | 30 min |
| 3 | **P0** | Enable branch protection on `main` once GitHub remote is added (require `ci` job, 1 approval, up-to-date, dismiss stale) | 5 min (settings UI) |
| 4 | P1 | Add format gate in CI (`prettier --check` or `eslint --fix` dry-run) | 10 min |
| 5 | P1 | Set `fetch-depth: 0` for `gitleaks` job or confirm diff-scan mode | 5 min |
| 6 | P2 | Align branches threshold to 80% or document 70% exception | 5 min |
| 7 | P2 | Remove dead `CREATE_TOKEN` var in `release.yml` | 2 min |

---

## Verification Checklist (skill)

- [ ] Pre-commit hooks installed — **FAIL**: `.git/hooks/pre-commit` absent — run `pnpm dlx husky init` + configure `lint-staged`
- [ ] All hooks pass on `pre-commit run --all-files` / `lint-staged` — **FAIL**: no runner installed
- [ ] CI workflow runs on PRs — **PASS**: `ci.yml` on `pull_request: [main]` with blocking `ci` job (verify with first PR after remote added)
- [ ] Branch protection active on main — **UNVERIFIED**: no remote — run `gh api repos/{owner}/{repo}/branches/main/protection` after adding remote
- [ ] No `--no-verify` commits without follow-up fix — **PASS** (single commit, no bypass; `git log --all --grep=no-verify` empty)
- [ ] Coverage at or above threshold — **FAIL**: `c8: command not found` — install `c8` and run `pnpm test:coverage`

---

## Files Audited

- `.agents/skills/quality-gates/SKILL.md`
- `package.json` (scripts: `lint`, `typecheck`, `build`, `test:unit`, `test:contract`, `test:coverage`, `quality:check`, `quality:gate`, `security:scan`, `terraform:validate`)
- `eslint.config.mjs`, `tsconfig.json`, `.git/hooks/` (sample-only), `.pre-commit-config.yaml` (absent), `.husky/` (absent)
- `.github/workflows/ci.yml`, `.github/workflows/release.yml`
- `tests/unit/`, `tests/contract/`, `src/lib/contracts/check-openapi.ts` (referenced)

## References

- Quality gates skill: `.agents/skills/quality-gates/SKILL.md`
- Release pipeline reference: `.agents/skills/github-actions-release-pipeline/references/release-pattern.md` (cited in `release.yml` header)
- CI workflow: `.github/workflows/ci.yml:1-68`
- Release workflow: `.github/workflows/release.yml:1-180`
- Coverage script: `package.json:26` `test:coverage`

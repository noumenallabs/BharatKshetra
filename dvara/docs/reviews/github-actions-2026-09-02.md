# GitHub Actions Release Pipeline Review — Dvara

**Date:** 2026-09-02
**Scope:** `.github/workflows/ci.yml`, `.github/workflows/release.yml`
**Skill:** `.agents/skills/github-actions-release-pipeline/SKILL.md` + `references/release-pattern.md`
**Reviewer:** workflow child `parallel-7` (project-local, no network)
**Verdict:** PASS with 2 high, 2 medium findings — workflow_run split, permissions, secrets handling and GPG/PR flow conform to skill; semver gating and PostGIS/build parity need fixes before release will succeed.

---

## 1. Workflow-run split

| Check | Expected (skill) | Actual | Result |
|---|---|---|---|
| **CI triggers** | `pull_request` + `push` to `main` (+ optional `workflow_dispatch`) | `push: [main]`, `pull_request: [main]`, `workflow_dispatch` — `ci.yml:7-12` | ✅ PASS |
| **Release trigger** | `workflow_run` on `CI` completed | `workflow_run: workflows: ["CI"] types: [completed] branches: [main]` — `release.yml:13-17` | ✅ PASS |
| **Workflow name stability** | `workflow_run.workflows` must match CI `name:` exactly (case-sensitive) | CI `name: CI` (`ci.yml:1`), Release `workflows: ["CI"]` (`release.yml:15`) | ✅ PASS |
| **CI does not run semantic-release** | Never in CI | No `semantic-release` in `ci.yml`; steps are lint/typecheck/build/migrate/seed/tests/security/gitleaks/terraform | ✅ PASS |
| **Release runs semantic-release only after CI** | Gated on `conclusion == 'success' && event == 'push'` | `if: github.event_name == 'workflow_dispatch' \|\| github.event_name == 'push' \|\| (workflow_run.conclusion == 'success' && workflow_run.event == 'push')` — `release.yml:29-34` | ✅ PASS with note |
| **Checkout head SHA/branch** | `workflow_run.head_sha` / `head_branch` | `Resolve workflow_run context` step writes `sha`/`branch` to `$GITHUB_OUTPUT` and `actions/checkout@v4` uses `ref: steps.ctx.outputs.sha` with `fetch-depth: 0` — `release.yml:38-54` | ✅ PASS |
| **Feedback-loop guard** | Skip when head commit subject starts with `chore(release): ` | `git log -1 --pretty=%s` + `grep -q "^chore(release): "` → `skip=true` and subsequent steps `if: steps.skip.outputs.skip == 'false'` — `release.yml:56-73` | ✅ PASS |
| **Tag-seeded assets separate** | Keep `v*.*.*` publish path separate from semantic-release bump | Second trigger `push: tags: ["v*.*.*"]` (`release.yml:19-20`) + dedicated job `publish-tagged-assets: if: startsWith(github.ref, 'refs/tags/v')` (`release.yml:182`) does not run `semantic-release` | ✅ PASS |

**Note on gate breadth:** The `if` allows any `push` event. The `on.push.tags` filter restricts it to `v*.*.*` in practice, so `push` to `main` cannot enter via this path (only via `workflow_run`). If `on.push.branches` is ever added, the gate should be tightened to `startsWith(github.ref, 'refs/tags/v')` like the publish job does.

**Missing:** `release.yml` has no `concurrency` group. CI uses `concurrency: group: ci-${{ github.ref }}` `cancel-in-progress: true` (`ci.yml:14-16`). A concurrent `concurrency: group: release-${{ github.ref }}` / `release-main` with `cancel-in-progress: false` should be added to serialize semantic-release + `release/<version>` branch pushes.

**Reference adaptation:** Skill reference uses `dotnet restore` / `dotnet build`. This repo is Node/pnpm (`packageManager: pnpm@9.15.3`, `pnpm/action-setup@v4` 9.15.3, `setup-node@v4` 22) — `pnpm install --frozen-lockfile` + `pnpm build` is the correct adaptation and is consistently applied.

---

## 2. Semver gating

| Check | Expected | Actual | Result |
|---|---|---|---|
| **semantic-release only in release** | Yes | `Run semantic-release: npx semantic-release` only in `release` job, after skip guard, never in CI — `release.yml:106-111` | ✅ PASS |
| **Version source** | `.next-release-version` when present, fallback to `package.json` | Implemented: `VERSION` from `.next-release-version` or `node -p "require('./package.json').version"` — `release.yml:123-128` | ✅ PASS |
| **Config exists** | `semantic-release` configured ( `.releaserc*`, `release.config.*`, or `package.json:release`) | **None found:** `package.json` has no `release` key, no `semantic-release` in `dependencies`/`devDependencies`, only `prepare:release: semantic-release --dry-run`; no `.releaserc.json/.js`, no `release.config.*` on disk | 🔴 **HIGH — release will fail or no-op** |
| **Install before run** | `pnpm install` before `npx semantic-release` | `pnpm/action-setup` + `setup-node` + `pnpm install --frozen-lockfile` precede the step — `release.yml:72-82` | ✅ PASS |
| **Branch push format** | `release/<version>` PR against base branch (`head_branch`) | `BRANCH="release/$VERSION"` + `git checkout -b "$BRANCH"` + `git push --force-with-lease` + `gh pr create --base "$BASE_BRANCH" --head "$BRANCH"` where `BASE_BRANCH` is `steps.ctx.outputs.branch` (`workflow_run.head_branch`) — `release.yml:135-173` | ✅ PASS |
| **Placeholder guard** | Do not create branch from `0.0.0` | `if [ -z "$VERSION" ] \|\| [ "$VERSION" = "0.0.0" ]` skip — `release.yml:131-134` | ✅ PASS |

**Fix required (HIGH):** Add `semantic-release` config and dependency. This repo currently has no `.releaserc.json` / `release.config.js` and no `semantic-release` devDependency. `npx semantic-release` will either error (package not installed until `pnpm install` but not in lockfile) or run with defaults and produce no release notes/changelog bump. Minimal fix:

```json
// package.json devDependencies
"semantic-release": "^24.0.0",
"@semantic-release/changelog": "^6.0.0",
"@semantic-release/git": "^10.0.0",
"@semantic-release/npm": "^12.0.0"
```

```json
// .releaserc.json (adapt branches/plugins to Dvara)
{
  "branches": ["main"],
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    ["@semantic-release/changelog", {"changelogFile": "CHANGELOG.md"}],
    ["@semantic-release/npm", {"npmPublish": false}],
    ["@semantic-release/git", {"assets": ["CHANGELOG.md", "package.json"], "message": "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"}],
    "@semantic-release/github"
  ]
}
```

Also add a pre-step to write `.next-release-version` from `semantic-release` (e.g., via `exec` plugin) or keep the existing fallback. Verify `pnpm install` pulls `semantic-release`.

---

## 3. Permissions

| Workflow / Job | Declared | Expected | Result |
|---|---|---|---|
| `ci.yml` top-level | `contents: read` (`ci.yml:18`) | Least privilege for lint/build/test | ✅ PASS — minimal, correct |
| `release.yml` top-level | `contents: write` + `pull-requests: write` (`release.yml:23-25`) | Needed for `release/<version>` push, PR create, approve, auto-merge, `gh release create` | ✅ PASS |
| `publish-tagged-assets` job | `contents: write` (`release.yml:185-186`) overrides top-level | Needed for `gh release create` on tag | ✅ PASS — explicit per-job |
| Gitleaks | Inherits `contents: read` from CI top-level | `gitleaks/gitleaks-action@v2` needs `contents: read` (and optionally `pull-requests: read` for PR comments) — satisfied | ✅ PASS |

No `actions: write`, `checks: write`, or `id-token: write` granted — correct. Branch protection requiring `ci` (see `ci.yml:3-5` comment) should be verified in repo settings: **Require status checks** `ci` + **Require PR before merging** while allowing `GITHUB_TOKEN` auto-merge (GitHub setting: *Allow auto-merge*).

---

## 4. PostGIS service

**CI (`ci.yml:27-38`):** ✅ **PASS — correctly configured**

```yaml
services:
  postgres:
    image: postgis/postgis:17-3.5
    env:
      POSTGRES_USER: dvara_user
      POSTGRES_PASSWORD: dvara_password
      POSTGRES_DB: dvara_db
    ports: ["5432:5432"]
    options: >-
      --health-cmd "pg_isready -U dvara_user"
      --health-interval 10s
      --health-timeout 5s
      --health-retries 5
```

All DB steps receive `DATABASE_URL: postgresql://dvara_user:dvara_password@localhost:5432/dvara_db` (`ci.yml:63,69,73`), including `Build` (`ci.yml:60-65`), `DB migrate`, `DB seed`. This satisfies the skill's image requirement and provides health checks.

**Release `publish-tagged-assets` (`release.yml:181-207`):** ⚠️ **MEDIUM — build parity gap**

- Runs `pnpm build` with the same `DATABASE_URL`/`NEXTAUTH_SECRET`/`ALLOW_DEV_BYPASS` env but **declares no `services: postgres`** block.
- If `next build` touches Kysely/PostGIS (which CI's `DB migrate`/`DB seed` suggest it does), the tag publish will fail with connection refused. Two options:
  1. **Add the same `services.postgres` block to `publish-tagged-assets`** (preferred if build needs DB).
  2. **Remove `DATABASE_URL` from `publish-tagged-assets` build env** if the build is proven DB-free (and assert this in `pnpm build`).

Also note: `release` job itself does not declare `services.postgres` — correct, it does not run build/tests (only `semantic-release` + git). No change needed there.

---

## 5. Secrets handling

| Secret | Usage | Separation | Result |
|---|---|---|---|
| `GPG_PRIVATE_KEY` / `GPG_PASSPHRASE` | Imported via `gpg --batch --import` (`release.yml:89-90`), gated on `env.GPG_PRIVATE_KEY != ''` (`release.yml:85`) | Secrets never echoed; private key piped via stdin | ✅ PASS |
| `GPG_GIT_USER_NAME` / `GPG_GIT_USER_EMAIL` | `git config user.name/email` only if non-empty (`release.yml:92-97`) | Correct conditional | ✅ PASS |
| `GITHUB_TOKEN` | `semantic-release` (`release.yml:109`), PR approve/auto-merge (`release.yml:116,176-178`), `gh release` (`release.yml:202`) | Used for privileged GitHub API actions | ✅ PASS |
| `AUTO_APPROVE_TOKEN` (PAT) | **Only** `gh pr create` fallback (`release.yml:118,152-172`) | Token choice: tries `GITHUB_TOKEN` first, retries with `AUTO_APPROVE_TOKEN` only on failure — preserves **separate identities for create vs. approve** per skill's self-approval avoidance | ✅ PASS |
| `NPM_TOKEN` | `semantic-release` env (`release.yml:110`) | Correctly scoped to release step only | ✅ PASS |
| Hardcoded `DATABASE_URL` | `postgresql://dvara_user:dvara_password@localhost:5432/dvara_db` in both workflows | Intentionally local-only test DB (matches `services.postgres` creds); not a production secret | ✅ PASS with note — ensure production `DATABASE_URL` is never hardcoded; use `${{ secrets.DATABASE_URL }}` if build ever targets prod |

**Additional secrets hygiene observed:**
- GPG key ID extraction uses `gpg --list-secret-keys --keyid-format LONG | grep -oP ... | head -n1` and sets `commit.gpgsign true` / `user.signingkey` (`release.yml:99-103`) — correct per skill's "sign release commits via GPG".
- `gh auth login --with-token` pipes tokens via stdin, not via CLI args (avoids process-list leakage).
- No secrets in `ci.yml` — correct, CI needs only `contents: read`.

---

## 6. Other guardrails (skill “What To Check”)

- **Branch protection:** `ci.yml:3-5` documents that `main` should require the `ci` job. Verify in GitHub settings: *Branch protection rule* for `main` → *Require status checks* → `ci` (case-sensitive job name `ci` at `ci.yml:22`).
- **Release-commit loop:** Guarded (`release.yml:56-71`). The fallback `git commit -m "chore(release): $VERSION [skip ci]"` includes `[skip ci]` — harmless for this CI (no `if: contains(..., '[skip ci]')`) but useful if CI ever adds a skip filter.
- **Release branch push:** Uses `--force-with-lease` with plain `push` fallback (`release.yml:150`) — correct for reruns without clobbering concurrent updates.
- **Approve identity:** `echo "$GITHUB_TOKEN" | gh auth login` before `gh pr review --approve` (`release.yml:176-177`) ensures approver is `github-actions[bot]` / `GITHUB_TOKEN` identity, never the PAT — satisfies “do not allow the same PAT identity to create and approve”.
- **Tag publish isolation:** `publish-tagged-assets` job is `if: startsWith(github.ref, 'refs/tags/v')` only and runs `gh release create` without `semantic-release` — satisfies “Keep seeded tag releases separate … without producing an extra version bump”.

---

## 7. Findings summary

| # | Severity | Area | Finding | Fix |
|---|---|---|---|---|
| 1 | 🔴 HIGH | Semver gating | No `semantic-release` config or dependency — `npx semantic-release` will fail/no-op; `prepare:release` dry-run also lacks config | Add `semantic-release` + plugins to `devDependencies` + `.releaserc.json` (see §2) + verify `pnpm build` + `npx semantic-release --dry-run` in CI locally |
| 2 | 🔴 HIGH | PostGIS parity | `publish-tagged-assets` runs `pnpm build` with `DATABASE_URL` but no `services.postgres` | Add `services.postgres: postgis/postgis:17-3.5` to `publish-tagged-assets` (same block as CI) OR prove build is DB-free and drop `DATABASE_URL` |
| 3 | 🟡 MEDIUM | Concurrency | `release.yml` has no `concurrency` — concurrent `workflow_run` events could race on `release/<version>` branch and `semantic-release` | Add `concurrency: group: release-main` `cancel-in-progress: false` at workflow top |
| 4 | 🟡 MEDIUM | Release gate tightness | Top-level gate allows any `push` event; currently safe because `on.push` is tags-only, but future `branches: [main]` addition would bypass `workflow_run` gating | Tighten `release` job `if` for push path to `startsWith(github.ref, 'refs/tags/v')` or `github.ref_type == 'tag'` |
| 5 | 🟢 LOW | pnpm version pin | Both workflows pin `pnpm/action-setup@v4` `9.15.3` matching `packageManager` — good; `setup-node` cache `pnpm` is correct | No fix |
| 6 | 🟢 LOW | Permissions | All jobs use least privilege; `gitleaks-action@v2` may need `pull-requests: read` for PR comments but not required for scan | Optional: add `pull-requests: read` to CI if PR comments desired |

---

## 8. Verification performed (project-local only)

- Read `SKILL.md` and `references/release-pattern.md` (skill contract).
- Read `.github/workflows/ci.yml` (96 lines) and `.github/workflows/release.yml` (207 lines) in full.
- Checked `permissions`, `secrets.*`, `postgis/postgis`, `DATABASE_URL`, `semantic-release` across both workflows.
- Checked `package.json` (`semantic-release` absent, `release` key absent), absence of `.releaserc*` / `release.config.*`.
- Listed `.github/workflows/` and `docs/reviews/` to confirm project-local scope.
- No network, no `gh` API calls, no workflow dispatches — static audit only.

---

## 9. Recommended next steps (in order)

1. Add `.releaserc.json` + `semantic-release` devDeps and run `pnpm install --frozen-lockfile && npx semantic-release --dry-run` locally to validate.
2. Add `services.postgres` to `publish-tagged-assets` or remove its `DATABASE_URL` if build is DB-free.
3. Add `concurrency` to `release.yml`.
4. Verify branch protection: `main` → Require `ci` + Allow auto-merge + Require PR (blocks direct push, allows release PR flow).
5. Rotate/verify `AUTO_APPROVE_TOKEN` (classic or fine-grained PAT with `repo` + `workflow`) and `GPG_PRIVATE_KEY` are set in repo secrets; test a `workflow_dispatch` run on `release.yml`.

*This review is static and does not execute workflows, installs, builds, or secret validation.*

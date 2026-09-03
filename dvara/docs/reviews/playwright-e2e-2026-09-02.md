# Playwright E2E Review — Dvara — 2026-09-02

> Skill: `.agents/skills/playwright-e2e-testing/SKILL.md` (v1.0.0)
> Scope: `playwright.config.ts` · `tests/smoke.spec.ts` · `src/components/atlas/*` · locator hierarchy (§2) · isolation (§1) · sharding/parallel (§8) · trace-on-retry (§7)
> Project-local only — no network probes.

## Verdict: PASS with Findings (3 must-fix, 4 should-fix)

The Dvara Playwright setup is **strong on locator hierarchy and trace-on-retry** and **adequate on isolation**. The two gaps that need fixing before CI is trustworthy are `waitForTimeout` hard waits in smoke and the absence of E2E sharding/CI execution. Atlas components are exemplary for `getByRole` testability — no component rework required.

| Dimension | Rating | Evidence |
|-----------|--------|----------|
| Locator hierarchy (§2) — smoke | ✅ Pass | 100% `getByRole` first; `getByText` only for non-interactive empty/loading states where §2 ranks it #4. No CSS/XPath locators. See `tests/smoke.spec.ts:14-22`. |
| Locator hierarchy (§2) — atlas | ✅ Pass | Every interactive element exposes a semantic role + `aria-label`. Rail `section[aria-label]`→`region`, tablist→`tab`, drawer→`dialog`, nav→`navigation`, header→`banner`, search→`searchbox` via `type=search` + label. See `temple-rail.tsx:140,219` `temple-drawer.tsx:290` `atlas-shell.tsx:232` `app-header.tsx:148` |
| Isolation (§1) | ✅ Pass | Three smoke tests are fully independent: each `page.goto` from base, no shared auth/storageState, no global mutable state, `test.skip` for data-dependent branch. `AtlasShell` syncs `?district=&temple=` via guarded `router.replace` — no cross-test bleed. |
| Sharding / parallel (§8) | ⚠️ Must-fix | `fullyParallel: false` + `workers:1/2` + 12 projects × 3 tests = 36 jobs serially. No `--shard` usage and no E2E job in `.github/workflows/ci.yml`. |
| Trace on retry (§7/§8) | ✅ Pass | `trace:'on-first-retry'`, `screenshot:'only-on-failure'`, `video:'retain-on-failure'`, `retries:1` on CI, `forbidOnly:true` on CI — exactly per skill §8. |

---

## 1) Locator Hierarchy Audit (§2)

### `tests/smoke.spec.ts` — Exemplary with two exceptions

**Strengths**

- All interactive assertions use `getByRole` first, mirroring the accessibility tree:
  ```ts
  page.getByRole('banner')                          // header — app-header.tsx:<header>
  page.getByRole('heading', {name:/Explore the living atlas/i})  // atlas-shell.tsx:315 <h1>
  page.getByRole('navigation', {name:/India states/i})           // atlas-shell.tsx:232
  page.getByRole('button', {name:/Select .*district/i})          // atlas-map.tsx DistrictList + map
  page.getByRole('region', {name:/District temple records/i})    // temple-rail.tsx:140
  page.getByRole('tab') / page.getByRole('dialog')               // temple-rail.tsx:219 / temple-drawer.tsx:290
  ```
- `getByText` is used only as ranked fallback for static empty states (`/Coverage not yet published/`, `/No published temple records/`, `/Loading temple records/`) — skill §2 rank #4, appropriate.
- `.or()` locator composition (`anyDistrict.or(emptyState)`, `rail.or(railFallback)`, `backButton.or(...)`) is the skill-recommended resilience pattern (see `SKILL.md §2 Filtering and chaining`).
- Uses `baseURL` + relative `page.goto('/', {waitUntil:'domcontentloaded'})` consistently — avoids hardcoded `localhost` per comment contract.

**Must-fix — hard waits (skill §7 anti-pattern)**

| Line | Code | Risk | Fix |
|------|------|------|-----|
| `smoke.spec.ts:51` + `:61` | `await page.waitForTimeout(1500)` | 1.5 s is arbitrary; under CI load the fetch may still be pending ⇒ flake. Skill §7 table: “No auto-wait → Replace `waitForTimeout` with `waitForResponse`”. | Replace with network idle / response wait: `await page.waitForResponse(r => r.url().includes('/api/v1/temples') && r.ok())` or `await expect(page.getByRole('tab').first().or(noTemples)).toBeVisible()` without the preceding sleep. |
| `smoke.spec.ts:85` | `await page.waitForTimeout(2000)` | Same; before `tabCount` read the drawer test can race the fetch. | Use `page.waitForLoadState('networkidle')` guard or `waitForResponse` + `expect(poll)`. |

> Visual `captures.spec.ts` also uses `waitForTimeout(800)` — acceptable there as screenshot settle, but smoke flows should be deterministic.

**Should-fix — minor**

- `nandyalButton.first().isVisible().catch(()=>false)` before click bypasses Playwright auto-waiting. Prefer `await expect(nandyalButton.first().or(page.locator('...')))` or attempt click with `try/catch` and fallback to deep-link. Current fallback is honest (deep-link preserves `?district=nandyal` state) so not blocking.
- `app-header.tsx` search results render `<button class="result">` inside `role="listbox"` without `role="option"` — works for click, but `getByRole('option')` locators would fail. If search e2e is added later, add `role="option"` + `aria-selected`. Low priority until search is smoke-covered.

### `src/components/atlas/*` — Testability Score: 9/10

All files were grepped for `getByRole|getByLabel|getByTestId|locator(|querySelector` — **zero** test locators inside components (correct: components expose ARIA, tests consume `getByRole`). Accessibility mapping:

| Component | Locator exposed | Smoke usage | Notes |
|-----------|-----------------|-------------|-------|
| `app-header.tsx` | `<header>` → `banner`; `<input aria-label="Search…">` → searchbox; `nav[aria-label="Atlas actions"]` → `navigation` | `banner` ✓ | Header has no explicit `role=banner` but `<header>` maps correctly. |
| `atlas-shell.tsx` | `<h1>Explore the living atlas</h1>` → `heading`; `role=navigation[India states]` (231) | `heading`, `navigation` ✓ | `<h1>` is inside conditional `selectedDistrict` branch — still reachable on home. |
| `atlas-map.tsx` | `role=list` + `role=listitem` fallback; map controls `aria-label="Zoom in/out"` | `button` with `Select .*district` ✓ | `DistrictList` button has `role=listitem` + `tabIndex=0` + `aria-label="Select … district, N temples"` — fully role-addressable. |
| `temple-rail.tsx` | `section[aria-label="District temple records"]`→`region`; `role=tablist`→`tab` | `region`, `tab` ✓ | Rail title uses `aria-label` not heading; smoke's `region` locator is correct. |
| `temple-drawer.tsx` | `aside[role=dialog][aria-label]`; back button `aria-label="Back to district"`; tablist with `aria-controls`/`tabpanel` | `dialog`, `button[Back]` ✓ | Back button reachable via `getByRole('button',{name:/Back/})` OR `Back to district` — resilient. |
| `map-dock.tsx` / `route-band.tsx` / `filters-sheet.tsx` / `saved-sheet.tsx` | `aria-label` on sheets/route-band | Not in smoke | Already role-ready if coverage expands. |

No `data-testid` attributes were found — correctly relying on accessible names rather than test hooks (skill §2 rank `getByTestId` last resort). No CSS-class or XPath locators.

**Recommendation:** No atlas rework required. If visual assertions are added, prefer `getByRole('region')`/`getByRole('dialog')` screenshots over full-page for stability (skill §4 element-level snapshots).

---

## 2) Isolation Audit (§1)

- `tests/smoke.spec.ts` — each `test()` calls `page.goto` independently, uses a fresh `page` fixture, does not share `storageState`, does not write to `localStorage`/DB. The third test guards data-dependence with `test.skip(true, 'No published temples …')` — correct isolation pattern (avoids hard fail on empty pilot data).
- `playwright.config.ts` — `testDir:'tests'`, `testMatch:'**/*.spec.ts'`, `outputDir:'test-results'`, `snapshotPathTemplate:'tests/visual/__screenshots__/{arg}{ext}'` — no shared `globalSetup` with side effects (`webServer` reuses existing server locally, disabled on CI — correct).
- `AtlasShell` deep-link: `useEffect` syncs `searchParams` → `router.replace` only when `next !== current` (guard prevents 30 ms loop per comment) — no global singleton bleed between tests.

**Should-fix:** `fullyParallel:false` is conservative. Since tests are isolated, flipping to `fullyParallel:true` (skill §1: “prefer parallel by default”) is safe and improves sharding. Keep `test.describe` without `serial` — current file already follows that.

---

## 3) Sharding / CI Configuration Audit (§8)

**Current `playwright.config.ts` projects matrix (12 projects):**

- `B1-chromium` V1-V7 (7) + V1-200pct zoom (1) = 8 chromium viewports — full visual plan per `docs/qa/2026-09-01-dvara-manual-visual-test-plan.md §4`.
- `B2-firefox` V1 + V5 (2) — public journeys + admin + responsive + a11y.
- `B3-webkit` V1 + V5 (2).

Smoke (`3 tests × 12 projects = 36 executions`) is lightweight — tolerable serially. Visual `captures.spec.ts` (30+ cases × 2 viewports × 3 browsers = 90–180 executions) is not.

**Findings**

| Finding | Severity | Detail |
|---------|----------|--------|
| No E2E job in CI | Must-fix | `.github/workflows/ci.yml` runs `lint` + `typecheck` + `build` + `db:migrate/seed` + contract/unit — but no `pnpm test:visual` / `playwright test`. The playbook promises screenshot naming + browser matrix yet CI never validates it. |
| `fullyParallel:false`, `workers:1/2` | Should-fix | Serial workers serialize the 12-project matrix. Skill §8 parallelization: use `fullyParallel:true` + shard fan-out: `playwright test --shard=${shardIndex}/${shardTotal}` across 2–4 GH runners. 12 workers would need sharding; with `workers:2` a full visual run will exceed `timeout-minutes:20`. |
| Shard-ready? | Must-fix | No `--shard` handling. For matrix `n`, add to CI: `matrix: { shard: [1,2,3,4] }` → `playwright test --shard=${{matrix.shard}}/4`. `fullyParallel` must be true for shards to partition correctly. |
| `snapshotPathTemplate` | Pass | `tests/visual/__screenshots__/{arg}{ext}` matches plan §2, but `__screenshots__` is empty (no baselines committed) — expected before first `pnpm test:visual:update`. |
| `webServer.reuseExistingServer:!CI` | Pass | Correct per skill §8 — dev reuses, CI does not. |

**Recommended CI addition (reference: `SKILL.md §8` + `references/ci-cd-patterns.md`)**

```yaml
visual-e2e:
  needs: ci
  runs-on: ubuntu-latest
  strategy:
    fail-fast: false
    matrix:
      shard: [1, 2, 3, 4]
  steps:
    - uses: actions/checkout@v4
    - uses: pnpm/action-setup@v4
    - uses: actions/setup-node@v4
      with: { node-version: 22, cache: pnpm }
    - run: pnpm install --frozen-lockfile
    - run: npx playwright install --with-deps chromium firefox webkit
    - run: pnpm db:migrate && pnpm db:seed
      env: { DATABASE_URL: postgresql://… }
    - run: pnpm test:visual --shard=${{ matrix.shard }}/4
    - uses: actions/upload-artifact@v4
      if: always()
      with:
        name: playwright-report-${{ matrix.shard }}
        path: playwright-report/
```

And in `playwright.config.ts`: set `fullyParallel: true` (or `fullyParallel: !!process.env.CI`), keep `workers: process.env.CI ? 4 : 1` and `retries: process.env.CI ? 2 : 0` for visual shards.

---

## 4) Trace-on-Retry / Debuggability Audit (§7)

| Setting | Value | Skill expectation | Verdict |
|---------|-------|-------------------|---------|
| `retries` | `CI?1:0` | `retries:2` typical for CI (skill §8). `1` is minimal but acceptable for smoke. | Pass — consider `2` for visual shards. |
| `trace` | `on-first-retry` | Exactly skill §7/§8: `trace:on-first-retry` + `npx playwright show-trace` | ✅ Pass |
| `screenshot` | `only-on-failure` | Skill §7 #4 video/report guidance | ✅ Pass |
| `video` | `retain-on-failure` | Correct | ✅ Pass |
| `actionTimeout` | `10_000` | Reasonable; `expect.timeout:10_000` matches | ✅ Pass |
| `timeout` | `60_000` | Per-test 60 s accommodates fetch + map lazy load | ✅ Pass |
| `reporter` | `list` + `html(open:never)` + `json(results.json)` | `html` + `json` for CI artifacts — correct | ✅ Pass |
| `forbidOnly` | `!!CI` | Blocks `.only` on CI — correct | ✅ Pass |
| `expect.toHaveScreenshot` | `maxDiffPixelRatio:0.02, threshold:0.2, animations:disabled` | Per plan §2 | ✅ Pass |

**Should-fix:** Missing `trace` artifact upload in CI (see §3 job sketch). Add `actions/upload-artifact` for `playwright-report/` and `test-results/` on failure — without it `on-first-retry` traces are discarded.

---

## 5) Cross-Cutting Findings

### `tests/visual/*` — not in scope but adjacent evidence

- `captures.spec.ts` hardcodes `BASE_URL` and `RUN_ID`, creates `docs/qa/runs/<RUN_ID>/screenshots/{public,admin,…}` per plan — consistent with config baseURL fallback.
- `regression.spec.ts` checks hydration warnings and missing `V1+V5` coverage — aligns with skill §1/§7 observability.
- Helpers (`screenshot-naming.ts`, `viewports.ts`, `coverage-inventory.ts`) enforce `<case-id>__<browser>__<viewport>__<state>__<result>.png` naming — matches `playwright.config.ts` comment contract.

No additional locator violations found in visual specs (screenshot-first, minimal DOM interaction).

---

## 6) Action List

| # | Priority | File | Fix |
|---|----------|------|-----|
| 1 | Must | `tests/smoke.spec.ts:51,61,85` | Replace `waitForTimeout(1500/2000)` with `waitForResponse` or `expect(poll)` for `/api/v1/temples`. |
| 2 | Must | `.github/workflows/ci.yml` | Add `visual-e2e` job with `playwright install`, `pnpm test:visual --shard=…/4`, artifact upload for `playwright-report/` + `test-results/`. |
| 3 | Must | `playwright.config.ts` | Set `fullyParallel:true` (or at least `!!process.env.CI`), raise `workers` and `retries` for CI shards (`workers:4`, `retries:2`). |
| 4 | Should | `playwright.config.ts` | Upload `trace` artifacts on failure; verify `test-results/` not git-ignored from artifact path. |
| 5 | Should | `tests/smoke.spec.ts` | Replace `isVisible().catch` branch with explicit auto-waiting `expect(...).toBeVisible()` before fallback deep-link. |
| 6 | Should | `src/components/atlas/app-header.tsx` | If search E2E is added, give result items `role=option` inside `listbox`. |
| 7 | Nice | `playwright.config.ts` | Commit at least one baseline PNG and run `pnpm test:visual:update` to seed `tests/visual/__screenshots__/`. |

---

## 7) Testability Props — Atlas Components (for reference)

Verified ARIA that enables `getByRole` without `data-testid`:

```
app-header.tsx:       <header> → banner; input[aria-label] → searchbox; nav[Atlas actions]
atlas-shell.tsx:231   role=navigation [India states]; 315 <h1> → heading
atlas-map.tsx:58      role=list [Districts list fallback]; button[Select * district] → button
temple-rail.tsx:140   section[District temple records] → region; 209 tablist → tab
temple-drawer.tsx:290 aside[role=dialog]; 319 button[Back to district]; 424 tablist → tab/tabpanel
```

All atlas interactive surfaces are reachable via `getByRole` with accessible names — no `data-testid` needed. Retain this pattern; do not add `data-testid` unless a canvas-rendered map element proves un-queryable by role (map uses `maplibre-gl`, so `DistrictList` fallback already covers the non-canvas path).

---

*Review generated project-locally against `SKILL.md` §§1,2,7,8. No external fetches. Next review after fixes: re-run `npx playwright test --list` to confirm shard partition and `grep -r waitForTimeout tests/` to confirm zero remaining hard waits.*

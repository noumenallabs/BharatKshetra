# Dvara Visual Test Harness

**Plan:** `docs/qa/2026-09-01-dvara-manual-visual-test-plan.md`  
**Execution order:** Do not implement fixes during test run — record defects, preserve evidence, hand back for implementation pass.

## What this harness provides

Implements **Track: Visual Test Plan** — viewport captures, interaction checks, regression harness — for the 7 viewport / 3-browser matrix and Global Interaction Protocol §6.

| Plan requirement | Harness file |
|---|---|
| Viewports V1..V7 + 200% zoom (§4) | `playwright.config.ts` projects + `tests/visual/helpers/viewports.ts` |
| Screenshot naming `<case>__<browser>__<viewport>__<state>__<result>.png` (§2) | `tests/visual/helpers/screenshot-naming.ts` + `captures.spec.ts` |
| Required output folder `docs/qa/runs/YYYY-MM-DD-<sha>/` (§2) | `tests/visual/captures.spec.ts` + `scripts/visual-capture.ts` |
| Global Interaction Protocol — hover/focus/overlay/double-resize/reload/Back/Forward (§6) | `tests/visual/helpers/interaction-protocol.ts` + `interactions.spec.ts` |
| Coverage inventory (`coverage-inventory.csv` G0-011/012) | `tests/visual/helpers/coverage-inventory.ts` |
| Regression — baseline `tests/visual/__screenshots__/`, diff `failures/`, V1+V5 required gate | `tests/visual/helpers/regression.ts` + `regression.spec.ts` |
| Console / network failure evidence + exit criteria (§3) | `captures.spec.ts` + `regression.spec.ts` |

## Quick start

```bash
# 1. Ensure a production-like DB + correct env (ALLOW_DEV_BYPASS unset)
pnpm dev # or set PLAYWRIGHT_BASE_URL=http://localhost:3000

# 2. Full Playwright visual suite (B1 chromium V1+V5 + sampled V2-V7, B2/B3 spot checks)
pnpm test:visual
# Same but update baselines after intentional visual change:
pnpm test:visual:update

# 3. Or standalone capture for a single run folder
pnpm visual:capture --browser=chromium
pnpm visual:check   # gate: fails if V1+V5 missing

# 4. Interaction checks only
npx playwright test tests/visual/interactions.spec.ts --project=B1-chromium-V1-1440x900

# 5. Regression gate only
npx playwright test tests/visual/regression.spec.ts
```

### Environment

```
PLAYWRIGHT_BASE_URL=http://localhost:3000  # immutable build under test
VISUAL_RUN_ID=2026-09-01-abc123            # override run folder name
GIT_SHA=$(git rev-parse --short HEAD)      # embedded in manifest
UPDATE_SNAPSHOTS=1  # re-baseline
```

## Run folder per plan §2

```
docs/qa/runs/2026-09-01-<short-sha>/
  manual-visual-report.md
  environment.md
  coverage-inventory.csv
  interaction-ledger.csv
  screenshot-index.md
  regression-results.json
  console-errors.txt
  network-failures.txt
  screenshots/
    public/        # PUB-*
    admin/         # ADM-*
    accessibility/
    responsive/    # docking/layout at breakpoints
    failures/      # diff images
```

`interaction-ledger.csv` columns match §2 exactly: `case_id,requirement,route,viewport,browser,persona,precondition,action,expected,actual,status,evidence,defect_id,notes`

## Viewport & browser matrix (§4)

- **Viewports:** V1 1440x900 · V2 1280x800 · V3 1024x768 · V4 768x1024 · V5 390x844 · V6 360x800 · V7 320x568 · V1@200%
- **Browsers:** B1 chromium (full plan), B2 firefox (public+admin+responsive+a11y), B3 webkit (public journeys)
- Tablet/landscape 826x768 spot check is covered by V3; additional ad-hoc `page.setViewportSize` in captures.

## Interaction protocol coverage (§6)

`helpers/interaction-protocol.ts` exports:
- `checkVisualStates` — default/hover/focus-visible/pressed/disabled
- `checkKeyboardActivation` — Enter/Space per control type
- `checkFocusManagement` — order, traps, hidden focus
- `checkOverlayProtocol` — open/scroll-lock/initial focus/containment/Escape/backdrop/return
- `checkDoubleActivationNoDuplicate` — §6.5
- `checkResizeNoClipping` — V1→V7 resize while open
- `checkReloadPersistence` + cross-tab note
- `checkBackForward`
- `collectConsoleErrors` / `collectNetworkFailures`

`interactions.spec.ts` exercises these for §7 shell, §9 atlas, §10 search combobox, §11 temple tabs, §12 saved migration/cross-tab.

## Regression gate (§3 exit criteria)

`regression.spec.ts` enforces:
- Zero missing required V1+V5 screenshots for every distinct state
- No hydration warnings, no unexpected failed first-party requests, no mixed content
- Baseline hash identity (pixel diff via Playwright `expect.toHaveScreenshot` with `maxDiffPixelRatio: 0.02`, `threshold: 0.2`, `animations: disabled`)
- `screenshot-index.md` + `regression-results.json` emitted per run for `docs/release/public-beta-evidence.md` linkage
- `interaction-ledger.csv` and `coverage-inventory.csv` non-empty

Update baselines only after visual parity review per plan §13 (palette `#FBF3E5…#332820`, choropleth `#F8EDDA→#A97643`, radii 0–4px, Manrope/Tiro Telugu, Lucide stroke).

## Linking to release evidence

After a green run, append to `docs/release/public-beta-evidence.md`:

```md
- Visual QA 2026-09-01 (`<sha>`): `docs/qa/runs/2026-09-01-<sha>/screenshot-index.md` — PASS, 0 missing V1+V5, 0 hydration warnings
```

No unchecked boxes are checked until all cases are `PASS` and required screenshots + console/network evidence exist.

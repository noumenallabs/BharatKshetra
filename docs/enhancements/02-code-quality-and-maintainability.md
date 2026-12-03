# 02 — Code Quality, Testing & Maintainability Enhancements

## Structural Consolidation (P1)

### 2.1 Remove Dual Parallel Component & Context Trees
- **Where:** `src/components/`, `src/context/`
- **Current issue:** Two parallel frontend implementations coexist:
  - Legacy PascalCase v1: `AtlasMap.tsx`, `StoryDrawer.tsx`, `Navbar.tsx`, `FilterBar.tsx`, `SavedPlacesDrawer.tsx`, `TempleCard.tsx`, `DistrictGrid.tsx`, `HeroSection.tsx`, `SearchModal.tsx`, `CuratedCircuits.tsx`, `InteractiveMap.tsx`, and `src/context/SavedPlacesContext.tsx` (19 KB).
  - Active kebab-case v2: `src/components/atlas/*` (`atlas-map.tsx`, `atlas-shell.tsx`, `temple-drawer.tsx`, `app-header.tsx`, `saved-sheet.tsx`, `filters-sheet.tsx`, `temple-rail.tsx`, `map-dock.tsx`, `route-band.tsx`) and `src/context/saved-places.tsx` (8 KB).
- **Improvement:** Audit imports across `src/app/`, migrate any remaining pages off the v1 components, unify on a single `SavedPlaces` context, and delete the dead v1 files.

### 2.2 Eliminate Duplicate Static Temple Datasets
- **Where:** `src/data/temples.ts` (2,702 lines), `src/lib/data/mock-temples.ts` (2,053 lines), `src/lib/admin/admin-data.ts` (1,688 lines)
- **Current issue:** Three separate hardcoded temple datasets (~6,443 lines combined) diverge from each other and from PostgreSQL (e.g., different slugs, district mappings, and schemas).
- **Improvement:** Keep **one** canonical seed source used strictly by `src/lib/db/seed.ts` and test fixtures—never imported by runtime UI components or server catalog services.

### 2.3 Decompose God Files (>1,000 LOC)
- **Top offenders:**
  - `src/app/admin/temples/page.tsx` — 1,882 lines
  - `src/app/atlas.css` — 1,698 lines
  - `src/components/atlas/atlas-map.tsx` — 1,506 lines
  - `src/lib/services/admin_catalog_service.ts` — 1,425 lines
  - `src/lib/ingest/jobs/import-process.ts` — 1,148 lines
  - `src/app/admin/temples/[id]/page.tsx` — 1,132 lines
  - `src/app/admin/temples/new/page.tsx` — 1,020 lines
  - `src/lib/db/index.ts` — 973 lines
- **Improvement:**
  - Split `atlas-map.tsx` into `useMapLibreInstance`, `map-layers.ts`, `map-markers.ts`, `district-fallback-list.tsx`, and `map-controls.tsx`.
  - Split `src/app/admin/temples/page.tsx` into table columns, filter toolbar, batch-action drawer, and row review modal.
  - Extract `src/lib/db/schema.ts` and `src/lib/db/seed-ids.ts` out of `src/lib/db/index.ts`.
  - Split `import-process.ts` into stage modules (`fetch`, `normalize`, `match`, `persist`).

---

## Type Safety, Linting & Build Gates (P1)

### 2.4 Re-enable Build-Time Type Checking
- **Where:** `next.config.ts:46–50`
- **Current issue:** `typescript: { ignoreBuildErrors: true }` (wrapped in `@ts-ignore`) hides route-handler and page type errors during `next build`, even though `tsc --noEmit` currently exits with 0 errors.
- **Improvement:** Remove `ignoreBuildErrors: true` and fix any `.next/types` route validator mismatches so `pnpm build` is a real type gate.

### 2.5 Burn Down 544 `any` Casts and 938 ESLint Warnings
- **Where:** Across `src/` and `tests/`
- **Current issue:** `eslint .` reports `0 errors, 938 warnings` (mostly `@typescript-eslint/no-explicit-any` and unused vars), and `src/` contains `544` `: any` / `as any` casts—heavily concentrated in Kysely queries, worker handlers, and API response mapping.
- **Improvement:**
  - Type Kysely update/insert payloads cleanly (e.g., `Updateable<TempleTable>`, `Insertable<AuditEventTable>`) instead of `as any`.
  - Add `--max-warnings=0` to CI lint once warnings are triaged/resolved so warning debt cannot silently regrow.

### 2.6 Fix Broken Test Scripts & Upgrade OpenAPI Validation
- **Where:** `package.json`, `src/lib/contracts/check-openapi.ts`, `tests/`
- **Current issue:**
  - `package.json` defines `test:e2e` (`tests/e2e/**/*.test.ts`) and `test:a11y` (`tests/a11y/**/*.test.ts`), but neither directory exists in `tests/`.
  - `src/lib/contracts/check-openapi.ts` only checks 9 hardcoded `raw.includes(...)` substrings—it does not parse YAML, validate OpenAPI 3.1 structure, or verify routes/responses against actual `src/app/api/` handlers.
- **Improvement:**
  - Either create real `tests/e2e/` and `tests/a11y/` (e.g., `@axe-core/playwright` on key public and admin views) or align `package.json` scripts with the actual Playwright suites (`tests/smoke.spec.ts`, `tests/visual/*.spec.ts`).
  - Replace the substring check in `check-openapi.ts` with a real OpenAPI 3.1 validator (e.g., `@redocly/cli` or `openapi-schema-validator`) and verify every documented path exists in `src/app/api/`.

---

## Repo Hygiene & Rebrand Completion (P1)

### 2.7 Finish `Dvara` → `Bharat Kshetra` Rebrand
- **Where:** `176` references across `src/` and `infrastructure/` (e.g., `src/app/admin/layout.tsx` displays `ద్వార Dvara Workbench`, `src/lib/db/index.ts` uses `__dvara_pg_pool__`, `src/proxy.ts` references `dvara.org`/`dvara.locale`, `infrastructure/terraform/main.tf` uses `dvara-*`, `.github/workflows/ci.yml` uses `dvara_db`).
- **Improvement:** Standardize user-visible branding, cookie names, CSP allowlists, and infra identifiers on `bharatkshetra` (keeping a short-lived cookie read fallback only if existing users need migration).

### 2.8 Clean Up Repository Root Artifacts & Unused Dependencies
- **Where:** `tmp-audit/` (4 PNGs), `package.json`
- **Improvement:**
  - Delete `tmp-audit/` (add to `.gitignore` if generated locally) and ensure `tsconfig.tsbuildinfo` is gitignored.
  - Remove unused dependencies (`@auth/pg-adapter` if keeping `better-auth`, or vice versa; audit Radix UI packages for unused primitives).

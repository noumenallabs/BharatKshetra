# Bharat Kshetra — Enhancements & Improvements Roadmap

**Audit Date:** 2026-12-03  
**Scope:** Full-stack audit of `/Users/M338688/Desktop/vibe-apps/bharatakshetras` (`52,306` LOC across `src/`) covering Architecture & Backend, Security, Code Quality & Maintainability, UI/UX & Accessibility, and Product & Content Strategy.

---

## Baseline Verification Snapshot

| Check | Status | Notes |
|---|---|---|
| `tsc --noEmit` | Pass (0 errors) | Clean today, but `next.config.ts:48` still disables build typechecks (`ignoreBuildErrors: true`). |
| `eslint .` | Pass (0 errors, 938 warnings) | Heavy warning debt (`@typescript-eslint/no-explicit-any`, unused vars). |
| `openapi:check` | Weak heuristic | `src/lib/contracts/check-openapi.ts` checks 9 hardcoded substrings (`raw.includes(...)`) rather than schema/route conformance. |
| `test:e2e` / `test:a11y` | Broken targets | `package.json` points to `tests/e2e/` and `tests/a11y/`, neither of which exists. |
| Static hygiene (`src/`) | High debt | `544` `: any`/`as any` casts, `38` `localStorage` calls (6 files), `48` `'use client'` files, `176` leftover `dvara` refs. |

---

## Documents in This Folder

1. **[01-security-and-backend.md](./01-security-and-backend.md)** — Critical security vulnerabilities, auth/RBAC unification, admin persistence split-brain, worker/observability stubs, and Terraform readiness.
2. **[02-code-quality-and-maintainability.md](./02-code-quality-and-maintainability.md)** — Removing dual UI/data architectures, breaking up god files, type safety, test honesty, and completing the `Dvara` → `Bharat Kshetra` rebrand.
3. **[03-ui-ux-and-accessibility.md](./03-ui-ux-and-accessibility.md)** — Client bundle/mock leaks, broken Pan-India routes, placeholder UI, ISR/RSC caching bugs, typography/CSS consolidation, and WCAG 2.2 AA fixes.
4. **[04-product-and-content-strategy.md](./04-product-and-content-strategy.md)** — Product positioning, data integrity fixes, freshness strategy, vernacular/offline field realities, and initial market wedge.

---

## Prioritized Execution Checklist

### P0 — Production Blockers (Must Fix Before Public Launch)
- [ ] Remove anonymous auto-delisting from `publicCatalogService.submitCorrection()` and move rate limiting out of in-memory `Map` to PostgreSQL/Redis without trusting spoofable `X-Forwarded-For`.
- [ ] Consolidate on a single real authentication system (wire `better-auth` or finish OIDC/session login), implement `/api/auth/signin`, gate `ALLOW_DEV_BYPASS` strictly off in production, and enforce the 30-minute idle timeout.
- [ ] Enable TLS certificate verification on PostgreSQL (`rejectUnauthorized: true` with RDS CA bundle) and remove `cdn.jsdelivr.net` and `unpkg.com` from CSP `script-src`.
- [ ] Remove `eval("require")("@sentry/nextjs")` and fix the corrupted `"WWW-Authenticate": 'Bearer [REDACTED]"dvara-admin"'` header in `src/lib/auth/guards.ts`.
- [ ] Persist all Admin Workbench mutations (`districts`, `routes`, `sources`, `corrections`, `media`) to PostgreSQL via API routes and remove `localStorage` persistence from `src/lib/admin/admin-context.tsx`.

### P1 — Architectural, Quality & UX Cleanup
- [ ] Delete unused v1 PascalCase components (`src/components/*.tsx` duplicates), `ALL_MOCK_TEMPLES` client imports, and `tmp-audit/`.
- [ ] Fix hardcoded `/andhra-pradesh/temples/...` links in `TempleDrawer`, `getSavedTemples()`, and `temple-view.tsx`, and add dynamic `[stateSlug]/temples/[slug]` routes.
- [ ] Replace the `"Open route"` placeholder message in `TempleDrawer` with real navigation links and remove synthesized default timings in `src/app/andhra-pradesh/temples/[slug]/page.tsx`.
- [ ] Remove `cookies()` from `src/app/layout.tsx` so ISR `revalidate = 300` works, and remove the `localhost:3000` self-fetch in `src/app/page.tsx`.
- [ ] Fix accessibility regressions: move `#main` landmark after navigation, add focus trapping/restoration to `TempleDrawer`, and make `AtlasMap` ARIA labels state-aware.
- [ ] Set `typescript.ignoreBuildErrors: false`, load or remove `"MFont"`, fix the worker attempt double-counting & stale-lock recovery, and burn down the 938 ESLint warnings and 544 `any` casts.

### P2 — Product Focus & Data Credibility
- [ ] Pause pan-India auto-admission of thin OSM pins; focus on 75–100 deeply documented Andhra Pradesh temples across 3–5 shareable circuits.
- [ ] Fix seed data integrity: remove fake Wikimedia credits on placeholder SVGs, remove Yelp-style `rating` fields, fix Amaravati (`palnadu`) and Draksharamam (`konaseema`) district mappings, and replace uniform `tradition=other`/`Level A` ledger rows with real classifications.
- [ ] Design offline-friendly district/circuit packs and mobile-first low-bandwidth fallbacks for rural temple towns.

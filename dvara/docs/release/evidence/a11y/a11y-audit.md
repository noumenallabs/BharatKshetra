# Accessibility Evidence — Track 4D Audit 2026-09-02

## Typecheck
- `pnpm typecheck` PASS (exit 0, tsc --noEmit, TS 5.9.3) — verified

## Lint / eslint a11y
- `pnpm lint` PASS with warnings only (no errors). Log: `docs/release/evidence/lint/lint.log` (127k)
- `eslint.config.mjs` uses `eslint-config-next/core-web-vitals` + `typescript` — **no `eslint-plugin-jsx-a11y`**. No `jsx-a11y/*` rules active.
- Recommendation: `pnpm add -D eslint-plugin-jsx-a11y` and extend `jsx-a11y/recommended` in eslint.config.mjs. Current lint does catch some a11y via Next plugin (e.g., `no-img-element` for LCP/alt, 3 warnings in `src/app/admin/media/page.tsx`).

## Component accessibility attributes — PASS (manual grep)
Grep `aria-|role=|alt=|<label|aria-label` across `src/components` found **80+ hits** in 15 files:

- `Navbar.tsx:8` hits — `aria-label="Main Navigation"`, home, search, language, saved, mobile `aria-expanded`
- `TempleCard.tsx:2`, `FilterBar.tsx:8`, `SavedPlacesDrawer.tsx:3` (`role="dialog" aria-modal="true" aria-labelledby`)
- `StoryDrawer.tsx:6` (`role="dialog"`, tabs `role="tab" aria-selected`), `HeroSection:1`, `SearchModal:2` (`role="dialog"`)
- `atlas-map.tsx:22` — most thorough: `role="list"/"listitem"`, `aria-label` per district, `aria-live="polite"` status, `role="application"`, `aria-describedby`, map fallback `role="presentation" aria-hidden`
- `atlas-shell.tsx:2`, `saved-sheet:3`, `route-band:1`, `filters-sheet:2`, `temple-rail:3` (`role="tablist"/"tab"`), `app-header:5` (`role="listbox"`, search `aria-label`), `temple-drawer:20`
- Counts per file: `Navbar 8, FilterBar 8, StoryDrawer 6, atlas-map 22, temple-drawer 20` — strong coverage.

**Gaps:** `Footer.tsx:0`, `PublicLayoutWrapper:0`, `InteractiveMap:0`, `Providers:0` — low-risk (no interactive controls). No `<img alt>` audit beyond lint `no-img-element` warnings.

## Axe / automated a11y tests — NOT PRESENT (placeholder)
- `tests/a11y/` missing, `package.json` `test:a11y` script points to non-existent dir.
- No `axe-core` or `@axe-core/playwright` in `package.json` or `tests/`.
- Playwright `playwright.config.ts` has no axe fixture.
- Placeholder required: `docs/release/evidence/a11y/axe-placeholder.md` (this file serves as placeholder) + `meta.json`.
- To close gate: `pnpm add -D @axe-core/playwright` and add `tests/a11y/axe.spec.ts`:
```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('home a11y', async ({ page }) => {
  await page.goto('/');
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations).toEqual([]);
});
```

## Lighthouse accessibility score — PLACEHOLDER
- See `docs/release/evidence/performance/lighthouse-placeholder.md` — lighthouse not runnable without running server. Target accessibility >=90 per `docs/release/evidence/beta-gate-criteria.md`.

## Verdict
- **Component attrs: PASS** — evidence above.
- **Lint a11y: PARTIAL** — no jsx-a11y plugin, but no lint errors.
- **Axe/Lighthouse: PLACEHOLDER** — manual run required, files created in `docs/release/evidence/a11y/` and `performance/`.

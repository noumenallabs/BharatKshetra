# 03 — UI, UX, Frontend Engineering & Accessibility Enhancements

## High-Impact UX & Correctness Fixes (P1)

### 3.1 Remove `ALL_MOCK_TEMPLES` From Client Bundles & Runtime Fallbacks
- **Where:** `src/components/atlas/atlas-map.tsx:7,485–530`, `src/components/atlas/temple-drawer.tsx:16,105`
- **Current issue:** Both client components import `ALL_MOCK_TEMPLES` (2,053 lines) and silently fall back to mock temples when API responses are empty or fail—violating README Production Invariant #1 and inflating initial/map client JS.
- **Improvement:** Remove `ALL_MOCK_TEMPLES` imports from both components. Render honest empty/offline states backed by server-fetched PostgreSQL data and SWR cache.

### 3.2 Fix Hardcoded `/andhra-pradesh/temples/...` Links Across Pan-India Views
- **Where:** `src/components/atlas/temple-drawer.tsx:266,480`, `src/lib/services/public-catalog-service.ts:535`, `src/app/andhra-pradesh/temples/[slug]/temple-view.tsx`, `src/components/atlas/atlas-shell.tsx:271`
- **Current issue:**
  - `TempleDrawer` and `getSavedTemples()` hardcode `/andhra-pradesh/temples/${temple.slug}` regardless of which state the temple belongs to.
  - On the All India view, clicking **"Browse Featured Temples →"** selects `brihadisvara-temple` (Tamil Nadu), whose "View full page" link points to `/andhra-pradesh/temples/brihadisvara-temple`.
  - `src/app/[stateSlug]/` only has `page.tsx`—there is no `[stateSlug]/temples/[slug]` or `[stateSlug]/districts/[districtSlug]`.
- **Improvement:** Generalize routes under `src/app/[stateSlug]/temples/[slug]/page.tsx` and `src/app/[stateSlug]/districts/[districtSlug]/page.tsx`, include `stateSlug` in temple summary/detail DTOs, and construct canonical URLs dynamically (`/${temple.stateSlug}/temples/${temple.slug}`).

### 3.3 Replace Dev Placeholder on "Open route" Button in `TempleDrawer`
- **Where:** `src/components/atlas/temple-drawer.tsx:457–468`
- **Current issue:** Clicking **"Open route"** displays placeholder copy: *"Route confirmation. In production, this opens external navigation directions to..."* instead of launching maps navigation (even though `temple-view.tsx` already builds proper Google Maps links).
- **Improvement:** Link directly to Google Maps (`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`) with `target="_blank" rel="noopener noreferrer"` when coordinates exist, or disable/omit the button with an honest message when coordinates are missing.

### 3.4 Stop Synthesizing Fake Darshan Timings on Canonical Temple Pages
- **Where:** `src/app/andhra-pradesh/temples/[slug]/page.tsx:86–98`
- **Current issue:** When `schedule` is missing or `unknown` on a governed temple, `mapPublishedToDetail()` fabricates `"Daily morning darshan typically opens at dawn (6:00 AM – 12:30 PM)"` and `"Evening darshan typically resumes from 4:00 PM to 8:30 PM"`—directly violating `docs/editorial/content-admission.md` Section 3 (*"No default or synthesized timings are admitted"*).
- **Improvement:** Render an explicit **"Timings unverified"** state with a link to the official temple/endowments website (when known) and a **"Suggest verified timings"** CTA.

---

## Next.js 16 Performance & Rendering Fixes (P1)

### 3.5 Stop Calling `cookies()` in `RootLayout` (Restore ISR Caching)
- **Where:** `src/app/layout.tsx:48–56`, `src/app/page.tsx:8`, `src/app/andhra-pradesh/temples/[slug]/page.tsx:6`
- **Current issue:** `RootLayout` awaits `cookies()` to set `<html lang={locale}>`, which forces every route in the App Router into dynamic per-request rendering and silently defeats `export const revalidate = 300`.
- **Improvement:** Keep `RootLayout` static (`lang="en"` default, updated client-side by `LanguageContext` or moved to locale-prefixed segments `/en/...`, `/te/...`) so public atlas and temple pages actually benefit from ISR and edge caching.

### 3.6 Remove `localhost:3000` Self-Fetch in `HomePage`
- **Where:** `src/app/page.tsx:20–26`
- **Current issue:** `HomePage` (a Server Component) calls `fetch("http://localhost:3000/api/v1/states")` while also querying `getDb().selectFrom("states")` directly in the same `Promise.all`.
- **Improvement:** Delete the self-HTTP `fetch()` and read states directly via a cached service/query helper (`unstable_cache` / `public-catalog-service.cached.ts`).

### 3.7 Reduce Vertical Chrome Bloat Above the Map on Mobile
- **Where:** `src/app/page.tsx:56`, `src/components/atlas/atlas-shell.tsx:168–260`
- **Current issue:** Mobile and desktop users pass through **four stacked horizontal bars** (Pan-India banner + `AppHeader` + 37-chip State/UT strip + Tradition/Landscape strip) before reaching the map canvas, leaving minimal map height on 390×844 screens.
- **Improvement:** Fold the State/UT switcher into a compact dropdown/combobox in the header (or a single search/scope bar) and merge the top banner copy into the map title card, reclaiming ~100px+ of vertical viewport on mobile.

---

## Visual Craft & Design System Hygiene (P1)

### 3.8 Fix Missing `"MFont"` Font Definition & Consolidate Styling
- **Where:** `src/app/globals.css:55,58`, `src/app/atlas.css:686`, components across `src/components/atlas/`
- **Current issue:**
  - `--font-brand` and `--font-sans` reference `"MFont"`, which is never loaded via `next/font` or `@font-face`.
  - Styling is split unevenly across Tailwind v4 classes, a 1,698-line `atlas.css`, and hundreds of inline `style={{ ... }}` objects.
- **Improvement:**
  - Replace `"MFont"` with an intentionally loaded display serif/sans via `next/font/google` (e.g., `Cormorant Garamond` / `Newsreader` paired with `Manrope` and `Tiro Telugu`) or remove the dead reference.
  - Standardize component styling on Tailwind tokens + focused CSS modules rather than inline style objects.

---

## Accessibility (WCAG 2.2 AA) Fixes (P1)

### 3.9 Fix Broken Skip-Link Landmark
- **Where:** `src/app/layout.tsx:66–71`
- **Current issue:** `<a href="#main" className="skip-link">Skip to atlas</a>` points to an empty `<div id="main" tabIndex={-1} />` rendered *before* `<Providers><PublicLayoutWrapper>{children}</PublicLayoutWrapper></Providers>`, so activating the skip-link does not skip navigation.
- **Improvement:** Remove the empty `<div id="main" />` and place `id="main" tabIndex={-1}` on the actual `<main>` element inside each page/shell (after headers and nav strips).

### 3.10 Add Focus Trap & Focus Restoration to `TempleDrawer`
- **Where:** `src/components/atlas/temple-drawer.tsx`
- **Current issue:** `TempleDrawer` sets `role="dialog"` and handles `Escape`, but keyboard Tab focus escapes behind the drawer onto the map/header, and closing does not restore focus to the triggering pin/card.
- **Improvement:** Wrap `TempleDrawer` (and `FiltersSheet` / `SavedSheet`) with `@radix-ui/react-dialog` (already installed in `package.json`) for automatic focus trapping, `aria-modal="true"`, inert background, and focus restoration.

### 3.11 Make `AtlasMap` ARIA Labels State-Aware
- **Where:** `src/components/atlas/atlas-map.tsx:588,630,635`
- **Current issue:** ARIA labels and screen-reader instructions hardcode *"Andhra Pradesh sacred geography"* and *"Return to Andhra Pradesh statewide view"* even when viewing All India or another state.
- **Improvement:** Pass `stateName` into `AtlasMap` and interpolate it dynamically into `aria-label`, `atlas-map-instructions`, and reset-button labels.

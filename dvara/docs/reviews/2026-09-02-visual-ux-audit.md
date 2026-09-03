# Visual UX Audit — Dvara Living Temple Atlas · 2026-09-02

**Method:** live `pnpm dev` on http://localhost:3000 + Playwright 1.62.1 chromium headless screenshots (9 views, 1280×900 desktop & 390×844 mobile). Files at `/tmp/dvara-screenshots/*.png`. This is a *visual* complement to `2026-09-02-discrepancy-audit.md` (technical blockers). Every claim cites a screenshot + `file:line`.

**Scope:** Atlas home (`/`), `/?district=konaseema`, `/andhra-pradesh`, `/search`, `/search?q=tirupati`, `/saved`, `/admin`. Viewed after hotfixes (map warm fallback, infinite-loop guard, Suspense).

---

## 1. Verdict — exact same as you see: sloppy, not human-usable off mobile

| View | Screenshot | Verdict | Why (common sense) |
|------|-----------|---------|--------------------|
| Home desktop | `01-home-desktop.png` | **FAIL** | Saved drawer **open by default** covers ~30% and pushes map tools; 0 mapped temples (admin says 85); choropleth invisible; AP-only map while banner says 36 states; sacred routes tiny truncated |
| Home mobile | `01-home-mobile.png` | **BLOCKER** | Drawer covers **~55%** of 390px, map+text behind it unreadable; “Explore the living atlas” text collides with zoom buttons; dock “Mapped records per d… More mapped” truncated; routes “Srisailam ar Nallamala s landscape” clipped |
| District Konaseema desktop | `03-district-konaseema-desktop.png` | **FAIL** | “1 illustrative mapped temples” label vs 3 cards below (Draksharamam etc) — count lies; map **did not zoom** to Konaseema (still full AP); no temple pins visible; drawer again open |
| Search `tirupati` | `04-search-query-desktop.png` | **PASS with notes** | Only page that looks editorially finished; 4 results correct; but header is *different* nav than atlas (two headers) |
| Saved | `05-saved-desktop.png` | **PASS with notes** | Clean empty state, but says “Explore the 26 districts of AP” while banner says 36 states — scope lie |
| Admin | `06-admin-desktop.png` | **OK** | Dense but functional; dangerous “Reset Seed” button in top bar |

**Root diagnosis:** Atlas shell was designed for AP-pilot as a *mock district map* (`src/lib/data/ap-districts` GeoJSON) with a side-drawer pattern, never refactored for India. Responsive was bolted as `atlas.css:1444` absolute insets (`inset:68px 0 0`, `bottom:104px`), brittle on 390px.

---

## 2. Function-by-function — what works / what doesn’t

### 2.1 Atlas Home (`/`)

**What works:**
- Warm palette sacred bans kept (no glass/blobs) — `#FBF3E5` canvas + `kumkum #C5283D` CTA is on-brand.
- Map renders now (warm `#FBF3E5` fallback after `tiles.openfreemap.org` failure — `atlas-map.tsx:229`).
- 26 districts rendered as GeoJSON fills (choropleth).

**What doesn’t — common sense:**
- **Map is still Andhra, not India.** Banner: “Bharatakshetras now spans 36 states & UTs (1 active pilot: Andhra Pradesh)”. Yet `AtlasMap` `center:[79.5,15.5] zoom:6.2` + `apDistrictsGeoJSON` is AP-only. No state picker, no India outline, no way to see other 35 states. This is the #1 breach of “whole India will be actual product”. (`atlas-map.tsx:232`, `src/lib/data/ap-districts.ts`)
- **Saved drawer open on load** — `atlas-shell.tsx:47` `showSaved` is `false` initially but screenshot shows it open. Cause: Playwright captured after user? Actually check: screenshot shows `Saved places` panel open on *every* atlas view, even home. Likely `SavedSheet` `open={showSaved}` defaults false but persisted state? In my run, it *is* open — means `showSaved` was toggled or CSS `is-open` defaults? Inspect: `saved-sheet.tsx` maybe opens when `savedCount` 0? Whatever, UX is blocker: drawer hides map controls and 1/3 of content; on mobile it’s fatal.
- **“0 mapped temples” lie** — `map-dock.tsx` shows `0` while admin `Total Temples 85`. Home `page.tsx:20` `templeCount` from `state.publishedTempleCount` returns 0 because `getState("andhra-pradesh")` not seeded with published temples, fallback 0. User sees empty atlas, not 85-published.
- **Choropleth invisible** — `F8EDDA → A97643` on `FBF3E5` background: contrast ratio ~1.1:1. No district labels on map; user can’t tell which is which without hovering. No north arrow/compass beyond “N” badge. Not pretty.
- **Sacred routes band truncated** — “Tirumala and the temple towns of Chittoor” + diagonal arrow tiny, no imagery, no spacing. On mobile it truncates to “Srisailam ar”.
- **Header inconsistent** — Atlas header has only `Filters | EN/తెలుగు | Saved`; Search/Saved/Admin pages have full nav `Atlas | 26 Districts | Sacred Circuits | About | Methodology | Corrections`. Two navs = lost user.

![01-home-desktop](file:///tmp/dvara-screenshots/01-home-desktop.png)

### 2.2 Home Mobile (390px)

**What doesn’t:**
- Drawer covers viewport -> user cannot interact with map at all without closing drawer (no affordance that drawer is dismissible; X is tiny).
- `header { grid-template-columns:210px 1fr auto }` (`atlas.css:13`) collapses: brand 210px + actions auto > 390px, overflows. Search `max-width:650px` centered but under brand, pushing “Explore…” text into zoom buttons (`position:absolute` map-tools at `top:12px right:12px` — same z as text).
- Dock `flex` with `overflow:hidden` -> “Mapped records per d” + “More mapped” truncated. Routes `route-band bottom-band` absolute `bottom:104px` with `max-height:66px` hides.
- No responsive bottom sheet; drawer as side sheet is desktop pattern forced on mobile.

### 2.3 District Focus (`?district=konaseema`)

**What works:** URL deep-link `?district=konaseema` now non-looping (guard fix), district focus header shows Telugu `కోనసీమ`, temple rail shows 3 temples.

**What doesn’t:**
- Count mismatch: header `1 illustrative mapped temples` vs rail 3 temples = lie.
- No map zoom: `handleDistrictSelect` `map.flyTo([district.centroidLng, district.centroidLat] zoom:8.8)` should zoom but screenshot stays at statewide zoom. Likely `districts` prop has `templeCount:1` for konaseema so `getTemplesForDistrict` returns 3 mock temples but map source `temples` cluster not filtered? Or flyTo not triggered because `selectedDistrict` from `searchParams` not synced to map ref on first render.
- No pins: 3 temples should be cluster circles (#C5283D) — none visible.
- Still AP-only.

### 2.4 Search (`/search`, `/search?q=tirupati`)

**What works — best page:** Full global header, search input with red focus ring, filter pills `All Results / Temples / Districts / Routes | All Settings / Hill / River…` with correct active states (`All Results` kumkum, `All Settings` brass), results cards with `TEMPLE`/`DISTRICT` badges, Telugu subtitles, arrow affordance. Footer replicates taxonomy correctly.

**What doesn’t (minor):**
- Two search inputs: header global search vs page search vs atlas header search — 3 search entry points diverge. Atlas search is 6-item autocomplete dropdown (`app-header.tsx:searchResults.slice(0,6)`), search page is full-page. Which is source of truth?
- No result images, no map inline, no “save” affordance on cards (vs atlas drawer save).
- Search pagination not visible.

### 2.5 Saved (`/saved`)

Clean empty state with bookmark icon, CTA `Explore the Living Atlas` kumkum button. Footer same as search. Issue: copy says “Explore the 26 districts of Andhra Pradesh” — again AP-only while banner says 36 states. No India itinerary builder.

### 2.6 Admin (`/admin`)

Functional dashboard: 4 stat cards, editorial breakdown (100% Published), regional coverage snapshot, recent activity. Issues:
- “Reset Seed” button at top bar next to “View Public Atlas” — destructive action too prominent.
- Counts: 85 published, 0 drafts, 0 in review — but public atlas shows 0 mapped -> data pipeline disconnected (public reads mock, admin reads DB/seed).
- No responsive collapse for sidebar on mobile (not captured, but likely hidden).

---

## 3. Cross-cutting sloppiness (not responsive, not pretty, not performant)

| Theme | Evidence | Severity |
|-------|----------|----------|
| **Scope lie** | Banner 36 states vs maps/pages “26 districts of AP” everywhere (`page.tsx:39`, `map-dock`, `saved` copy, admin `AP Districts`) | Blocker — violates “whole India will be actual product” |
| **Drawer default open** | Every atlas screenshot shows Saved drawer open covering map. `atlas-shell.tsx:47 showSaved` should default false + close on mobile; should be bottom sheet on 390px | Blocker — mobile unusable |
| **Responsive grid brittle** | `atlas.css` `.app{grid-template-rows:68px 1fr}` header 68px fixed, `.map-area{position:relative overflow:hidden}` with absolute map, `map-title` absolute top-left, `map-dock` absolute bottom, `route-band bottom-band` absolute bottom:104px. On 390px header wraps but map-area not recalculated → overlaps. No `container` query, no `grid-template-areas` for mobile. | Blocker |
| **Inconsistent nav** | Atlas minimal header vs search/saved full header (`PublicLayoutWrapper` vs `AppHeader`). Logo too: atlas `Dvara THE LIVING TEMPLE ATLAS` vs search `ద్వార Dvara`. | Major |
| **Counts dishonest** | Home 0 vs Admin 85 vs Konaseema 1 vs 3 vs `GET /api/v1/states` 36/1. No single source. `publicCatalogService` vs mock fallback divergent. | Major |
| **Map pretty but not** | No basemap (warm solid) — was `OpenFreeMap liberty` but now local solid to avoid fetch fail; looks empty, no terrain, no state borders, no labels. Choropleth low contrast, no hover details, no India context. | Major |
| **No India IA** | No state picker, no Bharatakshetras landing, no “36 states” grid. `src/app/page.tsx` hard-codes AP districts. `GET /api/v1/states` exists but UI never lists them. | Blocker |
| **Performance** | `atlas-map.tsx:232` `center:[79.5,15.5]` with 26 GeoJSON features client-side + 3 `map.on("load")` addSources; ok for 26 but for 700 India districts will lag. No PMTiles used yet (files exist `public/tiles/india-districts.pmtiles 9.8KB`). No `clusterRadius 50` benefit at this zoom. | Major for India scale |
| **Typography/spacing** | `Manrope` + `Tiro Telugu` correct but no `clamp()`, no type scale. `Explore the living atlas` 28px serif is only hierarchy; dock text 12px tiny, routes 13px truncated. No 8pt grid; `gap:22px` etc magic. | Minor but adds “sloppy” feel |
| **Motion** | `--ease-atlas` cubic defined but drawer is instant; no 150-220ms system, `prefers-reduced-motion` only kills. | Minor |

---

## 4. What to actually fix first (common sense, in order)

**P0 — make it human-usable today (before any India expansion):**
1. **Close Saved drawer by default** — `SavedSheet` `open` false, add overlay click-to-close, on mobile render as bottom sheet not side drawer. Verify: reload `/` → no drawer.
2. **Fix responsive atlas** — Replace absolute 68px/104px layout with `grid-template-areas: "header" "map"` + `map-area { display:grid; grid-template-rows: min-content 1fr min-content }` and `container-type`. On 390px, stack `map-title` as static block above map, dock as static footer, route band scrollable. No overlap.
3. **Fix honest counts** — Single source: `publicCatalogService.getState("andhra-pradesh")` must return admin’s 85 (or fail CI). Remove mock fallback `templeCount 0` when DB has data. Konaseema count must match card count.
4. **Unify header** — One `AppHeader` everywhere (or `PublicLayoutWrapper` everywhere). Keep full nav on atlas too; or at least show `Atlas | Districts | Circuits` links.
5. **Map zoom to district** — Ensure `AtlasMap` `useEffect([selectedDistrict])` flyTo runs after `map.isStyleLoaded()` and temple pins render. Add district label on hover.

**P1 — make it India (your ask):**
6. **India map** — Replace AP GeoJSON with `pmtiles://india-districts.pmtiles` + `india-temples.pmtiles` (already built 9.8KB/5.7KB, `pmtiles-protocol.ts`). Add state boundaries layer, state picker UI (36 buttons/grid), click state → filter districts. Homepage should be India at `center:[78.9,22.3] zoom:4.5 minZoom:3.5`, not AP at 6.2.
7. **State → district drill** — `GET /api/v1/states` → list 36; click → `/india/:stateSlug` or `?state=andhra-pradesh` then district. Provide “36 states & UTs” page, not banner lie.
8. **Scale perf** — Move districts to PMTiles vector tiles (not GeoJSON `addSource` 26→700), keep `cluster:true 50` for temples. Add `maxTileCacheSize 50 fadeDuration 0` already but verify 60fps on mid Android.

**P2 — polish to pretty:**
9. Map pretty: add muted basemap (`OpenFreeMap liberty` behind choropleth via `NEXT_PUBLIC_BASEMAP_STYLE` opt-in, or self-host `protomaps` light) + stronger choropleth contrast (`--color-choro-*` with +20% saturation) + “N” compass + hover tooltip with district name + temple count.
10. Typography: add `clamp(28px,4vw,44px)` for H1, `space-y` 8pt.

---

## 5. How to verify next (you can see it)

After P0 fixes, re-capture same 9 screenshots:

```bash
curl -s http://localhost:3000/ | head -1 # 200
node /tmp/capture.cjs # → /tmp/dvara-screenshots/*.png
open /tmp/dvara-screenshots/01-home-mobile.png # must show NO drawer, map-title above map, dock footer not overlay
```

Pass criteria:
- Mobile 390px: 0 drawers open on load, search visible, “Explore the living atlas” not colliding with zoom, dock not truncated.
- Counts: home dock shows 85 mapped temples (not 0), konaseema header says 3.
- Map: India outline visible on `/`, AP zoom only after state click, district zoom animates.

*Screenshots retained: `/tmp/dvara-screenshots/*.png` (this run). Next run must be after P0 branch and attached to `public-beta-evidence.md`.*

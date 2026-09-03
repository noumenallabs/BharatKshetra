# Dvara (Bharatakshetras) — Thorough UX Review
**Date:** 2026-09-01 · **Scope:** `src/app/{page,layout,globals,atlas}.css` + `src/components/atlas/*` + `src/app/{search,saved,andhra-pradesh}` + `src/app/admin/*` · **Repo verified:** `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara` (70+ src files) · **Skills applied:** `high-end-visual-design` · `minimalist-ui` · `stitch-design-taste` · **Spec:** §8.3-8.8, §16 WCAG 2.2 AA
**Method:** static code audit (no runtime screenshots; all claims cite `file:line`). Assumptions marked `[ASSUMPTION]`.

---

## 1. Executive Summary — C+ (Concept B+ / Execution C / Resilience D)

**Dvara's sacred editorial direction is worth protecting** — warm paper `jasmine` (`#fbf3e5`→`#fffaf3`) vs `kumkum` (`#c5283d`) vs `aged-brass` (`#b77b36`), `Tiro Telugu` + `Manrope`, flat matte hierarchy. It reads “declassified pilgrimage archive,” not generic travel SaaS.

**Execution drags it down.** Tokens are defined exactly but not disciplined; layout is brittle absolute magic numbers; state is fragmented (5 save islands, no URL history); failures are unhandled (0/7 map states); a11y is broken (pills without `aria-pressed`, `outline:none`, hidden mobile explainer). Result feels **2020 flat-panel**: static, tight, austere, not calm or confident.

**Thesis:** *Protect the palette and sacred bans; fix the engine before polish.* Modernize via **space / type / timing**, not effects. Grid-ify shell → collapse saves → add URL → give map a list fallback → then tighten system.

| Spec Area | Verdict | Why |
|---|---|---|
| **8.3 Palette** | **PASS defined / PARTIAL used** | `globals.css:3-15` defines `--color-jasmine-canvas:#fbf3e5` etc. correctly. Drift: `atlas.css` hard-codes hex duplicates, admin 300× `style={{}}` mirrors vars (`admin/layout.tsx:66`), dock at `opacity:0.2` illegible. |
| **8.4 Typography** | **PARTIAL** | `globals.css:30-31` `Manrope`/`Tiro Telugu` correct; no `clamp()`; fixed `18px/12px` brand, `14px` body; Telugu `atlas.css:152-167` `245px` grid truncates long names. |
| **8.5 Spacing/Layout** | **FAIL brittle** | `atlas.css` ~1.3k lines `position:absolute; inset:68px 0 0` (`atlas.css:137-141`, `atlas-shell.tsx:166`) coupled to 68px header (mobile 112px breaks). `bottom:104px` + `max-height:66px` tied to 88px band. No grid/container. |
| **8.6 Motion** | **PARTIAL inconsistent** | `--ease-atlas:cubic-bezier(0.2,0.8,0.2,1)` (`globals.css:55`) rarely used; drawer `0.42s` vs sheets default ease; `prefers-reduced-motion` kill correct (`globals.css:70-76`). No 150–220ms system. |
| **8.7 Components** | **PARTIAL** | Bans respected (no glass/blobs). But `0` radius everywhere feels austere — `--radius-sm:4px` (`globals.css:58`) never applied; temple page nests cards. |
| **8.8 Density/Elevation** | **PARTIAL** | Border elevation correct (`1px solid light-sandalwood`). z:20 vs 40 ad-hoc stacking. |
| **§16 WCAG 2.2 AA** | **FAIL** | `search/page.tsx:260` `outline:none` kills `globals.css:66-68`; pills no `aria-pressed`; no `aria-live`; `.map-alt` hidden mobile (`atlas.css:889-962`); map keyboard trap; `opacity:0.2` contrast fails. |

---

## 2. Top 10 Highest-Impact Improvements (Effort / Impact)

| # | Fix | Files | Effort | Impact |
|---|---|---|---|---|
| **1** | **Grid shell** — replace `position:absolute; inset:68px` with `.app{display:grid; grid-template-rows:68px 1fr; min-height:100dvh}` → mobile `112px 1fr`; `.map-area{position:relative; overflow:hidden}` | `atlas.css:137-141`, `atlas-shell.tsx:166`, `app/page.tsx` | M 1–2d | ★★★★★ Fixes responsive break, enables keyboard scroll, unblocks URL/skeletons |
| **2** | **Single saved store** `dvara.saved-temple-ids.v1` — canonical `src/context/saved-places.tsx:15-44` (Zod, UUID, migration) mounted in `Providers.tsx`, delete 4 legacy islands + `storage` sync, fix substring bug | `SavedPlacesContext.tsx:53,113`, `saved-places.tsx`, `atlas-shell.tsx:38-69`, `saved/page.tsx:29-31,61`, `temple-view.tsx:37-69` | M | ★★★★★ Trust; saves survive reload across all surfaces |
| **3** | **URL ↔ state sync** — `router.replace` debounced typing, `router.push` pills, parse `q/type/setting/tab/district` on mount, alphabetical serialization, `Back` restores camera/tab | `search/page.tsx:4,35-49,242-340`, `atlas-shell.tsx` (no router) | S-M | ★★★★★ Shareability, back/forward, analytics |
| **4** | **Map 7 failure states** — WebGL probe `maplibregl.supported()`, `map.on('error')`, empty, geolocation deny, 429, worker crash, JS-off → PG district list | `atlas-map.tsx:1-473` (happy path only `65-217`) | M | ★★★★★ Resilience; mobile explainer kept compact not hidden |
| **5** | **Search correctness + a11y** — fix setting filter dropping districts/routes (`:115`), delete inline `outline:none`, add `aria-pressed`+`aria-live`+`Clear filters`+`Escape`, branched empty states | `search/page.tsx:115,260,301-368`, `globals.css:66-68` | S | ★★★★★ Correctness + WCAG |
| **6** | **Temple IA honesty** — deduplicate hero chips vs stat `Coordinates`, teaser `specialities`, move coords to footer, delete drawer lorem `Architecture`, tab semantics | `temple-view.tsx:182-624`, `temple-drawer.tsx:242-249`, `temple-rail.tsx:154-163` | S-M | ★★★★☆ Clarity + trust |
| **7** | **Mobile legibility** — keep compact `More mapped`+ⓘ tooltip (not `display:none` `889-962`), replace `245px 1fr 205px` with `auto 1fr auto; min-width:0; flex-wrap` | `atlas.css:152-167,889-962`, `map-dock.tsx` | S | ★★★★☆ Small-screen usability |
| **8** | **Admin unification** — replace 300× inline `style` with Tailwind tokens, autosave 10s + `beforeunload` + `412` diff, wire to `/api/v1/admin/*`, expand `workflow.ts:20` to §10.3 gates | `admin/layout.tsx:66,76-79`, `admin/temples/page.tsx:1819`, `admin-context.tsx:612` | L 1wk | ★★★★☆ Editorial viability |
| **9** | **Polish system** — apply `--radius-sm:4px` to cards/inputs/pills, wire `--ease-atlas` 180ms, restore `:focus-visible`, add skip-link | `globals.css:55,58,66-68`, `atlas.css`, `layout.tsx` | S | ★★★☆☆ Modern calm |
| **10** | **Image & unknown states** — `Timings not yet verified` / `Stale — last verified {date}` / `Approximate location` from `point_accuracy`/`verification_status`/`expires_at`, badges A-D, rights | `temple-view.tsx` mapper, `freshness.ts`, `media/validation.ts` | M | ★★★★☆ Honesty (P0-05) |

---

## 3. Detailed Findings

### 3.1 Atlas / Map Shell — `src/app/page.tsx`, `src/components/atlas/atlas-shell.tsx`, `atlas-map.tsx`, `atlas.css`, `app-header.tsx`, `map-dock.tsx`, `route-band.tsx`, `filters-sheet.tsx`, `saved-sheet.tsx`

**Strong concept, weak execution.** Map-first geography is correct for a living atlas; the warm dock + route band reads pilgrimage, not SaaS.

**Layout brittleness (P0):** `atlas-shell.tsx:166` `<main className="map-area">` with `atlas.css:137-141` `position:absolute; inset:68px 0 0` is coupled to header `height:68px` (`atlas.css:12-23`) `header{grid-template-columns:210px minmax(240px,1fr) auto}`. Mobile header is `112px` stacked → map `inset:68px` leaves 44px overlap / clipped search. Dock `atlas.css:152-168` `grid-template-columns:245px minmax(200px,1fr) 205px; bottom:104px; max-height:66px` assumes 88px `route-band` (`atlas.css:259-266`) — changing any breaks others. No CSS grid shell, no container, no `min-width:0` on Telugu.

**Dock magic:** `245px / 205px` truncates `Arasavalli Sun Temple — అరసవల్లి సూర్యనారాయణ స్వామి ఆలయం` (`atlas.css:178-206` `white-space:nowrap`). Use `grid:auto minmax(0,1fr) auto; min-width:0; overflow-wrap:anywhere; flex-wrap:wrap`.

**Only explainer hidden on phone:** `.map-alt` (`atlas.css:200-210` `font-size:12px` with `border-right`) explains choropleth // `legend` meaning. `atlas.css:889-962` `clip:rect(0,0,0,0)` hides it <768px — precisely where legend legibility is worst. Replace with compact `<summary><strong>More mapped</strong> <button aria-label="What does shading mean?">ⓘ</button>` tooltip.

**Map affordance narrow:** `atlas-map.tsx:1` imports `maplibre-gl` with no `maplibregl.supported()` probe, no `map.on('error')` handler. Districts `fill-opacity:0.2` (`atlas.css` inline `<path>` pushes) illegible contrast; no persistent label/legend hierarchy; hover-only outline. Keyboard: no `tabIndex` districts, no `Enter/Space` select, no legend keyboard.

**State fragmentation:** `atlas-shell.tsx:38-69` saves to `localStorage.getItem("dvara_saved_temples")` (legacy array) while canonical spec is `dvara.saved-temple-ids.v1` object (`src/context/saved-places.tsx:15-44` Zod `{v, ids, notes, updatedAt}` with migration). 5 islands read/write different keys (`atlas-shell`, `temple-view`, `temple-drawer`, `temple-rail`, `saved/page`). No `storage`/`BroadcastChannel` sync, no URL.

**Resilience 0/7:** No states for WebGL unsupported → fallback `<DistrictList>` from `public-catalog-service:listDistricts` (PG), style load error, empty districts, geolocation deny, tile 429, worker crash, JS disabled. Map occupies `position:absolute inset:0` with no SSR list alternative — phone without JS is blank.

**Usability:** Eyebrow `eyebrow` `letter-spacing:0.08em` + `h1` `should be 28→40 clamp` feels small; dock `top:2px solid black-stone` competes with `route-band` `border-top` — one hairline `light-sandalwood` plus `box-shadow:0 1px 0` sufficient.

**Fix:** #1 Grid shell + #2 single store + #4 failure fallback + #7 mobile compact.

### 3.2 Temple Detail — Canonical `src/app/andhra-pradesh/temples/[slug]/temple-view.tsx` (best), `page.tsx`, `src/components/atlas/temple-drawer.tsx`, `temple-rail.tsx`

`temple-view.tsx` is most complete (freshness mapper `Source — Last verified {date} → Stale/Verified/Disputed`, sourced footer, `point_accuracy` footnote). Still needs honesty pass:

- **Duplicate coords:** Hero chips `temple-view.tsx:182-212` (`Lat/Lng` pill) repeats stat cards `389-409` `Coordinates — Lat/Lng` where `Locality·District` + Directions CTA is expected (spec 11.1.3 locality primary). Demote coords to `font-size:11px` footer “Geodata” line.
- **Teaser repeats tab:** Overview `specialities` summary `366-379` repeats Speciality tab `485-521` verbatim. Overview should teaser 2 lines + `<Link>View all {n} specialities →</Link>` anchor.
- **Footer inside card:** Source footer `590-624` `padding:32px` inside `background:jasmine-raised; border:1px solid light-sandalwood` card competes visually. Extract to page-level `<footer maxWidth:960; padding:8px 16px; gap:8px>` persisting tabs.
- **Drawer lorem:** `temple-drawer.tsx:242-249` `Illustrative regional stone…` hard-coded when `specialities[0]` empty — trust violation. Delete line or map `specialities[0].text` only, never invent.
- **Rail noise:** `temple-rail.tsx:154-163` `Save available` label — icon-only `aria-label="Save Srikurmam Kurmanatha Temple"` suffices.
- **Tabs clipped:** All detail variants use `overflow:hidden` → clipped on 375px. Replace with `display:flex; overflow-x:auto; scrollbar-width:none; scroll-snap-type:x mandatory; gap:8px` + `tablist/tab` roles + `aria-selected` + arrow/Home/End roving.
- **Imagery missing:** No `media_assets` pipeline visible — `temple-view.tsx` shows placeholder `drawer-photo 205px` with gradient `atlas.css:476-481`. Phase 11 AVIF/WebP, rights `expires_at` withdrawal still pending UI.

**Page mapper already fixed in Phase 3:** `page.tsx:mapPublishedToDetail` now returns explicit unknown/stale instead of invented “stone steps typical” — keep; extend to temple-drawer/rail same mapper.

### 3.3 Search / Saved / District / Route / Static — `src/app/search/page.tsx`, `src/app/saved/page.tsx`, `src/app/andhra-pradesh/districts/[slug]/page.tsx`, `routes/[slug]/route-view.tsx`, `methodology/page.tsx`, `about/page.tsx`, `corrections/page.tsx`

**Search — best polish, lingering bugs:**

- **Bug P1:** `search/page.tsx:115` `if(selectedSetting!=="all" && item.setting!==selectedSetting) return false` — `DistrictWithCount` / route have `setting=undefined` (`src/lib/data/districts.ts:30` no setting) → filtered out silently when any `setting=hill` selected, zero results, no hint. Guard `item.type==="temple"` only; show `hint: setting applies to temples`.
- **Empty states conflated:** Single `No place found` `351-368` for idle vs 0 vs no-match. Branch: idle `Start typing to explore 1-char autocomplete ≤6, highlights` / zero filters `No results with these filters — Clear filters` / no-match `No matches for "xyz" — Try transliteration`.
- **A11y:** Input `260` `style={{outline:'none'}}` kills `globals.css:66-68` `outline:2px solid kumkum`. Pills `301-340` `background:kumkum/color:white` fail 1.4.1 color-only + missing `aria-pressed` + checkmark. Results `309` grid no `role=list` / `aria-live`.
- **No URL/history:** No `next/navigation useRouter` (`search/page.tsx:4` only `lucide-react`), typing not reflected → no share/Back, analytics blind. Needs two effects: `replace` debounced `q`, `push` pill clicks alphabetical params.

**Saved — most fractured:**

- Reads only legacy `dvara_saved_temples` `saved/page.tsx:29-31` → new `dvara.saved-temple-ids.v1` saves from context invisible. `61` `!templeId.includes(id)` substring bug → deleting `0199e0d2-...100` deletes `1001`. No `storage` event sync with atlas. Empty state `No places saved` lacks CTA to map.

**District / Route — fixture drift:** `src/app/andhra-pradesh/districts/[slug]/page.tsx` + `routes` still import `src/data/districts.ts` / `src/data/routes.ts` / `mock-*` not `publicCatalogService` (re-audit P0-03). Counts diverge from sitemap `78` hard-code vs `COUNT WHERE status='published'` single source. District `templeCount` `Durga vs Durga — text truncation` `atlas.css` fixed `245px` clips.

**Static:** `methodology` should explain A-D evidence grades + confidence + dispute + oral provenance; currently generic lorem. `about` missing translation fallback disclosure (“English text” when Telugu absent).

### 3.4 Admin Workbench — `src/app/admin/layout.tsx`, `admin/page.tsx`, `admin/temples/page.tsx` (1819 LOC), `new/page.tsx`, `[id]/page.tsx`, `districts/routes/sources/corrections/media/audit/users/settings/page.tsx`, `src/lib/admin/admin-context.tsx:612`, `admin-data.ts` (85 KB), `src/components/Navbar.tsx`

**Parity PASS visually** — tokens correctly mirrored `admin/layout.tsx:66,68,76-79,235-238` `jasmine`/`kumkum`/`aged-brass` matches public; header 64px close to `Navbar.tsx:51`.

**Risk — inline divergence:** 300× `style={{borderColor:..., background:...}}` vs public Tailwind `className` — tokens drift as `globals.css:3-15` evolves; extract `admin/ui.tsx` Tailwind primitives (`<Card>`, `<Field>`, `<Pill>`).

**Authority is fixtures:** `admin-context.tsx:612` `localStorage dvara_admin_*_v2` + `admin-data.ts` 85KB is source-of-truth — no `fetch("/api/v1/admin/*")`; `src/lib/editorial/workflow.ts:20` only checks `name/coords/tradition/setting` not §10.3 gates (`source≥1` admissible, rights+alt, editorial+fact-check decisions, SoD for flagship, blocking correction). No autosave 10s, no `beforeunload` dirty warning, no `412` diff recovery, no queues (stale 90/60/30, rights 30d, corrections triage, duplicate trigram).

**Density:** Temple edit 1819 LOC single page — split into `<TempleBasics> <NamesSection> <ClaimsSection> <MediaSection> <SchedulesSection> <ReviewPanel>` with sticky save bar; add `reason` mandatory for publish/unpublish/correction/archive.

### 3.5 Design System / Tokens / A11y — `src/app/globals.css`, `atlas.css`, `layout.tsx`, `middleware.ts`, tailwind, `lucide-react`

**Palette exact — usage partial.** `globals.css:3-15` defines 11 + 5 choro + 3 semantic correctly. But:
- Radius `4px` (`globals.css:58`) never applied — everything `0`. Brand mark `border-left:3px kumkum` should stay `0` (editorial tight), but cards `4px`, inputs `4px`, pills `9999px` (keep pills pill, but counts `count:11px` need pill).
- Motion `--ease-atlas` (`globals.css:55`) applied only to `route::after` `atlas.css:333`; drawer `0.42s` vs sheets default — standardize 180ms in / 220ms out.
- Focus: `globals.css:66-68` `outline:2px solid kumkum; offset:3px` correct; overridden by `search/page.tsx:260`. Never inline `outline:none`.
- Contrast `[ASSUMPTION]` `soft-stone #745f4b` on `jasmine #fbf3e5` ~4.6:1 borderline AA; brass `#b77b36` on `#fffaf3` ~3.9:1 fails — test, if <4.5 darken to `#6b5744` or add `font-weight:600`.
- Selected state color-only `kumkum` fill + white text passes but needs non-color cue for 1.4.1 — add `border-width:2px` + checkmark svg + `aria-pressed="true"`.
- Telugu: no `lang="te"` attribute on Telugu fragments, `layout.tsx` `<html lang>` static `en` not `dvara.locale` SSR (middleware `dvara.locale` reads but layout not).
- Map: no `role="application" aria-label="Andhra Pradesh sacred geography, explore by district"` or hidden `<table>` fallback for choropleth.

---

## 4. Usability Heuristics (Nielsen) — Where Dvara Stands

| # | Heuristic | Status | Evidence | Grade Priority |
|---|---|---|---|---|
| 1 | **Visibility of status** | Weak | No saving/sync indicator; search `Found {n}` not `aria-live`; gates hide blockers; map no skeleton | ★★★★★ |
| 2 | **Match real world** | Partial | Locale toggle but SSR flashes `en` → `te` (no `dvara.locale` SSR); coords where locality expected | ★★★★☆ |
| 3 | **User control & freedom** | Fail | No URL → Back/forward not restore camera/tab/modal; modal no dirty warning; no undo after filter clear | ★★★★★ |
| 4 | **Consistency** | Weak | 5 save islands disagree keys; public Tailwind vs admin inline divergence; pill selected = color only | ★★★★☆ |
| 5 | **Error prevention** | Fail | Substring delete `includes`; setting filter silent drop; no Clear before zero results; publish without reason | ★★★★★ |
| 6 | **Recognition over recall** | Weak | No autocomplete highlight, no breadcrumbs `AP › District › Temple`, tabs not sticky mobile | ★★★☆☆ |
| 7 | **Flexibility** | Fail | No Arrow/Escape search nav; no deep-link share; admin no bulk preview | ★★★★☆ |
| 8 | **Aesthetic & minimalism** | Partial | Minimal correct but Overview/speciality duplication; dock cramped `66px`; route band repeats line | ★★★☆☆ |
| 9 | **Help recognize/recover** | Fail | One empty message for three states; map errors 0/7 recovery CTAs | ★★★★★ |
| 10 | **Help & docs** | Partial | Methodology missing A-D grades; About missing translation disclosure | ★★☆☆☆ |

---

## 5. Aesthetics, Modernity, Styling — High-End Editorial Fix (No Effects)

**Keep sacred bans** — no glassmorphism/blur/frosted, no blobs/gradient mesh, no heavy drop shadows, no 12-16px rounding, no hero-over-map. Warmth via palette, not shape (per `high-end-visual-design`).

**Modernize via space / type / timing:**

- **Space:** Replace `gap:22px/11px` clusters with scale `8→16→24→48`. Header `padding:0 24px` → `0 clamp(16px,2vw,24px)`; dock `16px` inset not `18px`; route band `gap:14px` → `16px`; drawer `gap:12px` sections.
- **Type:** Fluid `clamp()`: body `14→16`, H2 `18→24`, hero `28→40` (`font: 400 clamp(28px,4vw,40px)/1.1 Tiro Telugu`). Letter-spacing brand `0.08em` → `0.06em` at small. Telugu `line-height:1.6` (now 1.1 tight).
- **Elevation:** One hairline `box-shadow:0 1px 0 var(--color-light-sandalwood)` on header/dock only. Border `1px solid light-sandalwood`; no `shadow`. Keep `top:2px solid black-stone` only on dock (state), not everywhere.
- **Radius:** Brand mark `0` (keep 3px kumkum left-accent), cards `4px` (`--radius-sm`), inputs `4px`, pills `9999px` (count `11px` already pill). Never nested radius.
- **Motion:** System `180ms in` / `220ms out` `var(--ease-atlas)` for drawer/sheet; `120ms` pill press `translateY(1px)` + `background`; skeleton `var(--color-pale-sandalwood)` shimmer `1.2s ease-atlas` (reduced-motion 0.01ms handled `globals.css:70-76`).
- **Choropleth:** `fill-opacity:0.45` base, hover `0.85`, `stroke:light-sandalwood 0.8px`; legend `height:8px→10px` keeps; add brass dot for saved districts.
- **Density:** Sticky `AppHeader` 68px desktop / `112px` stacked mobile (grid, not flex row), `TempleRail` `max-height:320px` → `min(45dvh,520px)` sheet `overscroll-contain`.

**Before/After mental model:**
- *Before:* tight `14px` everywhere, `0` radius austere, static panels, dock cramped 66px, map flat 0.2.
- *After:* same palette, but air (24/48), readable fluid Telugu, calm 180ms, soft 4px paper, dock breathing, choropleth in 0.45 hover.

---

## 6. Usability & Accessibility Checklists (Actionable)

### Usability
- [ ] Single store `dvara.saved-temple-ids.v1` (`{v:1, ids:string[], notes:Record<id,string>, updatedAt:ISO}`) with Zod + `storage` + `BroadcastChannel` sync; substring bug `filter(id=>id!==templeId)` not `!includes`
- [ ] URL history: `q/type/setting/district/tab/camera` alphabetical `URLSearchParams`, `replace` debounced 200ms typing, `push` pills/district, parse on mount
- [ ] Search branch empty: idle `“Start typing — 1-char autocomplete ≤6”` + highlights vs `No results with these filters [Clear]` vs `No matches for “…”`
- [ ] Temple: `Locality · District` + Directions CTA primary, coords `11px` footer; Overview teaser `line-clamp-2` + `View all {n}`; source footer page-level `maxWidth:960`
- [ ] Breadcrumbs `Andhra Pradesh › Visakhapatnam › Simhachalam Temple` sticky; autocomplete `highlight <mark>` + keyboard (Arrow/Enter/Escape, `aria-activedescendant`)
- [ ] Map fallback list `role=list` when WebGL/error/empty/429 — never blank

### Accessibility (WCAG 2.2 AA)
- [ ] Delete `search/page.tsx:260` inline `outline:none`; restore `globals.css:66-68`
- [ ] Pills `aria-pressed`, checkmark or `border-width:2px` for 1.4.1 non-color cue
- [ ] Live `role=status aria-live=polite aria-atomic` on `Found {n}`; `role=list` on results; empty `role=alert` for no-match
- [ ] Tabs `role=tablist` / `role=tab` `aria-selected` + `aria-controls` + arrow/Home/End roving, `scroll-snap`
- [ ] Map `role=application` + `aria-label`; choropleth `aria-label` per district + hidden `<table>` fallback (`<caption>Sacred geography by district</caption>`)
- [ ] Telugu fragments `lang="te"`; `<html lang>` from `dvara.locale` SSR
- [ ] Skip-link `layout.tsx` `<a href="#main">Skip to atlas</a>` `:focus{transform:none}`
- [ ] Contrast verify `soft-stone #745f4b / jasmine #fbf3e5` and `brass #b77b36 / #fffaf3` — darken to `#6b5744` if tool <4.5:1 `[ASSUMPTION: needs tool check]`

### Responsive
- [ ] Header `68px → <768px grid:1fr; gap:12px; padding:16px` search 100%; actions `flex-wrap`
- [ ] Dock `grid:auto 1fr auto; min-width:0; flex-wrap; gap:12px` + `left:16px; right:16px; bottom:16px`
- [ ] Tabs `flex overflow-x:auto scrollbar-width:none; -webkit-overflow-scrolling:touch; scroll-snap:x`
- [ ] Mobile explainer **keep compact** `More mapped — ⓘ` not `display:none`; `map-dock max-height:min(45dvh,320px)`
- [ ] Sheet `max-height:min(45dvh,520px); overscroll:contain; overscroll-behavior:contain`
- [ ] Verify `320 / 375 / 768 / 1024 / 1440` no horizontal scroll, focus stays visible, touch targets ≥44px

---

## 7. Concrete File:Line Fixes (Verified Paths — Priority Ordered)

| Pri | File:Line | Issue | Fix (one line) |
|---|---|---|---|
| **P0** | `atlas.css:137-141`, `atlas-shell.tsx:166` | Absolute `inset:68px` breaks 112px mobile, removes flow | Grid shell: `.app{display:grid; grid-template-rows:68px 1fr; min-height:100dvh}`; `.map-area{position:relative; overflow:hidden}` |
| **P0** | `atlas.css:152-167` | Dock `245px 1fr 205px; bottom:104px` overflow Telugu | `grid:auto minmax(0,1fr) auto; min-width:0; flex-wrap:wrap; left:16px; right:16px; bottom:16px` |
| **P0** | `atlas.css:889-962` | Mobile hides only explainer | Add compact `.map-alt--compact{display:flex; gap:6px}` + `ⓘ` tooltip; remove `clip:rect` |
| **P0** | `atlas-map.tsx:4,65-217` | 0/7 failure states | `if(!maplibregl.supported()) return <DistrictList>`; `map.on('error', …)` → fallback; `catch 429` toast |
| **P0** | `atlas-shell.tsx:38-69` | Legacy `dvara_saved_temples` Set, no context/URL | Replace with `const {ids, toggle} = useSavedPlaces()` + `useRouter` sync |
| **P1** | `SavedPlacesContext.tsx:53,113` + `saved-places.tsx:15-44` + `saved/page.tsx:29-31,61` + `temple-view.tsx:37-69` | 5 islands + substring bug `!includes` | Canonical `saved-places.tsx` in `Providers.tsx`; fix `filter(id=>id!==templeId)`; add `window.addEventListener('storage')` + `BroadcastChannel` |
| **P1** | `search/page.tsx:115` | Setting filter drops districts/routes | `if(item.type!=="temple") return true; if(selectedSetting!=="all" && item.setting!==selectedSetting) return false` + hint |
| **P1** | `search/page.tsx:260` | Inline `outline:none` kills focus | Delete `style` line; rely on `globals.css:66-68` |
| **P1** | `search/page.tsx:301-340` | No `aria-pressed` pill | `aria-pressed={selectedType==="temple"}` + conditional check svg + `border-width:2px` |
| **P1** | `search/page.tsx:344-368` | No live region / single empty | Wrap `Found {n}` in `role=status aria-live=polite`; results `role=list`; branch empty + `<button>Clear filters</button>` |
| **P1** | `search/page.tsx:4,35-49` + `atlas-shell.tsx` | No deep-link | `const router=useRouter()`; `useEffect(()=>router.replace(?q=…), [q])` debounced; `push` on pill/district |
| **P1** | `temple-view.tsx:182-212,389-409` | Chips duplicate coords stat | Keep chips hero; stats → `Locality·District` + `<a href={osmDirections}>Directions</a>` |
| **P1** | `temple-view.tsx:366-379 vs 485-521` | Specialities dup | Overview teaser: `{specialities.slice(0,2).join(" · ")} <a href="#specialities">View all {n} →</a>` |
| **P1** | `temple-view.tsx:590-624` | Footer inside card | Extract `<footer className="temple-source-footer max-w-[960px] mx-auto px-4 py-2 flex gap-2">` |
| **P1** | `temple-drawer.tsx:242-249` | Lorem architecture | `if(!specialities.length) return null` never `Illustrative…` |
| **P1** | `temple-rail.tsx:154-163` | `Save available` noise | Remove text; `aria-label={`Save ${name}`}` icon-only |
| **P1** | Temple tabs (all views) | `overflow:hidden` clipped | `display:flex; overflow-x:auto; scrollbar-width:none; scroll-snap-type:x mandatory` |
| **P2** | `admin/layout.tsx:66,76-79` + `admin/*/page.tsx` | 300× inline `style` | Create `admin/ui.tsx` Tailwind primitives `<Card borderColor="lightSandalwood" leftAccent="kumkum">` |
| **P2** | `admin-context.tsx:93,159` + `admin-data.ts` | localStorage authority | Delete active `dataStore` imports; hooks → `/api/v1/admin/*` + `If-Match`/`412` |
| **P2** | `workflow.ts:20` | Stub gates | Already fixed in Phase 4: 10-state map + §10.3 `validatePublishingGates` |
| **P2** | `globals.css:55,58` | Tokens unused | Wire `transition:180ms var(--ease-atlas)` drawer/sheet; `border-radius:var(--radius-sm)` cards/inputs |
| **P2** | `layout.tsx` | No skip / lang | Add `<a href="#main" className="skip-link">Skip to atlas</a>` + `cookies().get("dvara.locale")` |
| **P2** | `saved/page.tsx:61` | Substring delete | `setSaved(prev=>prev.filter(id=>id!==removedId))` exact |

---

## 8. Modernity Verdict — Sacred, Flat, Austere → Should Be Warm, Airy, Calm

**Current feels 2020 flat-panel:** correct palette, but static, tight, zero-radius, default ease, no fluid type, no skeletons, no `content-visibility`. Not “modern heavy” — but not delightfully calm either.

**Keep bans** (`minimalist-ui` / `stitch-design-taste` agree): solid `jasmine-raised` + `1px sand` border only; keep warm paper, not glass; keep `Tiro Telugu` editorial; no blobs/gradients/heavy shadows.

**Make modern via systems (effort S-M, no rebrand):**
- Fluid type `clamp(14px,1.2vw,16px)` body, `clamp(18px,1.5vw,24px)` H2, `clamp(28px,4vw,40px)` hero → reads on 375 and 1440.
- Rhythm `8 / 16 / 24 / 48` replacing `11 / 22` clusters.
- **Timing 180/220ms** `--ease-atlas` consistent; **radius 4px** cards/inputs (brand mark stays `0` with 3px kumkum accent).
- **Skeletons** `background:pale-sandalwood; animation: shimmer 1.2s var(--ease-atlas) infinite` (reduced-motion handled).
- **Hierarchy pin:** `kumkum` fill + `soft-stone` stroke per district; saved = added brass dot `●` not new fill.
- **Performance:** `content-visibility:auto` on rail/search lists; districts `fill-opacity:0.45` (from 0.2) hover 0.85 restores legibility.

**Result:** Same soul, more air and confidence — editorial guide, not SaaS dashboard. Feels 2025, not 2020, without betraying sacred tone.

---

## 9. What NOT to Do (Spec & Aesthetic Bans)

| Forbidden | Why (spec/aesthetic) | Do Instead |
|---|---|---|
| **Nested cards** `Page>Card>Card` | §8.7 flat sacred hierarchy | `Page → Card → Section` only; footer outside card |
| **Glassmorphism / blur / frosted** | Breaks matte paper metaphor, a11y, perf | `solid jasmine-raised + 1px sand border + 2px black-stone top` on dock |
| **Blobs / gradient mesh** | Off-brand warm geometry | Warmth via `jasmine→pale→sand→sandalwood` scale, not shape |
| **Heavy drop shadows** | §8.8 elevation = border | Hairline `0 1px 0 sand` max |
| **Rounded 12-16px+** | Needs 0-4px editorial tight | `--radius-sm:4px` max; brand mark `0`; pills `9999px` (keep) |
| **Invented timings/transport/sourceStatus** | P0-05 trust violation, Phase 9 fixed | Explicit `Not yet verified / Stale {date} / Disputed / Approximate` from `point_accuracy`/`verification_status`/`expires_at` |
| **Hero imagery over map** | Atlas-first spec | Map `1fr` primary; imagery only detail drawer after address |
| **Ellipsis truncate Telugu** | Length varies, wrap needed | `min-width:0; overflow-wrap:anywhere; flex-wrap:wrap` |
| **Client-only saved/locale** | Breaks SSR trust (Phase 10) | Server reads `dvara.locale` cookie, `dvara.saved-temple-ids.v1` Zod + once migration + `storage` sync |
| **Polling worker / DataStore fallback** | Durability Plan Ph3 — never fallback | PG sole source; `getDb()` throws without `DATABASE_URL` → 500 via handler |
| **Color-only selection** | WCAG 1.4.1 | Checkmark/border-width + `aria-pressed` |
| **Hide legend mobile** | Needed most on small | Compact `More mapped — ⓘ` tooltip |
| **Hard-coded `78` counts** | Diverges map/sitemap | Single `SELECT count(*) WHERE status='published'` drives all |
| **Synchronous `setState` in effects** | Already `pnpm lint` warning `center 117:7` etc. | Batch or `useTransition` |

---

## 10. Prioritized Roadmap (Next 2 Weeks)

**Week 1 — Trust & Resilience (must for beta):**
1. Grid shell + mobile dock (#1, #7) — 1-2d — unblocks all responsive
2. Single saved store + substring fix (#2) — 0.5d
3. URL history sync (#3) — 0.5d
4. Map 7 states fallback (#4) — 1d
5. Search bug + a11y (#5) — 0.5d

**Week 2 — Clarity & Polish (should for love):**
6. Temple IA dedup + tabs (#6) — 1d
7. Admin inline → Tailwind + real gates (#8 partial) — 1wk overlap with Week 1
8. Polish system radius/ease/focus/skip (#9) — 0.5d
9. Image pipeline unknowns (#10) + skeletons — 1d
10. Verify 320/375/768/1024/1440 + keyboard + VoiceOver + contrast tool

**Verification after:** `node --import tsx --test` contract + `pnpm typecheck` + `axe` on home/district/temple/search + keyboard walkthrough (district→temple→drawer→back) + mobile `Saved` cross-surface check. Keep `dvara.locale` SSR and `worktree_isolation` when parallel.

---

*Document saved as single source of truth for styling — implement behind stable interfaces, delete mock fallbacks only after replacement verified (per `docs/superpowers/plans/2026-09-01-dvara-spec-plan-v2.md` §5). Assumptions noted inline; no invented paths.*

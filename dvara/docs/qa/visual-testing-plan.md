# Dvara Visual Testing Plan (executable)

Date: 2026-09-03. Infra: Playwright, 12 projects (chromium/firefox/webkit × V1 1440×900 / tablet 768×1024 /
V5 390×844). Dev server `:3000` reused. Captures → `docs/qa/runs/<run-id>/screenshots/`, naming via
`buildScreenshotFilename`, run manifest + index required. Specs: `captures` (evidence), `interactions`
(behavior), `regression` (baselines + exit gates). Waits: `waitForResponse(/api/v1/temples)` for data,
`toBeVisible` auto-retry; `waitForTimeout` banned except the documented 800ms settle.

## 0. Test data (live seed, verified 2026-09-03)

- Districts (26): `srikakulam vizianagaram parvathipuram-manyam alluri-sitarama-raju visakhapatnam
  anakapalli kakinada east-godavari konaseema eluru west-godavari ntr krishna palnadu guntur bapatla
  prakasam nellore tirupati chittoor annamayya ysr-kadapa nandyal kurnool anantapur sri-sathya-sai`
- Temples: `srisailam-bhramaramba-mallikarjuna-temple` (real, Nandyal),
  `synth-temple-10-ntr` (synthetic, exercises UUID-guard), `synth-temple-34-nandyal`.
- Known bad data: `tirumala-venkateswara` → 500 (no such slug; PUB-TMP-001 constant must change).
- Routes API: `/api/v1/routes` → `{"items":[]}` (empty; route-band renders static circuits).

## A. Atlas shell + map (`/` and `/andhra-pradesh`)

| ID | URL | Steps (exact selectors) | Expect |
|----|-----|-------------------------|--------|
| PUB-SHL-001 | `/` | 1. Assert `heading "Dvara"`, `searchbox "Search temple, deity, town, or district"`, `button "Filters"`, `button "Switch language"`, `button "Saved"` visible. 2. Full-page + viewport screenshots V1/V5. | Header complete, no overflow at 390px (search collapses per 767px query). |
| PUB-SHL-002 | `/andhra-pradesh` | 1. In `navigation "India states"`: label `36 States & UTs:` + 36 chips. 2. Assert `getComputedStyle(nav).flexWrap === "nowrap"`, single row of tops, `scrollWidth >= clientWidth`. 3. Click chip `Andhra Pradesh` → assert `aria-current="true"` + kumkum background. 4. Screenshot strip region V1/V5. | One scrollable row; active pill red; zero CSP console errors (regression: 120 violations pre-fix). |
| PUB-SHL-003 | `/` | Click `button "Switch language"` → assert `navigation "India states"` label flips EN↔తెలుగు, district `h2` shows `nameTe`, `button "Back to Andhra Pradesh"` label flips. Click again → back to EN. | No missing-label fallback text; screenshots both locales. |
| PUB-MAP-001 | `/` | 1. `waitForResponse(/api/v1/temples.*ok)`. 2. Assert `canvas` visible (WebGL path) + `region "Andhra Pradesh sacred geography, explore by district"`. 3. Screenshot map area V1/V5. | Choropleth + district labels render; canvas ≥1. |
| PUB-MAP-002 | `/` | Click `button "Zoom in"` twice → assert canvas transform/scale changes; `button "Zoom out"` → restores; `button` locate → map recenters (no throw). Screenshot after zoom-in. | Controls respond; no console errors. |
| PUB-MAP-003 | `/` | Block WebGL (`--disable-gpu` context or stub `getContext`→null) → assert `list "Districts list fallback from public-catalog-service"` with `button "Select <Name> district, N temples"` per district; click first → district focus engages. | Fallback path covers no-WebGL browsers. |
| PUB-DIS-001 | `/?district=nandyal` (deep-link) | 1. Assert `button "Back to Andhra Pradesh"` visible ≤10s. 2. Assert `heading "Nandyal"` non-empty (regression: nested-shape bug rendered empty `h2`). 3. Assert `region "District temple records"` + 4 `tab`s. | Heading text present; rail loads. |
| PUB-DIS-002 | `/` | Keyboard: Tab to `table "Districts — keyboard navigation"`, arrows move rows, Enter selects → same assertions as DIS-001. | Full keyboard operability. |
| PUB-DIS-003 | `/` | Click `button "Back to Andhra Pradesh"` (from district focus) → assert URL drops `?district=`, statewide map + strip restored, rail unmounted. | Back navigation (smoke covers). |
| PUB-RL-001 | `/?district=nandyal` | Assert rail cards show image + name + meta; click card `Srisailam Bhramaramba…` → `dialog "Temple information"` opens. Arrow keys move between `tab`s (4). Screenshot rail. | Selection + keyboard per protocol §6. |
| PUB-DRW-001 | `/?district=nandyal` (select temple) | Assert `dialog "Temple information"` with `heading` = temple name, `region "Temple setting, tradition, and locality"`, bookmark button; close → rail visible (smoke). States `dialog "Loading temple details"` (throttle network) and `dialog "Temple not found"` (bad id). | All three drawer states captured. |
| PUB-FLT-001 | `/` | Click `button "Toggle filters"` → `dialog "Filters"`: check `Vishnu` (Deity/Tradition) + `Hill` (Setting) + `Annadanam` (Facility) → assert rail count drops, URL gains params; `Clear` resets; `button "Close filters"` closes. Screenshot open sheet V1/V5. | 6 tradition / 5 setting / 4 facility options exact (§filters-sheet lines 5–27). |
| PUB-SAV-001 | `/` | Bookmark a temple → Saved button badge =1; open `complementary "Saved places"` → entry listed; `button "Remove saved temple"` → badge 0 + empty text. Reload → persists (localStorage); second tab → syncs (existing PUB-SAV-008..010). | Save/remove/persist/sync. |
| PUB-RTE-001 | `/andhra-pradesh` | `region "Sacred routes"`: 3 cards (Tirumala/Chittoor, Srisailam/Nallamala, Simhachalam/coast); click card → route detail `/andhra-pradesh/routes/[slug]` (currently API empty → static circuits render; assert no 500). | Cards navigate; empty-API honesty. |
| PUB-DOC-001 | `/` | Assert dock `26 districts`, `78 mapped temples`, legend `Mapped records per district Fewer→More`; screenshot dock V1/V5. | Counts match DB (never hard-coded). |

## B. Temple / search / saved / corrections / static

| ID | URL | Steps | Expect |
|----|-----|-------|--------|
| PUB-TMP-001 | `/andhra-pradesh/temples/srisailam-bhramaramba-mallikarjuna-temple` | 1. Assert `h1` = temple name + district link. 2. `tablist "Temple details"`: click tabs `overview→history→speciality→visit` → each `tabpanel` visible; keyboard: arrows move, Home/End jump (temple-view.tsx:322–371). 3. Screenshots per tab V1. | Tab contract exact; panels labelled `temple-panel-*`. NOTE: replace spec constant `tirumala-venkateswara` (500s, no such slug) with this slug. |
| PUB-TMP-002 | `/andhra-pradesh/temples/synth-temple-10-ntr` | Assert 200 + content (regression: UUID-guard 500). | Synthetic slugs render. |
| PUB-TMP-003 | `/andhra-pradesh/temples/does-not-exist-xyz` | Assert `notFound` page, status 404, no 500. | Unknown slug fails closed. |
| PUB-SRC-001 | `/search` | 1. Type `srisailam` → `waitForResponse(/api/v1/search)` → `list`/`listitem` results. 2. `button "Clear search input"` empties. 3. Type `zzz-no-match` → empty state text. 4. `status` live region announces counts. Screenshots each state. | Existing PUB-SRC-012..013 combobox semantics kept. |
| PUB-SRC-002 | `/` header | Click header `searchbox` → `SearchModal` opens; same assertions abbreviated; Esc closes, focus returns to trigger. | Modal + page parity. |
| PUB-SAV-002 | `/saved` | With 1 saved temple: `h1` + entry card; remove → empty text; sheet (`/`) and page agree after reload. | Sheet/page parity (extends smoke SAV-008..010). |
| PUB-COR-001 | `/corrections` | Fill selects+inputs+`textarea` (7 labelled fields), check `consent-check`, submit → success toast/state; submit empty → inline validation errors; screenshot filled + errors V1. | No silent 400s; errors adjacent to fields. |
| PUB-STA-001 | `/about` `/methodology` `/privacy` `/terms` | Load each; assert single `h1`, no horizontal overflow at 390px (`scrollWidth <= clientWidth`); screenshot V1+V5. | Static pages render clean. |

## C. Admin (`/admin/*`, session fixture required — never real creds)

Guard case first: `ADM-GRD-001` — logged-out GET `/admin` and `/admin/temples` → redirect to login (no table flash);
screenshot login V1/V5.

| ID | URL | Steps | Expect |
|----|-----|-------|--------|
| ADM-DSH-001 | `/admin` | Assert dashboard cards/headings load; screenshot V1. | No 500 with fresh DB. |
| ADM-TMP-001 | `/admin/temples` | 1. Table renders (1819-line page: search input + district/deity/tradition/status filters + sort). 2. Type query → rows filter. 3. Screenshot table + filtered V1. | Filter combinatorial (matches `filteredTemples` memo). |
| ADM-TMP-002 | `/admin/temples/new` | Submit empty → validation errors; fill required + submit → draft created (delete after); screenshot form V1. | 1020-line form covered. |
| ADM-TMP-003 | `/admin/temples/[id]` (use synth id from API) | Edit name → save → status badge; Publish → `published`, Unpublish → draft; Revisions section lists entry; screenshot. | Publish/unpublish round-trip. |
| ADM-COR-001 | `/admin/corrections` | Approve one fixture correction → disappears from queue; Reject → same; screenshot queue V1. | 660-line queue. |
| ADM-ING-001 | `/admin/ingest` | Click `Trigger all (weekly sweep)` → progress state appears; do NOT await completion (long job); screenshot idle + running. | Trigger acknowledged, no double-submit. |
| ADM-MED-001 | `/admin/media` | Table loads; filter; screenshot V1. | 785-line page. |
| ADM-RTE-001 | `/admin/routes` | Table loads; open route; screenshot V1. | 763-line page. |
| ADM-DIS-001 | `/admin/districts` | Table of 26; screenshot V1. | Counts agree with public dock. |
| ADM-SRC-001 | `/admin/sources` | Table loads; screenshot V1. | 634-line page. |
| ADM-SET-001 | `/admin/settings` | Change a setting → save → reload persists; screenshot V1. | 115-line form. |
| ADM-USR-001 | `/admin/users` | Roles table; screenshot V1. | 169-line page. |
| ADM-AUD-001 | `/admin/audit` | Table loads after performing an admin action above → new row appears; screenshot V1. | Audit trail writes. |

## D. Matrix, commands, exit criteria

- Viewports: V1 1440×900 (primary evidence), 768×1024 (1023px/767px breakpoints), V5 390×844 (strip
  scroll, sheet overlays, dock stacking). Browsers: chromium locally; firefox+webkit via
  `pnpm exec playwright install` and CI e2e-shard.
- Commands: `VISUAL_RUN_ID=snapshot-$(date +%F)-local pnpm exec playwright test --project=B1-chromium-V1-1440x900
  tests/visual/captures.spec.ts -g "<case>"`; interactions/regression suites unfiltered for gates.
- Per-case: screenshot→run dir+attach; console errors appended soft to `console-errors.txt`; baseline compare
  only when `tests/visual/__screenshots__/<file>` exists (`maxDiffPixelRatio 0.02`).
- Exit: required PNGs at V1+V5 present; zero console errors/hydration warnings; golden hash-identity;
  manifest+index exist; `pnpm lint` 0 errors; `tsc` 0 errors in `src/`.
- Quirks (no re-file): `fullPage:true` includes off-canvas sheets (translateX ±105%) — viewport shots govern.
- Baseline 2026-09-03 (`snapshot-2026-09-03-local`): 5 PNGs green post-CSP-fix, smoke 3/3, build exit 0.
  Open after this plan: TMP slug constant swap, firefox/webkit local runs, §C captures (13), promotion
  via `pnpm test:visual:update`.

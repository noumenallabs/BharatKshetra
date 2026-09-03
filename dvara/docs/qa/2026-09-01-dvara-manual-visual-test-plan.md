# Dvara Manual Visual QA Execution Plan

> **For Luna:** Execute this plan as a manual tester against one immutable build. Do not implement fixes during the test run. Record defects, preserve evidence, then hand the report back for a separate implementation pass.

**Goal:** Prove every specified Dvara public and editorial interaction, visual state, responsive layout, keyboard path, persistence path, and failure state, with reproducible evidence.

**Authority:** `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-application-spec.md`

**Current static audit:** `docs/reviews/2026-09-01-dvara-spec-re-audit.md`

**Release checklist:** `docs/release/public-beta-evidence.md`

**Important:** The current static verdict is RED. Manual QA must not convert a known mock, local-storage, placeholder, or unimplemented path into a pass merely because it looks functional.

---

## 1. Rules for the Test Run

1. Test one immutable commit/build only. Record commit SHA, build ID, base URL, database snapshot ID, seed/import version, browser versions, operating system, date, and tester.
2. Use a real PostgreSQL/PostGIS environment with admitted QA records. Do not test release claims against mock modules, `DataStore`, or browser-local admin fixtures.
3. Use real OIDC test accounts. `ALLOW_DEV_BYPASS` must be unset or `false`.
4. Start every major journey from a clean browser profile. Record exceptions.
5. Keep DevTools Console and Network panels open. Preserve unexpected console errors, failed requests, redirects, response codes, and response bodies.
6. Take a screenshot before and after every action that creates a distinct visible state. For nonvisual actions, retain network, storage, database, or audit evidence.
7. Never mark a case passed from source inspection alone.
8. Never silently skip a step. Use `PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`, with a reason.
9. A toast is not proof of a mutation. Confirm network response, reload persistence, database state, revision/audit record, and cross-session visibility.
10. Stop the release decision immediately for any P0 or P1 defect, unpublished-data leak, permission bypass, invented factual content, lost edit, or inaccessible critical workflow.

## 2. Required Output

Create this run folder:

```text
docs/qa/runs/YYYY-MM-DD-<short-sha>/
  manual-visual-report.md
  environment.md
  coverage-inventory.csv
  interaction-ledger.csv
  screenshot-index.md
  analytics-events.csv
  performance-results.md
  observability-results.md
  coverage-reconciliation.md
  console-errors.txt
  network-failures.txt
  screenshots/
    public/
    admin/
    accessibility/
    responsive/
    failures/
```

`interaction-ledger.csv` columns:

```text
case_id,requirement,route,viewport,browser,persona,precondition,action,expected,actual,status,evidence,defect_id,notes
```

`coverage-inventory.csv` columns:

```text
inventory_id,route,template,control_or_state,source_file,visible_label,accessible_name,input_method,persistent,required_case_id,status
```

Before testing, Luna must inventory every rendered link, button, input, select, tab, menu item, map control, marker, row action, bulk action, dialog action, keyboard shortcut, and conditional state. Assign one unique test-case ID to every atomic interaction. The case ranges in sections 18 and 19 are namespaces, not permission to combine multiple interactions into one result.

Screenshot filename:

```text
<case-id>__<browser>__<viewport>__<state>__<result>.png
```

Example:

```text
PUB-ATL-014__chromium__390x844__filters-open__pass.png
```

Each defect must contain:

- Defect ID and severity.
- Spec section and test-case ID.
- Exact route, build, browser, viewport, persona, and data record.
- Preconditions and numbered reproduction steps.
- Expected result and actual result.
- Screenshot or video plus Console/Network evidence.
- Whether reload, new tab, another role, or another browser reproduces it.
- Factual/data-risk assessment.

## 3. Severity and Exit Rules

| Severity | Definition | Examples |
|---|---|---|
| P0 | Security, privacy, data integrity, publication, or factual-safety failure | Auth bypass, unpublished data public, lost edits, invented factual guidance |
| P1 | Critical journey unusable or inaccessible | Map/search unusable, publish flow broken, mobile overlap blocks action |
| P2 | Material but recoverable defect | Wrong state restoration, broken secondary action, major visual inconsistency |
| P3 | Minor polish defect | Small alignment, isolated copy, nonblocking hover mismatch |

Release exit criteria:

- Zero open P0 and P1 defects.
- Every case in this plan is `PASS`; no `BLOCKED` or `NOT RUN`.
- P2 defects are fixed or explicitly accepted by named product and engineering owners.
- Required screenshots exist at desktop and mobile for every distinct state.
- No unexpected console error, hydration warning, failed first-party request, mixed content, or broken image.
- All state-changing admin actions survive reload and create the required revision/audit evidence.
- Results are linked from `docs/release/public-beta-evidence.md`; unchecked boxes remain unchecked otherwise.

## 4. Test Matrix

### Browsers

| ID | Browser | Required scope |
|---|---|---|
| B1 | Current stable Chromium | Full plan |
| B2 | Current stable Firefox | Public journeys, auth, record editing, publish, responsive, accessibility |
| B3 | Current stable WebKit/Safari | Public journeys, auth, saved state, forms, responsive |

### Viewports

| ID | Size | Required scope |
|---|---|---|
| V1 | 1440x900 | Full desktop plan |
| V2 | 1280x800 | Dense laptop and admin tables/forms |
| V3 | 1024x768 | Tablet landscape and breakpoint boundaries |
| V4 | 768x1024 | Tablet portrait |
| V5 | 390x844 | Primary mobile |
| V6 | 360x800 | Narrow mobile |
| V7 | 320x568 | Minimum supported reflow stress |

Also test V1 at 200% browser zoom and V5 with larger text. Test portrait and landscape where controls, sheets, drawers, or virtual keyboard behavior changes.

### Personas

| ID | Persona | Required proof |
|---|---|---|
| U0 | Anonymous public visitor | Public access; admin denial |
| U1 | Researcher | Draft/source/media permissions only |
| U2 | Translator | Translation permissions only |
| U3 | Editor | Editorial review and correction triage |
| U4 | Fact-checker | Fact-check actions and restricted correction PII |
| U5 | Publisher | Publish/unpublish and correction acceptance |
| U6 | Administrator | User, role, settings, and full operational access |
| U7 | Disabled or inactive admin | Denied despite valid-looking cookie |
| U8 | Expired, idle, and stale-recent-auth sessions | Correct reauthentication behavior |

### Required QA Records

Create and document stable IDs for:

- One fully sourced flagship in `ready_to_publish`.
- One published flagship with English and Telugu.
- One published standard record with no media.
- One published record with verified visit data.
- One published record with stale visit data.
- One published record with unknown visit and accessibility data.
- One published record with a disputed historical claim.
- One approximate-coordinate record and one record without public coordinates.
- One draft, `needs_sources`, editorial-review, fact-check, correction-required, and archived record.
- One renamed slug with redirect and one removed record that must return `410`.
- Three published routes with ordered stops.
- Corrections in every workflow state, including one with contact email older than 180 days.
- Approved, pending, rejected, expired-rights, and withdrawn media.
- Two editors opening the same revision for conflict testing.

## 5. Gate 0: Environment and Data Integrity

Do not begin visual acceptance until all Gate 0 cases pass.

| Case | Steps | Expected evidence |
|---|---|---|
| G0-001 | Record commit, build, URL, database, and browser versions. | `environment.md` is complete. |
| G0-002 | Confirm production-like env has `ALLOW_DEV_BYPASS` absent/false. | Config evidence without secret values. |
| G0-003 | Sign in through OIDC as each persona; sign out after each. | Redirect/callback/session evidence; no bypass. |
| G0-004 | Query admitted counts from PostgreSQL. | 26 districts, at least 75 published temples, at least two per district, at least 10 qualified flagships, and 3 published routes. |
| G0-005 | Sample revision, source, claim, media-rights, review, translation, and audit rows. | Referentially complete records, not CSV labels. |
| G0-006 | Compare API, state page, district page, map, search, and sitemap counts. | One consistent published count source. |
| G0-007 | Inspect Network while opening home, search, saved, route, and admin pages. | No fixture-only or browser-only authority; expected APIs are called. |
| G0-008 | Change an admin record, reload, open a new profile, and query the database. | Durable API-backed mutation with audit evidence. |
| G0-009 | Open public pages for draft/archived records. | Draft is `404`; removed record follows redirect or returns `410` as specified. |
| G0-010 | Capture clean Console/Network baseline. | No unexpected errors or failed required assets. |
| G0-011 | Inventory all routes under `src/app`, all interactive controls under `src/app` and `src/components`, and all spec routes. | `coverage-inventory.csv` maps every route/control/state to a unique case ID. |
| G0-012 | Compare the running DOM at desktop and mobile against the source inventory after opening every conditional menu, drawer, tab, row menu, and dialog. | No visible or keyboard-operable control is absent from the inventory. |
| G0-013 | Compare the route inventory with spec sections 7, 9, and 10 and record extra/missing routes. | Every required route exists; every extra route has an approved purpose and access/indexing policy. |

If G0-003, G0-004, G0-007, G0-008, G0-011, G0-012, or G0-013 fails, record a P0 and stop release acceptance. UI exploration may continue only as defect discovery, not acceptance.

## 6. Global Interaction Protocol

Apply this protocol to every interactive control:

1. Verify default, hover, focus-visible, active/pressed, disabled, loading, success, and error states where applicable.
2. Activate by pointer and by keyboard. Buttons must work with Enter/Space; links with Enter; tabs with the expected arrow-key model.
3. Verify focus is visible and does not move unexpectedly.
4. For overlays: verify open, scroll lock, initial focus, focus containment, Escape, backdrop close only when intended, close button, and focus return.
5. Trigger the control twice rapidly. No duplicate mutation, duplicated toast, or corrupted state.
6. Resize while the state is open. No clipping, lost action, or inaccessible content.
7. Reload after every persistent action. Open a second tab where synchronization is required.
8. Use browser Back and Forward after every URL-changing action.
9. Verify all loading, empty, partial, long-content, validation, permission-denied, network-error, and retry states.
10. Check Console and Network after each journey.

## 7. Public Shell and Navigation

Run on V1, V4, V5, and V7; repeat core navigation on B2 and B3.

| Case | Interaction | Expected |
|---|---|---|
| PUB-NAV-001 | Load `/` fresh. | Correct brand, published counts, map, no overlap/layout shift, no mock fallback. |
| PUB-NAV-002 | Use skip link as first keyboard action. | Focus moves to meaningful main content; content is not bypassed by an empty target. |
| PUB-NAV-003 | Activate logo/home link from every public route. | Canonical `/`, correct focus/scroll restoration. |
| PUB-NAV-004 | Open every desktop nav link. | Correct route, current-page state, no dead link. |
| PUB-NAV-005 | Open/close mobile menu by pointer, Enter, Space, Escape, and outside click. | Correct focus, scroll, aria state, and no overlap. |
| PUB-NAV-006 | Open global search by button and Cmd/Ctrl+K. | One dialog, focused input, background inert, Escape returns focus. |
| PUB-NAV-007 | Toggle English/Telugu, navigate, reload, and open new tab. | Text, `<html lang>`, URL/cookie, and persistence remain consistent for 180 days. |
| PUB-NAV-008 | Open saved places from the header at counts 0, 1, and 10+. | Count, empty/populated states, focus, and sheet sizing are correct. |
| PUB-NAV-009 | Traverse footer links and external links. | Correct destinations; external behavior and accessible names are clear. |
| PUB-NAV-010 | Tab through the entire shell. | Logical order, no traps, no hidden focus, no unreachable control. |

Mandatory screenshots: desktop and mobile home; mobile menu open; search dialog open; Telugu shell; saved empty and populated.

## 8. Home Composition and Duplicate Public Controls

The current implementation exposes additional home-specific controls outside the canonical atlas shell. Test them until they are removed or formally reconciled with the specification.

| Case | Interaction | Expected |
|---|---|---|
| PUB-HOM-001 | Activate each hero call to action by pointer and keyboard. | Correct atlas/circuit destination, view state, focus, and scroll position. |
| PUB-HOM-002 | Use home search, clear button, mobile filter expansion, and every district/deity/dynasty/setting/sort option. | Results, active chips, count, map/grid, and clear behavior remain synchronized. |
| PUB-HOM-003 | Switch Split, Map, and Grid views repeatedly and at every viewport. | Selected state is visible and announced; content does not disappear, overlap, or reset unexpectedly. |
| PUB-HOM-004 | Toggle every district-region selector and activate district cards by card surface and explicit link. | Same canonical district result, no nested-control double activation, and correct focus/history. |
| PUB-HOM-005 | Activate temple cards, card save buttons, and story drawer actions. | Card and nested save actions are distinct; drawer, canonical link, save, share, correction, and close work. |
| PUB-HOM-006 | Use map zoom, reset, marker, district, tooltip, and sacred-river layer controls. | Map and non-map alternatives remain synchronized; layer state is visible and accessible. |
| PUB-HOM-007 | Select each curated circuit, each waypoint, Add all, and Explore on map. | Route selection, waypoint detail, saved IDs, and target map state are exact and idempotent. |
| PUB-HOM-008 | Compare Navbar/SearchModal/SavedPlacesDrawer behavior with atlas AppHeader/search/saved sheets. | One coherent contract for language, saved state, search, focus, labels, storage, and persistence. |
| PUB-HOM-009 | Reload and use Back/Forward after every home view/filter/district/temple/circuit change. | Durable state follows the approved URL/storage contract without fixture-only recovery. |
| PUB-HOM-010 | Test home with zero, partial, expected, and failed API data. | No hard-coded or mock count survives a real empty/error response; state is honest and usable. |

Mandatory screenshots: hero, every view mode, expanded mobile filters, each region state, selected card/drawer, river layer on/off, each circuit, and all zero/partial/error states at V1 and V5.

## 9. Atlas, Map, District, Drawer, and Filters

| Case | Interaction | Expected |
|---|---|---|
| PUB-ATL-001 | Load statewide atlas with no query. | All 26 admitted districts appear; published wording and counts are consistent. |
| PUB-ATL-002 | Hover each choropleth class and representative districts. | Tooltip is readable, anchored, not clipped, and has accurate count/name. |
| PUB-ATL-003 | Select a district by map pointer. | Map focuses, district rail opens, URL updates canonically, count is accurate. |
| PUB-ATL-004 | Select the same district from keyboard fallback/list. | Same result as pointer; no map-only information loss. |
| PUB-ATL-005 | Use zoom in, zoom out, wheel/pinch, pan, and reset. | Stable controls, bounds, no page-scroll conflict, reset restores state. |
| PUB-ATL-006 | Select a temple marker and clustered marker if present. | Correct temple opens; cluster behavior is understandable and keyboard-equivalent. |
| PUB-ATL-007 | Select each temple in the district rail. | Selection, map marker, drawer, URL, and active item stay synchronized. |
| PUB-ATL-008 | Use Back to state, drawer close, Escape, and browser Back. | Each reverses exactly one state and restores focus/camera correctly. |
| PUB-ATL-009 | Open Overview, History, Speciality, and Visit tabs by pointer and keyboard. | Correct panel/ARIA state; no stale content or focus loss. |
| PUB-ATL-010 | Save and unsave from drawer. | Header count, saved sheet, storage object, and other tabs update once. |
| PUB-ATL-011 | Trigger share/copy and unsupported Clipboard fallback. | Canonical URL copied; success and failure feedback is accurate. |
| PUB-ATL-012 | Open route action from temple drawer; confirm/cancel. | Route membership and destination are accurate; dialog behavior is accessible. |
| PUB-ATL-013 | Open each sacred-route band item. | Correct published route/stops; selected map state is coherent. |
| PUB-ATL-014 | Open Filters and toggle every tradition option individually. | Results/count/map/URL update; unchecked restoration works. |
| PUB-ATL-015 | Toggle every setting option individually. | Same contract as PUB-ATL-014. |
| PUB-ATL-016 | Toggle every facility option individually. | Only explicitly supported facilities match; unknown does not pass. |
| PUB-ATL-017 | Combine one, two, and three filter groups. | AND/OR behavior matches spec and URL serialization is stable. |
| PUB-ATL-018 | Clear one filter and Clear all. | State, count, URL, rail, and map restore predictably. |
| PUB-ATL-019 | Reload and share filtered district/temple URLs. | Selected district, temple, filters, tab, and supported camera state restore. |
| PUB-ATL-020 | Use Back/Forward through map, district, temple, tab, and filter history. | No skipped, duplicated, or stale states. |
| PUB-ATL-021 | Force tile/style/network failure. | Accessible district list remains usable; error is clear; no blank primary experience. |
| PUB-ATL-022 | Test 0, 1, 40, 41, and dense marker data. | Empty, individual, and clustering thresholds work without overlap. |
| PUB-ATL-023 | Resize every open rail/drawer/sheet state V1 to V7. | No occluded action, accidental close, or inaccessible scroll region. |
| PUB-ATL-024 | Inspect the information dock at V1-V7, including 826x768. | District count, mapped count, prose, and five-step legend stay collision-free within the specified 66/92 px limits. |
| PUB-ATL-025 | Focus and activate representative markers for every setting. | Correct icon, 30-34 px stable size, tooltip, non-color selected state, one reduced-motion-safe pulse, and list parity. |
| PUB-ATL-026 | Inspect district detail content and boundary metadata. | Overview, names, count, settings, active filters, coverage note, and last boundary review date use admitted data. |

Mandatory screenshots: statewide map; tooltip; district focus; rail; each drawer tab; filters empty/combined/no-results; saved sheet; route overlay; dense cluster; map-failure fallback; each on V1 and V5 where materially different.

## 10. Search

Test global search dialog and `/search`.

| Case | Interaction | Expected |
|---|---|---|
| PUB-SRC-001 | Submit empty query and whitespace. | No request or valid empty state; no confusing error. |
| PUB-SRC-002 | Search exact English temple, Telugu temple, district, alias, deity, locality, and route. | Correct ranked published results only. |
| PUB-SRC-003 | Search mixed case, accents, partial term, prefix, and typo. | Ranking and normalization meet spec; no unpublished result. |
| PUB-SRC-004 | Enter 1, 100, and 101 characters plus punctuation/HTML-like text. | Limits and escaping are correct; no injection or layout break. |
| PUB-SRC-005 | Change every result-type filter. | Result set, count, URL, and selected styling are correct. |
| PUB-SRC-006 | Change every setting filter and combine with type/query. | Stable deterministic filtering; unsupported combinations explain zero results. |
| PUB-SRC-007 | Clear input, clear individual filters, and Clear all. | Correct state and URL. |
| PUB-SRC-008 | Keyboard traverse results and activate selection. | Logical order, visible focus, correct destination. |
| PUB-SRC-009 | Reload, copy URL, Back, and Forward through query/filter changes. | Exact state restores without loops or lost characters. |
| PUB-SRC-010 | Simulate slow, `429`, `500`, and offline search. | Loading, retry, rate-limit, and failure states are distinct and accessible. |
| PUB-SRC-011 | Verify pagination/cursor with more than one result page. | No duplicates/skips; terminal state is correct. |
| PUB-SRC-012 | Type one character and continue typing in global autocomplete. | Opens after one character, contains at most six typed results, highlights the matched field, and uses current filters. |
| PUB-SRC-013 | Use Arrow Up/Down, Enter, Escape, and View all results. | Combobox/listbox semantics, wrap behavior, destination, close, and full-results query are correct. |
| PUB-SRC-014 | Compare exact name, alternate name, prefix, locality/deity, typo, and prominence ties. | Ranking follows the required order; prominence never defeats a clearly better text match. |

Mandatory screenshots: search initial, mixed results, Telugu results, filtered results, no results, validation error, loading, rate-limited, offline, mobile keyboard-open state.

## 11. Canonical Temple Page

Run every case against flagship, standard, stale, unknown, disputed, no-media, approximate-coordinate, and Telugu records.

| Case | Interaction | Expected |
|---|---|---|
| PUB-TMP-001 | Deep-link to each record. | Server-rendered published content, correct canonical metadata, no mock values. |
| PUB-TMP-002 | Use district breadcrumb and home link. | Correct canonical destinations and focus/scroll behavior. |
| PUB-TMP-003 | Toggle language and reload. | Complete translated fields or explicit fallback labels; no mixed unexplained locale. |
| PUB-TMP-004 | Open all four tabs by pointer and keyboard. | Correct panel, tab state, focus, and URL/history behavior. |
| PUB-TMP-005 | Inspect every historical claim. | Evidence class, source, confidence, dispute status, and uncertainty are explicit. |
| PUB-TMP-006 | Inspect verified, stale, disputed, and unknown visit data. | No invented timing, transport, attire, accessibility, or verification claim. |
| PUB-TMP-007 | Save/unsave and verify header, drawer, saved page, reload, and second tab. | One canonical saved record; no duplicate ID/slug entry. |
| PUB-TMP-008 | Share/copy with Clipboard success and denial. | Canonical link and honest feedback. |
| PUB-TMP-009 | Open map directions only where coordinates are public. | Correct coordinates; absent/approximate state is explained. |
| PUB-TMP-010 | Open correction form from temple page. | Correct temple preselection with canonical ID/slug. |
| PUB-TMP-011 | Test long names, Telugu, long citations, no image, broken image, and 10+ claims. | No clipping, overflow, blank panel, or inaccessible content. |
| PUB-TMP-012 | Open draft, changed slug, and removed slug. | `404`, permanent redirect, and `410` behavior match policy. |
| PUB-TMP-013 | Scroll and switch all tabs while inspecting the source-status footer. | Source status stays present, uses the required public label, and never overstates review/freshness. |
| PUB-TMP-014 | Disable JavaScript and open the canonical page directly. | Core published content, metadata, navigation, and source status remain server rendered and usable. |

Mandatory screenshots: each tab, each evidence/freshness state, no-media state, Telugu, long-content stress, save confirmation, share feedback, `404`, redirect destination, and `410`.

## 12. Saved Places

| Case | Interaction | Expected |
|---|---|---|
| PUB-SAV-001 | Open with no saved records. | Clear empty state and return-to-atlas action. |
| PUB-SAV-002 | Save one temple from map and one from canonical page. | Exactly two unique records in specified order. |
| PUB-SAV-003 | Reorder first/middle/last items using all available controls. | Order persists after reload and across tabs. |
| PUB-SAV-004 | Add, edit, empty, and remove notes; enter long Telugu and multiline text. | Notes persist safely and fit visually. |
| PUB-SAV-005 | Remove one record and undo if offered. | Exact record removed; similarly named/ID records remain. |
| PUB-SAV-006 | Clear all; cancel and confirm. | Cancel preserves; confirm clears IDs and notes everywhere. |
| PUB-SAV-007 | Export JSON/Markdown, print, copy/share, and Google Maps itinerary. | Correct order/content, safe filename, canonical links, and honest failures. |
| PUB-SAV-008 | Seed legacy keys, reload, and inspect migration. | One-time migration to `dvara.saved-temple-ids.v1` with `{version: 1, templeIds, updatedAt}`; no legacy writes afterward. Any notes/order extension uses an approved compatible contract rather than silently changing this schema. |
| PUB-SAV-009 | Seed corrupt/oversized storage and missing/unpublished IDs. | Safe recovery, no crash or hidden data leak. |
| PUB-SAV-010 | Modify saved state in a second tab. | Cross-tab update without duplication or oscillation. |
| PUB-SAV-011 | Deny local storage and Clipboard APIs. | Graceful behavior and truthful feedback. |

Mandatory screenshots: empty, populated, reordered, note editing, clear confirmation, export/share feedback, corrupt recovery, and V5 drawer/page.

## 13. Sacred Routes

Run all three published routes.

| Case | Interaction | Expected |
|---|---|---|
| PUB-RTE-001 | Deep-link and verify title, theme, span, duration, caveat, line label, and ordered stops. | Published API data only; all stop order and content correct. |
| PUB-RTE-002 | Toggle language and reload. | Locale persists and fallbacks are explicit. |
| PUB-RTE-003 | Save all waypoints twice. | Idempotent canonical saved IDs; no legacy key write. |
| PUB-RTE-004 | Share/copy route. | Canonical URL and feedback. |
| PUB-RTE-005 | Print itinerary in preview. | No clipped stops, hidden attribution, controls, or blank pages. |
| PUB-RTE-006 | Open each temple and external directions link. | Correct destination and coordinates. |
| PUB-RTE-007 | Test route with unavailable/unpublished stop. | Public route does not leak it; gap is explained or publication is blocked. |
| PUB-RTE-008 | Test long Telugu stop notes and narrow mobile. | Readable sequence and no horizontal overflow. |

Mandatory screenshots: each route desktop, one route mobile, Telugu, saved-all feedback, print preview, unavailable-stop handling.

## 14. Corrections and Public Forms

| Case | Interaction | Expected |
|---|---|---|
| PUB-COR-001 | Open directly and from temple deep link. | Correct blank/prefilled state and canonical temple identity. |
| PUB-COR-002 | Submit every required field empty. | Field-specific accessible errors; focus moves to first invalid field. |
| PUB-COR-003 | Test malformed email, 9/10-character correction, 100-character boundaries, and oversized text. | Client/server limits agree; safe escaped rendering. |
| PUB-COR-004 | Select every correction category. | Correct value submitted and later visible in admin. |
| PUB-COR-005 | Toggle consent off/on and inspect request payload. | Submit disabled when off; explicit `consentGiven: true` sent when on. |
| PUB-COR-006 | Submit valid correction once and double-click. | One `202`, one ID, one database row, one success state. |
| PUB-COR-007 | Simulate `400`, `413`, `429`, `500`, timeout, and offline. | Distinct actionable errors; entered data is retained. |
| PUB-COR-008 | Inspect network, logs, analytics, and public responses. | Email/text are not leaked or logged. |
| PUB-COR-009 | Complete admin lifecycle and 180-day purge scenario. | Status, audit, revision link, and email purge match policy. |
| PUB-COR-010 | Fill the honeypot and cross the configured abuse threshold. | Honeypot submission is rejected safely; CAPTCHA appears only after the threshold and remains accessible. |
| PUB-COR-011 | Verify the successful acknowledgment verbatim. | `Thank you. An editor will review this suggestion and its source.` appears once and survives no accidental resubmit. |

Mandatory screenshots: blank, each validation class, consent disabled, submitting, success, rate-limited, server error, mobile keyboard-open state.

## 15. Static, Legal, SEO, and Error Pages

Routes: `/about`, `/methodology`, `/privacy`, `/terms`, unknown route, canonical `404`, `410`.

| Case | Interaction | Expected |
|---|---|---|
| PUB-STA-001 | Open every route desktop/mobile and traverse all links. | Complete content, no broken links or overflow. |
| PUB-STA-002 | Compare methodology/source labels with public claim rendering. | Terminology and evidence classes match the spec. |
| PUB-STA-003 | Compare privacy text to actual cookie/storage/telemetry/correction behavior. | Exact current keys and retention; no unsupported claim. |
| PUB-STA-004 | Inspect title, description, canonical, alternates, Open Graph, robots, and structured data. | Published-data-derived, unique, valid, and policy-compliant. |
| PUB-STA-005 | Inspect sitemap for all published pages and `lastModified`. | Complete pagination/export; no draft/archived records or current-time placeholders. |
| PUB-STA-006 | Test unknown, draft, renamed, and removed URLs. | Distinct `404`, permanent redirect, and `410` outcomes. |
| PUB-STA-007 | Inspect robots directives for every public/admin/preview/search/filtered route. | Published canonicals and methodology are indexable; search, filters, previews, admin, and corrections follow the spec's noindex/canonical policy. |

## 16. Authentication, Session, and RBAC

| Case | Interaction | Expected |
|---|---|---|
| ADM-AUTH-001 | Open `/admin` anonymously. | Redirect to real OIDC sign-in; callback returns to intended route. |
| ADM-AUTH-002 | Cancel/deny OIDC, use invalid state/nonce, and trigger provider error. | Safe error page; no session; no sensitive detail. |
| ADM-AUTH-003 | Sign in and sign out. | Secure cookie policy, session persistence, and complete invalidation. |
| ADM-AUTH-004 | Use fake, altered, expired, inactive-user, and deleted-session cookies. | UI and API deny; no cookie-presence bypass. |
| ADM-AUTH-005 | Wait/advance 30-minute idle and eight-hour max. | Reauthentication at exact policy boundary. |
| ADM-AUTH-006 | Attempt publish/unpublish after recent-auth window. | Sensitive action blocked until real reauthentication. |
| ADM-AUTH-007 | Run every admin nav/API action as U1-U6. | UI visibility and server `401/403` agree with role matrix. |
| ADM-AUTH-008 | Attempt self-escalation, direct API calls, changed request bodies, and hidden-button actions. | Server denies independently of UI. |
| ADM-AUTH-009 | Open two accounts in separate profiles. | Sessions and data do not cross-contaminate. |

Mandatory screenshots: OIDC sign-in, provider error, anonymous denial, forbidden action, expired session, reauthentication, and representative navigation for every role.

## 17. Admin Shell and Dashboard

| Case | Interaction | Expected |
|---|---|---|
| ADM-SHL-001 | Load `/admin` V1/V2/V5. | Metrics use PostgreSQL; no local fixture counts; no overlap. |
| ADM-SHL-002 | Open every sidebar item and dashboard quick action. | Correct route/current state; browser history works. |
| ADM-SHL-003 | Open/close mobile navigation by pointer/keyboard/Escape. | Accessible focus and scroll behavior. |
| ADM-SHL-004 | Trigger and dismiss success/error/info toasts. | Announced, nonblocking, no content shift, no duplicate. |
| ADM-SHL-005 | Verify no “reset seed data” control exists in production. | No destructive browser-local reset path. |
| ADM-SHL-006 | Refresh every admin route and open in a new tab. | Durable consistent state and authorization. |
| ADM-SHL-007 | Exercise every dashboard queue, table row, filter, empty state, and metric link. | Workflow, stale visit, rights, correction, translation, coverage, duplicate, import, and publish data is accurate and actionable. |

## 18. Admin Temples and Editorial Workflow

Before execution, expand each case family below into one uniquely numbered ledger case per bullet, field, option, role, transition, boundary value, error state, and dialog action. A family cannot pass as one aggregate row.

### List and Bulk Behavior

- Search by English, Telugu, deity, district, locality, and slug.
- Use every district, deity, status, and sort filter individually and in combination.
- Clear each filter and all filters.
- Test zero, one, many, and paginated results.
- Select one, many, all-on-page, and all-results if supported.
- Exercise each bulk action, cancel/confirm, partial failure, and forbidden-role behavior.
- Open edit by row, keyboard, deep link, and new-tab.
- Verify status cannot be changed directly outside workflow actions.
- Verify deleted/archived records and stale list rows.

Cases: `ADM-TMP-001` through `ADM-TMP-010`. Capture list default, filtered, empty, selected/bulk, loading, error, and mobile states.

### Create and Edit Every Field

For both `/admin/temples/new` and `/admin/temples/{id}`:

1. Open every tab/section by pointer and keyboard.
2. Test English/Telugu name and locality, district, deity, tradition, dynasty, architecture, century text/year, setting, latitude/longitude, overview, Sthala Purana, tree, tirtha, highlights, inscriptions/claims, schedule, attire, rail, airport, facilities, accessibility, media URL, sources, and tags.
3. For repeaters, add first/middle/last, edit, reorder if supported, remove, cancel, and restore.
4. Test required, min/max, Unicode/Telugu, long text, whitespace, duplicate slug, invalid URL, invalid date, invalid coordinates, boundary mismatch, and unsafe rich text.
5. Verify autosave indicator, explicit save, dirty warning, navigation cancel/confirm, failed save retry, offline recovery, and reload persistence.
6. Open the same revision in two profiles; save A, then save B. Require `412` and a usable compare/reload/merge choice.
7. Preview draft and compare with published revision. Draft must not become publicly accessible.
8. Inspect revision history, diff, actor, time, reason, and restore-as-new-draft.

Cases: `ADM-TMP-011` through `ADM-TMP-030`. Capture every tab, every validation class, autosave states, conflict, preview, comparison, revision history, and restore confirmation at V1 and V5.

### Workflow Transitions

Execute every allowed edge and representative forbidden edge from spec section 10.2:

```text
draft
needs_sources
ready_for_editorial_review
in_editorial_review
ready_for_fact_check
in_fact_check
ready_to_publish
published
correction_required
archived
```

For each transition:

- Use the correct persona and then an incorrect persona.
- Require reason where specified.
- Confirm current state, allowed next states, and no direct arbitrary status edit.
- Verify database state, immutable revision where required, review decision, actor, audit event, and queued jobs.
- Reload public/admin pages and verify visibility.

Publishing negative cases must include missing identity, district, coordinates, boundary validity, English name/summary, tradition, setting, admissible source, claim citation/evidence class, oral provenance, image alt/rights/moderation/expiry, fact-check approval, unresolved correction, duplicate slug, material historical change, and flagship separation of duties.

Cases: `ADM-WKF-001` through `ADM-WKF-025`. Capture each dialog, each gate summary, publish success, unpublish, correction-required, archive, restore, and forbidden action.

## 19. Other Admin Modules

Before execution, expand every module family below into atomic cases in `coverage-inventory.csv`. Each visible option and each negative state needs its own result and evidence.

### Districts: `ADM-DST-001` to `ADM-DST-010`

- Search, region filter, clear, open edit, cancel, save, validation, long Telugu, rivers, summaries, historical significance.
- Verify boundary source/version/license/checksum/effective date and map geometry.
- Confirm count changes only from published records and persist after reload.
- Test forbidden roles and database/network failure.

### Routes: `ADM-RTE-001` to `ADM-RTE-012`

- Create/edit/delete/cancel route.
- Test English/Telugu title, theme, span, distance, days, summary, transport caveat, illustrative-line label.
- Add every stop, prevent duplicates/unpublished stops, reorder first/middle/last, edit note/duration, remove, and validate empty route.
- Review/publish/unpublish with source and audit evidence.
- Confirm public order and content after reload.

### Sources: `ADM-SRC-001` to `ADM-SRC-012`

- Search and filter every type/quality level.
- Create/edit/delete/cancel source.
- Test title, author/inscriber, year/period, type, quality, reference number, HTTPS URL, excerpt.
- Reject unsafe/private URLs, invalid schemes, duplicates, and deletion while referenced.
- Verify link-health status, claim links, permissions, audit, and persistence.

### Corrections: `ADM-COR-001` to `ADM-COR-014`

- Search/filter by every status/category.
- Open triage; inspect permitted PII visibility for U1-U6.
- Add notes; mark review; cancel; reject with required reason; accept with revision linkage.
- Verify material historical changes reopen fact-check.
- Verify no direct mutation of published data and complete audit trail.
- Verify closed email purge and export/log redaction.

### Media: `ADM-MED-001` to `ADM-MED-016`

- Search/filter by type/district/status; grid/list switch.
- Open/close preview by button, backdrop, Escape; verify focus return.
- Upload/create/edit/delete/cancel; copy URL with success/failure.
- Test supported/unsupported MIME, extension spoofing, 15 MB boundary, dimensions, duplicate hash, unsafe URL, missing alt, rights holder/license, expiry, moderation, malware result, derivative states.
- Verify private source, signed access, attribution, withdrawal, expired-rights removal, and public cache invalidation.

### Users and Roles: `ADM-USR-001` to `ADM-USR-012`

- Search, invite/create if supported, activate/deactivate, assign/remove each role, and inspect last active.
- Prevent self-escalation, last-admin removal, duplicate identity, invalid email, and unauthorized role management.
- Verify active sessions are revoked when user is disabled and all changes are audited.

### Audit: `ADM-AUD-001` to `ADM-AUD-010`

- Search; filter every action/entity; paginate; inspect diff; close by all supported methods.
- Export JSON and verify filters, ordering, timestamps, actor, request ID, reason, and redaction.
- Confirm audit records cannot be edited/deleted through UI or API.

### Settings: `ADM-SET-001` to `ADM-SET-008`

- Edit default locale and coverage threshold; test min/max/invalid values.
- Save success/failure, reload persistence, permissions, audit, and effect on the relevant public/admin behavior.
- Verify secret values are never displayed.

### Ingest and Operations: `ADM-ING-001` to `ADM-ING-014`

- Load connector statuses, schedules, license allowlists, watermarks, last runs, and failures.
- Trigger each allowed connector and trigger-all; verify disabled rejected connector.
- Exercise CSV and JSON upload, schema validation, normalization, district stable-ID matching, duplicate detection, error/warning preview, cancel, and confirm.
- Double-trigger, rate-limit, offline provider, timeout, malformed record, duplicate/checksum replay, circuit open/recovery, and per-state sharding.
- Verify all imported records remain draft, source/license provenance is retained, geospatial/search jobs are queued, and no automatic publication occurs.
- Inspect queued/running/succeeded/retried/dead-letter states and worker restart recovery.

## 20. Accessibility Manual Pass

Run on all public templates and every admin template with representative open dialogs.

| Case | Check | Pass condition |
|---|---|---|
| A11Y-001 | Keyboard-only traversal | Every action reachable and operable; logical order; no trap. |
| A11Y-002 | Visible focus | 3:1 focus indicator; never clipped/hidden. |
| A11Y-003 | Dialogs/sheets/drawers | Name, role, initial focus, containment, Escape, return focus, background inert. |
| A11Y-004 | Tabs | Correct roles/properties and arrow/Home/End behavior. |
| A11Y-005 | Forms | Programmatic labels, required/error association, summary/focus, no color-only errors. |
| A11Y-006 | Status/toast/loading | Appropriate live announcement without repetition. |
| A11Y-007 | Map alternative | Equivalent district/temple access and information without pointer/map canvas. |
| A11Y-008 | Images/icons | Meaningful alt; decorative images hidden; icon buttons named. |
| A11Y-009 | Contrast | Text, icons, controls, states, map classes, focus, disabled controls meet WCAG 2.2 AA. |
| A11Y-010 | Reflow | At 200% zoom and 320 CSS px, no two-dimensional scrolling except map/table exemptions. |
| A11Y-011 | Text spacing | Custom line/letter/word spacing does not clip or overlap. |
| A11Y-012 | Reduced motion | No required information depends on animation; motion is reduced. |
| A11Y-013 | Screen reader | VoiceOver plus NVDA/JAWS where available: landmarks, headings, labels, state changes, errors. |
| A11Y-014 | Telugu | Correct language metadata and intelligible accessible names. |
| A11Y-015 | Touch targets | Every actionable target is at least 44x44 CSS px without overlap. |
| A11Y-016 | Mobile screen reader | Android TalkBack completes shell, atlas, temple, saved, search, and correction journeys. |

Capture focus, error, overlay, reflow, map fallback, and screen-reader output evidence.

## 21. Responsive and Visual Regression Pass

At every viewport:

- Check all headers, navigation, map, rail, drawer, sheets, dialogs, tables, pagination, forms, toasts, empty/error states, and sticky elements.
- Verify no overlap, clipped text, accidental horizontal scroll, unreachable action, undersized target, layout jump, or content hidden behind fixed UI.
- Verify long English/Telugu names, long unbroken URL, maximum badge/count, validation text, and browser autofill.
- Open the mobile keyboard in search, correction, temple editor, source editor, route editor, and notes.
- Test orientation change with map, drawer, modal, and unsaved form open.
- Verify images retain meaningful crop, no distortion, no blank primary media, and attribution remains visible.
- Compare visual tokens against spec section 8: fixed palette, typography, restrained radii, icon language, motion, and district choropleth.
- Capture full-page and focused-state screenshots at V1 and V5 for every route; capture V2/V3/V4/V6/V7 for each unique responsive template.
- Compare each screenshot to the approved reference for the same route, viewport, browser, locale, data fixture, and state. Record the baseline identifier and classify every visible difference; do not approve a diff merely because pixel percentage is small.

## 22. Failure and Recovery Pass

Inject one failure at a time and then recover:

- PostgreSQL unavailable at startup and during a request.
- Public API `404`, `410`, `429`, `500`, malformed JSON, and slow response.
- Admin API `401`, `403`, `409`, `412`, `422`, `429`, `500`, timeout, and connection loss.
- Map style, tile, PMTiles range request, image, font, and Clipboard failure.
- Local storage disabled, corrupt, quota exceeded, and cross-tab conflict.
- Worker stopped, restarted, two workers, retryable job, permanent job failure, and dead letter.
- Upload interrupted, malware rejection, derivative failure, rights expiry, and withdrawal.
- OIDC provider unavailable, callback mismatch, expired session, and reauthentication required.

For every failure, verify:

- The user sees an accurate, actionable state.
- Unsaved input is not silently lost.
- Retry is idempotent.
- No unpublished or sensitive data appears.
- No false success toast appears.
- Recovery does not require clearing all browser data.
- Console/log output is redacted and carries a request/trace ID.

## 23. Content and Factual QA

For all 78 launch-ledger candidates and every route:

1. Match canonical name, Telugu name, district, slug, coordinates, and prominence to admitted records.
2. Verify every historical sentence maps to claim evidence, class, source, confidence, review status, and dispute note where needed.
3. Verify oral tradition is labeled and has provenance.
4. Verify timing, festival, transport, facility, attire, and accessibility facts have source, verification date, expiry, and freshness state.
5. Verify media rights, attribution, alt text, moderation, consent where needed, expiry, and withdrawal.
6. Verify flagship depth independently; a ledger label is insufficient.
7. Verify no “all temples” or census implication; use “Mapped in Dvara” or “Published records.”
8. Verify no templated text has been copied across unrelated temples.
9. Have a Telugu reviewer inspect meaning, not only glyph rendering.
10. Record source reviewer and fact-checker identities and dates.

Any unsupported public factual statement is P0.

## 24. Performance, Analytics, Observability, and API Behavior

| Case | Check | Pass condition |
|---|---|---|
| OPS-PERF-001 | Measure public mobile p75 on the audited build and representative data. | LCP <=2.5 s, INP <=200 ms, CLS <=0.1. |
| OPS-PERF-002 | Record compressed initial JS, initial map payload, temple HTML, and mobile primary image sizes. | <=220 KB excluding MapLibre, <=250 KB, <=120 KB, and <=250 KB respectively. |
| OPS-PERF-003 | Observe startup and interaction loading order. | Heading/shell render before map, map remains above fold, and no avoidable layout shift occurs. |
| OPS-API-001 | Exercise every section 13.2 public endpoint and every implemented section 13.3 admin endpoint from the UI and an HTTP client. | Exact method, status, schema, headers, visibility, pagination, filters, limits, and error envelope match the contract. |
| OPS-API-002 | Exercise ETag/304, cache policy, request ID, body/URL limits, rate limits, `If-Match`, and `412`. | Stable conditional behavior and no cache/privacy leak. |
| OPS-API-003 | Probe undocumented and retired endpoints, wrong methods, malformed bodies, and draft IDs. | No accidental surface or unpublished data; responses are bounded and structured. |
| OPS-ANA-001 | Trigger every analytics event in spec section 20 exactly once. | Correct event name and allowed IDs/category/locale/device/referrer only. |
| OPS-ANA-002 | Inspect analytics during search, corrections, directions, sharing, and permission failures. | No raw query, email, correction text, name, exact GPS, token, or signed URL. |
| OPS-OBS-001 | Trace public read, admin mutation, publish, upload, import, and correction acceptance. | End-to-end trace/request IDs connect required spans without sensitive payloads. |
| OPS-OBS-002 | Trigger required metric and alert conditions in a safe test environment. | Route/search/map/database/cache/publish/queue/freshness/correction/media/link metrics and specified page/ticket alerts are observable. |
| OPS-REL-001 | Verify cached public reads during a short database outage and recovery. | Required public pages remain available, stale state is honest, and recovery is automatic. |
| OPS-REL-002 | Review backup, PITR, restore, and rollback rehearsal artifacts. | RPO 15 minutes, RTO 4 hours, daily backup, PITR, and quarterly restore claims have retained timestamps and outcomes. |

## 25. Scope Exclusions and Abuse Boundaries

| Case | Check | Pass condition |
|---|---|---|
| SCOPE-001 | Search UI, routes, APIs, metadata, and admin for ratings/reviews. | No public rating or review capability exists. |
| SCOPE-002 | Search for donation, payment, booking, ticketing, and turn-by-turn navigation actions. | None are presented as supported Dvara capabilities. |
| SCOPE-003 | Attempt anonymous direct public edits and media submissions. | Only correction suggestions are accepted; no direct publication or mutation. |
| SCOPE-004 | Inspect generated/public content paths for request-time machine translation or AI auto-publish. | Neither behavior exists; translation and publication remain governed. |
| SCOPE-005 | Inspect coverage copy in every locale and empty/error state. | No “all temples,” census, or unsupported completeness claim appears. |

## 26. Cross-Browser Minimum Regression

After Chromium full pass, run on Firefox and WebKit/Safari:

- Public shell, menu, search dialog, locale, saved drawer.
- Atlas district/marker/zoom/reset/fallback behavior.
- Temple tabs/save/share/directions/correction.
- Search query/filter/history.
- Saved reorder/notes/clear/export.
- Route locale/save/share/print.
- Correction validation/submission.
- OIDC sign-in/sign-out/session timeout.
- Admin temple edit/autosave/conflict/publish.
- Admin modal, table, toast, upload, and export behavior.
- Keyboard, focus, reduced motion, 200% zoom, V5 mobile.

Any browser-specific P0/P1 blocks release.

## 27. Final Reconciliation

Luna must finish with these steps:

1. Ensure every test ID has one ledger row and a result.
2. Ensure every `coverage-inventory.csv` row maps to exactly one atomic test result and every test result has an evidence path.
3. Re-run every failed case after fixes on the same browser/viewport plus one regression browser.
4. Verify each screenshot opens, matches its ledger row, and does not expose PII or secrets.
5. Search the report for `BLOCKED`, `NOT RUN`, `TODO`, and missing evidence paths.
6. List P0-P3 counts, untested risks, and exact release recommendation.
7. Compare results against every section of the application spec:
   - Release scope: 4.
   - Public routes and navigation: 7 and 9.
   - Brand/visual behavior: 8.
   - Editorial workbench: 10.
   - Content/evidence: 11 and 24.
   - API/database/architecture: 12-14.
   - Security/privacy: 15.
   - Accessibility: 16.
   - SEO: 17.
   - Performance/reliability: 18.
   - Observability/analytics: 19-20.
   - Quality and operations: 21, 25, and 28.
   - Acceptance criteria: 29.
8. Update `docs/release/public-beta-evidence.md` only for gates proven by linked artifacts.

Final report decision must be exactly one of:

- `GREEN`: all required evidence exists and all release gates pass.
- `RED`: any P0/P1, blocked case, missing required evidence, or unapproved gate remains.

There is no partial GREEN.

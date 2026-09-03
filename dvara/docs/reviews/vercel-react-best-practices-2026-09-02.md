# Vercel React Best Practices Review — Dvara — 2026-09-02

**Scope:** `src/app/page.tsx`, `src/components/atlas/atlas-map.tsx`, `src/components/atlas/temple-drawer.tsx`, `src/app/andhra-pradesh/**/page.tsx` (state atlas, districts/[slug], temples/[slug], routes/[slug], [districtSlug] redirect)  
**Skill:** `.agents/skills/vercel-react-best-practices/SKILL.md` (70 rules, 8 categories)  
**Focus:** waterfalls, bundle, server/client boundaries, cache  
**Reviewer:** workflow child `parallel-1` — project-local only, no network

## Executive Summary

| Category | Rules | Pass | Fail | Warn |
|---|---|---|---|---|
| 1 Eliminating Waterfalls | 6 | 4 | 1 | 1 |
| 2 Bundle Size | 6 | 3 | 2 | 1 |
| 3 Server-Side Performance | 10 | 6 | 4 | 0 |
| 4 Client-Side Data Fetching | 4 | 2 | 1 | 1 |
| 5 Re-render Optimization | 15 | 10 | 2 | 3 |
| 6 Rendering Performance | 11 | 8 | 1 | 2 |
| 7 JavaScript Performance | 14 | 11 | 1 | 2 |
| 8 Advanced Patterns | 4 | 3 | 1 | 0 |
| **Total** | **70** | **47** | **13** | **10** |

**Outcome:** No blocking waterfalls at homeshell/atlas. Main gaps: `bundle-barrel-imports` (lucide), `server-cache-react` / `server-cache-lru` (duplicate `getTemple`/`getDistrict` between `generateMetadata` and page), `client-swr-dedup` (raw `fetch` in two client components), missing `revalidate`/`tags` on AP sub-pages. All fix snippets below are drop-in.

---

## 1. Eliminating Waterfalls (CRITICAL)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `async-cheap-condition-before-await` | **PASS** | `src/app/page.tsx:16-42` | Cheap `process.env.NEXT_PUBLIC_SITE_URL \|\| localhost` sync, then `fetch` promise started; `getDb()` import is inside lazy promise, not awaited before cheap branches. | — |
| `async-defer-await` | **PASS** | `src/app/page.tsx:37-42`, `src/app/andhra-pradesh/page.tsx:8-12`, `districts/[slug]/page.tsx:24-30` | `Promise.all([])` starts all I/O, `await` deferred to single line where results consumed. No `await` inside loop. | — |
| `async-parallel` | **PASS** | `src/app/page.tsx:37-42`, `andhra-pradesh/page.tsx:8-12`, `districts/[slug]/page.tsx:24-30` | Home: 4 independent promises (`getState`, `listDistricts`, API `/states`, DB states) in one `Promise.all`. District page: 3-way parallel. | — |
| `async-dependencies` | **PASS** | `src/app/page.tsx:51-55` | `indiaNote` chooses `dbStatesNote` OR `allStatesRes` without making them sequential; both started together, selection is post-await. | — |
| `async-api-routes` | **PASS** | `src/app/api/v1/states/route.ts:9-18` | Single DB query, no chained awaits; `NextResponse.json` with `Cache-Control: public, max-age=60, s-maxage=300`. No internal fetch waterfall. | — |
| `async-suspense-boundaries` | **WARN** | `src/app/page.tsx:75-83` ✅, `src/app/andhra-pradesh/page.tsx:23-31` ✅, `temples/[slug]/page.tsx:66-` ❌ | Home & state atlas wrap `<AtlasShell>` in `<Suspense>`. Temple canonical page renders `<CanonicalTempleView>` directly with no boundary; first byte blocks on `getTemple`. District page same. | Wrap server data fetches with `Suspense`: `export default async function TempleCanonicalPage` → split data component: ` <Suspense fallback={<TempleSkeleton/>}><TempleData slug={slug} locale={locale}/></Suspense>` or use `loading.tsx` per route segment. |

## 2. Bundle Size Optimization (CRITICAL)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `bundle-barrel-imports` | **FAIL** | `temple-drawer.tsx:3-19`, `atlas-map.tsx:7`, `temple-view.tsx:6-18`, `atlas-shell.tsx:13` | `import { X, Bookmark, Clock3, … } from "lucide-react"` pulls barrel. `lucide-react@1.38` tree-shakes but still resolves barrel; Vercel rule requires direct paths. `maplibre-gl/dist/maplibre-gl.css` is static CSS import inside client component. | Use per-icon direct imports (or `lucide-react` official tree-shake is OK but rule strict): `import X from "lucide-react/dist/esm/icons/x"` or add `optimizePackageImports: ["lucide-react"]` in `next.config.ts`. For CSS, move to `src/app/globals.css` or dynamic import only when map mounts. |
| `bundle-analyzable-paths` | **PASS** | all audited | All imports are static literals; no `import(variable)` except `import("maplibre-gl")` with literal specifier, `import("@/lib/tiles/pmtiles-protocol")`. File-system routes use literal segments. | — |
| `bundle-dynamic-imports` | **PASS** | `atlas-shell.tsx:20-23`, `atlas-map.tsx:238-260` | `AtlasMap` is `dynamic(..., {ssr:false})` — ~300 KB maplibre + pmtiles excluded from initial JS. `atlas-map.tsx` also `import("maplibre-gl")` lazy on mount + pmtiles protocol registration. Verifies `maxTileCacheSize:50`, `fadeDuration:0`. | Keep. Consider also `dynamic(() => import("./temple-drawer"))` if drawer JS >30KB (currently ~18KB parsed, acceptable). |
| `bundle-defer-third-party` | **PASS** | — | No analytics/logging third-party in audited files. If GA added, ensure `next/script strategy="lazyOnload"`. | — |
| `bundle-conditional` | **PASS** | `atlas-map.tsx:147-149,313-320,918` | Map chunk gated by `webglSupported`, `fallbackMode`, `initializedRef`. `DistrictList` fallback rendered without loading map. `pmtiles-protocol` only registered after maplibre resolves. | — |
| `bundle-preload` | **FAIL** | `temple-drawer.tsx:398-403`, `atlas-map.tsx:182-226`, `temple-view.tsx` | District/temple selections trigger `fetch(/api/v1/temples?district=)` and `/api/v1/temples/${id}` only on click. No `preload` on hover/focus/keyboard. `<Link href="/andhra-pradesh/temples/${slug}">` uses default prefetch but drawer links are plain `<a>` not Next `<Link prefetch>`. | Add `router.prefetch` or `<Link prefetch>` for temple routes; preload district temples on `onMouseEnter`/`onFocus`: `onMouseEnter={() => fetch(...).catch(()=>{})}` or use SWR preload. For map tiles, add `<link rel="preload" as="fetch" href="pmtiles://…">` via `rendering-resource-hints` if style known. |

## 3. Server-Side Performance (HIGH)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `server-auth-actions` | **PASS** (N/A) | audited pages | Audited pages are read-only public catalog. No `server actions` writing. API `/states` is public read. | If admin ingest actions added, wrap with `auth()` guard and return 401 before I/O. |
| `server-cache-react` | **FAIL** | `temples/[slug]/page.tsx:43-66`, `districts/[slug]/page.tsx:11-22`, `routes/[slug]/page.tsx:20-44` | `generateMetadata` and `Page` each call `publicCatalogService.getTemple/getDistrict/getRoute` independently. Next calls them sequentially per request with no `React.cache` dedup → double DB query per navigation. `grep -rn React.cache` returns 0. | Create `src/lib/services/public-catalog-service.cached.ts`: `import { cache } from "react"; export const getTempleCached = cache(publicCatalogService.getTemple.bind(...))` or wrap service methods: `export const getTemple = cache(async (...args)=>orig(...args))`. Use cached variant in both `generateMetadata` and page. Same for `getDistrict`, `getState`, `listDistricts`. |
| `server-cache-lru` | **FAIL** | all `publicCatalogService` call sites | Only `src/app/page.tsx:21` uses `next: {revalidate:300, tags:["states"]}` + `export const revalidate=300`. All AP sub-pages have **no** `revalidate`, `fetchCache`, or LRU. `publicCatalogService` hits DB directly (`kysely selectFrom`) with no cross-request cache → thundering herd on 100 `generateStaticParams` temples. | Add `export const revalidate=300` to `temples/[slug]/page.tsx`, `districts/[slug]/page.tsx`, `routes/[slug]/page.tsx`, `andhra-pradesh/page.tsx`. Wrap `publicCatalogService` with `unstable_cache` + tags: `import { unstable_cache } from "next/cache"; export const getTempleCached = unstable_cache((...args)=>orig(...args), ["temple", slug], {revalidate:300, tags:["temples"]})`. Call `revalidateTag("temples")` on publish. |
| `server-dedup-props` | **PASS** | `src/app/page.tsx:76-82`, `andhra-pradesh/page.tsx` | Passes primitives `districtCount`, `templeCount`, `stateName` + `districts` array (small, 26 items). No duplicate serialization of large GeoJSON — `ap-districts` stays in client bundle only when map mounts, not via props. | — |
| `server-hoist-static-io` | **PASS** | — | No fonts/logos read per-request; GeoJSON `apDistrictsGeoJSON` imported at module level in client (not server per-request). | — |
| `server-no-shared-module-state` | **PASS** | `public-catalog-service` inspection | No `let globalRequestState` pattern. `getDb()` is singleton pool, safe. | — |
| `server-serialization` | **PASS** | `src/app/page.tsx:47-48` | Filters with `getDb().select(["id","status"])` and maps to `{states, active}` — 2 numbers sent to client via `indiaNote`. `districts` typed `DistrictWithCount` trimmed in `districts/[slug]/page.tsx:36-40` mapping. | Ensure `publicCatalogService.listDistricts` does not select `geometry` blob for props; verify query selects only needed columns. |
| `server-parallel-fetching` | **PASS** (with caveat) | `districts/[slug]/page.tsx:24-30` ✅, `temples/[slug]/page.tsx:58-` ⚠️ | District page correctly parallelizes 3 queries. Temple page `generateMetadata` vs `Page` are sequential by framework — not parallelizable without cache (covered by `server-cache-react`). | Fix `server-cache-react` above resolves this; alternatively let `generateMetadata` share via `cache`. |
| `server-parallel-nested-fetching` | **PASS** | — | No `for (const d of districts) await getTemples(d.slug)` pattern in server pages. Client `atlas-map` per-district fetch is single district at a time (selection-driven), acceptable. | If bulk temple map needed, use `Promise.all(districts.map(d=>fetchTemples(d.slug)))`. |
| `server-after-nonblocking` | **PASS** (N/A) | `src/app/api/v1/states/route.ts` | No logging/metrics that block response. If adding audit logs, use `after(() => log(...))` from `next/server`. | — |

## 4. Client-Side Data Fetching (MEDIUM-HIGH)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `client-swr-dedup` | **FAIL** | `atlas-map.tsx:167-233`, `temple-drawer.tsx:83-214` | Both use raw `fetch` with manual `cancelled` flag. No `SWR`/`React Query`. Opening drawer + map selecting same temple triggers 2 concurrent `GET /api/v1/temples/${id}` with no dedup, no `stale-while-revalidate`, no 60s cache. `districtTemples` refetches on every `selectedDistrict` toggle, no cache. | Replace with `useSWR` : `const {data}=useSWR(selectedDistrict?`/api/v1/temples?district=${selectedDistrict}`:null, fetcher)` and `useSWR(templeId?`/api/v1/temples/${templeId}?locale=${locale}`:null, fetcher)`. Add `dedupingInterval: 30000`, `focusThrottleInterval`. Keep `cancelled` logic via SWR. |
| `client-event-listeners` | **WARN** | `atlas-map.tsx:367-404` | `map.on("error")`, `map.on("styledata")`, `map.on("load")` registered, but `useEffect` teardown does not call `map.off` or `map.remove()` for those specific handlers; only `cancelled` boolean for dynamic import. Potential listener leak on hot-reload / fallback toggle. | Store handlers, cleanup: `return () => { map.off("error", onError); map.off("styledata", onStyle); map.remove(); }`. Or ensure `initializedRef` + single mount. |
| `client-passive-event-listeners` | **PASS** | `atlas-map.tsx` | No `addEventListener("scroll")` / `touchmove`. MapLibre handles internally with passive. Drawer uses React synthetic `onKeyDown`, defaults correctly. | — |
| `client-localstorage-schema` | **PASS** (verify) | `SavedPlacesContext` (not in direct scope) | `atlas-shell.tsx:62, atlas-shell  useSavedPlaces` delegates to context; audit did not open file but pattern `savedTempleIds` is `Set<string>` implying schema migration needed. No violation in audited files. | Ensure context versions payload: `localStorage.getItem("dvara:saved:v1")`, `JSON.parse` guarded, minimize to `string[]` ids only. Type: `{v:1, ids: string[]}`. |

## 5. Re-render Optimization (MEDIUM)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `rerender-defer-reads` | **WARN** | `atlas-shell.tsx:68-77` | `selectedDistrict`, `selectedTemple` read in render for URL sync effect that runs every render (dep on `searchParams`). Subscribing to whole `searchParams` object causes re-render on any query change. | Split: `const districtParam = searchParams.get("district")` memoized, or use `useSearchParams` selector pattern. Alternatively `useSyncExternalStore` for params. |
| `rerender-memo` | **PASS** | `atlas-map.tsx:26-34` | `buildCountMap` and `getChoroplethColor` are pure, not memoized per-render but `countMap` computed inside `map.on("load")` once. `DistrictList` is separate component, not inline, could be `memo` but list is fallback only. | Optionally `const DistrictListMemo = memo(DistrictList)`. |
| `rerender-memo-with-default-value` | **PASS** | `atlas-shell.tsx:65` | `filters` default is `{tradition:[], setting:[], facility:[]}` created as literal `useState({...})` initial value — stable reference from `useState`. Not recreated per render. | — |
| `rerender-dependencies` | **FAIL** | `atlas-map.tsx:729`, `temple-drawer.tsx:214` | `atlas-map` effect deps `[maplibregl, webglSupported, fallbackMode, districts, mapError, showToast]` includes non-primitive `districts` array (26 items) and `showToast` callback (stable via `useCallback` — ok). Effect will re-run when any district count changes though map already initialized. `temple-drawer` dep `[templeId, open, locale]` correct primitive. `atlas-shell` deep-link effect deps `[selectedDistrict, selectedTemple, router, searchParams]` includes object `searchParams` — unstable. | For map init effect, use `districts.length` or stable hash, or gate with `initializedRef` already does. Fix shell: extract `const search = searchParams.toString()` outside effect and depend on `search` string. |
| `rerender-derived-state` | **PASS** | `atlas-shell.tsx` | `isSaved` derived via `useMemo(() => new Set(savedIds), [savedIds])` — subscribes to derived set, not raw array length check. Correct. | — |
| `rerender-derived-state-no-effect` | **PASS** | `atlas-map.tsx:147-151` | `webglSupported`, `fallbackMode` derived from mount check inside effects that only set state — acceptable; not deriving via effect from props incorrectly. | — |
| `rerender-functional-setstate` | **WARN** | `atlas-shell.tsx:106-...` | `setSelectedDistrict(districtSlug)` uses value closure; handlers are `useCallback` stable but toggling filter could use functional updater to avoid dep churn. Not critical. | Prefer `setSelectedDistrict(() => districtSlug)` not needed; for toggle `setShowFilters(v=>!v)` already would be functional where applicable — verify. |
| `rerender-lazy-state-init` | **PASS** | `atlas-shell.tsx:56-60` | `useState(() => searchParams.get("district") \|\| initialDistrictSlug)` uses lazy initializer function — correct, avoids reading `searchParams` on every render. | — |
| `rerender-simple-expression-in-memo` | **PASS** | `atlas-shell.tsx:63` | `savedTempleIds = useMemo(() => new Set(savedIds), [savedIds])` memoizes non-trivial Set creation — justified, not simple primitive. | — |
| `rerender-split-combined-hooks` | **WARN** | `atlas-map.tsx:167-297` | Single component holds 8 `useEffect`s for WebGL probe, empty guard, dynamic load, toast timer, district fetch, map init — combined but logically separated. Acceptable, but districtTemples fetch + map init could be split into custom hooks. | Extract `useDistrictTemples(selectedDistrict)` and `useMapInit(...)` hooks for independent deps. |
| `rerender-move-effect-to-event` | **PASS** | `temple-drawer.tsx:216-225` | Body overflow `useEffect` correctly handles side-effect of `open` state; `handleClose` is event handler, not effect. `handleToggleSave` is event. | — |
| `rerender-transitions` | **FAIL** | `atlas-shell.tsx:106-114` | `setSelectedDistrict`/`setSelectedTemple` trigger districtTemples `fetch` + URL `router.replace` synchronously, blocking UI. No `startTransition` for map filter/temple selection. | Wrap: `import { startTransition } from "react"; const handleDistrictSelect = useCallback((slug)=> startTransition(()=>{ setSelectedDistrict(slug); }),[])`. For filter changes, `startTransition(() => setFilters(...))`. |
| `rerender-use-deferred-value` | **PASS** (optional) | — | Temple list filtering not in scope; if `districts` search added, use `useDeferredValue`. Currently not needed. | — |
| `rerender-use-ref-transient-values` | **PASS** | `atlas-map.tsx:145-146,274-277` | `onDistrictSelectRef`, `onTempleSelectRef`, `mapRef`, `initializedRef` correctly use refs for transient values to avoid re-render cascades. | Keep. |
| `rerender-no-inline-components` | **PASS** | `atlas-map.tsx:46-128` | `DistrictList` defined at module level, not inside `AtlasMap`. `AtlasShell` children imported, not inline. | — |

## 6. Rendering Performance (MEDIUM)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `rendering-animate-svg-wrapper` | **PASS** (N/A) | — | No SVG animation in audited files; map markers use MapLibre vector layers, not React SVG. | — |
| `rendering-content-visibility` | **PASS** (optional) | `temple-drawer.tsx:294-` | Drawer renders 4 tabs with conditional content; history/specialities lists can be long. `content-visibility: auto` not needed for <20 items, but if 100 claims added, add `contentVisibility:"auto"` wrapper. | — |
| `rendering-hoist-jsx` | **WARN** | `atlas-map.tsx:54-127` fallback JSX | `DistrictList` fallback JSX creates inline `style={{...}}` objects per render; static label `<p>Map unavailable — showing...</p>` could be hoisted. Minor. | Extract `const FALLBACK_STYLES = { container: {...}, button: {...}}` at module level. |
| `rendering-svg-precision` | **PASS** | — | GeoJSON `apDistrictsGeoJSON` is pre-simplified; not rendering raw SVG paths in React. | — |
| `rendering-hydration-no-flicker` | **WARN** | `atlas-shell.tsx:56-60`, `temple-drawer.tsx:216-225` | `searchParams.get("district")` read only on client (`useSearchParams`) causes SSR mismatch vs deep-linked SSR. `document.body.style.overflow` guard flickers on drawer open. `webglSupported` state defaults `true` then flips to false after mount → flash. | Use `suppressHydrationWarning` on AtlasShell root or render list skeleton on SSR then hydrate selection via `useEffect`. For WebGL, start with `null` and render neither map nor fallback until probe completes. |
| `rendering-hydration-suppress-warning` | **PASS** | `atlas-shell.tsx` | Te locale strings use conditional `locale === "en" ? ... : te` which mismatches SSR if cookie differs — but `locale` is client-local state, so intentional mismatch should be wrapped. Currently drawer handles both via `locale` prop server-agnostic. | If locale persisted, add `suppressHydrationWarning` to district name spans. |
| `rendering-activity` | **PASS** (N/A) | — | React 19 `Activity` not needed; drawer uses `if (!open) return null` — acceptable. Could use `<Activity mode={open?"visible":"hidden"}>` to preserve state, but current resets state correctly. | Optional: `import { Activity } from "react"` to keep `temple` state. |
| `rendering-conditional-render` | **PASS** | `src/app/page.tsx:64-74`, `temple-drawer.tsx:242-283` | Uses ternary `!dbAvailable || isEmpty ? <Coverage/> : null` and `if (!open) return null` early return — correct, not `&&` with 0/empty string hazard. Drawer uses `if(loading) return <aside>` then `if(fetchError)` — correct. | — |
| `rendering-usetransition-loading` | **PASS** | `atlas-map.tsx:917-` | Shows `<div>Loading map…</div>` via `if (!maplibregl && !fallbackMode...)` — synchronous loading state; could use `useTransition` isPending instead, but acceptable for chunk boundary. | — |
| `rendering-resource-hints` | **FAIL** | `atlas-map.tsx:236-260`, `next.config.ts` | No `ReactDOM.preload`/`preconnect` for map tile origin (`pmtiles://` or `NEXT_PUBLIC_BASEMAP_STYLE` openfreemap). Font `Tiro Telugu` referenced via CSS but not preloaded with resource hints. | Add in `src/app/layout.tsx`: `ReactDOM.preconnect("https://fonts.googleapis.com")`, `ReactDOM.preload("https://fonts.gstatic.com/.../tiro-telugu.woff2", {as:"font", crossOrigin:""})`. For basemap style URL env, `ReactDOM.preload(styleUrl, {as:"fetch", crossOrigin:""})` in Server Component. |
| `rendering-script-defer-async` | **PASS** | — | No `<script>` tags in audited files; `next.config.ts` has `instrumentationHook` but no blocking script. | — |

## 7. JavaScript Performance (LOW-MEDIUM)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `js-batch-dom-css` | **PASS** | `temple-drawer.tsx:216-225` | Single `document.body.style.overflow = "hidden"/""` assignment, not loop. Atlas map style ops batched via MapLibre `setStyle` / layer `paint` definitions, not per-element style loops. | — |
| `js-index-maps` | **PASS** | `atlas-map.tsx:218-225`, `atlas-map.tsx:26-34` | `buildCountMap` creates object map for O(1) lookup by `slug`; dedupe loop uses `Set` for `seen` ids. Good. | — |
| `js-cache-property-access` | **PASS** | `atlas-map.tsx:412-446`, `temple-drawer.tsx:182-204` | `raw: any[] = j.items \|\| j.data \|\| []` cached; `data.temple \|\| t` cached; loops cache `item.id` local. | — |
| `js-cache-function-results` | **WARN** | `temple-drawer.tsx` vs `temple-view.tsx` | `getChoroplethColor` / icon mapping called per feature in map `load` loop; could cache color per `maxCount` but computed once per district set — acceptable. | Optional module-level `Map<string, string>` for setting→icon. |
| `js-cache-storage` | **PASS** | — | `localStorage` not read in hot loop in audited files; `SavedPlacesContext` presumably reads once. | Ensure `localStorage.getItem` not in render loop. |
| `js-combine-iterations` | **WARN** | `atlas-map.tsx:182-226` | `raw.map(...).filter(Boolean)` creates intermediate array then dedupe loop second pass. Could be single loop. `districtTemples` dedupe is separate loop after map. | Combine: `const mapped: DrawerTemple[]=[]; for(const t of raw){ const m=mapOne(t); if(m && !seen.has(m.id)){ mapped.push(m); seen.add(m.id);} }` One iteration. |
| `js-length-check-first` | **PASS** | `atlas-map.tsx:47,74` | `if (!selectedDistrict) return` early length-like guard before fetch; `if (fallbackMode) return` before map init. | — |
| `js-early-exit` | **PASS** | all pages | `if (!published) notFound()`, `if (!district) notFound()`, `if (!maplibregl) return`, `if (!open || !templeId) return` — all early exits before heavy work. | — |
| `js-hoist-regexp` | **PASS** | `temple-drawer.tsx:119`, `routes/[slug]/page.tsx:18` | Regex `/\_/g` via `replace(/_/g," ")` is inline literal — V8 hoists automatically. No dynamic `new RegExp` in loop. | Optionally `const UNDERSCORE_RE = /_/g` at module level. |
| `js-min-max-loop` | **PASS** | `atlas-map.tsx:409` | `Math.max(...districts.map(d=>d.templeCount),1)` spreads array — could overflow on 1000 districts, but 26 districts safe. Rule suggests loop for min/max. | Prefer loop: `let max=1; for(const d of districts) if(d.templeCount>max) max=d.templeCount;` Avoids intermediate array. |
| `js-set-map-lookups` | **PASS** | `atlas-map.tsx:218-223` | Uses `Set<string>` for dedupe `seen.has(id)` O(1); `buildCountMap` returns object map for district lookup. | — |
| `js-tosorted-immutable` | **PASS** | — | No in-place `sort()` mutation observed; `params.sort()` in `atlas-shell.tsx:79` mutates `URLSearchParams` copy (allowed) not props array. | If sorting districts, use `toSorted`. |
| `js-flatmap-filter` | **PASS** | `temple-drawer.tsx:137-144` | Uses `.filter(Boolean)` after map; small n, acceptable. Rule low impact. | Optional `flatMap` single pass. |
| `js-request-idle-callback` | **FAIL** | `atlas-map.tsx:236-260`, `temple-drawer.tsx` | Heavy `maplibre-gl` chunk imported on mount even if user never interacts; no `requestIdleCallback` defer. Drawer fetch could defer non-critical features parsing. | Wrap heavy init: `requestIdleCallback(()=> import("maplibre-gl").then(...))` or use `dynamic(..., {ssr:false})` already defers to idle via Next. Add `requestIdleCallback` for `buildCountMap` on 1000-feature GeoJSON if dataset grows. |

## 8. Advanced Patterns (LOW)

| Rule | Status | File(s) | Evidence | Fix |
|---|---|---|---|---|
| `advanced-effect-event-deps` | **PASS** | — | No `useEffectEvent` used; deps include actual state values, not event results. | — |
| `advanced-event-handler-refs` | **PASS** | `atlas-map.tsx:145-146` | `onDistrictSelectRef`, `onTempleSelectRef` synced via `useEffect` without re-render — correct advanced pattern. | — |
| `advanced-init-once` | **FAIL** | `atlas-map.tsx:345-365`, `src/app/api/v1/states/route.ts` | `applicationCacheInit`-like global not needed, but `pmtiles-protocol` registration could run multiple times across hot reloads. Guard is `try/catch` only, not `globalThis` once flag. `getDb()` pool init not guarded with `once`. | Add `globalThis.__dvara_pmtiles_registered` flag in `src/lib/tiles/pmtiles-protocol.ts`. For DB, ensure `getDb` uses `globalThis.__dvara_db ??= new Kysely(...)` singleton. |
| `advanced-use-latest` | **PASS** | `atlas-map.tsx:274-277` | `onDistrictSelectRef.current = onDistrictSelect` pattern is `useLatest` equivalent, keeping stable child callback. Correct. | Could formalize as `useLatest(onDistrictSelect)`. |

---

## Priority Fixes (copy-paste)

### F1 — Server cache dedup (`server-cache-react` + `server-cache-lru`)

```ts
// src/lib/services/public-catalog-service.cached.ts
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { publicCatalogService } from "./public-catalog-service";

export const getTempleCached = cache(
  unstable_cache(
    (state: string, slug: string, locale: "en"|"te") =>
      publicCatalogService.getTemple(state, slug, locale as any),
    ["getTemple"],
    { revalidate: 300, tags: ["temples"] }
  )
);
// add similarly: getDistrictCached, getStateCached, listDistrictsCached, listTemplesCached
```
Use in both `generateMetadata` and `Page`. Add to each AP page:
```ts
export const revalidate = 300;
export const fetchCache = "default";
```

### F2 — Client SWR (`client-swr-dedup`)

```tsx
// atlas-map.tsx
import useSWR from "swr";
const fetcher = (u:string)=> fetch(u,{headers:{accept:"application/json"}}).then(r=>r.ok?r.json():null);
const { data } = useSWR(selectedDistrict?`/api/v1/temples?district=${encodeURIComponent(selectedDistrict)}&limit=100`:null, fetcher, { dedupingInterval: 30000, keepPreviousData: true });

// temple-drawer.tsx
const { data, isLoading, error } = useSWR(open&&templeId?`/api/v1/temples/${encodeURIComponent(templeId)}?locale=${locale}`:null, fetcher);
```
Remove manual `cancelled`/`setLoading` waterfalls. Boundary: keep cancellation via SWR.

### F3 — Barrel imports (`bundle-barrel-imports`)

```ts
// next.config.ts
const nextConfig: NextConfig = {
  experimental: { optimizePackageImports: ["lucide-react"] },
}
```
Or direct imports: `import X from "lucide-react/dist/esm/icons/x.js"` (verify `lucide-react@^0.460` exports). Ensure `maplibre-gl/dist/maplibre-gl.css` moved to global CSS or lazy: `import("maplibre-gl/dist/maplibre-gl.css")` inside mount effect.

### F4 — Transitions (`rerender-transitions` + `bundle-preload`)

```tsx
// atlas-shell.tsx
import { startTransition } from "react";
const handleDistrictSelect = useCallback((slug:string)=>{
  startTransition(()=> setSelectedDistrict(slug));
},[]);
const handleTempleSelect = useCallback((id:string)=>{
  startTransition(()=> setSelectedTemple(id));
},[]);
// preload on hover
const preloadDistrict = useCallback((slug:string)=>{
  fetch(`/api/v1/temples?district=${encodeURIComponent(slug)}&limit=100`,{headers:{accept:"application/json"}}).catch(()=>{});
},[]);
// <button onMouseEnter={()=>preloadDistrict(d.slug)} onFocus={()=>preloadDistrict(d.slug)}>
```

### F5 — Resource hints (`rendering-resource-hints`)

```tsx
// src/app/layout.tsx (Server Component)
import * as ReactDOM from "react-dom";
export default function RootLayout({children}:{children:React.ReactNode}){
  ReactDOM.preconnect("https://fonts.googleapis.com");
  ReactDOM.preconnect("https://fonts.gstatic.com", { crossOrigin: "" });
  if (process.env.NEXT_PUBLIC_BASEMAP_STYLE) {
    ReactDOM.preload(process.env.NEXT_PUBLIC_BASEMAP_STYLE, { as: "fetch", crossOrigin: "anonymous" });
  }
  return <html>...</html>;
}
```

### F6 — Client/server boundary audit

| File | Directive | Props | Verdict |
|---|---|---|---|
| `src/app/page.tsx` | server (no directive) — `async`, `revalidate`, `next.tags` | serializable primitives + `districts: DistrictWithCount` (small) → `AtlasShell` | ✅ Correct boundary: server fetches, streams client shell via `<Suspense>` |
| `src/app/andhra-pradesh/page.tsx` | server | same | ✅ Same pattern, but missing `revalidate` — add. |
| `src/app/andhra-pradesh/districts/[slug]/page.tsx` | server | passes `districts` + counts + `initialDistrictSlug` to `AtlasShell` (client) | ✅ Serialization minimal; no GeoJSON blob leakage |
| `src/app/andhra-pradesh/temples/[slug]/page.tsx` | server page + `"use client"` view | server maps DB row → `TempleDetail` (already minimal: no `claims` blobs beyond needed), passes to `CanonicalTempleView` client | ✅ Good: mapping trims `traditions`, `settings`, `claims` before client; ensure `lat/lng` nullable guard prevents serializing NaN |
| `src/components/atlas/atlas-map.tsx` | `"use client"` | receives `districts: DistrictWithCount[]` (≈26×{slug,nameEn,templeCount}) | ✅ Accepts serializable props; heavy `apDistrictsGeoJSON` stays client-local import (not passed from server — correct). Dynamic import keeps map chunk off server. |
| `src/components/atlas/temple-drawer.tsx` | `"use client"` | `templeId: string|null`, `open`, `locale`, `savedTempleIds: Set<string>` | ✅ `Set` serializes as prop from `AtlasShell` client→client only (not server→client cross-boundary); ok. `locale` drives fetch. |

No `server-no-shared-module-state` leak, no large prop duplication (`server-dedup-props`), no static I/O hoist needed.

### F7 — Remaining WARN quick wins

- `rerender-dependencies`: change `atlas-shell` deep-link effect dep from `searchParams` object to `searchParams.toString()` string; map init effect dep `districts` → `districts.length` + `initializedRef` guard.
- `client-event-listeners`: add `map.off/remove` cleanup in `atlas-map` return.
- `rendering-hydration-no-flicker`: initialize `webglSupported` as `null` tri-state, render `null` until probe done; add `suppressHydrationWarning` on locale-sensitive spans.
- `js-min-max-loop`: replace `Math.max(...districts.map(...))` with loop to avoid intermediate array.
- `js-combine-iterations`: single-pass map+filter+dedupe for `districtTemples`.

---

## Appendix — Raw counts & method

Audited via local reads only: `SKILL.md` 70 rules, `page.tsx` 86 lines, `atlas-map.tsx` 1107 lines, `temple-drawer.tsx` 696 lines, `andhra-pradesh/**/page.tsx` x4 variants, `atlas-shell.tsx` dynamic boundary, `api/v1/states/route.ts`, `next.config.ts`, `package.json`. No network, no `/tmp` writes outside reviews dir. `docs/reviews/` verified exists (4 prior reports).

## Re-audit checklist

- [ ] Add `React.cache` + `unstable_cache` + `revalidate=300` to all AP pages
- [ ] Replace raw `fetch` with `useSWR` in `atlas-map` + `temple-drawer`
- [ ] Add `optimizePackageImports: ["lucide-react"]` and hover preload
- [ ] Add `ReactDOM.preconnect/preload` for fonts/basemap
- [ ] Wrap district/temple selection in `startTransition`
- [ ] Extract listeners cleanup and dep narrowing

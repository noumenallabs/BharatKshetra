# Bharat Kshetra — Audit & Re-architecture Plan

**Date:** 2026-12-04 · **Commit audited:** `71f766f` · **Scope:** entire repo (~52K LOC in `src/`)

**Original goal:** map every temple in India. Clicking a pin shows trustworthy information about that temple, with history labelled by evidence type.

---

## 1. Verdict in one paragraph

The stack (Next.js + PostgreSQL/PostGIS + Kysely) is the right one. The **architecture on top of it is not.**
The codebase holds three generations of UI and data model side by side. The newest UI still falls back to the oldest mock data.
The core flow (map → click → info) runs on a pattern that **cannot show more than 100 temples**. When the API returns nothing, that flow shows **fabricated content labelled "inscription / high confidence"**.
The "governed editorial workflow" is bypassed by the seed, by admin edits and by anonymous corrections.
**Recommendation: do not rewrite. Do a structural refactor in place,** driven by one modelling change:

> Split the **Place Registry** (every temple pin in India: name, coordinates and source, at gazetteer scale) from the **Dossier** (editorially governed history and visit content, for a much smaller set of temples). Serve the public **only from a published read model** written atomically at publish time.

Almost every inconsistency found below comes from forcing 100k+ OpenStreetMap pins through an editorial pipeline designed for ~75 hand-curated Andhra Pradesh dossiers, or from the reverse.

---

## 2. How this was verified

This audit does not just restate earlier reviews. Claims were checked against running code:

- Ran `pnpm db:migrate` and `pnpm db:seed` against a fresh PostgreSQL 16 + PostGIS 3 database.
- Started `next dev` and probed the public API, the SSR pages and the corrections endpoint with `curl`.
- `pnpm typecheck` passes. The unit suite takes over 80 s because ingest tests sleep on real backoff timers.

Earlier reviews in `docs/reviews/` and `docs/enhancements/` are mostly still accurate. Their findings were re-checked, and the ones that still hold are folded in below.

---

## 3. What the system actually is today

```
                      ┌──────────────── client bundle (every page) ─────────────────┐
 Providers ──────────►│ SavedPlacesContext ─► src/data/temples.ts  (2.7K lines fixtures)│
                      │ FilterContext      ─► src/data/temples.ts, districts.ts       │
                      │ atlas-map.tsx      ─► lib/data/mock-temples.ts (2K lines)     │
                      │                    ─► lib/data/ap-districts.ts (AP polygons)  │
                      │ temple-drawer.tsx  ─► mock-temples fallback when API ≠ 200    │
                      └──────────────────────────────────────────────────────────────┘
                                   │ fetch /api/v1/temples?state=all&limit=100
                                   ▼
 app/api/v1 ─► public-handlers ─► public-catalog-service ─► temple-repository ─► temples (LIVE row)
                                                       └─► record_revisions.snapshot (detail only, if present)

 admin UI (2K-line pages) ─► admin-context (localStorage + fetch) ─► admin_catalog_service ─► UPDATE temples (live)
 seed.ts ─► INSERT mock-temples + admin-data as status='published' (no revision)
 worker  ─► home-grown poller over background_jobs; most handlers only log
 ingest  ─► connectors ─► import-process ─► evidence tiers ─► auto-admission ─► publish as system actor
```

The documentation (README, AGENTS.md, ADRs) describes Graphile Worker, Auth.js OIDC, an immutable revision model and PMTiles. None of these exist as described (see §4.6).

---

## 4. Findings

Severity: **S1** breaks the product promise or is exploitable · **S2** structural flaw · **S3** debt.

### 4.1 Core flow: map → click → info

| # | Sev | Finding | Evidence |
|---|---|---|---|
| F1 | S1 | **The map can never show more than 100 temples.** It fetches one page (`limit=100`, the API rejects anything larger) and never paginates. For all of India this silently truncates. | `src/components/atlas/atlas-map.tsx:225-227`; `GET /api/v1/temples?limit=500` returns `VALIDATION_ERROR` |
| F2 | S1 | **The map draws mock temples instead of the database.** On All-India / no-district view, pins come from `ALL_MOCK_TEMPLES` (one per district). In other views, mocks are the fallback whenever the API returns 0 rows. | `atlas-map.tsx:1079-1120, 1165-1180` |
| F3 | S1 | **The drawer shows fabricated content when the API fails or the record is unpublished.** Any 404 (including a delisted temple) falls back to a client-bundled mock record. | `src/components/atlas/temple-drawer.tsx:122-140` |
| F4 | S1 | **Mock records invent evidence.** Each mock temple gets three claims hard-labelled `inscription/high`, `scholarly_interpretation/medium` and `oral_tradition/low`, plus invented timings and accessibility text. Coordinates are `district centroid + offset`. | `src/lib/data/mock-temples.ts:1962-2036` |
| F5 | S2 | Pins are one DOM `maplibregl.Marker` per temple, rebuilt on every filter or selection change. The clustered GeoJSON source `temples` is created but **never populated**. The PostGIS MVT endpoint `/api/v1/tiles/{z}/{x}/{y}` exists but is **never used**. | `atlas-map.tsx:539-545, 1123-1145`; `src/app/api/v1/tiles/[z]/[x]/[y]/route.ts` |
| F6 | S2 | District polygons on the map are **Andhra Pradesh only**, bundled into the JS, for every state including "All India". `boundary_versions` (the declared authority) is not used by the map. `public/tiles/india-districts.pmtiles` is 12 KB (effectively empty). | `atlas-map.tsx:6, 501` |
| F7 | S2 | Selecting a district draws a "route line" through all its temples in arbitrary API order. This is meaningless and reads as an itinerary. | `atlas-map.tsx:1057-1076` |
| F8 | S2 | **Temple pages are hard-wired to `/andhra-pradesh/temples/[slug]`**, including temples in other states. 205 `andhra-pradesh` literals across `src/`. | `temple-drawer.tsx:465,796`; `public-catalog-service.ts:776`; `src/app/andhra-pradesh/**` |
| F9 | S2 | **Not usable without JS** (invariant #4). SSR HTML for `/` contains no temple names or links, only "Loading map…". `useSearchParams` under `Suspense` bails the whole shell out to the client. | `curl /` → 0 temple links |
| F10 | S3 | The home page fetches its own API over HTTP (`localhost:3000/api/v1/states`) **and** queries the same table directly, then picks one. | `src/app/page.tsx:21-38` |
| F11 | S3 | "Open route" in the drawer is a placeholder. | `temple-drawer.tsx:757` |

### 4.2 Data integrity and the evidence model (the product's core promise)

| # | Sev | Finding | Evidence |
|---|---|---|---|
| D1 | S1 | **Seed publishes the mock fixtures as real, governed content.** After `db:seed` there are 86 temples with `status=published, evidence_tier=governed`, **0 with a `published_revision_id`** and 0 rows in `record_revisions`. | DB query after seed |
| D2 | S1 | **All 240 seeded claims have zero citations** (`claim_sources` empty). This violates invariant #3. Claim kinds are wrong: Ahobilam's "inscription" is *"Mentioned in the 100 Divya Desams praised by the Tamil Alwars"*, which is neither an inscription nor correct. | `temple_claims` × `claim_sources` |
| D3 | S1 | **Made-up coordinates are labelled `accuracy: "verified"`.** Ahobilam is served at 15.3975, 78.5, about 35 km off. | `GET /api/v1/temples` |
| D4 | S2 | **Five or more incompatible `Temple` shapes**: `src/types` `Temple`, mock `TempleDetail`, `AdminTemple`, `domain/schemas`, page-local `TempleDetail`, drawer `DrawerTemple`. Mapping is done with `any` fallback chains (`name?.primary \|\| name_en \|\| nameEn \|\| slug`). 601 `any` casts. | `atlas-map.tsx:252-282`, `temples/[slug]/page.tsx:55-80` |
| D5 | S2 | **Telugu is hard-coded into the core schema** (`name_te`, `summary_te`, `locality_te` on states, districts and temples) for a pan-India product. `temple_translations` exists but has a single reference outside migrations. | `v001_initial.ts`, `v002` |
| D6 | S2 | Location is stored three times (`latitude/longitude`, `location` via trigger, `location_3d`) with three overlapping spatial indexes. | `v005_pan_india_ingestion_and_spatial.ts:7-63` |
| D7 | S2 | Schema drift is patched by "drift" migrations. `record_revisions` is created with `record_type/record_id` while the code uses `entity_id/revision_number`. Status columns have no CHECK constraints. | `v001:549`, `v003`, `v004` |
| D8 | S3 | Fixtures carry Yelp-style `rating` and false "Wikimedia Commons / CC BY-SA" credits on placeholder art. | `src/data/temples.ts:105-110` |

### 4.3 Publication and editorial integrity

| # | Sev | Finding | Evidence |
|---|---|---|---|
| E1 | S1 | **Published content can change silently.** Admin edits `UPDATE temples` (the live row) directly, with sub-steps wrapped in `catch {}` and no transaction. List and search read live columns, so an edit to a published temple goes public immediately without a publish step. | `admin_catalog_service.ts:840-862, 1268` |
| E2 | S2 | **List and detail disagree.** Detail prefers `record_revisions.snapshot`. List, search, tiles and the sitemap read the live row. Sub-tables (claims, schedules, media) are always live. | `public-catalog-service.ts:358-410` vs `temple-repository.ts:30-58` |
| E3 | S2 | Auto-admission publishes ingest records as a "system actor", and a factual correction auto-delists them. The machinery spans evidence tiers, quarantine, review scores, auto-advance, state activation and a nightly self-re-enqueuing pipeline. It is very complex because pins are treated as editorial content (see §6.1). | `src/lib/editorial/*`, `src/worker/index.ts:56-80` |

### 4.4 Security

| # | Sev | Finding | Evidence |
|---|---|---|---|
| X1 | S1 | **Anyone can delist any auto-admitted temple with one anonymous request.** Verified: `POST /api/v1/corrections {category:"coordinates", proposedChanges:"this is wrong lol"}` changed `status` to `correction_required`, and the temple's API returned 404. There is no rate limit on this route. Pan-India pins are auto-admitted by design, so the whole map can be emptied by a script. | `public-catalog-service.ts:826-858` |
| X2 | S1 | **No admin sign-in exists.** There is no `/api/auth/*` route. `getAdminSession` only validates an existing cookie, so admin works only with `ALLOW_DEV_BYPASS=true`. That flag is honoured by `getAdminSession` even when `NODE_ENV=production`; only `proxy.ts` checks the environment. `better-auth` and `@auth/pg-adapter` are installed but unused. | `src/server/auth/auth-config.ts:128-133` |
| X3 | S1 | Postgres TLS is set to `rejectUnauthorized: false` in production. | `src/lib/db/index.ts:814` |
| X4 | S2 | The rate limiter is an in-memory `Map` keyed on a spoofable `X-Forwarded-For`, and it is used on only one route. | `src/lib/security/rate-limit.ts` |
| X5 | S2 | CSP `script-src` allows `cdn.jsdelivr.net` and `unpkg.com`. `eval("require")` appears in 7 admin routes. The `WWW-Authenticate` header is corrupted (`'Bearer [REDACTED]"dvara-admin"'`). | `src/proxy.ts:72`, `src/lib/auth/guards.ts:22,61` |
| X6 | S2 | The admin workbench still persists state to `localStorage` (18 calls) alongside the API. | `src/lib/admin/admin-context.tsx` |

### 4.5 Code structure

- **Dead code:** 9 legacy components (`AtlasMap`, `InteractiveMap`, `StoryDrawer`, `TempleCard`, `FilterBar`, `SearchModal`, `SavedPlacesDrawer`, `DistrictGrid`, `HeroSection`), `context/saved-places.tsx`, `data/store.ts`, `data/sources.ts` and `lib/data/mock-districts.ts`. **About 4.2K LOC with zero importers.**
- **Fixture/mock data in runtime paths:** about 8.7K LOC (`mock-temples`, `src/data/*`, `admin-data`, `FilterContext`), shipped to every visitor because the global `Providers` import it.
- **Three locale sources that disagree:** a cookie (layout), `LanguageContext` (localStorage) and a local `useState("en")` in `atlas-shell`.
- **God files:** `atlas-map.tsx` 1.5K, `admin/temples/page.tsx` 1.9K, `admin-data.ts` 1.7K, `admin_catalog_service.ts` 1.4K, `import-process.ts` 1.1K, `db/index.ts` 1K. Error handling is mostly `catch {}`.
- **Duplicated route trees:** `/andhra-pradesh/[districtSlug]` and `/andhra-pradesh/districts/[slug]`, a static AP tree beside `[stateSlug]`, and 36 state slugs hard-coded in three places.
- **Leftover "Dvara" branding:** 128 references (cookies, CSS classes, log prefixes).

### 4.6 Documentation vs reality

| Docs say | Reality |
|---|---|
| Graphile Worker | Not a dependency. A home-grown poller; `media:*`, `search:rebuild`, `cdn:invalidate`, `sitemap:generate` and `freshness:remind` only log. |
| Auth.js OIDC | Neither Auth.js nor better-auth is wired up. There is no login. |
| Immutable revisions, never silently edited | Live-row edits (E1). The seed bypasses revisions (D1). |
| `openapi:check` validates the API | It checks that 9 substrings exist in the YAML (`check-openapi.ts:16-27`). |
| `test:e2e`, `test:a11y` | The target directories do not exist. |
| Builds are type-checked | `next.config.ts:50` `ignoreBuildErrors: true`. |

---

## 5. Root causes

Fixing symptoms one by one is what the last three audits did. These are the causes underneath:

1. **One concept stretched over two products.** "Temple" means a 100k-row gazetteer pin *and* a curated, cited dossier. Evidence tiers, quarantine, auto-admission, auto-delisting and `community_attributed` all try to bridge that.
2. **No single public read model.** "Published" is a status flag on a mutable row, plus an optional snapshot. Every reader decides for itself what "published" means.
3. **No single domain contract.** Without one schema shared by DB, API and UI, every layer re-maps shapes with `any`, and fixtures fill the gaps.
4. **New layers were added without removing the old ones.** The AP pilot became pan-India, v1 components became v2, mock became DB. The old layer stayed as a "fallback" each time.
5. **Gates that pass by heuristic.** Substring OpenAPI checks, suppressed build type errors, missing e2e targets and audits written as roadmaps instead of failing tests.

---

## 6. Target architecture

### 6.1 Domain model: Place vs Dossier

```
 Place (gazetteer, 100k+)                 Dossier (editorial, 100s → 1000s)
 ───────────────────────                  ───────────────────────────────
 id, slug, primary_name                   place_id (1:1, optional)
 names[] (locale, script, kind, source)   revisions[] (immutable, jsonb snapshot)
 geom Point(4326), accuracy enum          claims[] (kind ∈ inscription|official_record|
 admin: state_id, district_id (PostGIS)            scholarly|oral_tradition) + ≥1 citation
 deity/tradition (nullable, sourced)      visit info (with verified_at / expires_at)
 external_ids (osm, wikidata, asi, ...)   media (rights-cleared)
 source attribution (ODbL etc.)
 status: active | merged | withdrawn
```

- A **Place** is a factual location record with attribution: "OSM says there is a temple named X here". It is shown as a pin with its source and needs **no editorial publishing**. Moderation is limited to merge and withdraw (spam, duplicates, non-temples).
- A **Dossier** is the governed content: claims with mandatory citations, evidence-kind labels and visit info. It is published only through the editorial workflow, as an immutable revision.
- Clicking a pin always works. It shows place facts and attribution. If a published dossier exists, it shows history and visit content too. Otherwise it shows "No verified history yet. Contribute a source."
- **This removes:** `evidence_tier`, quarantine, `auto-admission`, `auto-advance`, `state-activation`, `review-score` auto-publishing, the nightly self-perpetuating pipeline and anonymous auto-delisting. The honesty those were reaching for comes from the model itself.

### 6.2 Publication spine (one way to go public)

- **Working tables** hold drafts. **Read tables** (`public_places`, `public_dossiers`) are the only things the public API, SSR pages, tiles, search and sitemap ever read.
- `publishDossier(id, expectedRevision)` runs as **one transaction**: validate gates (≥1 citation per claim, evidence kind set, SoD for flagship) → insert immutable `dossier_revisions` row → upsert `public_dossiers` from that snapshot → audit event → enqueue cache invalidation. Unpublish deletes the read row in the same way.
- `public_places` is refreshed by the ingest/merge pipeline and moderation actions, also transactionally.
- **Enforced in the database, not by convention:** the web app connects as a `bk_public` role with `SELECT` on read tables only. Admin and worker use separate roles. A draft leak then becomes a permissions error, not a code-review miss.

### 6.3 Map delivery (scales to all of India)

- **Pins:** vector tiles from `public_places`, filterable by tradition, setting and has-dossier.
  - **Recommended:** keep the existing PostGIS `ST_AsMVT` route, re-pointed at `public_places`. Serve it with `Cache-Control: public, immutable` and a `?v={catalog_version}` key that is bumped on publish or merge. At 100k points with a GiST index this is cheap behind a CDN.
  - Later option: have the worker build PMTiles (tippecanoe) to object storage on a debounce, if CDN egress or DB load ever matters.
- **Boundaries:** state and district polygons from `boundary_versions` (Survey of India / LGD), built into a static PMTiles file per boundary version. No polygons in the JS bundle.
- **Client:** one MapLibre `vector` source with `circle`/`symbol` layers and native clustering through tile aggregation. No DOM markers. Feature properties carry only `id, slug, name, kind, has_dossier`. Remove the route line.
- **Click:** read `slug` from the feature → open the drawer → `GET /api/v1/places/{slug}` returns a compact place plus dossier summary → "Full page" links to the canonical SSR page.

### 6.4 URLs and SSR (no-JS usable)

- Canonical page: `/temples/{slug}`, independent of state. Browse pages: `/{state}` and `/{state}/{district}`, both SSR **lists** (paginated, crawlable) with the map as progressive enhancement.
- 301 the old `/andhra-pradesh/temples/*` and `/andhra-pradesh/districts/*` URLs through `slug_redirects`. Delete the static AP route tree.
- Map state lives in the URL (`?place=slug&z=&lat=&lng=`) with one reader. Locale comes from a cookie and is read server-side only.

### 6.5 Internationalisation

- Replace `*_te` columns with `place_names(place_id, locale, script, text, kind, source_id)` and `dossier_revisions.snapshot.translations{locale}`. UI strings go in message catalogs per locale (en, hi, te, ta, kn, ml, mr, bn, gu, or…).

### 6.6 Contracts and code

- `src/lib/domain/*`: Zod schemas are the **single source** for API DTOs. Generate `openapi.yaml` from them (`zod-openapi`) and generate a typed client. Contract tests validate real responses against the generated schema.
- Layering stays as ADR 0001 says (route → handler → service → repository) but is enforced with `eslint-plugin-boundaries`. **`src/lib/data/**` and `src/data/**` are deleted;** dev fixtures live in `scripts/fixtures/` and are loaded only through the publish service.
- **Admin:** server components plus server actions or `/api/v1/admin/*`. No client-side store and no localStorage.
- **Auth:** pick one, either Auth.js with an OIDC provider or better-auth, and delete the other. Hard-fail at boot if `ALLOW_DEV_BYPASS` is set while `NODE_ENV=production`.

### 6.7 Ingest and jobs

- Connectors (OSM, Wikidata, Commons, ASI, AP Endowments) keep their registry, but write to **`place_candidates` → match/merge → `places`**. They never write to dossiers and never publish anything.
- Wikidata, Wikipedia and ASI facts become **suggested claims with citations** in an editor queue. This is where the existing entity matcher, Indic phonetics and enrichment code is genuinely valuable.
- Jobs: adopt **graphile-worker**, as the docs already claim. Keep only handlers that do something. Delete log-only stubs until they are implemented.

### 6.8 Corrections

- Corrections are always queued and **never change public state directly**. Rate-limit in Postgres keyed on a trusted client IP (set by the CDN or load balancer), and add Turnstile/hCaptcha. Several independent reports can raise a *flag* in the admin queue; only an admin action withdraws or edits.

### 6.9 Target diagram

```
 Browser ─ SSR /, /{state}, /temples/{slug}  ─┐
        ─ MapLibre ─ /tiles/{z}/{x}/{y}.mvt?v= ┤ CDN
        ─ drawer  ─ /api/v1/places/{slug}     ─┘
                          │  (bk_public role: SELECT on read tables only)
                          ▼
             public_places ◄── merge/moderation ◄── place_candidates ◄── connectors
             public_dossiers ◄── publishDossier() tx ◄── dossier drafts ◄── editors / suggested claims
                          ▲
 Admin (SSR + server actions, OIDC) ── bk_admin role ── services ── repositories
 Worker (graphile-worker) ── bk_worker role ── tiles/version bump, ingest, link-check, PII purge
```

---

## 7. Phased plan

Every phase ends with **failing-then-passing tests** for its exit criteria. Prose checkboxes are not exit criteria.

### Phase 0: Stop the bleeding (≈1 week)
1. Remove anonymous auto-delisting from `submitCorrection` (X1). Add a Postgres rate limit and captcha on `POST /corrections`.
2. Remove every mock fallback from `atlas-map.tsx` and `temple-drawer.tsx` (F2, F3). An empty result shows an honest empty state.
3. Stop seeding mock content as published (D1–D3). The seed loads boundaries and taxonomy only. Real dossiers come in later through the publish service.
4. Set `rejectUnauthorized: true` with the RDS CA bundle. Refuse to boot with `ALLOW_DEV_BYPASS` in production. Remove `eval("require")`, fix `WWW-Authenticate`, drop jsdelivr/unpkg from the CSP. Set `ignoreBuildErrors: false`.
5. Delete the ~4.2K LOC of dead components and contexts.
6. **Exit:** integration test (real PostGIS in CI) proves an anonymous correction cannot change `status`. A grep gate fails CI if `mock-temples`, `src/data/` or `ALL_MOCK_TEMPLES` is imported from `src/app` or `src/components`.

### Phase 1: Domain and publication spine (≈2–3 weeks)
1. New migrations: `places`, `place_names`, `place_external_ids`, `dossiers`, `dossier_revisions`, `public_places`, `public_dossiers`, CHECK constraints, a single `geom` column. Migrate existing `temples` rows (published governed rows → place plus draft dossier, **not** auto-published; ingest rows → places).
2. `publishDossier` / `unpublishDossier` transactions. Port the good parts of `src/lib/editorial/publishing.ts` (FOR UPDATE, If-Match → 412).
3. DB roles `bk_public`, `bk_admin`, `bk_worker`. Point the public repositories at the read tables.
4. Zod domain schemas → generated OpenAPI → real contract tests. Replace `check-openapi.ts`.
5. **Exit:** adversarial tests show that a draft edit is invisible on every public surface (list, detail, search, tiles, sitemap) until published, and that `bk_public` cannot read draft tables.

### Phase 2: Map and click path (≈2 weeks)
1. MVT from `public_places` with a catalog-version cache key. Boundary PMTiles built from `boundary_versions` for all of India.
2. Rewrite `atlas-map.tsx` (1.5K → about 300 LOC): vector source, clustering, a click handler, URL state. Remove DOM markers and the route line.
3. Drawer → `GET /api/v1/places/{slug}`, with place and dossier sections and explicit evidence-kind badges plus citations.
4. `/temples/{slug}` canonical SSR page, `/{state}` and `/{state}/{district}` SSR lists, 301s, sitemap from `public_*`. Delete `src/app/andhra-pradesh/**`.
5. **Exit:** Playwright: load All-India → pins rendered from tiles (>100 seeded) → click → drawer shows the correct place → full page works with JS disabled.

### Phase 3: Admin, auth and editorial (≈2–3 weeks)
1. Wire up one auth system (OIDC) with sessions in Postgres, idle timeout and roles. Delete the unused auth dependency.
2. Rebuild the admin as server components around three queues: **Place moderation** (merge/withdraw), **Dossier editing** (draft → review → publish) and **Corrections and suggested claims**. Delete `admin-context.tsx` and `admin-data.ts`.
3. **Exit:** e2e covers sign-in → edit dossier → publish → visible publicly, and edit → not visible until republished.

### Phase 4: Ingest re-target (≈2 weeks)
1. Connectors → `place_candidates` → matcher → `places`. Wikidata, Wikipedia and ASI → suggested claims.
2. Move to graphile-worker. Delete stub jobs, `auto-admission`, `auto-advance`, `state-activation` and evidence-tier code, plus their backfill scripts.
3. **Exit:** idempotent re-run of the OSM connector on a fixture region produces zero new places and zero duplicates.

### Phase 5: i18n, quality and polish (ongoing)
- Locale catalogs and `place_names` for major Indian languages. Remove all `*_te` columns.
- Burn down `any` (601 instances) behind `@typescript-eslint/no-explicit-any: error` per directory. Finish the Dvara → Bharat Kshetra rename. Make the unit suite fast (fake timers).
- Accessibility (focus trap and restore in the drawer, landmarks) with axe in Playwright.
- Rewrite README, AGENTS.md and ADRs to match reality. Add ADR 0006 (Place vs Dossier) and ADR 0007 (published read model and DB roles).

**Rough total:** about 10–12 engineer-weeks to a credible public beta with a small number of real, cited dossiers plus a nationwide pin layer.

---

## 8. Delete list (once its phase lands)

`src/components/{AtlasMap,InteractiveMap,StoryDrawer,TempleCard,FilterBar,SearchModal,SavedPlacesDrawer,DistrictGrid,HeroSection}.tsx`, `src/context/saved-places.tsx`, `src/context/FilterContext.tsx`, `src/data/**`, `src/lib/data/**`, `src/lib/admin/admin-data.ts`, `src/lib/admin/admin-context.tsx`, `src/app/andhra-pradesh/**`, `src/lib/editorial/{auto-admission,auto-advance,state-activation,review-score,score-rows,batch-queue}.ts`, `src/lib/ingest/evidence-tier.ts`, `scripts/{auto-admission,auto-advance,admission-reeval,tier-backfill,batch-publish,claims-backfill}.ts`, `src/lib/contracts/check-openapi.ts`, `public/tiles/india-temples.*`, unused auth dependency.

---

## 9. Decisions needed from the product owner

1. **Place vs Dossier split** (§6.1): the main recommendation. It means a temple pin from OSM appears with its source attribution but without any history text until an editor writes a cited dossier.
2. **Launch scope:** a nationwide pin layer plus a deep set of dossiers for one region (Andhra Pradesh is the natural wedge), or something else?
3. **Auth provider:** which OIDC identity provider (Google Workspace, Microsoft, Auth0, Cognito)?
4. **Hosting of tiles:** dynamic MVT behind the CDN (simpler, recommended) or a pre-built PMTiles pipeline?
5. **Existing data:** treat all current DB content as drafts to be re-reviewed (recommended), or keep some records published?
6. **Verification-agent loop** (`scripts/verification-*`, v008): keep it as a *suggested-claims* producer feeding the editor queue, or remove it?

---

## 10. Risks

- **Data migration:** existing production rows, if any, must be mapped carefully. Mitigation: a migration dry run plus a diff report before cut-over.
- **Momentum loss from deletion:** much code goes away. Mitigation: phases are independently shippable, and Phase 0 is purely subtractive and safe.
- **OSM licensing:** ODbL requires attribution and share-alike for derived databases. The place layer must display attribution and keep OSM-derived data separable.

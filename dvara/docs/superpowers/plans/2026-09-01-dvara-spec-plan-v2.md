# Dvara Specification Completion Plan — v2 (Audited, Gated)

> **For agentic workers:** Use `superpowers:subagent-driven-development` or `superpowers:executing-plans` task-by-task. Steps use checkbox syntax. Do not reinterpret the spec silently — `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-application-spec.md` is the product authority.

**Goal:** Drive the repository from RED ("not public-beta ready" per `docs/reviews/2026-09-01-dvara-spec-re-audit.md`) to GREEN — a secure, durable, evidence-governed production atlas where every public read is an immutable published PostgreSQL revision, every admin write is an authenticated, authorized, audited transaction, and every release gate in `docs/release/public-beta-evidence.md` links to retained artifacts.

**Architecture:** Keep one modular monolith — Next.js 16 public/admin App Router, PostgreSQL 17 + PostGIS 3.5 via Kysely as sole record authority, Graphile Worker as persisted job queue, S3/CloudFront for media. No mock, `DataStore`, or `localStorage` authority survives into production paths.

**Tech Stack (pinned):** Next.js 16.3.3, React 19.2.8, TypeScript strict, Kysely 0.29.5, Zod 4.5.4, `uuid` v7 for IDs, Auth.js v5 (OIDC), Graphile Worker, MapLibre 5.24, pg 8.23, Tailwind 4. All pinned via `package.json` + `.nvmrc` Node 22 + `pnpm@9.15.3`.

---

## 0. How This v2 Relates to v1

`2026-09-01-dvara-spec-completion.md` (42 KB, 25 GAPs) remains the gap catalogue. `2026-09-01-dvara-spec-re-audit.md` proves v1's implementation left all P0s open: public source/media still exposed (now patched to 404), but public pages/sitemap still read fixtures, auth is a stub that mints an admin when `NODE_ENV=development` or `NEXTAUTH_SECRET` missing, workflow has no transition map, worker is `setInterval` logger, OpenAPI checker always returns true, ledger is 80 rows / 78 slugs / all flagship/published / one reviewer, seed inserts only state/traditions. v2 does not replace the catalogue — it re-sequences it into 14 gated execution units in the exact order the re-audit demands, adds per-phase validation with retained evidence, and makes "file exists ≠ done".

---

## 1. Success Criteria (outcome-oriented)

Public beta can be enabled only when all of these are true and each links to retained evidence:

1. `pnpm typecheck && pnpm lint && pnpm build` pass on CI and locally with `DATABASE_URL` set; production boot refuses mock fallback and missing secrets.
2. Every public page (`/`, `/andhra-pradesh`, `/andhra-pradesh/districts/{slug}`, `/andhra-pradesh/temples/{slug}`, `/andhra-pradesh/routes/{slug}`, `/search`, `/saved`, `/methodology`, `/about`, `/corrections`, `/privacy`, `/terms`) renders useful HTML from published PostgreSQL revisions even with MapLibre/JS disabled; no page synthesizes timing/access/transport/verification claims.
3. The only public API surface is section 13.2: `GET /api/v1/states/{slug}`, `GET /api/v1/states/{slug}/districts`, `GET /api/v1/districts`, `GET /api/v1/districts/{slug}`, `GET /api/v1/temples`, `GET /api/v1/temples/{slug}`, `GET /api/v1/routes`, `GET /api/v1/routes/{slug}`, `GET /api/v1/search`, `POST /api/v1/corrections`, plus health. `GET /api/v1/sources` and `GET /api/v1/media` stay 404; every handler returns cursor pagination, `ETag`/`If-None-Match`/`If-Match`/`412`, `x-request-id`, cache-control, and the section 13.1 error envelope.
4. `GET /api/v1/admin/*` rejects anonymous with 401 and forbidden with 403; every mutation validates actor, permission, record-state, separation-of-duties, and expected version in one transaction with an append-only audit row.
5. Temple ten-state, translation five-state, and visit-data five-state machines are the only way to change status; publishing is one transaction: gate validation → immutable revision → pointer → search refresh → cache-invalidation job; it names blocking fields without partial publish.
6. At least 75 unique admitted published temple profiles exist in PostgreSQL, ≥2 per district across all 26 districts, ≥10 qualified flagships, 3 reviewed published routes; single count query `WHERE status='published'` drives map, state page, district page, API, sitemap, and admin coverage.
7. Search is PostgreSQL `tsvector`+`unaccent`+`pg_trgm` ranked per section 9.8 with 1-char autocomplete (≤6), highlighting, full keyboard, `View all results`, and privacy-safe analytics; filters are AND-between / OR-within with stable URL serialization.
8. Saved places use only `dvara.saved-temple-ids.v1` (`{v, ids, notes, updatedAt}`); locale uses `dvara.locale` (180-day `SameSite=Lax`) and server-rendered Telugu/English with explicit fallback.
9. Corrections are honeypot + field-targeted `202 Accepted`, with eight-state triage, PII-restricted email visibility, 180-day purge, and material-correction public notes.
10. Media is signed-URL private S3 with JPEG/PNG/WebP validation (15 MB / 12 000 px), checksum, MIME sniff, malware scan, EXIF GPS strip, AVIF/WebP derivatives, moderation, rights/alt-text enforcement, expiry withdrawal with stable fallback.
11. No unscanned/unapproved or rights-expired asset is publicly addressable.
12. Worker is Graphile Worker with idempotent jobs, capped exponential backoff, 5-attempt dead-letter, trace IDs, admin visibility; web never does long-running media/import/link work.
13. CSP (strict), security headers, CSRF on browser mutations, rate limits (search 60/min/IP, reads 300/min/IP, corrections 5/hour/IP, uploads 30/hour/user, admin writes 120/min/user), body limits, HTTPS-only + SSRF-safe URL checks, rich-text allowlist, S3/MIME validation, secret scanning, and full PII redaction are enforced and security-tested.
14. Sitemap, canonical, OpenGraph, breadcrumb + `PlaceOfWorship`/`HinduTemple` JSON-LD, `permanentRedirect` for legacy ` /andhra-pradesh/{districtSlug}` and slug changes, and `410 Gone` for removals without successor all derive from published revisions.
15. Observability (OpenTelemetry traces, JSON logs, CloudWatch dashboards/alarms) covers publish/media/import/correction/cache flows with correlation/request IDs; RPO 15 min / RTO 4 h with rehearsed restore/rollback.
16. Terraform for VPC/RDS Multi-AZ/PostGIS/S3/CloudFront/Secrets/SES/networking/IAM/WAF/Route53/ACM/logging/alarms exists and `terraform validate` passes; runbooks for incidents/restore/rollback/jobs/corrections/rights/boundaries are executable and owned.
17. CI blocks merge on typecheck, lint, build, migration, unit, integration (PostGIS), contract (OpenAPI 3.1 generated from real Zod schemas, drift-checked), e2e, a11y, dependency/secret/container scans, Terraform validate.

---

## 2. Context and Current Facts (grounded)

**Spec & gates:** `dvara-application-spec.md` (2 922 lines, v1.0 2026-08-31) + `docs/release/public-beta-evidence.md` (all 42 checklist items currently unchecked — RED per spec section 28). Decisions in section 3 (working name, AP-only, no public auth, local saved, EN+TE, MapLibre, PG+PostGIS, modular monolith, server-rendered public, first-party workbench) are binding.

**What already exists and is keepable:**
- Next.js 16 App Router scaffold with `src/app/{page,about,admin,andhra-pradesh,api,corrections,methodology,privacy,saved,search,terms}` and MapLibre atlas showing 26 district features (`src/lib/data/ap-districts.ts`, `.geojson`).
- UI shells for admin temples/districts/routes/sources/corrections/media/audit/users/settings — visually present, not yet API-backed.
- Kysely schema + two migrations: `v001_initial` (PostGIS, `boundary_versions/states/districts/temples/temple_names/temple_traditions/temple_settings/temple_claims/claim_sources/temple_schedules/schedule_windows/schedule_exceptions/facility_types/temple_facilities/festivals/temple_festivals/media_assets/temple_media/temple_specialities/temple_practices/sacred_routes/sacred_route_stops/correction_submissions/editorial_reviews/record_revisions/audit_events/slug_redirects/admin_users/admin_sessions` + PostGIS columns) and `v002_governance_and_jobs` (`temple_translations/external_identifiers/admin_roles/admin_user_roles/import_jobs/background_jobs/route_translations/state_configs` + partial/GIN indexes). Both still miss several FKs/checks/GiST/GIN/trigram constraints called for in GAP-02.
- `src/lib/services/public-catalog-service.ts` + `src/lib/repositories/{geography-repository,temple-repository}.ts` already implement published-only filtering, cursor pagination, bbox/tradition/setting/facility filters, `tsvector` search helpers — but are not the live path for public pages/sitemap.
- `src/lib/api/public-handlers.ts` already implements `ETag`/`If-None-Match`, `x-request-id`, cache-control, Zod-validated `templeFilterQuerySchema`/`correctionSubmissionSchema`, 404/400/500 envelopes — now wired to `GET /api/v1/temples`/`/temples/{slug}`/`/routes`/`/search`/`/corrections` and returning 404 for `/sources`/`/media` (narrow closure verified in re-audit).
- Env schema + middleware locale cookie (`dvara.locale`, 180 d) + `x-request-id` + minimal security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

**What is still placeholder / wrong-path (must be replaced, not polished):**
- Public pages `src/app/andhra-pradesh/temples/[slug]/page.tsx` (`resolveTemple` over `ALL_MOCK_TEMPLES`+`TEMPLES_DATA`), district page, and `src/app/sitemap.ts` all read `src/lib/data/mock-*` / `src/data/*`; `temple-view.tsx` synthesizes `visit.morning/evening/accessibility/transport/sourceStatus` from missing fields ("stone steps typical", "Located in … district", "Epigraphical citations documented").
- `src/app/api/v1/*` previously used `src/data/store.ts` DataStore; now `sources`/`media` return 404 but `GET /api/v1/routes` still lacks explicit published-only check in the handler (service does, but hardening + contract test needed).
- `src/server/auth/auth-config.ts:getAdminSession()` mints a dev admin whenever `NODE_ENV=development` or `!NEXTAUTH_SECRET`; `src/middleware.ts` only checks cookie presence in production; `src/server/auth/roles.ts` matrix is never called by handlers.
- `src/lib/editorial/workflow.ts:validatePublishingGates` only checks name/coordinates/tradition/setting and a flagship author≠publisher hint — no 10-state map, no gate list from spec 10.3, no transition authorization.
- `src/worker/index.ts` is `setInterval` logger; `graphile-worker` not in `package.json`; `src/lib/contracts/check-openapi.ts` logs a hardcoded list and returns true.
- `src/lib/admin/admin-context.tsx` is a full `localStorage` authority (`dvara_admin_*_v2`) with `INITIAL_TEMPLES/…` from `src/lib/admin/admin-data.ts` (85 KB fixtures); no admin screen calls `/api/v1/admin/*`.
- `src/lib/db/seed.ts` inserts only state/traditions/settings and `INITIAL_SOURCES` (whose IDs like `src-ei` are not UUIDv7 → violates DB UUID columns); inserts zero districts/temples/revisions/routes; catches errors without failing.
- `docs/editorial/launch-content-ledger.csv` is 81 lines (header + 80 rows), 78 unique slugs, dupes `tirupati-sri-venkateswara-temple` + `nandyal-srisailam-…` (re-audit evidence), every row `flagship` + `published` + one reviewer, no source/claim/rights/revision/review evidence.
- Saved logic is split: `dvara.saved-temple-ids.v1` object exists in one provider but pages/components still read `dvara_saved_temples` / `dvara_saved_notes` array.
- Legacy redirect `src/app/andhra-pradesh/[districtSlug]/page.tsx` uses `redirect()` (307) not `permanentRedirect()` (308).
- `.nvmrc` (22) and doc fixes are in the worktree but unstaged (`git diff --stat` shows 8 files changed, `.nvmrc` still `??`); `terraform/main.tf` is VPC+RDS+S3+CloudFront skeleton only.

**Validation debt:** No retained `pnpm typecheck/lint/build/test` output; no CI workflow; `tsx` only transitively via `next`; performance/a11y/security scans not run (plan global constraint forbids running without approval — recorded as unrun).

---

## 3. Constraints and Non-Goals

**Constraints:**
- Spec is authority — do not silently reinterpret a requirement.
- PostgreSQL/PostGIS is the only server-side source of record; browser storage only for the documented saved object (`dvara.saved-temple-ids.v1`) and `dvara.locale`.
- Public reads fail closed to immutable published revisions; no invented facts, coordinates, timings, accessibility, sources, or translations enter published data.
- Admin auth is org OIDC via Auth.js; MFA through IdP; 8 h max session, 30 min idle, httpOnly `__Secure-` cookies, recent-auth checks. Authorization + workflow transitions enforced server-side.
- All persistent IDs are UUIDv7; slugs are aliases with `slug_redirects` + `410 Gone` handling.
- Public pages are server-rendered and useful when MapLibre/JS fails; telemetry and logs must redact correction text/email/exact coords/tokens/signed URLs/uploads.
- Counts say `Mapped in Dvara` / `Published records` / `Records reviewed this month` only.
- Preserve current visual direction unless accessibility/responsiveness/spec requires a change.
- Do not reset/delete unrelated worktree changes; inspect `git diff` before each task.
- No phase is complete because screens render — data, security, failure, and verification gates must pass.
- Do not run tests/lint/build/browsers/screenshots without explicit user approval; record as unrun until then.

**Non-Goals (this plan does not do):**
- Buying a production domain, brand launch, or trademark filing (spec requires clearance first).
- Second-state onboarding, nationwide launch, offline mobile app, microservice split, AI-generated claims, donation/ticketing, public ratings, priest portal, live crowds, turn-by-turn navigation, ads/sponsored ranking, scraping-to-publish.
- Re-theming the atlas beyond accessibility/spec-required fixes.

---

## 4. Key Decisions

| # | Decision | Recommendation | Why / Alternatives Rejected |
|---|---|---|---|
| D1 | Auth library | **Auth.js 5 (next-auth 5) with OIDC provider** + `@auth/pg-adapter` already in deps, backed by `admin_users`/`admin_sessions`; add `admin_user_roles` join + `roles.ts` policy. | Spec mandates Auth.js+OIDC; NextAuth 4 lacks the new `auth()` helper and better edge support. Alternative "custom JWT cookie" would re-implement session rotation/idle logic and fail the MFA-through-IdP requirement. |
| D2 | Session enforcement | **Middleware checks `auth()` + DB session row** (expiry, idle `updated_at`, `status=active`); API handlers call `requireAdminSession()` → `requirePermission()` → `requireRecordState()` sequentially; recent-auth (`<10 min`) for publish/unpublish/archive. | Cookie-presence check is the current P0-02 hole. Alternative "client-only guard" violates spec server-side enforcement. |
| D3 | One durable path | **Delete active production imports of `src/data/store.ts`, `src/lib/data/mock-*`, `src/data/temples.ts`, and `src/lib/admin/admin-context.tsx` authority** after replacement; public pages call `publicCatalogService` → Kysely → `status='published'` (+ `published_revision_id` when revisions exist); admin calls `adminCommandService` → transactional Kysely. Add `failClosed()` helper that 500s when `DATABASE_URL` missing in production instead of falling back. | Keeping fixtures as fallback masks DB outages and lets synthesized claims ship (P0-05). Alternative "dual-read with feature flag" doubles audit surface and is rejected by spec's single-source rule. |
| D4 | Workflow shape | **Explicit state-machine module** `src/lib/editorial/workflow.ts` exporting `TEMPLE_TRANSITIONS: Record<State, {to: State, roles: Role[]}>` + `canTransition(actor, from, to)` + `assertCanTransition()` + `publishGateChecklist` (all spec 10.3 gates). Editorial-review and fact-check are separate `editorial_reviews` stages; flagship separation-of-duties checked in the transaction. | Current helper is three-field stub. Alternative "dropdown writes status column directly" is the exact bypass the spec forbids. |
| D5 | Publishing transaction | **Single `db.transaction()`**: validate gates, `INSERT record_revisions`, `UPDATE temples SET published_revision_id, published_at, status='published'`, `INSERT editorial_reviews` + `audit_events`, `UPDATE search_documents` (or logical refresh), `INSERT background_jobs` for CDN/sitemap. `If-Match: W/"<revisionNumber>"` with `412` on stale. | Splitting across requests can publish half-baked records; spec P0-04 requires atomicity. |
| D6 | Search | **Keep PG-only**: `tsvector` (en+te+transliteration via `unaccent`+ custom transliteration table), `pg_trgm` (`%`/` <->` ranking), section 9.8 rank: exact name > transliteration > locality > overview > claim. Refresh via trigger + worker; no Elasticsearch/Typesense. | Spec mandates PostgreSQL full-text + `pg_trgm`; extra engine adds ops/IR for v1 and violates Mumbai-only infra. |
| D7 | API contract source | **Generate OpenAPI 3.1 from Zod** (`zod-to-openapi` or `ts-to-openapi`) from `src/lib/validations/*` + `src/lib/domain/schemas.ts`; `src/lib/contracts/check-openapi.ts` becomes a real drift check run in CI. | Hand-written spec would drift; current checker is false validator. Alternative "write YAML by hand" rejected for same reason. |
| D8 | Worker | **Graphile Worker** with persisted `background_jobs` table (already migrated) + typed tasks: `media:derivatives`, `media:malware_scan`, `search:rebuild`, `schedule:expire`, `freshness:remind`, `schedule:publish`, `cdn:invalidate`, `import:process`, `sitemap:generate`, `pii:purge`, `link:check`. Capped exponential backoff `(2^attempt * 1s, max 1 h)`, 5 attempts → dead letter, `traceId` on every job. | `setInterval` logger cannot survive restarts or scale. Alternative "BullMQ/Redis" adds ElastiCache cost; Graphile uses existing PG and matches spec. |
| D9 | Content admission | **Treat `launch-content-ledger.csv` as intake draft only**: dedupe by `canonical_slug`, reclassify to ≤10 flagships, enrich via import pipeline that requires claim/source/rights/review before `status='published'`. Seed `boundary_versions` geometry from `ap-districts.geojson` with checksum/license/effective date. | Labelling 80 rows "published" without evidence violates P0-06 and would let synthesized claims through. |
| D10 | Saved/locale | **One hook** `useSavedPlaces()` reading/writing only `dvara.saved-temple-ids.v1`; one-shot migration from `dvara_saved_temples`; `dvara.locale` read server-side in `layout.tsx`/`middleware` for SSR; 180-day expiry. | Split keys cause lost saves and SSR mismatch (P1-06). |
| D11 | Redirects | **`permanentRedirect` (308) for legacy `/andhra-pradesh/{district}` and slug changes via `slug_redirects`; `410 Gone` when removed without successor** (checked before 404). | `redirect()` is 307 and leaks SEO to duplicate URLs. |
| D12 | Terraform scope | **Extend existing `main.tf`** with private subnets/NAT/ALB/ECS Fargate (web+worker)/Secrets Manager/IAM least-privilege/WAF/Route53/ACM/logs/alarms/budget**; keep Mumbai `ap-south-1` hard-coded. | Skeleton alone cannot run a non-prod draft→publish flow (P1-09). Alternative "separate repo" would split review; monorepo keeps deploy+migration sequencing visible. |

---

## 5. Recommended Approach

**Sequence is the fix.** The re-audit's 14-step "Required Luna Execution Order" is the dependency order — each phase is a vertical slice that must pass its own data+security+failure+verification gates before the next starts. That prevents the v1 pattern of "screens render, data path still mocked".

**Tactical principles:**
1. Replace each temporary boundary behind a stable typed interface, then delete mock fallbacks only after the replacement is verified (spec global constraint).
2. Enforce failure-closed everywhere: missing `DATABASE_URL`/OIDC/S3 secrets in production → boot failure, not fixture fallback; `getDb()` throws typed `ServiceUnavailableError` that public handlers map to 500 with `x-request-id`, never to mock.
3. Keep visual direction frozen except for WCAG/contrast/radius/typography fixes called out in section 8.x.
4. Every phase appends its real files, commands, and evidence links to `docs/release/public-beta-evidence.md` — no mark without artifact.

**Target module boundaries (new behavior must enter through these):**
```
src/lib/db/{index,migrate,seed}          # migrations already there; seed becomes governed import
src/lib/domain/{schemas,errors}          # Zod + typed errors → OpenAPI source
src/lib/validations/*                    # per-route Zod schemas → public-handlers + OpenAPI
src/lib/api/{public-handlers,admin-handlers,http}  # ETag/Cache/x-request-id/error envelope
src/lib/services/{public-catalog-service,admin-command-service,search-service,media-service,correction-service}
src/lib/repositories/{geography,temple,route,source,media,correction,audit,revision} # Kysely only
src/lib/editorial/{workflow,publishing,gates,reviews}  # state machine + gate checklist
src/lib/auth/{auth-config,roles,guards}  # Auth.js + permission/state policy
src/lib/security/{csp,csrf,rate-limit,url-validation,sanitize} 
src/worker/{index,tasks/*,runner}        # Graphile Worker registration
src/app/api/v1/{...}                     # thin route shells → handlers
src/app/{andhra-pradesh,admin}/...       # server components → services
infrastructure/terraform/*               # ECS/RDS/S3/CF/Secrets/IAM/WAF/logs/alarms
```

---

## 6. Work Plan (14 gated phases — each is a commit/PR unit)

> Dependency rule: a phase may start only after the prior phase's **Validation** check marks pass and its evidence is appended to `docs/release/public-beta-evidence.md`. Phase 1 is the smallest viable proof.

### Phase 1 — Public API containment hardening (1–2 days)
**Owns:** `src/app/api/v1/sources/route.ts`, `src/app/api/v1/media/route.ts` (already 404), `src/app/api/v1/routes/{route.ts,[routeSlug]/route.ts}`, `src/lib/api/public-handlers.ts` (`GET_routes`/`GET_route` published-only guard), contract tests.
**Does:**
- [ ] Harden `GET /api/v1/routes` and `GET /api/v1/routes/{slug}` to return 404 when `status !== 'published'` (service already filters, but add explicit handler-level guard + missing-route distinction for audit).
- [ ] Remove any remaining public source/media projections (confirm no public import re-exports them).
- [ ] Add denial-focused contract tests: `GET /api/v1/sources → 404 + error.code=NOT_FOUND`, `GET /api/v1/media → 404`, `GET /api/v1/routes?status=draft → only published`, unpublished route slug → 404.
- [ ] Document exact public surface table in `docs/adr/0002-public-api-containment.md`.
**Validation:** `pnpm test:contract` (new cases pass); manual `curl -i` shows `x-request-id` + `ETag` on success, `404 {code:NOT_FOUND}` on decommissioned endpoints.
**Evidence for release:** link commit + contract output retained in `docs/release/public-beta-evidence.md#4`.

### Phase 2 — Real Auth.js/OIDC + RBAC (3–5 days, highest risk)
**Owns:** `src/server/auth/auth-config.ts`, `src/lib/auth/guards.ts`, `src/server/auth/roles.ts`, `src/middleware.ts`, `src/app/api/v1/admin/*`, `src/app/admin/layout.tsx`.
**Does:**
- [ ] Wire Auth.js 5 with OIDC (`OIDC_ISSUER`/`OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET`), PG adapter to `admin_users`/`admin_sessions`, `admin_user_roles` join for 6 roles (researcher/translator/editor/fact_checker/publisher/administrator).
- [ ] Implement session validation: expiry (8 h), idle (30 min `updated_at` sliding), `status=active`, MFA assertion passthrough from IdP, secure `__Secure-` httpOnly + `SameSite=Lax`.
- [ ] Enforce `getAdminSession()`: in production, missing/invalid session → `null` (no dev auto-admin); dev helper behind explicit `ALLOW_DEV_BYPASS=true` flag excluded from production build.
- [ ] Middleware + per-handler `requirePermission(permission, recordState)` + `403`/`401` envelopes + `recentAuth` check for publish/unpublish/archive.
- [ ] Seed `admin_roles` with permissions matrix; prevent self-escalation (`admin_user_roles.granted_by !== user_id` when granting `administrator`).
- [ ] Admin layout redirects to OIDC login when unauthenticated, shows role badge when authenticated.
**Validation:** Contract tests for `401` (no cookie), `403` (researcher calling `POST /api/v1/admin/temples/publish`), `200` (publisher+correct state); negative tests for self-escalation; `pnpm typecheck` proves `ROLES` exhaustiveness.
**Evidence:** auth flow recording, `401/403` contract output, roles table dump redacted.

### Phase 3 — One durable data path (3–4 days)
**Owns:** `src/lib/services/public-catalog-service.ts`, `src/lib/repositories/*`, `src/app/andhra-pradesh/temples/[slug]/page.tsx`, `src/app/andhra-pradesh/districts/[slug]/page.tsx`, `src/app/sitemap.ts`, `src/lib/db/index.ts` (`getDb` fail-closed), `src/data/*` + `src/lib/data/mock-*` removal.
**Does:**
- [ ] Make `getDb()` throw `ConfigurationError` when `DATABASE_URL` absent and `NODE_ENV=production`; callers map to `500 {code:CONFIGURATION_ERROR}` — never to fixtures.
- [ ] Move `andhra-pradesh/temples/[slug]/page.tsx` to `async` server component: `publicCatalogService.getTemple(stateSlug, slug, locale)` → `notFound()` on unpublished; delete `resolveTemple` fixture logic and synthesized `visit` fallbacks.
- [ ] Move `andhra-pradesh/districts/[slug]/page.tsx` + home + sitemap to PG: published-only counts, `lastModified = published_at`; districts list from `geographyRepository.listDistricts` with live `templeCount`.
- [ ] Delete active imports of `src/data/store.ts`, `ALL_MOCK_TEMPLES`, `TEMPLES_DATA`, `ROUTES_DATA`, `MOCK_DISTRICTS` from route handlers/pages; keep fixture files as `tests/fixtures/*` only.
- [ ] Add `src/lib/db/health.ts` for `/api/health` (process) vs `/api/ready` (DB + worker queue depth).
**Validation:** With `DATABASE_URL` unset, `pnpm build && NODE_ENV=production pnpm start` fails fast with config error; with DB, direct page loads (`/andhra-pradesh/temples/{slug}`) return 200 with HTML containing `sourceStatus`/`lastReviewedAt` and no "stone steps typical" fallback; `sitemap.xml` contains only published slugs with `lastmod` from `published_at`.
**Evidence:** build log, sitemap snapshot, HTML grep for synthesized strings (must be 0 hits).

### Phase 4 — Editorial state machine + publishing transaction (4–6 days)
**Owns:** `src/lib/editorial/workflow.ts`, `src/lib/editorial/publishing.ts`, `src/lib/editorial/gates.ts`, `src/app/api/v1/admin/temples/*`.
**Does:**
- [ ] Define `TEMPLE_STATES` (10), `TRANSLATION_STATES` (5), `VISIT_STATES` (5) + `TEMPLE_TRANSITIONS` map with role gates; implement `canTransition`/`assertCanTransition` + `listAllowedTransitions(actor, state)`.
- [ ] Implement `publishingGates` per spec 10.3 (name/geo/tradition/setting/prominence, ≥1 source, claim confidence, translation status, visit freshness, media rights, separate editorial+fact-check decisions, flagship separation-of-duties, reopening fact-check after material history change).
- [ ] Implement `publishTemple(templeId, actor, expectedVersion, reason)` transaction: gate check → `INSERT record_revisions` (immutable snapshot) → `UPDATE temples` → `INSERT editorial_reviews` (fact_check if needed) → `INSERT audit_events` → search refresh + `background_jobs` enqueue; `412` on `If-Match` mismatch; never partially publish.
- [ ] Add `POST /api/v1/admin/temples/{id}/publish`, `/unpublish`, `/review`, `/fact-check`, `/archive`, `/restore` + `GET /api/v1/admin/temples/{id}/revisions`, `/{id}/compare`, `/{id}/restore`.
- [ ] Forbid direct `status` writes outside workflow services ( DB `CHECK` constraint + service guard).
**Validation:** Unit tests for every transition × role × state (including flagship SoD, material-change reopening); integration tests for concurrent `If-Match` → one `200`, one `412`; publish with missing gate → `422 {blockingIssues: [...]}` and no row mutated.
**Evidence:** transaction trace, revision row dump, audit chain.

### Phase 5 — Exact public + admin API contracts + OpenAPI (2–3 days)
**Owns:** `src/lib/validations/*`, `src/lib/api/admin-handlers.ts`, `src/lib/contracts/check-openapi.ts`, `openapi.yaml` (generated), `src/app/api/v1/admin/*` remaining routes.
**Does:**
- [ ] Complete cursor pagination (opaque base64 `id:published_at`), `limit` max 100 (temples) / 20 (search), `sort` whitelist, `bbox` parsing via `parseBBox`, filters (state/district/tradition/setting/facility/locale) with `400 {fieldErrors}` on unsupported.
- [ ] Add `ETag`/`If-None-Match` (304), `If-Match`/`412`, `x-request-id` propagation, cache-control per section 13.4, body size limits (e.g. 256 KB for corrections), error envelope consistency.
- [ ] Generate OpenAPI 3.1 from Zod schemas; `check-openapi.ts` diffs `openapi.yaml` against real route handlers and fails on drift; add `pnpm openapi:check` to CI.
- [ ] Implement remaining admin routes: `draft CRUD`, `sources/media/routes/translations/imports/audit/users/roles/settings` with `If-Match` + `reason` mandatory for publish/unpublish/correction/archive/source-removal/rights-change + idempotency keys for publish/import/media-finalize.
- [ ] Add simplified same-origin `GET /api/v1/districts/{slug}/geometry?level=simplified` serving `simplified_geometry` only.
**Validation:** Contract suite for `200/304/400/401/403/404/409/412/413/422/429`; `pnpm openapi:check` passes; `openapi.yaml` snapshot reviewed.
**Evidence:** contract output + `openapi.yaml` diff.

### Phase 6 — Admin workbench wired to PostgreSQL (4–5 days)
**Owns:** `src/app/admin/temples/[id]/page.tsx`, `src/app/admin/*` pages, `src/lib/admin/admin-context.tsx` (deleted), hooks.
**Does:**
- [ ] Replace `AdminProvider` localStorage authority with server-state hooks (`useTempleDraft`, `useAdminQuery`) calling `/api/v1/admin/*`; autosave every 10 s, explicit save, dirty warning (`beforeunload`), conflict recovery (on `412` show diff + reload), server-side Zod validation with field-level errors.
- [ ] Build editor sections: localized names/overview/claims/specialities/practices/schedules-exceptions/facilities/sources/media/related routes/review/audit; each field maps to its DB table and shows review status.
- [ ] Add draft preview, published comparison, prior-revision inspection, restore-as-new-draft, scheduled publish, correction note, unpublish with reason dialog.
- [ ] Build dashboard queues: stale visit data (90/60/30 d), rights expiry, corrections, translation drift, coverage, duplicates, imports, recent publications; `/admin/users` + `/admin/settings`.
- [ ] Bulk CSV/JSON import: Draft-only, preview → validate → normalize → stable district matching → duplicate detection (trigram + geohash proximity).
**Validation:** Playwright e2e: create draft → autosave → explicit save → publish (gates fail → fix → publish succeeds) → public page shows new revision; concurrent edit → `412` + recovery; browser/ process restart retains change via DB, not localStorage.
**Evidence:** e2e trace video, `412` handling recording, audit log screenshot.

### Phase 7 — Governed import + launch-content admission (3–4 days)
**Owns:** `docs/editorial/launch-content-ledger.csv`, `src/lib/db/seed.ts`, `src/lib/import/*`, `scripts/import-launch-content.ts`.
**Does:**
- [ ] Fix ledger: dedupe 78 unique slugs, keep ≤10 flagships per spec 4.2, assign ≥2 per district (fabricate none — districts with <2 remain under-covered and checklist stays open until enriched), replace single reviewer with per-row reviewer evidence.
- [ ] Seed `states` + `boundary_versions` from `ap-districts.geojson` (compute `checksum`, store `license`, `effective_date`, `geometry` + `simplified_geometry`).
- [ ] Enrich seed to insert governed temple drafts: each needs ≥1 source, geo, tradition/setting (real rows only; do not invent coordinates/timings); then run editorial review pipeline to publish only admitted rows.
- [ ] Make `seed` idempotent (`ON CONFLICT DO NOTHING`/`DO UPDATE`), use real UUIDv7 (replace `createUuidV7` CUID2 bug with `uuid` v7 already in deps), fail on error instead of swallowing.
- [ ] Ensure single count query: `SELECT count(*) FROM temples WHERE status='published'` is the only source for every count surface; remove hard-coded `78`.
**Validation:** `pnpm db:migrate --test` on empty DB → pass; `pnpm db:seed` twice → idempotent; `SELECT count(*) FROM temples WHERE status='published' >=75` and `SELECT district_slug, count(*) GROUP BY` shows ≥2 per district; coverage report in admin matches API/map/sitemap.
**Evidence:** migration log, seed log, `SELECT` dumps, updated ledger snapshot.

### Phase 8 — Public SSR + counts + canonical navigation (2–3 days)
**Owns:** `src/app/andhra-pradesh/districts/[slug]/page.tsx`, `src/app/andhra-pradesh/routes/[slug]/page.tsx`, `src/app/page.tsx`, `src/app/search/page.tsx`, `src/components/atlas/*`.
**Does:**
- [ ] Server-load state/district/temple/route/search from PG; district/temple overlays keep canonical URLs; back/forward restores selected district/temple/camera/tab/filters/query; URL encodes filters in stable alphabetical order.
- [ ] Remove `andhra-pradesh/{districtSlug}` legacy route or make it `permanentRedirect("/andhra-pradesh/districts/{slug}")` (308).
- [ ] Fix sitemap/metadata derivation (already in phase 3, but confirm no fixture leakage).
**Validation:** E2e: direct loads of canonical URLs contain expected HTML; reload/back/forward/copy-link/share reproduce state; closing temple drawer returns to district focus; legacy URL returns `308`.
**Evidence:** HTML snapshots, navigation trace, HTTP header dump.

### Phase 9 — Remove synthesized claims + unknown/stale rendering (2 days)
**Owns:** `src/app/andhra-pradesh/temples/[slug]/temple-view.tsx`, claim/source/freshness components.
**Does:**
- [ ] Delete invented `visit` fallbacks ("stone steps typical", "Consult temple office", inferred `sourceStatus`); render explicit states: `Timings not yet verified`, `Timings stale — last verified {date}`, `Disputed`, `Approximate location` from `point_accuracy`/`verification_status`/`expires_at`.
- [ ] Render claim evidence badges (A/B/C/D) with linked sources, confidence, `disputed` + `dispute_note`; oral tradition and uncertainty visibly distinguished; no AI-generated history.
- [ ] Render rights/attribution and `lastReviewedAt` where spec requires.
**Validation:** Grep for banned strings = 0; visual review of flagship vs standard vs unverified profiles shows distinct unknown/stale/disputed/approximate states; claim without source cannot publish (gate).
**Evidence:** before/after screenshots, grep log.

### Phase 10 — Locale + saved + URL/history (1–2 days)
**Owns:** `src/middleware.ts`, `src/app/layout.tsx`, `src/context/saved-places.tsx`, search/filter hooks.
**Does:**
- [ ] Server-render locale from `dvara.locale` cookie (180 d, `SameSite=Lax`); `layout` picks `name_te`/`name_en` accordingly; locale switch sets cookie + preserves map/camera/tab/filters; explicit `English text` fallback with translation status badge.
- [ ] Consolidate saved to one service over `dvara.saved-temple-ids.v1` (Zod-validated `{v:1, ids: uuid[], notes: Record<id,string>, updatedAt: ISO}`); migrate once from legacy keys then delete readers of `dvara_saved_temples`; every surface (map pin, rail, saved page) subscribes to the same store.
**Validation:** E2e: save temple → reload → still saved; locale TE direct load server-renders Telugu; locale switch keeps map extent; legacy key migration tested.
**Evidence:** cookie header dumps, localStorage snapshot.

### Phase 11 — Corrections + media + visit freshness + worker jobs (4–5 days)
**Owns:** `src/app/api/v1/corrections/route.ts`, `src/app/api/v1/admin/corrections/*`, `src/lib/media/*`, `src/lib/visit/freshness.ts`, `src/worker/*`, `src/app/api/v1/media/*` (admin).
**Does:**
- [ ] Correction form: hidden `templeId`, `field`, honeypot, abuse CAPTCHA trigger, optional email, acknowledgment copy from spec; `POST /api/v1/corrections → 202`; 8-state machine with `reason` validation; acceptance → linked draft revision; public correction note for material changes.
- [ ] PII: email only visible to `fact_checker|publisher|administrator`; 180-day purge job.
- [ ] Media pipeline: private S3 presigned POST/PUT, JPEG/PNG/WebP + magic-byte check, 15 MB / 12k px limits, `checksum_sha256`, ClamAV/attachment scan stub → `moderation_status`, EXIF GPS strip, AVIF/WebP derivatives, focal point, rights/license/permission evidence + `expires_at`; cron job withdraws expired assets and alerts.
- [ ] Visit freshness: structured weekly windows + exceptions, `Asia/Kolkata`, `source_id`/`verification_status`/`verified_at`/`expires_at`; 90/60/30 d rules + immediate festival-exception expiry; `isOpenNow()` safe under all spec 11.6 conditions; freshness dashboard + reminders.
- [ ] Worker tasks for all of the above + `cdn:invalidate`/`sitemap:generate`/`link:check`/`search:rebuild`/`import:process`; retry/backoff/dead-letter/trace/admin visibility.
**Validation:** E2e correction → triage → accept → draft → publish → correction note visible; media upload with bad MIME/too-large/no-rights → `400/422`; expiry job removes asset without breaking page; freshness `isOpenNow` unit fixtures for all windows.
**Evidence:** job table dumps, dead-letter UI, purge log.

### Phase 12 — Security + privacy hardening (2–3 days)
**Owns:** `src/middleware.ts`, `src/lib/security/*`, `next.config.ts` (CSP), API handlers.
**Does:**
- [ ] Strict CSP (`default-src 'self'` + MapLibre/CloudFront allowlist, no `unsafe-inline` except nonce for Next.js), `HSTS`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY` (already partly there).
- [ ] CSRF: double-submit or `Origin`-checked token on browser mutations (`/api/v1/admin/*` + `POST /corrections` with cookie session).
- [ ] Rate limits via PG or in-memory token bucket (search 60/min/IP, reads 300/min/IP, corrections 5/h/IP, uploads 30/h/user, admin writes 120/min/user) with `429 {code:RATE_LIMITED, retryAfter}`.
- [ ] Body limits, `Content-Type` whitelist, rich-text allowlist (sanitize with `DOMPurify`-style allowlist for `overview`/`claim.text`), HTTPS-only + SSRF-safe URL validation (`isHttpsPublicUrl`, no private IP ranges), MIME sniff protection.
- [ ] Secrets Manager wiring (no secrets in `.env` in prod), audit/log redaction helper (`redactPII(logPayload)`), threat model `docs/security/threat-model.md`, quarterly access-review procedure.
**Validation:** Security contract tests for CSRF missing → `403`, rate limit → `429`, bad URL → `400`, body too large → `413`, CSP header present, logs contain no correction text/email/coords/tokens.
**Evidence:** header dumps, rate-limit test output, redaction log sample.

### Phase 13 — SEO + counts + accessibility + visual parity (2–3 days)
**Owns:** `src/app/layout.tsx`, `src/app/{sitemap.ts,robots.ts}`, `src/app/andhra-pradesh/temples/[slug]/page.tsx` (metadata), `src/app/globals.css`, `src/components/ui/*`.
**Does:**
- [ ] Per-record `generateMetadata` with canonical, `alternates` (te), OpenGraph, Twitter card, social image (from primary media or map extent fallback); breadcrumb + `PlaceOfWorship`/`HinduTemple` JSON-LD containing only governed published facts.
- [ ] `robots.ts`: index public canonicals; `noindex` for `/search`, `/saved`, `/admin`, `/api`, correction/preview pages.
- [ ] `permanentRedirect` for slug changes, `410` for removals; structured-data validation (Google Rich Results test checklist).
- [ ] Visual pass: enforce palette `#FBF3E5`…`#332820`, choropleth `#F8EDDA`→`#A97643`, 0–4 px radii, pills only for counts, no nested cards/glassmorphism/blobs, Manrope/Tiro Telugu, Lucide 1.7 stroke, 14 px body / 12–13 px metadata, motion durations + `prefers-reduced-motion: reduce` immediate.
- [ ] A11y: keyboard for districts/markers/clusters/rail/tabs/dialogs, marker clustering >40, list alternatives, non-color state, focus restoration, dialog semantics, target overlap checks.
**Validation:** Lighthouse/axe on home/district/temple/search; screen-reader walkthrough (VoiceOver + NVDA/Chrome); contrast checks; `sitemap.xml` matches published count; `410`/`308` header checks; structured-data validator.
**Evidence:** axe/lighthouse reports, keyboard walkthrough video, header dumps.

### Phase 14 — Observability + infra + CI + release sign-off (3–4 days)
**Owns:** `src/lib/observability/telemetry.ts`, `infrastructure/terraform/*`, `.github/workflows/*`, `docs/operations/runbooks.md`, `docs/release/public-beta-evidence.md`.
**Does:**
- [ ] OpenTelemetry traces (publish/media/import/correction/cache), JSON structured logs with `requestId`/`traceId`, CloudWatch dashboards/alarms for latency/errors/search quality/DB pool/cache/publishing/queue/freshness/corrections/media/link; route metrics per spec 20.
- [ ] Health `/api/health` (process) + `/api/ready` (DB + worker depth) with separate checks.
- [ ] GitHub Actions CI: `typecheck` → `lint` → `build` → `db:migrate --test` → `test:unit` → `test:integration` (PG service) → `test:contract` + `openapi:check` → `test:e2e`/`test:a11y` → `security:scan` + `gitleaks` → `terraform:validate`.
- [ ] Complete Terraform: private/public subnets/NAT/ALB/ECS (web+worker)/autoscaling/RDS Multi-AZ/S3/CF/Secrets/SES/IAM/WAF/Route53/ACM/logs/alarms/budget; deploy pipeline with migration sequencing + smoke + rollback; backup/PITR + restore rehearsal doc.
- [ ] Fill every gate in `public-beta-evidence.md` with owner/reviewer/date/links; brand/trademark/domain/privacy/terms/image-rights approvals retained.
**Validation:** CI green on PR; `terraform validate` + `plan` retained; backup restore rehearsal in non-prod; dashboards show real data; final go/no-go signed.
**Evidence:** CI logs, `terraform plan` output, dashboard screenshots, rehearsal logs, approval records.

---

## 7. Validation Plan (per-phase commands — run only after user approval)

| Phase | Commands (each retains output to `docs/release/evidence/<phase>/`) | Expected |
|---|---|---|
| 1 | `pnpm test:contract --grep sources/media/routes` · `curl -i` on public endpoints | 404 envelopes + `x-request-id` |
| 2 | `pnpm test:contract --grep admin-auth` · manual OIDC login | 401/403, no dev bypass in prod build |
| 3 | `pnpm build` · `DATABASE_URL= pnpm start` (prod) · `pnpm db:migrate --test` | fail-closed boot, no fixture strings in HTML |
| 4 | `pnpm test:unit --grep workflow` · `pnpm test:integration --grep publish` | 412 on stale, 422 blockingIssues, atomic revision |
| 5 | `pnpm openapi:check` · `pnpm test:contract --full` | drift 0, cursor+ETag+412 all pass |
| 6 | `pnpm test:e2e --grep editorial` | draft→publish e2e + conflict recovery |
| 7 | `pnpm db:migrate && pnpm db:seed && pnpm db:seed` · `psql -c "select count(*)"` | idempotent, ≥75/26×2/10/3 counts |
| 8 | `pnpm test:e2e --grep navigation` · `curl -I` legacy URL | HTML from DB, 308, back/forward |
| 9 | `grep -R "stone steps typical" src/` → 0 · visual diff | no synthesized claims |
| 10 | `pnpm test:e2e --grep locale/saved` | cookie + migration + SSR |
| 11 | `pnpm test:e2e --grep corrections/media` · job table query | 202→applied, expiry withdrawal, purge |
| 12 | `pnpm test:contract --grep security` · header dump · log grep | CSRF/429/400/CSP/redaction |
| 13 | `pnpm test:a11y` · Lighthouse · `curl -I` sitemap/410 | WCAG 2.2 AA, correct sitemap/redirects |
| 14 | `pnpm terraform:validate` · CI run · restore drill | green CI, plan clean, dashboards |

Highest-risk validation: **Phase 2 auth/RBAC** — a missed server-side check would silently expose all admin mutations; its `401/403` negative tests must pass before any later phase writes audited data.

---

## 8. Risks / Rollback

| Risk | Mitigation | Rollback |
|---|---|---|
| Real PG not available locally → integration tests blocked | Document `DATABASE_URL` local setup in README (already there); keep `db:migrate --test` runnable against Docker PG; CI provides PG service | Fixtures stay as `tests/fixtures/*` until PG path verified — no prod data loss |
| OIDC provider not yet provisioned → Phase 2 blocked | Implement Phase 1 first (no auth needed); Phase 2 behind `ALLOW_DEV_BYPASS` for local dev only, never in prod image; record blocker in `public-beta-evidence.md` | Keep stub behind flag; do not merge publish transactions until real OIDC lands |
| Content admission backlog (need 75 verified) | Prioritize 10 flagships first, then fill ≥2/district; ledger stays intake-draft until enriched | Launch with lower verified count but do not claim coverage — checklist stays RED, which is honest per spec principle 5 |
| Graphile Worker migration adds DB load | Use existing `background_jobs` table; concurrency 5; jobs idempotent | Disable worker dequeue; web still serves published reads |
| Broad CSP breaks MapLibre | Allowlist MapLibre CDN + `worker-src blob:`; test with `Content-Security-Policy-Report-Only` first | Roll CSP to report-only, file ADR |
| Any phase regresses public pages | Keep `src/app/**` behind `publicCatalogService` interface; old fixture pages only deleted after new pages have e2e coverage | `git revert` the phase commit; fixture files still exist in history until final deletion |

---

## 9. Open Questions (research could not close — need user input)

| # | Question | Why it matters | Safe default if unanswered |
|---|---|---|---|
| Q1 | OIDC provider/client/issuer — which IdP (Keycloak/Auth0/AWS Cognito) and realm? | Blocks Phase 2 `OIDC_ISSUER`/`WELL_KNOWN` wiring | Implement Auth.js against `OIDC_*` env placeholders; local dev uses `ALLOW_DEV_BYPASS` but prod boot fails without real issuer — remain RED until answered |
| Q2 | `boundary_version` licensed source + checksum for AP districts — approved vendor and license text? | Blocks Phase 7 district seeding with attribution | Seed geometry from existing `ap-districts.geojson` with `source="internal-draft"` and keep checklist item open until licensed source approved |
| Q3 | Primary media rights holder + license for launch images — owned vs `permission_granted`? | Blocks publishing flagships (rights gate) | Keep affected flagships in `needs_sources` until permission evidence keys exist; do not publish without rights |
| Q4 | Domain/advisor reviewers for 10 sample records — names and review dates? | Blocks Phase 7 `reviewed_by`/`reviewed_at` and section 28 gate | Use placeholder `reviewed_by` UUIDv7 with status `draft` and keep gate open |

---

## 10. Execution Contract

- Do not edit code while planning — this plan is the only artifact of this turn.
- Implement phases strictly in order; do not collapse them at publish — each phase is one commit/PR (plan structural commitment).
- Before each phase, `git diff --stat` and preserve unrelated worktree changes.
- After each phase, append real file list + command output paths to `docs/release/public-beta-evidence.md` and demo the expected validation before marking done.

**Next step:** Reply `Approve`, `Request changes`, or `Cancel`. On `Approve`, execution starts at Phase 1.

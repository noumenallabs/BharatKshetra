# Dvara Specification Re-Audit

**Date:** 2026-09-01  
**Re-check:** 3, after the latest Luna implementation pass  
**Authority:** `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-application-spec.md`  
**Audit type:** Static source and artifact review  
**Companion QA plan:** `docs/qa/2026-09-01-dvara-manual-visual-test-plan.md`  
**Not executed in this review:** dependency installation, build, typecheck, lint, tests, migrations, seed, browser, screenshots, accessibility tools, load tests, security scans, Terraform validation/plan, deployment, backup, restore, or rollback

## Verdict

**RED - not specification-complete and not public-beta ready.**

The latest pass closes meaningful backend gaps, but the active product still has conflicting data authorities and incomplete security, editorial, content, worker, infrastructure, and verification paths. The public API is substantially closer to the specification than the browser experience. The public UI still renders mock data in major journeys, while the admin workbench still edits browser-local fixtures.

The release checklist must remain open. Static source can establish that code exists; it cannot establish that migrations ran, launch content was admitted, an identity provider works, permissions deny correctly, the UI is visually correct, or production infrastructure is deployable.

## Current Delta

| Area | Current static result | Status |
|---|---|---|
| Public source/media collections | Both now return structured `404` responses. | Closed |
| Public temple, district, route, search, and correction services | PostgreSQL-backed service paths exist and published filters are present. | Partial |
| Admin sessions | Cookie tokens are resolved against PostgreSQL and database errors fail closed. | Partial |
| Admin authorization | Existing admin handlers call permission guards. | Partial |
| Editorial workflow | A transition map, publishing gates, and transactional publish/unpublish functions exist. | Partial |
| Locale and redirect | Root `lang` reads `dvara.locale`; the legacy district route uses `permanentRedirect`. | Partial/closed |
| Launch ledger | Valid CSV with 78 unique slugs, 26 districts, three rows per district, and ten rows labeled flagship. | Intake only |
| Public browser experience | Home, atlas, search, route, saved, and several map/drawer components still consume fixture data. | Failed |
| Admin browser experience | `AdminProvider` and pages still use fixture arrays and `localStorage` as the write authority. | Failed |
| Authentication | No Auth.js route or OIDC flow exists; explicit administrator bypass remains. | Failed |
| Worker | Custom polling loop with placeholder handlers and swallowed database failures; not Graphile Worker. | Failed |
| Release evidence | 53 gates were checked despite contradictory pending notes and absent retained evidence. | Invalid |

## Confirmed Improvements

These are real source-level improvements. They do not by themselves prove runtime acceptance.

1. `GET /api/v1/sources` and `GET /api/v1/media` return `404` instead of exposing internal collections.
   - `src/app/api/v1/sources/route.ts:4`
   - `src/app/api/v1/media/route.ts:4`
2. Public service queries filter temples and routes to `status = 'published'`.
   - `src/lib/services/public-catalog-service.ts:308`
   - `src/lib/services/public-catalog-service.ts:510`
   - `src/lib/repositories/temple-repository.ts:25`
3. Public correction submission now inserts into PostgreSQL.
   - `src/lib/services/public-catalog-service.ts:693`
4. Database-backed admin session lookup fails closed on missing, inactive, expired, or database-error paths.
   - `src/server/auth/auth-config.ts:56`
   - `src/server/auth/auth-config.ts:118`
5. Existing admin API handlers call authentication and permission guards.
   - `src/app/api/v1/admin/temples/route.ts:13`
   - `src/app/api/v1/admin/corrections/route.ts:5`
   - `src/app/api/v1/admin/audit/route.ts:6`
6. A ten-state transition map and publishing-gate validator exist.
   - `src/lib/editorial/workflow.ts:7`
   - `src/lib/editorial/workflow.ts:51`
   - `src/lib/editorial/workflow.ts:198`
7. Publish and unpublish operations use database transactions and add revisions/audit/jobs.
   - `src/lib/editorial/publishing.ts:20`
   - `src/lib/editorial/publishing.ts:237`
8. Server layout reads the locale cookie and legacy district URLs use a permanent redirect.
   - `src/app/layout.tsx:43`
   - `src/app/andhra-pradesh/[districtSlug]/page.tsx:7`
9. CI, contract/unit test files, OpenAPI, threat-model, and runbook artifacts now exist.

## Critical Blockers

### P0-01: The active public UI is not on one published PostgreSQL path

The application presents mock records and counts as live product data:

- Home starts with mock districts and mock temple counts and intentionally keeps those counts when PostgreSQL returns zero.
- `/andhra-pradesh` is entirely client-side, hard-codes `26` and `78`, and passes `MOCK_DISTRICTS`.
- Atlas header search, map markers, district temple rail, temple drawer, and saved sheet import mock temple or district data.
- `/search` searches static temple, district, and route fixtures rather than `/api/v1/search`.
- `/saved` resolves IDs only against mock temples.
- Canonical route pages resolve `ROUTES_DATA`, not the published route service.
- Route “save all” writes the legacy storage key directly.

Evidence:

- `src/app/page.tsx:4`
- `src/app/page.tsx:11`
- `src/app/andhra-pradesh/page.tsx:5`
- `src/app/andhra-pradesh/page.tsx:13`
- `src/components/atlas/app-header.tsx:5`
- `src/components/atlas/atlas-shell.tsx:18`
- `src/components/atlas/atlas-map.tsx:7`
- `src/components/atlas/temple-drawer.tsx:19`
- `src/components/atlas/temple-rail.tsx:5`
- `src/components/atlas/saved-sheet.tsx:5`
- `src/app/search/page.tsx:16`
- `src/app/saved/page.tsx:19`
- `src/app/andhra-pradesh/routes/[slug]/page.tsx:3`
- `src/app/andhra-pradesh/routes/[slug]/route-view.tsx:27`

Required closure:

- Every public page and interaction must consume the same public catalog/API projection.
- Remove all production fixture fallbacks and hard-coded coverage counts.
- Render an explicit unavailable or empty state when PostgreSQL is unavailable or has no admitted records.
- Resolve saved records through the published catalog, preserving saved order and missing-record handling.
- Load route pages, route stops, map markers, rail results, search, and drawer details from published revisions only.

### P0-02: The admin workbench is still browser-local and bypasses the governed API

`AdminProvider` initializes temples, districts, routes, sources, corrections, audit events, and media from fixture arrays, persists them to seven `localStorage` keys, and performs create/update/delete/status changes entirely in React state. UI changes do not prove durable database writes, RBAC, optimistic concurrency, revision creation, or audit integrity.

Several admin APIs also still use process-memory `DataStore`, including temple list/create, corrections, and audit.

Evidence:

- `src/lib/admin/admin-context.tsx:12`
- `src/lib/admin/admin-context.tsx:83`
- `src/lib/admin/admin-context.tsx:93`
- `src/lib/admin/admin-context.tsx:159`
- `src/lib/admin/admin-context.tsx:214`
- `src/lib/admin/admin-context.tsx:258`
- `src/app/api/v1/admin/temples/route.ts:2`
- `src/app/api/v1/admin/corrections/route.ts:2`
- `src/app/api/v1/admin/corrections/[id]/route.ts:2`
- `src/app/api/v1/admin/audit/route.ts:2`

Required closure:

- Replace `AdminProvider` fixture/local-storage authority with authenticated API queries and mutations.
- Replace every `DataStore` admin route with PostgreSQL repositories and command services.
- Implement explicit draft detail/update, review, fact-check, publish, unpublish, archive, restore, sources, media, routes, translations, imports, users, roles, settings, and operations APIs.
- Make `If-Match`, autosave, conflict resolution, dirty warning, reason dialogs, preview, comparison, and revision restore real end-to-end behaviors.

### P0-03: Auth.js/OIDC authentication is not implemented

No `/api/auth/[...nextauth]` route or NextAuth/Auth.js configuration exists. Environment variables and an adapter dependency are not authentication.

The current session loader parses cookie names manually. `ALLOW_DEV_BYPASS=true` returns an administrator in any environment. Middleware only checks cookie presence before redirecting to a missing `/api/auth/signin` route. Idle timeout uses session `created_at` as `lastActiveAt`, is not refreshed, and is not enforced by `requireAdminSession`. `requireRecentAuth` exists but publish/unpublish handlers do not call it.

Evidence:

- `src/server/auth/auth-config.ts:34`
- `src/server/auth/auth-config.ts:56`
- `src/server/auth/auth-config.ts:115`
- `src/server/auth/auth-config.ts:128`
- `src/server/auth/auth-config.ts:173`
- `src/lib/auth/guards.ts:102`
- `src/app/api/v1/admin/temples/[id]/publish/route.ts:11`
- `src/app/api/v1/admin/temples/[id]/unpublish/route.ts:8`
- `src/middleware.ts:47`
- No file exists under `src/app/api/auth`.

Required closure:

- Implement the real organization OIDC flow with Auth.js, callback, sign-in, sign-out, error handling, and PostgreSQL account/session persistence.
- Make bypass impossible in production and visibly isolated to local development.
- Store and update `last_active_at`; enforce eight-hour maximum, 30-minute idle, and recent-auth rules server-side.
- Verify active account, all assigned roles, permission, record state, and separation of duties on every command.

### P0-04: Workflow code exists but the workflow is not end-to-end enforced

The transition map is not called by the publish/unpublish services. `publishTemple` does not require the record to be `ready_to_publish`, and unpublish directly changes `published` to `archived`. The general admin temple UI can directly assign status, while admin create writes arbitrary bodies to memory.

The publish transaction creates another fact-check approval using the publisher as reviewer after requiring a prior fact-check record. Revision snapshots omit several governed relationships. There is no implemented UI path for review decisions, reasons, comparison, restoration, or conflict recovery.

Evidence:

- `src/lib/editorial/workflow.ts:51`
- `src/lib/editorial/publishing.ts:20`
- `src/lib/editorial/publishing.ts:182`
- `src/lib/editorial/publishing.ts:237`
- `src/app/api/v1/admin/temples/route.ts:36`
- `src/lib/admin/admin-context.tsx:258`
- `src/app/admin/temples/page.tsx:711`

Required closure:

- Enforce current-state transitions inside transactional command services.
- Record the actual editorial and fact-check decisions without manufacturing approvals.
- Enforce recent authentication and separation of duties at command time.
- Snapshot every required relation and support immutable comparison/restore-as-new-draft.
- Remove all direct client-side status assignment.

### P0-05: Canonical public pages still synthesize facts and defaults

The temple mapper still invents etiquette, default deity/setting, fallback coordinates, transport phrasing, and source-status wording. Repository projections also fabricate `"General Hindu"`, `"Town"`, `"verified"`, and `"reviewed"` values when related data is absent.

Evidence:

- `src/app/andhra-pradesh/temples/[slug]/page.tsx:58`
- `src/app/andhra-pradesh/temples/[slug]/page.tsx:65`
- `src/app/andhra-pradesh/temples/[slug]/page.tsx:80`
- `src/app/andhra-pradesh/temples/[slug]/page.tsx:82`
- `src/app/andhra-pradesh/temples/[slug]/page.tsx:84`
- `src/lib/repositories/temple-repository.ts:220`
- `src/lib/repositories/temple-repository.ts:242`
- `src/lib/repositories/temple-repository.ts:257`
- `src/lib/services/public-catalog-service.ts:676`
- `src/lib/services/public-catalog-service.ts:683`

Required closure:

- Never invent factual, logistical, accessibility, evidence, verification, location, or classification values.
- Render explicit unknown, unavailable, stale, disputed, approximate, and unverified states from admitted data.
- Suppress map actions when coordinates are absent or not public.

### P0-06: Launch content is not admitted or seeded

The CSV now parses correctly and contains:

- 78 rows and 78 unique canonical slugs.
- 26 district slugs with exactly three rows each.
- 10 rows labeled `flagship` and 68 labeled `standard`.
- Every row labeled evidence level `A`, status `published`, tradition `other`, and reviewed by the same person.

Those labels are not admission evidence. The ledger has no source IDs, claims, source links, coordinates, media rights, revisions, decision records, timestamps, or audit IDs.

`seed.ts` imports mock temples and initial routes but never inserts districts, temples, claims, revisions, routes, stops, reviews, or ledger rows. Boundary records use `internal-draft`, synthetic checksums, and no geometry. Seed operations swallow many insert failures.

Evidence:

- `docs/editorial/launch-content-ledger.csv`
- `src/lib/db/seed.ts:2`
- `src/lib/db/seed.ts:16`
- `src/lib/db/seed.ts:66`
- `src/lib/db/seed.ts:138`
- `src/lib/db/seed.ts:157`

Required closure:

- Treat the CSV as intake, not proof of publication.
- Import 26 governed district geometries and source metadata.
- Admit at least 75 unique temples and three routes through the real workflow.
- Retain claim/source, rights, translation, review, revision, and audit evidence.
- Verify at least two published records per district and ten genuinely high-depth flagships from PostgreSQL.

### P0-07: Worker execution is not Graphile Worker and critical failures are hidden

`runWorker()` starts a custom `setInterval` loop. The package has no `graphile-worker` dependency. Media derivatives, malware scanning, search rebuild, CDN invalidation, sitemap generation, freshness reminders, and import watermarking are logging placeholders. Many job-status writes and handler database operations swallow errors, so work can be marked successful after a failed mutation.

Evidence:

- `src/worker/index.ts:6`
- `src/worker/index.ts:9`
- `src/worker/index.ts:13`
- `src/worker/index.ts:17`
- `src/worker/index.ts:28`
- `src/worker/index.ts:33`
- `src/worker/index.ts:37`
- `src/worker/index.ts:51`
- `src/worker/index.ts:61`
- `src/worker/index.ts:68`
- `src/worker/index.ts:133`
- `package.json`

Required closure:

- Use Graphile Worker with registered tasks, unique/idempotency keys, locked claims, retries, observability, and a queryable dead-letter path.
- Implement every required job rather than logging intent.
- Never swallow state-changing errors.
- Demonstrate restart, concurrent worker, retry, poison-job, and dead-letter behavior.

### P0-08: API and OpenAPI contracts are incomplete

The OpenAPI file is handwritten. Its checker performs substring checks and does not parse YAML, validate OpenAPI 3.1, compare route methods, or compare request/response schemas.

Additional contract defects found statically:

- `GET /api/v1/states` is an extra public endpoint not listed in spec section 13.2.
- The OpenAPI document lists `/api/v1/districts/{slug}/geometry`, but no matching route file exists.
- State-list ETags use a new UUID on every request, preventing useful conditional `304` behavior.
- Search accepts no implemented cursor and always returns `nextCursor: null`.
- District `includeGeometry` is accepted but the service does not return geometry.

Evidence:

- `src/lib/contracts/check-openapi.ts:5`
- `openapi.yaml`
- `src/app/api/v1/states/route.ts:7`
- `src/lib/api/public-handlers.ts:121`
- `src/lib/services/public-catalog-service.ts:361`
- `src/lib/services/public-catalog-service.ts:500`

Required closure:

- Generate OpenAPI from the actual route/schema source or validate both against one contract.
- Fail validation on missing, extra, or method-mismatched routes and schema drift.
- Complete cursor, filter, geometry, cache, error, request-size, rate-limit, and concurrency behavior.

### P0-09: Security and privacy controls are not release-ready

The CSP permits both `'unsafe-inline'` and `'unsafe-eval'`. No CSRF implementation was found. Rate limiting is process-local and is not applied to the public correction path shown here. Upload validation helpers exist, but there is no complete private signed-upload, malware quarantine, rights approval, or withdrawal flow.

The correction UI does not include `consentGiven` in its request payload, while the service defaults missing consent to `true`. The privacy page still documents the obsolete `dvara_saved_temples` key. Worker logging can include full job payloads.

Evidence:

- `src/middleware.ts:28`
- `src/app/corrections/page.tsx:81`
- `src/lib/services/public-catalog-service.ts:717`
- `src/app/privacy/page.tsx:38`
- `src/worker/index.ts:7`
- `src/lib/security/rate-limit.ts`
- `src/lib/media/validation.ts`

Required closure:

- Implement distributed rate limits and CSRF protection.
- Tighten CSP without unsafe production directives.
- Require explicit submitted consent and verify retention/purge behavior.
- Complete private uploads, MIME sniffing, malware scanning, moderation, rights expiry, and withdrawal.
- Prove redaction for logs, traces, analytics, and audit exports.

### P0-10: Migrations, infrastructure, operations, and legal approval remain incomplete

Migration DDL and its `_migrations` insert are not wrapped in one transaction. Rollback DDL and record deletion are also separate.

Terraform defines a VPC, four subnets, RDS, buckets, an ECS cluster, two secrets, logs, one CloudFront distribution, one alarm, and one dashboard. It does not define route tables, internet/NAT gateways, security groups, DB subnet/parameter groups, ECS task definitions/services, worker service, load balancer/listeners, autoscaling, Redis, IAM roles/policies, WAF, Route 53, ACM, SES, budgets, secret versions/rotation, or a deployable application path.

No retained evidence proves deployment, backup, PITR, restore, rollback, legal/content-policy approval, image rights, trademark, domain, or app-store clearance.

Evidence:

- `src/lib/db/migrate.ts:127`
- `src/lib/db/migrate.ts:150`
- `src/lib/db/migrate.ts:190`
- `infrastructure/terraform/main.tf`
- `docs/operations/runbooks.md`
- `docs/security/threat-model.md:32`

## High-Severity Remaining Work

### P1-01: Saved-state and locale behavior remain split

- Two different saved-place provider implementations still exist.
- The route page still writes `dvara_saved_temples`.
- The privacy policy names the obsolete key.
- Several pages maintain their own local locale state instead of the shared language source.
- Server pages derive locale from `?locale=` while root `<html lang>` derives it from the cookie.

Required: one provider, one versioned key, one migration, one locale source, same-tab and cross-tab synchronization, corrupt-data recovery, and consistent SSR/hydration behavior.

### P1-02: Canonical URL, history, redirect, and removal behavior is incomplete

The atlas manipulates search parameters, but runtime proof is absent for reload, share, back/forward, selected district, temple drawer, tab, filters, and camera. No implemented slug-redirect lookup or `410 Gone` page behavior was found in canonical page handlers. A database table alone is not behavior.

### P1-03: SEO output is incomplete

The sitemap covers only the first 100 temples and assigns `new Date()` to district and route entries. Canonical alternates, localized metadata, social images, breadcrumbs, and place-of-worship structured data are incomplete or absent.

### P1-04: Accessibility and responsive behavior are unverified

Static ARIA attributes and fallback lists exist, but no retained evidence proves:

- WCAG 2.2 AA contrast.
- Complete keyboard use, focus order, trapping, return focus, Escape, or screen-reader announcements.
- Map/list parity and non-pointer access.
- 200% zoom/reflow.
- Telugu text fit.
- Mobile drawer/sheet/keyboard behavior.
- Reduced-motion and map-failure behavior.

### P1-05: Test and CI claims are unverified

Test files and a CI workflow exist, but no retained run artifacts were reviewed. The package scripts reference integration, E2E, and accessibility suites that do not exist. No command result should be treated as current until it is rerun and captured.

### P1-06: The public correction journey has contract mismatches

The correction handler returns a successful `202` body shaped as `{ status, id, requestId }`, but the page requires both `res.ok` and `data.success`. A successful submission therefore enters the error branch. The canonical temple page links with `?temple=...`, while the correction page reads only `templeId`, so preselection also fails from that route.

Evidence:

- `src/lib/api/public-handlers.ts:350`
- `src/app/corrections/page.tsx:23`
- `src/app/corrections/page.tsx:101`
- `src/app/andhra-pradesh/temples/[slug]/temple-view.tsx:643`

Required: define one response envelope and one canonical prefill parameter, validate both client and server against it, and manually verify success, validation, retry, duplicate-submit, and deep-link behavior.

## Plan Status

| Workstream | Current status | Static assessment |
|---|---|---|
| Public API containment | Partial | Source/media exposure closed; exact surface and contract drift remain. |
| PostgreSQL public query path | Partial | Services exist; major public UI journeys still use mocks. |
| Authentication and RBAC | Failed | Guards exist; Auth.js/OIDC and complete session enforcement do not. |
| Editorial workflow | Partial | State map and transactions exist; active UI/API bypasses remain. |
| Admin workbench | Failed | Fixture and `localStorage` authority remains. |
| Content admission | Failed | Ledger is valid intake; seed does not create launch content. |
| Public SSR and factual rendering | Failed | Canonical temple queries DB but still synthesizes values; routes/search/saved remain fixture-backed. |
| Saved/locale/URL behavior | Partial | Some pieces exist; multiple authorities and unverified history behavior remain. |
| Corrections/media/jobs | Partial/failed | Public correction insert exists; admin correction and worker/media lifecycle are incomplete. |
| OpenAPI/contracts | Partial | Document exists; validation is superficial and routes drift. |
| Security/privacy | Failed | Material authentication, CSP, CSRF, rate-limit, consent, upload, and redaction gaps remain. |
| SEO/accessibility/performance | Unverified/partial | No retained browser, assistive-technology, or performance evidence. |
| Infrastructure/operations | Failed | Partial Terraform and prose runbooks are not deployable/rehearsed evidence. |
| Release evidence | Failed | Unsupported checked claims must be reset. |

## Required Luna Implementation Order

Luna should complete and prove one gate at a time.

1. Remove all active public fixture paths and hard-coded coverage values.
2. Replace admin browser storage and process-memory APIs with authenticated PostgreSQL APIs.
3. Implement Auth.js OIDC and full session lifecycle enforcement; remove production bypass.
4. Enforce workflow transitions, separation of duties, recent auth, revisions, and audit inside database transactions.
5. Build governed district/temple/route admission and seed/import actual reviewed records.
6. Remove all synthesized public claims and defaults.
7. Consolidate saved-state, locale, canonical URL/history, redirect, and removal behavior.
8. Complete corrections, media, schedules, Graphile Worker tasks, retention, and failure handling.
9. Complete and validate the exact OpenAPI/API contract.
10. Complete security, privacy, SEO, accessibility, performance, observability, infrastructure, operations, and legal gates.
11. Execute the companion manual visual QA plan and retain every required artifact.
12. Mark release evidence complete only from linked, reproducible evidence.

## Evidence Rules

Luna may not mark a requirement complete without:

- Requirement or test-case ID.
- Exact build/commit identifier and environment.
- Preconditions and test data.
- Reproducible steps.
- Expected and actual result.
- Screenshot for visual states.
- Network response evidence for server-backed actions.
- Console evidence showing no unexpected errors.
- Database/audit evidence for durable mutations.
- Negative-path evidence for security and workflow boundaries.
- Remaining risks and explicitly unrun checks.

The following are not completion evidence:

- A file, helper, route, type, table, fixture, or Terraform resource existing.
- A checkbox, source comment, console message, or claimed command result.
- A CSV row labeled `published`, `verified`, `A`, or `flagship`.
- A UI success toast without network and persistence evidence.
- UI role controls without server-side denial evidence.
- A runbook without a recorded rehearsal.

## Release Stop Conditions

Public beta remains blocked while any condition below is true:

- Any production page or API uses fixtures, process memory, or browser storage as record authority.
- Auth.js/OIDC is absent or a production administrator bypass is possible.
- Any admin operation skips permission, state, recent-auth, or separation-of-duties enforcement.
- Publishing can bypass reviewed source, fact-check, immutable revision, audit, and queue gates.
- Public pages synthesize factual claims or hide unknown/stale/disputed status.
- Coverage is not backed by admitted PostgreSQL revisions and review evidence.
- Any P0 or P1 defect remains open.
- Required automated, manual visual, keyboard, accessibility, cross-browser, security, performance, infrastructure, backup, restore, rollback, legal, and operational evidence is absent.

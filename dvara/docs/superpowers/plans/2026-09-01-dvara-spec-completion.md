# Dvara Specification Completion Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the Dvara application against every public-beta requirement in `../dvara-application-spec.md`, replacing the current prototype data paths with a secure, durable, evidence-governed production implementation.

**Architecture:** Keep one modular monolith with a Next.js public and admin application, PostgreSQL/PostGIS as the sole record source of truth, and a Graphile Worker process for asynchronous work. Public reads expose immutable published revisions only; authenticated admin commands modify drafts through workflow-aware application services and append-only audits.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, PostgreSQL 17, PostGIS 3.5, Kysely, Zod, Auth.js with OIDC, Graphile Worker, S3/CloudFront, OpenTelemetry, OpenAPI 3.1, Terraform.

**Spec:** `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-application-spec.md`

## Global Constraints

- The application specification is the product authority. Do not reinterpret a requirement silently.
- Do not invent, infer, or promote mock temple facts, coordinates, timings, accessibility claims, sources, rights, or translations into published data.
- Public reads and search must fail closed to immutable published revisions.
- PostgreSQL/PostGIS must be the only server-side source of record. Browser storage is allowed only for the documented saved-place payload.
- Admin authentication uses organization OIDC. Authorization and workflow transitions are enforced server-side.
- All persistent domain entities use actual UUIDv7 identifiers. Slugs are aliases, never identity.
- Public pages remain server-rendered and useful when MapLibre or client JavaScript fails.
- English and Telugu are supported. Locale preference uses the `dvara.locale` cookie for 180 days.
- Saved places use `dvara.saved-temple-ids.v1` and the versioned object defined in the specification.
- Public counts say `Mapped in Dvara`, `Published records`, or `Records reviewed this month`; never `all temples`, `total temples`, or `complete list`.
- Every public factual claim, visit assertion, schedule, and image must carry the evidence, freshness, or rights state required by the specification.
- Preserve the current visual direction unless a change is required for accessibility, responsive behavior, or a stated specification rule.
- Preserve unrelated worktree changes. Before each task, inspect the current diff and do not reset or delete files not owned by that task.
- No phase is complete because screens render. Each phase requires its data, security, failure-state, and verification gates.
- Do not run tests, lint, builds, browsers, screenshots, or other automated verification without the user's explicit approval. Record them as unrun until approval is given.

---

## 1. Current Implementation Status

The repository contains substantial prototype coverage:

- public atlas, district, temple, route, search, saved, methodology, correction, privacy, terms, and about screens;
- a MapLibre atlas with 26 district features;
- English/Telugu client switching and local saved-place interactions;
- admin screens for temples, districts, routes, sources, corrections, media, and audit;
- a broad Kysely schema, one migration, Zod schemas, and mock content;
- basic page metadata and canonical public route files.

This is not yet a connected production application:

- public pages import static mock modules directly;
- public APIs use a process-memory `DataStore`;
- admin screens use a separate browser `localStorage` data model;
- PostgreSQL query functions exist but are not the active end-to-end data path;
- unauthenticated routes expose administrative reads and mutations;
- editorial workflow, revision integrity, content admission, security, worker, SEO, observability, infrastructure, and release gates are incomplete.

Do not remove working UI merely because its data path is temporary. Replace each temporary boundary behind stable typed interfaces, then delete mock/runtime fallbacks only after the replacement is verified.

---

## 2. Complete Gap Register

### GAP-01: Repository and Runtime Foundation

**Missing**

- Node.js 22 runtime pinning and reproducible local/CI setup.
- Separate web and worker entry points.
- Environment schema and startup failure for missing production configuration.
- Production Docker images and local PostgreSQL/PostGIS/S3-compatible development stack.
- Architecture decision records for any deviation from the specified stack.
- Useful project README; the current README is the Create Next App template.

**Complete when**

- Web, worker, database migration, and seed commands are documented and reproducible.
- Production mode refuses mock fallback and missing secrets.
- Health/readiness endpoints distinguish process health, database readiness, and worker readiness.

### GAP-02: Database Schema and Migration Integrity

**Missing**

- Tables required by the specification but absent from the current schema: `temple_translations`, `external_identifiers`, `admin_roles`, `admin_user_roles`, `import_jobs`, and `background_jobs`.
- Complete foreign keys, check constraints, unique constraints, partial indexes, GiST indexes, search-vector GIN indexes, and trigram indexes.
- Reliable migration runner and rollback/restore documentation.
- Actual UUIDv7 generation; `createUuidV7()` currently returns CUID2.
- Idempotent seed/import behavior and migration tests.
- Temple, source, route, revision, review, and admissible launch-content seeds.

**Complete when**

- The database represents every model in sections 11 and 12 of the specification.
- Every persistent ID validates as UUIDv7.
- Migrations apply to an empty database and to the previous schema without manual intervention.
- Database constraints prevent invalid workflow state, orphan links, duplicate slugs, and mutable published revisions.

### GAP-03: One Durable Data Path

**Missing**

- Elimination of `src/data/store.ts` from active route handlers.
- Elimination of public-page imports from `src/data/*` and `src/lib/data/mock-*`.
- Elimination of `src/lib/admin/admin-context.tsx` as an independent admin database.
- Removal of silent production fallback from failed PostgreSQL queries to mock content.
- Transaction-level application services for cross-domain writes.

**Complete when**

- Public page -> public query service -> PostgreSQL published revision is the only public read path.
- Admin page -> `/api/v1/admin/*` -> command service -> PostgreSQL draft/revision/audit transaction is the only editorial write path.
- A write made in admin is visible publicly only after an authorized publish and cache invalidation.
- Restarting the web process loses no accepted change.

### GAP-04: Public API Contract

**Missing**

- Published-only behavior on temple, route, district count, and search endpoints.
- Full filters: state, district, tradition, setting, facility, bounding box, locale, cursor, limit, and specified sorting.
- Cursor pagination instead of page-number pagination.
- Exact summary/detail response contracts from Appendices A and B.
- `ETag`, conditional reads, `x-request-id`, cache-control, and the specified error shape.
- Maximum limits and validation for search and list endpoints.
- Same-origin simplified district geometry endpoint.
- Correction submission returning `202 Accepted`.
- Generated OpenAPI 3.1 and contract tests.

**Complete when**

- Only the endpoints listed in section 13.2 are publicly writable/readable.
- Drafts, unpublished revisions, correction PII, audit records, and admin data cannot be retrieved from the public namespace.
- OpenAPI and runtime behavior agree for success, validation, authorization, conflict, not-found, and rate-limit responses.

### GAP-05: Admin API Boundary

**Missing**

- `/api/v1/admin` namespace.
- Draft CRUD, review decisions, fact-check decisions, publish/unpublish, correction revisions, sources, media, routes, translations, imports, audit, users, roles, and settings endpoints.
- `If-Match` optimistic concurrency on mutations.
- Mandatory `reason` validation for publish, unpublish, correction, archival, source removal, and rights changes.
- Idempotency protection for publish, imports, and media finalization.

**Complete when**

- No administrative mutation remains under the public API paths.
- Every mutation authorizes the actor, validates the record transition, checks the expected version, and appends an audit event in the same transaction.
- Stale writes return `412 Precondition Failed` without overwriting newer work.

### GAP-06: Authentication, Authorization, and Session Security

**Missing**

- Auth.js OIDC configuration and organization identity mapping.
- MFA assertion handling through the identity provider.
- Eight-hour maximum session, 30-minute idle timeout, secure HTTP-only same-site cookies, and recent-authentication checks.
- Roles: Researcher, Translator, Editor, Fact-checker, Publisher, Administrator.
- Server-side permission and record-state policy.
- `/admin/users` and role administration.
- Prevention of self-escalation.

**Complete when**

- Anonymous users receive `401` from admin APIs and cannot render authenticated admin content.
- Authenticated but unauthorized users receive `403`.
- UI visibility mirrors server authorization but is never the enforcement boundary.
- Role escalation, flagship separation of duties, and recent-authentication requirements have automated coverage.

### GAP-07: Application Security and Privacy

**Missing**

- Strict CSP and security headers.
- CSRF protection on browser mutations.
- Rate limits: search 60/min/IP, public reads 300/min/IP, corrections 5/hour/IP, upload URLs 30/hour/user, admin writes 120/min/user.
- Request-body limits, HTTPS-only external URL validation, MIME sniff protection, rich-text allowlist, and SSRF-safe link checks.
- Secrets Manager integration and secret/dependency/container scanning.
- Correction-email access control and 180-day post-closure deletion.
- Audit/log redaction for correction text, email, exact visitor coordinates, tokens, signed URLs, and uploads.
- Threat model and quarterly access-review procedure.

**Complete when**

- Security tests demonstrate authentication, authorization, CSRF, rate limits, upload validation, URL validation, and PII redaction.
- Corrections and audit endpoints are inaccessible from the public namespace.
- Retention jobs and deletion evidence exist.

### GAP-08: Editorial State Machine and Publishing Gates

**Missing**

- Full ten-state temple workflow, five-state translation workflow, and five-state visit-data workflow.
- Explicit transition policy by role.
- Separate editorial-review and fact-check decisions.
- Flagship separation of duties.
- Immutable published revision snapshots.
- Compare-with-published, restore-as-new-draft, scheduled publish, correction note, and unpublish behavior.
- Enforcement of every publishing gate in section 10.3.
- Reopening fact-check after material historical changes.

**Complete when**

- A status dropdown cannot bypass workflow.
- Publishing is one transaction: validate gates, create immutable revision, point the public record to it, append review/audit data, update search, and enqueue cache invalidation.
- Failed gate responses identify exact blocking fields without partially publishing.

### GAP-09: Editorial Workbench

**Missing**

- API-backed autosave every 10 seconds, explicit save, unsaved-change warning, conflict recovery, and structured validation.
- Complete editor sections: localized names, overview, claims, specialities, practices, schedules/exceptions, facilities, sources, media, related routes, review, and audit.
- Draft preview, published comparison, prior-revision inspection, and restore.
- Queue-based dashboard for stale visit data, rights expiry, corrections, translation drift, coverage, duplicates, imports, and recent publications.
- `/admin/users` and `/admin/settings`.
- Bulk CSV/JSON import restricted to Draft with preview, validation, normalization, stable-ID district matching, and duplicate detection.

**Complete when**

- Admin browser storage contains no authoritative editorial records.
- Every editor action survives browser/process restart and is attributable to an authenticated actor.
- Import can never create a published record.

### GAP-10: Evidence and Content Governance

**Missing**

- Claim-level evidence classes, claim/source linking, confidence rules, disputes, and oral-tradition provenance in active content.
- Source-quality enforcement; Level D cannot independently support published history.
- Localized-value review metadata and restricted structured rich text.
- Public source-status labels derived from governed data.
- Public correction notes for material corrections.
- Content QA records and domain-advisor review evidence.

**Complete when**

- Every published factual claim is traceable to admissible evidence.
- Public history visibly distinguishes record, interpretation, oral tradition, uncertainty, and dispute.
- Generated or illustrative content cannot enter a publishable revision.

### GAP-11: Visit Data and Freshness

**Missing**

- Structured weekly windows, exceptions, timezone, source, verification status, verification date, and expiry.
- Ninety-, sixty-, and thirty-day freshness rules plus immediate festival-exception expiry.
- Safe open/closed calculation.
- Source-backed facilities, accessibility, transport, phone, and website assertions.
- Unknown/stale/disputed public states.
- Freshness dashboard, reminders, and timing-refresh workflow.

**Complete when**

- Generic default timing, accessibility, and transport claims are removed from public record resolution.
- `Open now` appears only under every condition in section 11.6.
- Unknown and stale values are explicit, dated where appropriate, and never presented as current fact.

### GAP-12: Media and Rights Pipeline

**Missing**

- Private S3 upload flow with signed URLs.
- JPEG/PNG/WebP validation, 15 MB and 12,000 px limits, checksum, and MIME verification.
- Malware scanning, EXIF GPS stripping, AVIF/WebP derivatives, moderation, and focal points.
- Rights holder, license, permission evidence, expiry, and localized alt text enforcement.
- Automatic withdrawal at rights expiry with stable fallback layout.

**Complete when**

- Unscanned or unapproved media is never publicly addressable.
- Every published image has valid rights metadata and alt text.
- Rights expiration produces an alert and removes the asset without breaking the record page.

### GAP-13: Corrections

**Missing**

- Optional rather than required contact email.
- Hidden record ID, field being corrected, honeypot, abuse-triggered CAPTCHA, and specified acknowledgment.
- Public rate limiting and `202` response.
- New, Triaged, Needs source, Accepted, Rejected, Duplicate, Applied, and Closed state machine.
- Acceptance creating a linked draft revision.
- Authorized-only email visibility and retention purge.

**Complete when**

- Submission never changes public content directly.
- Applied correction ID is present in revision and audit history.
- Material corrections render a public correction note.

### GAP-14: Public Server Rendering and Canonical Navigation

**Missing**

- Server-side data loading from published records for state, district, temple, route, and search pages.
- Removal or permanent redirection of the legacy `/andhra-pradesh/{districtSlug}` route; `/andhra-pradesh/districts/{districtSlug}` is the canonical district route.
- Intercepting drawer navigation preserving canonical temple URLs.
- Browser back/forward restoration of selected district, temple, map camera, active tab, filters, and search query.
- URL-encoded canonical filter ordering.
- Share actions and `Share this map view`.
- Redirect handling for changed slugs and `410 Gone` for removed records without successors.

**Complete when**

- Direct canonical pages contain useful content in initial HTML.
- Reload, back, forward, copy-link, and external sharing reproduce the documented state.
- Closing a temple drawer returns to district focus.

### GAP-15: Search and Filters

**Missing**

- PostgreSQL English/Telugu/transliteration search using `tsvector`, `unaccent`, and trigram similarity.
- Exact ranking order from section 9.8.
- Published-only search index and transactional identity refresh.
- One-character autocomplete, maximum six results, matched-field highlighting, full keyboard behavior, and `View all results`.
- Full filter taxonomy, AND-between-groups/OR-within-group semantics, URL persistence, and stable alphabetical serialization.
- Filter consistency across district opacity, marker set, rail, counts, and full results.

**Complete when**

- Unit fixtures prove the specified ranking and normalization.
- Unsupported filters return `400`.
- No-result and degraded-search states use the specified behavior and copy.

### GAP-16: Saved Places and Language

**Missing**

- The specified versioned saved payload and storage key.
- One shared saved-place service; current screens use several ad hoc readers/writers.
- `dvara.locale` cookie, server-rendered locale selection, and 180-day expiry.
- Translation status and explicit `English text` fallback.
- Preservation of map and navigation state across locale changes.

**Complete when**

- Saved places survive restart, update every surface immediately, and require no account.
- Old prototype keys are migrated once or discarded safely.
- Telugu direct loads are server-rendered according to the saved cookie.

### GAP-17: Map, Accessibility, and Failure States

**Missing or unverified**

- Conformance to the fixed palette, 0-4 px structural radii, approved typography, Lucide icon language, minimum text sizes, and prohibition on nested cards/decorative visual effects.
- Replacement of repeated inline presentation styles with the specified CSS Modules and shared design tokens where those styles form reusable UI behavior.
- Keyboard operation for every district, marker, cluster, rail, tab, and dialog.
- Marker clustering over 40 visible records.
- Accessible list equivalents and non-color state distinctions throughout.
- Exact focus restoration and dialog semantics.
- Reduced-motion behavior matching the specified durations.
- Map-unavailable, image-failure, search-degraded, offline-map, loading, empty, stale, and disputed states.
- Target viewport overlap checks and screen-reader walkthroughs.

**Complete when**

- WCAG 2.2 AA review, keyboard walkthrough, VoiceOver, NVDA/Chrome or Firefox, TalkBack core flow, contrast, and reduced-motion evidence are recorded.
- A failed map script never produces a blank primary viewport.

### GAP-18: Counts and Launch Content

**Missing**

- One authoritative count derived from published revisions.
- Reconciliation of the hard-coded `78` with district data.
- At least 75 admitted published profiles.
- At least two admitted profiles in every district.
- Ten high-depth flagship profiles.
- Three reviewed and published routes.
- Versioned district-boundary source, effective date, license, checksum, validation, and public attribution.
- State configuration for language set, boundary version, district records, transliteration rules, initial extent, institutions, reviewers, and coverage threshold; these values remain hard-coded around Andhra Pradesh today.

**Complete when**

- Counts in map, state page, district page, API, sitemap, and admin coverage report match.
- All content passes source, claim, coordinate, translation, timing, rights, alt-text, and layout admission checks.
- The application makes no census-completeness claim.
- A fixture second state can be configured through data and settings without copying routes, components, services, or Andhra Pradesh-specific domain code.

### GAP-19: SEO and Discoverability

**Missing**

- Per-record canonical metadata, complete Open Graph previews, and social images.
- Breadcrumb and `PlaceOfWorship`/supported `HinduTemple` structured data.
- Dynamic sitemap with last-modified dates.
- Robots rules: public canonical pages indexable; search/admin/corrections/previews noindex.
- Permanent slug redirects and `410` removal handling.
- Structured-data validation and unsourced-hours exclusion.

**Complete when**

- Every published canonical record appears once in the sitemap.
- Drafts and private surfaces cannot be indexed.
- Structured data contains only governed published facts.

### GAP-20: Background Worker

**Missing**

- Graphile Worker process and persisted job state.
- Image derivatives, malware scanning, search-document rebuild, schedule expiry, freshness reminders, scheduled publish, CDN invalidation, imports, duplicate detection, sitemap generation, PII cleanup, and safe link checking.
- Retry, capped exponential backoff, five-attempt dead letter, trace IDs, and admin visibility.

**Complete when**

- Jobs are idempotent and retryable.
- Dead jobs are visible and actionable without database editing.
- Web requests do not perform long-running media/import/link-check work.

### GAP-21: Observability and Analytics

**Missing**

- OpenTelemetry traces, structured JSON logs, CloudWatch metrics/dashboards, and alert routing.
- Route latency/errors, search quality, map data, database pool, cache, publishing, queue, freshness, corrections, media, and link metrics.
- End-to-end traces for publish, media, import, correction, and cache invalidation.
- Privacy-safe product events from section 20.
- Thirty-day access-controlled diagnostic query retention with PII normalization.

**Complete when**

- Every production request and job has a correlation/request ID.
- The specified page/ticket thresholds are configured and tested.
- Prohibited analytics and log properties are demonstrably absent.

### GAP-22: Performance and Reliability

**Missing or unverified**

- CDN/cache behavior from section 13.4.
- Mobile p75 budgets for LCP, INP, CLS, JavaScript, map payload, HTML, and primary image.
- 99.9% public and 99.5% admin availability objectives.
- RPO 15 minutes, RTO 4 hours, backups, restore rehearsal, and rollback rehearsal.
- Database-outage cached-public behavior.

**Complete when**

- Approved-environment evidence shows every performance budget passing.
- Backup restoration and rollback are rehearsed and documented.
- Public cached pages remain usable during a short database outage.

### GAP-23: Testing and CI

**Missing**

- App-owned unit, integration, contract, accessibility, and end-to-end suites.
- Database-backed tests for publishing, revisions, corrections, imports, concurrency, permissions, search, and source effects.
- CI for type checking, lint, tests, build, migrations, OpenAPI drift, dependency scan, secret scan, container scan, and Terraform validation.

**Complete when**

- Sections 21.1 through 21.5 have traceable automated or documented manual evidence.
- Required checks block merge and release.
- No success claim relies solely on source inspection.

### GAP-24: Infrastructure and Operations

**Missing**

- Terraform for ECS Fargate in Mumbai, RDS PostgreSQL Multi-AZ/PostGIS, S3, CloudFront, Secrets Manager, SES, networking, IAM, logging, alarms, backups, and certificates.
- Deployment pipelines, migration sequencing, smoke checks, rollback, and environment promotion.
- Runbooks for incidents, restore, rollback, failed jobs, stale schedules, correction queue, media rights, and boundary changes.
- Named operational owners.

**Complete when**

- A non-production environment demonstrates the full draft-to-publish flow.
- Production deployment is repeatable from reviewed infrastructure and application artifacts.
- Dashboards, alerts, runbooks, and owners exist before public beta.

### GAP-25: Product, Legal, and Release Gates

**Missing**

- Formal Dvara name clearance or approved replacement.
- Approved district-boundary source/license attribution.
- Approved evidence and source-citation policy.
- Photography rights policy and evidence for every launch image.
- Domain-advisor review of at least ten sample records.
- Security, accessibility, content, performance, restore, and rollback sign-offs.

**Complete when**

- Every item in specification section 28 has an evidence link, owner, reviewer, date, and pass/fail state.
- Public beta cannot be enabled while any P0/P1 gate is failed or unverified.

---

## 3. Target File and Module Structure

Use these ownership boundaries. Existing UI components may be moved incrementally, but new domain behavior must enter through these modules.

```text
apps/
  web/
    src/app/
      api/v1/                         # public reads and correction intake only
      api/v1/admin/                   # authenticated admin commands and reads
      admin/
      andhra-pradesh/
    src/features/
      atlas/
      search/
      saved/
      locale/
      editorial/
    src/server/
      auth/
      http/
      cache/
  worker/
    src/jobs/
packages/
  config/
  database/
    src/migrations/
    src/queries/
    src/repositories/
  domain/
    src/geography/
    src/temples/
    src/evidence/
    src/visit/
    src/routes/
    src/editorial/
    src/corrections/
    src/media/
  contracts/
    src/public-api/
    src/admin-api/
  observability/
infrastructure/
  terraform/
docs/
  adr/
  editorial/
  operations/
  release/
```

Required application-service boundaries:

```ts
interface PublicCatalogService {
  getState(slug: string, locale: Locale): Promise<PublicState>;
  listDistricts(input: DistrictQuery): Promise<PublicDistrict[]>;
  listTemples(input: TempleListQuery): Promise<CursorPage<TempleSummary>>;
  getTemple(slug: string, locale: Locale): Promise<TempleDetail | null>;
  search(input: SearchQuery): Promise<CursorPage<SearchResult>>;
  listRoutes(locale: Locale): Promise<RouteSummary[]>;
  getRoute(slug: string, locale: Locale): Promise<RouteDetail | null>;
}

interface EditorialCommandService {
  createTempleDraft(input: CreateTempleDraft, actor: Actor): Promise<Draft>;
  updateTempleDraft(id: UUID, expectedVersion: number, patch: DraftPatch, actor: Actor): Promise<Draft>;
  submitReview(id: UUID, expectedVersion: number, actor: Actor): Promise<Draft>;
  decideReview(input: ReviewDecision, actor: Actor): Promise<Draft>;
  publish(id: UUID, expectedVersion: number, reason: string, actor: Actor): Promise<PublishedRevision>;
  unpublish(id: UUID, expectedVersion: number, reason: string, actor: Actor): Promise<void>;
}
```

Do not let route handlers, React components, or worker jobs write domain tables directly.

---

## 4. Ordered Implementation Work

Each task is a review boundary. Luna must finish, show the diff, and record verification state before continuing.

### Task 1: Protect the Baseline and Establish the Workspace

**Files**

- Modify: `package.json`
- Replace: `README.md`
- Create: `.nvmrc`
- Create: `.env.example`
- Create: `docs/adr/0001-modular-monolith.md`

**Steps**

- [ ] Capture tracked and untracked baseline without deleting or resetting existing work.
- [ ] Pin Node 22 and pnpm 9.15.3.
- [ ] Define scripts for web, worker, migration, seed, unit, integration, end-to-end, OpenAPI, and CI.
- [ ] Document local startup order, required services, environment keys, and production prohibition on mock fallback.
- [ ] Record the chosen modular-monolith boundaries and any necessary migration from the current root layout.
- [ ] Gate: a reviewer can identify every process and configuration dependency from README alone.

### Task 2: Complete Database and Domain Contracts

**Files**

- Move/replace: `src/lib/db/*` into `packages/database`
- Move/replace: `src/lib/domain/schemas.ts` into `packages/domain`
- Create migrations for all missing tables, constraints, indexes, and search documents.
- Create database and domain unit/integration tests.

**Steps**

- [ ] Implement real UUIDv7 generation and reject non-UUID persistent IDs.
- [ ] Add every missing table and relationship from section 12.
- [ ] Add PostGIS containment validation support and required indexes.
- [ ] Encode workflow, evidence, schedule, media, correction, and revision contracts in Zod.
- [ ] Add persisted state configuration for languages, map extent, transliteration, institutions, reviewers, and coverage thresholds.
- [ ] Add migration-state tracking and deterministic seed/import entry points.
- [ ] Gate: schema-to-spec table/index checklist is complete and migration evidence is recorded.

### Task 3: Build Repositories and Remove Runtime Mock Fallback

**Files**

- Create: `packages/database/src/repositories/*`
- Create: `packages/domain/src/*/services.ts`
- Replace: `src/lib/queries/public.ts`
- Retire after migration: `src/data/store.ts`, `src/lib/data/mock-*`, authoritative uses of `src/data/*`

**Steps**

- [ ] Implement repositories for geography, temples, evidence, visit data, routes, revisions, corrections, media, users, imports, and audit.
- [ ] Make public repositories select immutable published revisions only.
- [ ] Implement explicit development fixtures through seed/import commands, not runtime fallback.
- [ ] Reject startup in production when database configuration is absent.
- [ ] Gate: repository search finds no active public/admin import from mock data or `DataStore`.

### Task 4: Implement OIDC and Server Authorization

**Files**

- Create: `apps/web/src/server/auth/*`
- Create: `apps/web/src/middleware.ts`
- Create: `packages/domain/src/editorial/authorization.ts`
- Modify: all `/admin` layouts and admin API handlers.

**Steps**

- [ ] Configure Auth.js OIDC, secure session cookies, maximum session, idle timeout, and recent authentication.
- [ ] Persist admin identity and role mappings.
- [ ] Implement the six-role permission matrix and record-state checks.
- [ ] Require authentication for all `/admin` pages and `/api/v1/admin/*`.
- [ ] Prevent self-role escalation and enforce flagship separation of duties.
- [ ] Gate: anonymous, insufficient-role, stale-session, and self-escalation cases are denied server-side.

### Task 5: Implement Editorial Workflow, Revisions, and Audit

**Files**

- Create: `packages/domain/src/editorial/workflow.ts`
- Create: `packages/domain/src/editorial/publishing.ts`
- Create: `packages/domain/src/editorial/revisions.ts`
- Create: `packages/domain/src/editorial/audit.ts`

**Steps**

- [ ] Encode exact record, translation, visit, and correction states.
- [ ] Encode allowed transitions by role and record condition.
- [ ] Implement every publishing gate from section 10.3.
- [ ] Implement immutable revision creation and published-revision pointers.
- [ ] Implement correction and unpublish behavior without history deletion.
- [ ] Append actor, before/after revision, reason, request ID, IP hash, and outcome for every command.
- [ ] Gate: direct status assignment is impossible outside workflow services.

### Task 6: Implement Public and Admin HTTP Contracts

**Files**

- Replace: `apps/web/src/app/api/v1/**`
- Create: `apps/web/src/app/api/v1/admin/**`
- Create: `packages/contracts/src/public-api/**`
- Create: `packages/contracts/src/admin-api/**`
- Create: generated `openapi/openapi.yaml`

**Steps**

- [ ] Implement section 13.2 public routes with cursor pagination and published-only responses.
- [ ] Move all management operations to `/api/v1/admin`.
- [ ] Add `ETag`, `If-Match`, `x-request-id`, cache headers, exact errors, and request limits.
- [ ] Return `202` for accepted correction submissions.
- [ ] Generate OpenAPI 3.1 from the same Zod contracts used at runtime.
- [ ] Gate: contract tests prove namespace, status, error, caching, and concurrency behavior.

### Task 7: Connect and Complete the Admin Workbench

**Files**

- Replace: `src/lib/admin/admin-context.tsx`
- Modify: `src/app/admin/**`
- Create: `src/app/admin/users/page.tsx`
- Create: `src/app/admin/settings/page.tsx`
- Create: admin API client/query modules.

**Steps**

- [ ] Replace localStorage records with authenticated API queries and mutations.
- [ ] Implement autosave, explicit save, dirty warning, `If-Match` conflict recovery, preview, compare, and restore.
- [ ] Replace status dropdowns with allowed workflow commands and reason dialogs.
- [ ] Add all record-editor sections and governed inputs.
- [ ] Add actionable dashboard queues and coverage/freshness/import views.
- [ ] Add users, roles, state configuration, taxonomy, and publishing settings.
- [ ] Gate: create-to-publish and correction-to-revision flows work without browser-local authority.

### Task 8: Implement Content Import and Admission

**Files**

- Create: import contracts, parser, normalization, duplicate detection, preview UI, and worker job.
- Create: `docs/editorial/content-admission.md`
- Create: `docs/editorial/launch-content-ledger.csv`

**Steps**

- [ ] Accept CSV/JSON only into Draft.
- [ ] Validate schema, normalize names, match district UUIDs, detect duplicates, and preview all errors/warnings.
- [ ] Track source provenance and prohibit generated/illustrative facts.
- [ ] Create a ledger for 75 profiles, two per district, ten flagships, and three routes.
- [ ] Require documented content QA and reviewer evidence before publish.
- [ ] Gate: launch-content queries derive only from admitted published revisions.

### Task 9: Connect Server-Rendered Public Pages

**Files**

- Modify: state, district, temple, route, search, methodology, and policy route files.
- Create: server query/cache adapters.
- Modify: atlas components to accept contract data without mock imports.

**Steps**

- [ ] Load public content through `PublicCatalogService`.
- [ ] Remove or permanently redirect the legacy `/andhra-pradesh/{districtSlug}` route to the canonical `/andhra-pradesh/districts/{districtSlug}` route.
- [ ] Keep primary headings, lists, temple content, source status, and directions useful in initial HTML.
- [ ] Implement unknown, stale, disputed, approximate, and map-unavailable rendering.
- [ ] Remove synthesized timings, accessibility, transport, and verification labels.
- [ ] Gate: disabling client JavaScript or MapLibre still leaves canonical pages useful.

### Task 10: Implement Canonical Navigation, Search, Filters, Saved, and Locale

**Files**

- Modify: atlas shell/map/rail/drawer/header/filter components.
- Create: URL-state codec, saved-place service, locale cookie service, and search service.

**Steps**

- [ ] Encode district, temple, camera, tab, filters, and search query in canonical URL/history state.
- [ ] Implement intercepting temple drawer routes and correct close/back behavior.
- [ ] Implement PostgreSQL search and exact ranking.
- [ ] Implement full filter taxonomy and stable query serialization.
- [ ] Consolidate saved places under `dvara.saved-temple-ids.v1`.
- [ ] Persist locale in `dvara.locale` and server-render the selected language.
- [ ] Gate: reload/back/forward/share/language change preserve every required state.

### Task 11: Complete Map and Accessibility Behavior

**Files**

- Modify: atlas map, map dock, markers, rail, filters, saved sheet, drawer, global styles.
- Create focused accessibility tests and manual walkthrough records.

**Steps**

- [ ] Implement keyboard district, marker, cluster, rail, tab, and dialog interactions.
- [ ] Consolidate reusable presentation into CSS Modules and design tokens; verify palette, typography, radii, icon, text-size, and no-nested-card rules.
- [ ] Add clustering above 40 visible markers and fit-to-cluster behavior.
- [ ] Ensure selected/filter states do not depend on color.
- [ ] Add list alternatives and all specified failure states.
- [ ] Implement reduced-motion behavior and stable responsive dimensions.
- [ ] Gate: every section 16 and target-viewport check has recorded evidence.

### Task 12: Implement Corrections, Visit Freshness, Media, and Worker Jobs

**Files**

- Modify: correction page and admin correction queue.
- Create: worker jobs for correction retention, schedule expiry, media, imports, search, sitemap, CDN, duplicates, and link health.
- Create: S3 upload and media delivery modules.

**Steps**

- [ ] Implement the public correction contract and abuse controls.
- [ ] Implement correction workflow, draft linkage, public notes, and PII purge.
- [ ] Implement structured schedules, freshness evaluation, and safe `Open now`.
- [ ] Implement signed private uploads, scanning, derivatives, rights, moderation, and expiry.
- [ ] Make jobs idempotent, traced, retryable, and dead-lettered after five failures.
- [ ] Gate: no stale timing or unapproved/expired media is presented as current.

### Task 13: Complete SEO, Redirects, and Coverage Integrity

**Files**

- Create: `sitemap.ts`, `robots.ts`, structured-data builders, redirect/removal handlers.
- Modify: metadata for every canonical content route.

**Steps**

- [ ] Generate canonical title, description, Open Graph, social image, and last-modified values from published revisions.
- [ ] Add breadcrumb and place-of-worship structured data without unsourced hours.
- [ ] Exclude search, admin, corrections, drafts, and previews from indexing.
- [ ] Implement permanent slug redirects and `410` removal behavior.
- [ ] Make state/district/map/API/sitemap counts use one published-count query.
- [ ] Gate: sitemap, metadata, robots, redirect, removal, and structured-data checks pass.

### Task 14: Add Observability, Analytics, CI, and Infrastructure

**Files**

- Create: `packages/observability/**`
- Create: `.github/workflows/**`
- Create: `infrastructure/terraform/**`
- Create: `docs/operations/**`

**Steps**

- [ ] Add request/job tracing, JSON logs with redaction, metrics, dashboards, and alerts.
- [ ] Add privacy-safe product analytics with prohibited-property guards.
- [ ] Add CI checks for types, lint, unit, integration, end-to-end, accessibility, build, migrations, OpenAPI drift, security scans, and Terraform.
- [ ] Provision the specified AWS topology and least-privilege IAM.
- [ ] Document deployment, migration, rollback, restore, incidents, worker failures, freshness, corrections, rights, and boundaries.
- [ ] Gate: a non-production environment demonstrates deployment, restore, rollback, and alert delivery.

### Task 15: Close Content, Legal, and Public-Beta Gates

**Files**

- Create: `docs/release/public-beta-evidence.md`
- Update: content ledger and all policy/attribution pages.

**Steps**

- [ ] Record name-clearance decision.
- [ ] Record boundary license/source/effective date and public attribution.
- [ ] Record evidence-policy, photography-rights, and ten-record domain-advisor approvals.
- [ ] Confirm 75 admitted profiles, two per district, ten flagships, and three routes.
- [ ] Attach security, accessibility, performance, content, backup, restore, and rollback evidence.
- [ ] Assign operational owners and approve weekly editorial release procedures.
- [ ] Gate: every section 28 item and every section 29 acceptance criterion is PASS with evidence.

---

## 5. Required Verification Matrix

Verification is mandatory before a completion claim, but commands must remain unrun until the user authorizes automated checks.

| Area | Required evidence |
|---|---|
| Unit | Choropleth buckets, search ranking, schedules, freshness, publishing gates, RBAC, transitions, redirects, saved serialization, locale fallback, route order, spatial validation |
| Integration | Publish transaction, immutable revision, cache invalidation, search update, correction linkage, media pipeline, imports, concurrency conflict, source removal, RBAC |
| Contract | Every public/admin route against generated OpenAPI |
| End-to-end public | Atlas -> district -> temple -> tab -> save -> search -> language -> directions -> correction |
| End-to-end editorial | Draft -> evidence -> media -> review -> fact-check -> publish -> public read -> correction -> audit |
| Accessibility | Automated semantics, keyboard, VoiceOver, NVDA, TalkBack, contrast, reduced motion |
| Responsive | 360x800, 768x1024, 826x768, 1024x768, 1440x900 |
| Performance | All section 18 mobile p75 budgets |
| Security | Threat model, RBAC, MFA, CSRF, CSP, rate limits, upload, SSRF, dependency, secret, and container checks |
| Data | Boundary validity, district adjacency, counts, 75/2-per-district/10/3 admission |
| Operations | Dashboards, alerts, backup restore, rollback, job dead letter, runbooks, owners |

Suggested command families after authorization:

```bash
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm test:integration
pnpm test:contract
pnpm test:e2e
pnpm test:a11y
pnpm build
pnpm openapi:check
pnpm db:migrate:test
pnpm security:scan
pnpm terraform:validate
```

Record the exact command, environment, timestamp, exit code, and artifact URL/output in `docs/release/public-beta-evidence.md`.

---

## 6. Luna Execution Rules

1. Read the authoritative specification and this plan before editing.
2. Work on exactly one numbered task at a time.
3. Inspect current tracked and untracked changes before editing; preserve unrelated work.
4. State the files the task owns before changing them.
5. Do not replace a specified stack component without stopping for a product decision.
6. Do not keep a mock fallback in production paths to make a screen appear functional.
7. Do not mark content `published`, `reviewed`, or `verified` without admissible evidence.
8. Do not implement authorization only in React. Every rule must exist in the server command boundary.
9. Do not combine public and admin endpoints under one route because their payloads look similar.
10. Do not let a failed publish, import, correction, or media operation partially commit.
11. End each task with:
    - files changed;
    - requirements satisfied;
    - requirements still open;
    - verification run;
    - verification not run;
    - risks or decisions requiring the user.
12. Stop immediately for the specification's section 31 decision conditions.

---

## 7. Definition of Complete

Dvara is specification-complete only when all of the following are true:

- Every GAP-01 through GAP-25 completion condition is met.
- Every task gate is passed.
- Every public-beta checklist item in specification section 28 has evidence.
- Every acceptance criterion in specification section 29 is verified.
- There are no open P0 or P1 defects.
- No active runtime path depends on illustrative mock content, process-memory records, or admin localStorage.
- Unauthorized users cannot access admin data, mutate records, publish, or escalate roles.
- All public records are immutable published revisions with admissible evidence and honest freshness states.
- Counts match across database, API, UI, map, coverage report, and sitemap.
- The 75-profile, two-per-district, ten-flagship, and three-route content gates pass.
- Security, accessibility, performance, backup, restore, rollback, and operational checks have current evidence.

Until then, describe the system as a prototype, alpha, or incomplete implementation, not a completed public beta.

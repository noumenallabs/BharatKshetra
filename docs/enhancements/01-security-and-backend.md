# 01 — Security, Backend & Architecture Enhancements

## Critical (P0)

### 1.1 Eliminate Anonymous Public Delisting DoS & Replace In-Memory Rate Limiter
- **Where:** `src/lib/services/public-catalog-service.ts:615–645`, `src/lib/security/rate-limit.ts`
- **Current issue:**
  - `submitCorrection()` is a public, unauthenticated endpoint (`POST /api/v1/corrections`). Any submission with category `sthala_purana`, `epigraphy`, `architecture`, or `coordinates` against a non-`governed` published temple (`source_attributed` or `community_attributed`) immediately updates `temples.status = 'correction_required'`, delisting it from public reads.
  - `src/lib/security/rate-limit.ts` uses a process-local `Map<string, Bucket>` (unbounded memory growth, resets on restart, unshared across ECS tasks) and trusts the first entry of `x-forwarded-for`, which clients can spoof.
- **Improvement:**
  - Never auto-delist records on unauthenticated public input. Queue corrections in `correction_submissions` (`status = 'new'`) and surface a non-destructive "Correction under review" badge if needed; reserve status changes for authenticated moderators or multi-signal trusted reporters.
  - Replace the in-memory `Map` with a PostgreSQL-backed (or Redis/Upstash) sliding-window rate limiter with TTL cleanup, keying on the trusted proxy-appended IP (ALB rightmost hop) plus honeypot/Turnstile verification on `POST /api/v1/corrections`.
- **Acceptance criteria:** Unauthenticated `POST /api/v1/corrections` never alters `temples.status`; rate limits persist across restarts and cannot be bypassed by spoofing `X-Forwarded-For`.

### 1.2 Unify Authentication Stack, Remove Production Bypass & Enforce Idle Timeout
- **Where:** `src/server/auth/auth-config.ts`, `src/proxy.ts:111–145`, `package.json`, `README.md`
- **Current issue:**
  - `README.md` specifies Auth.js with OIDC; `package.json` installs `better-auth` (`^1.7.2`) and `@auth/pg-adapter` (`^1.11.3`), neither of which is imported anywhere in `src/`; `auth-config.ts` implements a custom raw cookie-to-`admin_sessions.id` DB lookup.
  - `src/proxy.ts:139` redirects unauthenticated `/admin` visitors to `/api/auth/signin`, which does not exist.
  - `auth-config.ts:125` returns `devAdminSession()` (`administrator` role) whenever `ALLOW_DEV_BYPASS === "true"`, without checking `NODE_ENV !== "production"`.
  - `SESSION_IDLE_TIMEOUT_MS` (30 min) and `isIdleTimedOut()` are never enforced in `getAdminSession()`.
- **Improvement:**
  - Commit to **one** auth stack (wire `better-auth` with PostgreSQL and OIDC/email sign-in, and remove unused `@auth/pg-adapter`), expose a working sign-in route matching `src/proxy.ts`, and remove legacy `dvara.*` / `next-auth.*` cookie fallbacks once migrated.
  - Hard-forbid `ALLOW_DEV_BYPASS` when `NODE_ENV === "production"` (fail startup or throw if set in prod).
  - Persist and update `last_active_at` on `admin_sessions` and reject sessions exceeding the 30-minute idle window.
- **Acceptance criteria:** Full login/logout/RBAC flow works end-to-end against PostgreSQL; setting `ALLOW_DEV_BYPASS=true` with `NODE_ENV=production` fails closed; idle sessions expire after 30 minutes.

### 1.3 Fix Admin Workbench Split-Brain Persistence (`localStorage` vs. PostgreSQL)
- **Where:** `src/lib/admin/admin-context.tsx`, `src/lib/admin/admin-data.ts`, `src/app/admin/layout.tsx`
- **Current issue:**
  - `AdminProvider` initializes from 1,688 lines of hardcoded seed data (`INITIAL_TEMPLES`, `INITIAL_DISTRICTS`, etc.) and writes every entity collection to `localStorage` (`dvara_admin_*_v2`).
  - Only temple mutations call `/api/v1/admin/temples`. `updateDistrict`, `addRoute`, `updateRoute`, `deleteRoute`, `addSource`, `updateSource`, `deleteSource`, `approveCorrection`, `rejectCorrection`, `markCorrectionInReview`, `addMedia`, `updateMedia`, and `deleteMedia` only mutate browser state and `localStorage`—edits disappear for other admins or on reload/reset.
  - `AdminLayout` exposes a client-side `Reset Seed` button in production UI.
- **Improvement:**
  - Wire every admin entity mutation to authenticated `/api/v1/admin/*` routes backed by PostgreSQL with Zod validation and real `audit_events` writes.
  - Delete `localStorage` persistence and `INITIAL_*` seed fallbacks from `admin-context.tsx`, and remove the `Reset Seed` button from production admin chrome.
- **Acceptance criteria:** Zero `localStorage` usage in `src/lib/admin/`; every admin create/update/approve/reject action survives a hard reload in a fresh browser profile and writes to PostgreSQL `audit_events`.

---

## High (P1)

### 1.4 Enforce PostgreSQL TLS Certificate Verification
- **Where:** `src/lib/db/index.ts:480`
- **Current issue:** `ssl: sslEnabled ? { rejectUnauthorized: false } : false` disables certificate verification in production.
- **Improvement:** Bundle or reference the AWS RDS CA certificate (`rds-combined-ca-bundle.pem` / `global-bundle.pem`) and set `rejectUnauthorized: true` when `sslEnabled` is true (allowing an explicit `DATABASE_SSL_INSECURE=true` override only in local dev).

### 1.5 Tighten CSP `script-src`
- **Where:** `src/proxy.ts:75–77`, `next.config.ts:15`
- **Current issue:** `script-src` allows `https://cdn.jsdelivr.net` and `https://unpkg.com` alongside per-request nonces, letting any script hosted on those CDNs execute.
- **Improvement:** Remove `https://cdn.jsdelivr.net` and `https://unpkg.com` from `script-src` (MapLibre is already bundled/dynamically imported via `maplibre-gl` in `package.json`), keeping production `script-src` strictly `'self' 'nonce-<nonce>'`.

### 1.6 Clean Up `src/lib/auth/guards.ts` Runtime Hacks
- **Where:** `src/lib/auth/guards.ts:21,57`
- **Current issue:**
  - Line 21 calls `eval("require")("@sentry/nextjs")` on every admin API request.
  - Line 57 emits a corrupted header: `"WWW-Authenticate": 'Bearer [REDACTED]"dvara-admin"'`.
- **Improvement:** Replace `eval("require")` with an optional telemetry helper initialized once at startup, and fix the header to `'Bearer realm="bharatkshetra-admin"'`.

### 1.7 Harden Background Worker & Remove Uninstalled Observability Stubs
- **Where:** `src/worker/index.ts`, `instrumentation.ts`
- **Current issue:**
  - `README.md` claims Graphile Worker, OpenTelemetry, and Sentry, but none of `graphile-worker`, `@opentelemetry/*`, or `@sentry/nextjs` are installed in `package.json`.
  - 7 of 12 worker handlers (`media:derivatives`, `media:malware_scan`, `search:rebuild`, `freshness:remind`, `cdn:invalidate`, `sitemap:generate`, `import:watermark`) are no-op `logStructured` stubs.
  - `src/worker/index.ts:116,154` double-increments `attempts` (once in SQL `UPDATE`, again in `catch`), dead-lettering early and skewing backoff.
  - `setInterval` has no re-entrancy lock, no graceful `SIGTERM`/`SIGINT` shutdown, and no stale `'processing'` lease reaper for crashed workers.
  - `instrumentation.ts` runs startup auto-seed inside `register()` on every cold start, creating a multi-instance boot race on ECS.
- **Improvement:**
  - Either adopt `graphile-worker` as documented or explicitly document the PostgreSQL `FOR UPDATE SKIP LOCKED` worker; fix the double-increment bug, add a `locked_at`/`lease_expires_at` reaper, add an in-flight guard + `SIGTERM` handler, and remove or implement the 7 stub handlers.
  - Move seeding out of `instrumentation.ts` into an explicit deployment migration/seed step.
  - Install and wire real OpenTelemetry/Sentry packages—or remove the dead dynamic imports and update `README.md` honestly.

### 1.8 Complete or Scope Down Terraform Infrastructure
- **Where:** `infrastructure/terraform/main.tf`
- **Current issue:** Cannot be applied as-is: `aws_db_instance.dvara_postgres` uses an expensive `db.r7g.xlarge` without `db_subnet_group_name`, `vpc_security_group_ids`, or credentials; `aws_ecs_cluster` has no task definitions, services, ALB, NAT, or IGW; CloudFront lacks OAC; CloudWatch alarms have no `alarm_actions`; all resources are named `dvara-*`.
- **Improvement:** Right-size RDS for launch (`db.t4g.medium` or `db.t4g.small` with Multi-AZ toggle), add networking/security groups/ECS task & service definitions/ALB/OAC/SNS alarm targets (or adopt a simpler managed deployment target until traffic warrants full ECS+VPC), and rename resources to `bharatkshetra-*`.

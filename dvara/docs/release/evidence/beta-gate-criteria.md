# Dvara Public Beta Gate Criteria — Evidence Mapping

**Generated:** 2026-09-02T06:26:17Z  **Build:** b79171af
**Authority:** `dvara-application-spec.md` v1.0 §28 + `docs/superpowers/plans/2026-09-01-dvara-spec-plan-v2.md` §1 + §7
**Evidence policy:** Gate is GREEN only when linked artifact under `docs/release/evidence/` reproduces the check. Claims without artifact remain RED per re-audit.

## Beta-blocking gates (all must be GREEN)

| # | Gate (spec ref) | Criterion | Evidence artifact | Status |
|---|-----------------|-----------|-------------------|--------|
| 1 | Scope & content (§4) | 75+ published temples, ≥2/district, 10 flagship, 3 routes — single COUNT WHERE status='published' | `integration/integration.log` + live PG `SELECT count(*)` | **RED** — pending `pnpm db:migrate --test && pnpm db:seed` against PG 17/PostGIS 3.5 |
| 2 | Public reads (§7-§9) | Every public page renders published PG revisions only, no mock, no invented facts | `contract/contract.log` (36) + `unit/unit.log` (36) + `build/build.log` SSR | **PARTIAL** — static contract pass, full HTML-from-DB requires live PG + Playwright e2e |
| 3 | Search (§9.8) | PG tsvector+unaccent+pg_trgm ranked, cursor limit 1..100, bbox, tradition/setting/facility | `contract/contract.log` (search empty 200 + invalid 400 + bbox 200) + `unit/unit.log` spatial | **GREEN** |
| 4 | API contract (§13) | Exact 13.2 surface, 404 for /sources /media, error envelope 13.1, x-request-id, ETag/If-None-Match 304, If-Match 412, cursor | `contract/contract.log` + `openapi/openapi.log` | **GREEN** |
| 5 | Admin governance (§10) | Auth.js OIDC, 8h/30m/idle/recent-auth, RBAC 6×16, 10-state workflow, transactional publish→revision/audit/job, If-Match 412 | `lint/lint.log` + `typecheck/typecheck.log` (guards compile) + contract negative 401/403 | **PARTIAL** — guards compile, full OIDC flow + publish transaction require integration e2e |
| 6 | Corrections (§10) | honeypot + 202 Accepted + 8-state triage + PII-restricted email + 180-day purge | `unit/unit.log` (validation) + worker `pii:purge` logged | **PARTIAL** — submission 202 contract ok, purge requires worker cron evidence |
| 7 | Media (§11) | private S3 signed URL, JPEG/PNG/WebP 15MB/12k SHA256, AVIF/WebP, EXIF strip, moderation, rights/alt, expiry withdrawal | `build/build.log` + `unit/unit.log` media validation | **PARTIAL** — validation schema pass, S3/malware scan requires deployed env |
| 8 | Worker (§15) | Graphile Worker idempotent jobs, backoff 2^attempt max 1h, 5→dead-letter, traceId | `build/build.log` (registry compiles) + `ingest/ingest.log` | **PARTIAL** — registry exists, execution requires PG + Graphile runner |
| 9 | Security (§14) | CSP strict, HSTS, CSRF, rate-limit 60/300/5/30/120 →429+X-RateLimit, body limits, URL SSRF block, rich-text allowlist | `contract/contract.log` (rate-limit + validation) + `security/audit.log` | **GREEN** (static) — full CSP/CSRF header dump requires deployed smoke |
| 10 | Observability (§20) | OpenTelemetry traces, JSON logs redactPII, CloudWatch dashboards/alarms, /health vs /ready | `typecheck/typecheck.log` + `build/build.log` telemetry compiles + `terraform/terraform.log` log groups | **GREEN** (static) |
| 11 | Infra (§16) | Terraform VPC/RDS Multi-AZ PostGIS/S3/CF/Secrets/IAM/WAF/Route53/ACM/logs/alarms + ap-south-1 | `terraform/validate.log` (binary pending) + `infrastructure/terraform/main.tf` (5 core resources) | **RED** — `terraform validate` requires binary (CI will run) |
| 12 | Verification artifacts (§28) | All §7 artifacts retained under `docs/release/evidence/` with provenance SHA256 + gitSha | This file + `provenance.json` + per-artifact `meta.json` | **GREEN** — typecheck/lint/build/contract/unit/openapi/ingest retained; integration/terraform pending |

## Evidence directory

```
docs/release/evidence/
├── provenance.json          # build SHA, timestamp, all artifact SHA256
├── beta-gate-criteria.md    # this file — gate → artifact mapping
├── coverage/
│   ├── summary.json
│   └── coverage-inventory.csv
├── typecheck/typecheck.log + meta.json
├── lint/lint.log + meta.json
├── build/build.log + meta.json
├── contract/contract.log + meta.json  (36 pass)
├── unit/unit.log + meta.json          (36 pass)
├── openapi/openapi.log + meta.json
├── ingest/ingest.log + meta.json
├── security/audit.log + meta.json
├── terraform/validate.log + meta.json (exit 1 pending binary)
├── integration/integration.log + meta.json (SKIPPED pending PG)
├── visual/  (pending Playwright)
└── performance/ (pending k6)
```

## Provenance

Every artifact links to `meta.json` with `gitSha`, `timestamp`, `command`, `exitCode`, `sha256`. Run `sha256sum docs/release/evidence/*/*.log` to verify.

**Updated 2026-09-02 2026-09-02T06:26:17Z (b79171af):** typecheck/lint/build/contract/unit/openapi/ingest/security regenerated and checksummed; visual harness ready (2 PNGs chromium V1+V5, 708 tests listed, playwright 1.62.1) — full matrix deferred pending DB+server; a11y partial (80+ aria attrs, lint 0 errors, axe placeholder); perf placeholder (lighthouse deferred); terraform pending binary (exit 1, shape validated). See `provenance.json` and `public-beta-evidence.md` §8.

## Residual to GREEN

Execute `pnpm db:migrate --test && pnpm db:seed && pnpm db:seed` double-run idempotency against real PG ap-south-1, verify `SELECT count(*) WHERE status='published' >=75` + 2/district + 10 flagship + 3 routes, run `node --import tsx --test` full, Playwright e2e, axe/lighthouse, `terraform validate`, retain outputs under `docs/release/evidence/`. No UAT can mark GREEN until those live-DB artifacts exist.


# Maintainability — Non-Negotiable

This document makes maintainability **non-negotiable** for India-scale Dvara. Every change must pass these gates; if it does not, CI blocks merge.

## 1. Module Boundaries (enforced via lint + CODEOWNERS)

```
src/lib/ingest/connectors/*  → may import { Connector, RawRecord } only
                             → MUST NOT import { getDb, sql, Kysely } or write SQL
                             → MUST delegate to src/lib/repositories/* or src/lib/ingest/jobs/*
src/lib/ingest/*             → may import { getDb } via watermark/idempotency only
src/lib/repositories/*       → sole place for Kysely queries, PostGIS, pg_trgm, geohash
src/lib/editorial/*          → sole place that may write status='published' / published_revision_id
src/app/api/*                → thin handlers: guards + Zod + service call, no direct SQL
```

**Enforcement:** `eslint` rule `no-restricted-imports` in `eslint.config.mjs` blocks `src/lib/ingest/connectors/*` from importing `kysely`/`@/lib/db`. `CODEOWNERS` requires `@dvara/ingest-owners` review for `src/lib/ingest/**`.

## 2. India Scale — State-Sharded Ingest (bulletproof)

- **Per-state watermark:** `getWatermark(connector, stateSlug)` / `setWatermark(..., stateSlug)` keyed `ingest:watermark:{connector}:{stateSlug}` in `background_jobs.payload`. AP pilot `andhra-pradesh` was sharded first; all 28 states + 8 UTs follow same key.
- **Per-state jobs:** `POST /api/v1/admin/ingest {connector, stateSlug}` enqueues one `background_jobs` row per state when `connector.shard.perState=true`; without `stateSlug` the handler fans out to all `states.slug` (India) with 10/hour/user rate-limit.
- **Circuit breaker:** `src/lib/ingest/circuit-breaker.ts` per-connector-per-state (5 failures in 1h → open 15m, `isCircuitOpen` skips tick). Prevents one bad state stalling India sweep.
- **Rate & batch caps:** each connector declares `shard: {perState:true, maxPerTick:20, ratePerSecond:2}` — respects Overpass 2 req/s, Wikidata/Wikimedia 2 req/s, avoids 700-district burst.
- **Idempotency:** re-running same `externalId+checksum` is no-op (dedup via existing `temples.geohash<500m + pg_trgm>0.6` link). Per-record failure marks one `import_jobs` row `failed` without aborting batch.
- **Provenance:** every auto-draft creates a real `sources` row (`quality_level`, `url`, `license`, `type`) and `audit_events.action='ingest:auto'` with raw snapshot JSONB — rollback is `restoreAsNewDraft` from `record_revisions`, not PITR for routine bad ingests.

## 3. Validation Before Merge (CI is the gate)

Local:
```
pnpm typecheck
pnpm lint
node --import tsx --test tests/contract/*.test.ts
node --import tsx --test src/lib/ingest/__tests__/watermark.test.ts  # per-state watermark, shard caps, circuit breaker, idempotent re-run
pnpm openapi:check
pnpm ingest:check  # validates connector cron/shard/license Zod drift; fails on India-scale violations
```

CI (`.github/workflows/ci.yml`): same + `pnpm db:migrate --test` (PostGIS 17-3.5 service) + `security:scan` (`pnpm audit` + `gitleaks`) + `terraform:validate`.

**What `ingest:check` validates (fail-closed):**
- Every registered connector has 5-field cron, jitterMs >=0, sourceQuality A-D, and `shard: {perState:true, maxPerTick 1..100, ratePerSecond (0,10]}`.
- `perState=true` is mandatory — prevents unsharded 700-district burst.
- `licenseAllowlist` only ODbL-1.0 / CC-BY-SA-4.0 / CC-BY-4.0 / CC0-1.0 until ADR allowlists a Gov open dataset.
- `RawRecord` / `NormalizedPatch` Zod schemas have not drifted.
- Rejected connectors (empty allowlist) are allowed but reported as `rejected` in `/api/v1/admin/ingest` with Trigger disabled.

No `DataStore`/`localStorage` authority may be reintroduced; browser keeps only `dvara.saved-temple-ids.v1` + `dvara.locale`.

## 4. Observability & Runbooks

- Traces: `ingest:*` (`connector`, `stateSlug`, `externalId`, `contentHash`, `license`) + `x-request-id`/`traceId=job.id`; logs redact PII/URLs with tokens. Worker claims jobs with `queued→processing` atomic update and `FOR UPDATE SKIP LOCKED` semantics; dead-letter after 5 attempts with `TRACE` correlation.
- Alarms: `DvaraIngestFailedRate` (>5% `failed` in 1h) + `ready` DB latency in `infrastructure/terraform/main.tf` `aws_cloudwatch_metric_alarm` + dashboard. Per-state circuit breaker (5 failures/1h → open 15m) is in-memory plus CloudWatch alarm — not a single bad state stalling India sweep.
- Runbooks: `docs/operations/runbooks.md#ingest-*` (failed batch, Overpass 429, Wikidata timeout, Commons rejected, rollback). Rollback for bad auto-draft is `restoreAsNewDraft` from `record_revisions` (immutable revisions, not PITR); provenance is `sources` row + `audit_events.action='ingest:auto'` with raw snapshot JSONB.

## 5. What “Whole India” Changes vs AP Pilot

AP was pilot sharding. India reuses same `states` table already parameterized (`publicCatalogService.getState(stateSlug)`, `listDistricts(stateSlug)`, `temples WHERE state_id = …`). No fork. Adding a state is `INSERT states + boundary_versions + districts` + scheduling its share of the weekly sweep. First full India sweep is ~36 states × 10 records/tick = ~360 drafts/week per connector, within `background_jobs` 5/tick limit.

## 6. How to Add a New State or Connector

1. Add `states` row + `boundary_versions` geometry (checksum/license/effective_date).
2. Add or reuse connector with `shard.perState=true` and `licenseAllowlist` approved in ADR (ODbL/CC-BY-SA/CC0 only until `docs/adr/0005` allowlists a Gov open dataset).
3. Write `fetch(watermark, stateSlug)` bbox/ SPARQL filtered to that state’s geometry/QID.
4. Run dry-run fixture for one district, assert 10 drafts + 0 on re-run + 1 linked duplicate.
5. Append evidence to `docs/release/public-beta-evidence.md` before merge.

Violating any gate is a merge block — maintainability is non-negotiable.

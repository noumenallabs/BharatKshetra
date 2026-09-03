# Runbooks — Dvara

## Incident: Public 500 / DB unreachable
1. Check `/api/ready` → if `database: fail`, check RDS CloudWatch, PG `checkDatabaseHealth` logs.
2. Public pages are SSR fail-closed; sitemap returns static routes only.
3. Restore: `pnpm db:migrate` (advisory lock) + check `SELECT PostGIS_Version()`. RPO 15 min via PITR.

## Restore from backup
```bash
aws rds restore-db-instance-to-point-in-time --source-db-identifier dvara-postgres-production --target-db-identifier dvara-restore-$(date +%s) --use-latest-restorable-time
# wait, then terraform apply with new endpoint, then smoke: curl -i https://dvara.org/api/ready
```
Documented RTO 4h; rehearsal quarterly.

## Rollback app
```bash
aws ecs update-service --cluster dvara --service dvara-web --task-definition dvara-web:PREV
aws ecs update-service --cluster dvara --service dvara-worker --task-definition dvara-worker:PREV
# migrations are forward-only; never revert without `down` ADR
```

## Failed background jobs
- Admin → `/admin` Operations queue shows `background_jobs` where `status=failed`.
- Retry: `UPDATE background_jobs SET status='queued', scheduled_at=now() WHERE id=<id>`
- Dead-letter after 5 attempts — traceId = job.id, check CloudWatch.

## Stale schedules / freshness
- Dashboard queue: `temple_schedules WHERE verification_status='stale' OR expires_at < now()`
- Worker `schedule:expire` marks `verified` → `stale` hourly; `freshness:remind` emails editors.

## Correction queue
- Triage: `/admin/corrections` — `new` → `triaged` → `needs_source` → `accepted` → draft revision → `applied` → `closed`
- PII purge: `pii:purge` deletes `contact_email` where `status='closed'` and `created_at < now()-180d`

## Media rights expiry
- Query: `media_assets WHERE expires_at < now() AND moderation_status='approved'`
- Worker withdraws: sets `moderation_status='rejected'` and enqueues `cdn:invalidate`; page renders fallback without broken image.

## Boundary change
1. Import new `ap-districts.geojson` via `import:process` (validate, checksum, license, effective_date).

## Ingest — auto-maintenance (auto-propose, human-gated publish)

**Ingest failed batch / dead-letter**
- Check `/admin/ingest` → `import_jobs` shows `status=failed` + `error_details`; `background_jobs` `failed` >5% in 1h triggers CloudWatch alarm `DvaraIngestFailedRate`.
- Retry: `POST /api/v1/admin/ingest` with `{"connector":"osm"}` (rate-limited 10/hour/user) re-enqueues `import:process`; per-record failure does not abort batch.
- Block bad externalId: set `import_jobs.error_details` denylist, future ticks skip via `hasProcessed` idempotency.

**Overpass 429 backoff**
- Connector respects 2 req/s token bucket + jittered cron (weekly Mon 07:00 IST +0-30m per district). On 429, worker retries with capped exponential backoff `(2^attempt s, max 1h)` and re-schedules via `background_jobs.scheduled_at`. Pause via `GET /api/v1/admin/ingest` “disable” sets `import_jobs.status='paused'`.

**Wikidata SPARQL timeout**
- 10s per-request timeout, per-record fallback; failed QID marked `failed` and retried next weekly sweep. No publish blocked.

**Commons license rejected**
- `isLicenseAllowed` allowlist `[CC-BY-SA-4.0, CC-BY-4.0, CC0-1.0]` — rejected file never creates `media_assets`; status visible in `/admin/ingest` (commons `rejected`). Fix by adding license to allowlist in `commons.ts` (requires legal review).

**Rollback a bad ingest batch**
- Bad auto-draft (vandalism/dupe): in `/admin/ingest` triage `Dismiss` with reason → `audit_events` diff retained; to undo a published-ingest mistake, `restoreAsNewDraft` from prior `record_revisions` snapshot + re-review (immutable revisions, not PITR). PITR remains for catastrophic DB loss (RPO 15m).

**Monitoring**
- Traces: `ingest:*` (`connector`, `externalId`, `contentHash`, `license`) + `x-request-id`/`traceId=job.id`; logs redact URLs with tokens.
- Dashboard: CloudWatch `DvaraIngestFailedRate` and `ready` DB latency panels.
2. Enqueue `sitemap:generate` + `cdn:invalidate` for all district/temple URLs.

Owners: Platform (DB/worker/infra), Editorial (content/boundaries/corrections/rights). All runbooks tested non-prod pre-beta.

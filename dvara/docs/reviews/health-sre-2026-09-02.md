# Health / SRE Review — Dvara — 2026-09-02

**Scope:** `src/app/api/health/*` (liveness `GET /api/health`, readiness `GET /api/health/ready`, deep `GET /api/health/deep`), `src/lib/db/*` health checks (`checkDatabaseHealth`, `getDb`/`getPool`), self-healing auto-seed (`instrumentation.ts` / `src/instrumentation.ts`), cross-cutting SRE properties: `Promise.all` deep probe, `Cache-Control: no-store`, Postgres advisory lock, dev-server 200.

**Verdict:** **Conditional Pass — 1 P1 (ready/deep hang in dev), 2 P2 (instrumentation split, deep liveness tautology), otherwise healthy.** Liveness is correct and fast (200, no-store). DB is seeded and responsive (26 districts / 78 temples / 36 states, 90ms direct probe). Deep uses `Promise.all` and no-store correctly. Advisory lock is correctly implemented. Auto-seed self-healing exists but is split across two instrumentation files, risking non-execution. **Blocking issue: `/api/health/ready` and `/api/health/deep` hang >10s on dev server (`next-server` v16.3.3, PID 52205, `*:3000`) despite `psql` and standalone Kysely probes succeeding in <100ms — indicates Next runtime pool starvation or route handler deadlock, not DB outage.**

---

## 1. Liveness — `src/app/api/health/route.ts` ✅

```ts
export async function GET() {
  return NextResponse.json({ status:"ok", service:"dvara-web", timestamp, version }, { headers:{ "Cache-Control":"no-store"}});
}
```

- **No DB dependency** — correct for liveness.
- **Cache:** `no-store` set (verified in source and live header).
- **Live probe (dev server):**
  ```
  HTTP/1.1 200 OK
  cache-control: no-store
  content-type: application/json
  {"status":"ok","service":"dvara-web","timestamp":"2026-09-02T15:12:11.866Z","version":"0.1.0"}
  ```
  `curl -i http://localhost:3000/api/health` → **200 in <500ms, no-store present.** ✅

## 2. Readiness — `src/app/api/health/ready/route.ts` ⚠️ HANG

```ts
const db=getDb(); await sql`SELECT 1 as alive`.execute(db);
return NextResponse.json({status:"ok",ready:true,latencyMs,timestamp},{headers:{"Cache-Control":"no-store"}});
// catch → 503 + {status:"error",ready:false,latencyMs,error}
```

- **Logic correct:** single lightweight probe, 503 on failure, latencyMs, no-store on both paths. ✅
- **Live probe (dev server):** **HANG — 0 bytes in 10s, then `curl: (28) Operation timed out after 10006ms`** (both `curl -v --max-time 10` and Python `urllib` 10s timeout). `lsof` confirms `node 52205 *:hbci (LISTEN)` is up, so hang is route-level, not port-down.
- **Direct DB contrast (same `DATABASE_URL`):**
  ```
  psql "postgresql://dvara_user:***@localhost:5432/dvara_db" -c "SELECT 1"
  → 1 (1 row)   # <100ms
  node --env-file=.env.local -e "checkDatabaseHealth()"
  → {"healthy":true,"latencyMs":90,"databaseVersion":"PostgreSQL 17.10 (Homebrew)","postgisVersion":"3.6 USE_GEOS=1 ..."}
  node pg Pool direct: SELECT 1 → alive 1, districts 26
  Kysely direct: sql`SELECT 1` → [ {alive:1} ], districts 26
  ```
  DB is healthy; **Next dev pool is wedged**. Suspect: instrumentation auto-seed or prior hanging curls exhausted `pg.Pool(max:20, connectionTimeoutMillis:5000)` without releasing, or HMR singleton (`globalForDb.__dvara_pg_pool__`) holds stale connections after `next dev` reload. The route lacks explicit timeout/abort — `performance.now()` measures but does not abort the `await sql...execute`.

**Risk:** K8s readiness probe would flap to `NotReady`, causing rollout stall or cascading restarts even though DB is up.

**Recommendation P1:**
- Add `AbortSignal.timeout(3000)` / `Promise.race` with 3s timeout to readiness, ensure 503 on timeout, and log `latencyMs`.
- Ensure pool `connectionTimeoutMillis:5000` actually surfaces; test that `sql` execution respects it (Kysely `sql.execute` does not auto-timeout — wrap with timeout).
- Restart dev server (`pkill -f "next-server"` then `pnpm dev`) and re-verify; if persists, inspect `globalThis.__dvara_pg_pool__.totalCount/idleCount/waitingCount` via debug endpoint or `SELECT * FROM pg_stat_activity`.

## 3. Deep — `src/app/api/health/deep/route.ts` ⚠️ HANG + LOGIC TAUTOLOGY

```ts
const [probe, districtsRow, templesRow, statesRow] = await Promise.all([
  sql`SELECT 1 as alive`.execute(db),
  db.selectFrom("districts").select(eb=>eb.fn.countAll().as("count")).executeTakeFirst(),
  db.selectFrom("temples").select(eb=>eb.fn.countAll().as("count")).executeTakeFirst(),
  db.selectFrom("states").select(eb=>eb.fn.countAll().as("count")).executeTakeFirst(),
]);
const districts=Number(districtsRow?.count??0); // etc
const alive = (probe as any)?.rows?.[0]?.alive === 1 || true; // ← always true
const healthy = alive && districts >=0 && temples >=0 && states >=0; // ← always true if alive
return NextResponse.json({status: healthy?"ok":"degraded", timestamp, latencyMs, database:{alive}, counts:{districts,temples,states}}, {headers:{"Cache-Control":"no-store"}});
```

- **Promise.all ✅:** four probes run concurrently (verified at `deep/route.ts:8`). Good for SRE latency.
- **Cache ✅:** `no-store` on 200 and 503 paths (`grep -n "no-store"` confirms three files).
- **Live probe:** Same hang as readiness — `curl -m 7 http://localhost:3000/api/health/deep` → timeout (expected 200 with `counts: {districts:26,temples:78,states:36}`). Not verified live, but DB counts via `psql` are correct (26/78/36), so deep would return `status:"ok"` if it responded.
- **Logic bugs P2:**
  1. `|| true` makes `alive` tautologically true — even if `probe.rows[0].alive !==1`, health still `ok`. Should be `===1` without fallback, or `alive = row?.alive===1`.
  2. `healthy` checks `>=0` — always true for counts. `degraded` is unreachable. Should be `>0` or threshold-based (e.g., `districts>=26 && temples>=78`) or `counts` presence check. Current `healthy` never `false`, so deep cannot signal degraded.
  3. No error classification — any `catch` returns 503 `error` string, which is acceptable, but does not differentiate connection vs query failure.

**Recommendation P2:** Fix `alive` and `healthy` predicates:
```ts
const alive = (probe as any)?.rows?.[0]?.alive === 1;
const healthy = alive && districts > 0 && temples > 0 && states > 0;
```
Add `counts` validation matching seed expectations if SRE wants seed-drift detection.

## 4. DB Health — `src/lib/db/index.ts` ✅ with note

```ts
export async function checkDatabaseHealth(): Promise<DatabaseHealthResult> {
  const result = await sql<{alive:number,db_version:string,postgis_version:string}>`
    SELECT 1 as alive, version() as db_version, PostGIS_Version() as postgis_version
  `.execute(db);
  ...
  return {healthy:true,latencyMs,databaseVersion:row.db_version,postgisVersion:row.postgis_version}
}
```

- **Standalone verification:** `healthy:true, latencyMs:90, PostgreSQL 17.10, PostGIS 3.6` (see above). ✅
- **Singleton:** `globalForDb.__dvara_pg_pool__` / `__dvara_kysely_db__` is HMR-safe (correct for `next dev`). `getPool()` reads `DATABASE_URL`, `DB_POOL_MAX` (default 20), `DATABASE_SSL` (prod-only), `idleTimeout 30s`, `connectionTimeout 5s`, and attaches `pool.on("error")` logger. ✅
- **Types:** `pg.types.setTypeParser(20/1700)` for int8/numeric avoids string counts — correct (deep later `Number(count)` aligns).
- **Note:** `checkDatabaseHealth` is **not used by any health route** — readiness/deep duplicate inline `SELECT 1`. Consider reusing `checkDatabaseHealth` to avoid divergence, or at least share the `SELECT 1` probe.

## 5. Advisory Lock — `src/lib/db/migrate.ts` ✅

```ts
const ADVISORY_LOCK_KEY = "dvara_db_migrations_lock";
await sql`SELECT pg_try_advisory_lock(hashtext(${ADVISORY_LOCK_KEY})) as locked`.execute(db);
if (!locked) throw new Error("Could not acquire advisory lock - another migration is running");
...
await sql`SELECT pg_advisory_unlock(hashtext(${ADVISORY_LOCK_KEY}))`.execute(db);
```

- **Correct:** `hashtext` converts string key to int, `pg_try_advisory_lock` is session-level, non-blocking, and `migrateUp`/`migrateDown` both acquire/release in `try/finally`. Idempotency test (`migrateUp` twice → second `appliedCount:0`) exists via `--test` flag. `ensureMigrationsTable` creates `_migrations` if missing. ✅
- **Live:** `psql -c "SELECT pg_try_advisory_lock(hashtext('dvara_db_migrations_lock'))"` → `t`, unlock → `t` — no contention. ✅

## 6. Self-Healing Auto-Seed — `src/instrumentation.ts` vs `instrumentation.ts` ⚠️ SPLIT

**`src/instrumentation.ts` (auto-seed):**
```ts
export async function register() {
  if (process.env.NEXT_RUNTIME==="nodejs") {
    if (!process.env.DATABASE_URL) { console.log("[startup] DATABASE_URL not set — skipping auto-seed check"); return; }
    const {getDb}=await import("@/lib/db"); const {seed}=await import("@/lib/db/seed");
    const row=await db.selectFrom("districts").select(eb=>eb.fn.countAll().as("count")).executeTakeFirst();
    if (Number(row?.count??0)===0) { console.log("[startup] districts count 0 — seeding..."); await seed(); }
    else console.log(`[startup] districts count ${count} — seed not needed`);
  }
}
```

**`instrumentation.ts` (root, OTel/Sentry only):**
```ts
export async function register() {
  if (process.env.NEXT_RUNTIME==="nodejs") {
    await import("./sentry.server.config");
    if (otlpEndpoint) { /* OTel SDK start */ }
  }
}
```

- **Both exist.** Next.js 15 resolves `instrumentation.ts` at **project root** (preferred) **or** `src/instrumentation.ts` if `src/` exists — **only one is loaded**, root takes precedence per Next docs. Current `next.config.ts` has `experimental.instrumentationHook: true`, so **root OTel file will be loaded, `src/instrumentation.ts` auto-seed will be ignored in production/dev**, defeating self-healing. No merge or re-export.
- **Auto-seed logic itself is correct:** checks `districts count ===0`, is idempotent via `seed()`'s `onConflict doNothing`, logs, and fail-opens (catch logs warning, does not crash startup). Verified DB now has 26 districts, so auto-seed correctly no-ops. `seed.ts` also correctly checks `!DATABASE_URL` early and seeds 36 states, 26 districts, 78 temples with `onConflict doNothing` and PostGIS geometry handling. ✅
- **Risk:** Cold new environment (empty DB) would **not** self-heal because OTel instrumentation lacks seed — would require manual `pnpm db:seed`.

**Recommendation P2:** Merge both registers into the **single effective file** (`instrumentation.ts` at root, which Next loads). Example:
```ts
// instrumentation.ts (root) — merge OTel+Sentry+auto-seed
export async function register() { 
  if (process.env.NEXT_RUNTIME==="nodejs") {
    await import("./sentry.server.config").catch(()=>{});
    // OTel bootstrap ...
    // then auto-seed (dynamic import to avoid build-time DB)
    if (process.env.DATABASE_URL) { try { const {getDb}=await import("./src/lib/db"); ... } catch(e){ console.warn("[startup] auto-seed check failed", e) } }
  }
}
```
Or re-export: `export {register} from "./src/instrumentation"` from root, but ensure single entry. Delete or sync the duplicate.

## 7. `Cache-Control: no-store` ✅

- All three routes set `Cache-Control: no-store` on success and error (503) — verified via `grep` and live header for liveness (`cache-control: no-store` present). Prevents CDN/edge caching of health state. ✅

## 8. Dev Server Health Returns 200 — Partial ✅

- **Liveness:** **200 verified** (see §1). Dev server `next dev` on `*:3000` (PID 52181/52205) serves health correctly.
- **Readiness/Deep:** **Not 200 — hang >10s** (P1 above). No 503 either. This is the sole dev-server health failure. DB direct probes prove env and DB are fine; issue is Next runtime.

## 9. Additional SRE Observations

- **Pool config:** `DB_POOL_MAX` defaults 20, `ssl: rejectUnauthorized:false` only in prod — sensible. No pool `maxUses` or statement timeout; consider `statement_timeout` 5s for health probes.
- **Migrations:** `v001_initial` + `v002_governance_and_jobs` with checksums `sha256:...` — good. `migrate.ts` `main()` correctly fail-closed when `!DATABASE_URL`.
- **Security headers:** `next.config.ts` `SECURITY_HEADERS` includes HSTS, nosniff, DENY, etc. — unrelated but confirms `headers()` is configured.
- **No health auth:** Health endpoints are public (no guard) — correct for orchestrator probes.

---

## Recommendations (prioritized)

| Pri | Area | Fix |
|-----|------|-----|
| **P1** | Readiness/Deep hang | Add 3s `AbortSignal` timeout to DB calls, ensure `connectionTimeout` surfaces as 503, add pool metrics logging, restart dev and re-verify `curl -i /api/health/ready` → 200 (or 503 if DB down) within 2s. Check `globalForDb` singleton not leaking across HMR. |
| **P2** | Instrumentation split | Merge `src/instrumentation.ts` auto-seed into root `instrumentation.ts` (the file Next loads). Verify by `rm -f .next && pnpm dev` — expect log `[startup] districts count 26 — seed not needed`. Remove duplicate file or make root re-export. |
| **P2** | Deep tautology | Fix `alive = row?.alive===1` and `healthy = alive && districts>0 && temples>0 && states>0` (or threshold). Add test for degraded when counts 0. |
| **P3** | DRY health probe | Extract `checkDatabaseHealth` reuse in `ready`/`deep` or share `SELECT 1` helper to avoid drift. |
| **P3** | Timeouts | Add `statement_timeout` 3000 to pool config for health routes. |

---

## Verification Evidence (project-local, 2026-09-02)

- `src/app/api/health/route.ts:12`, `ready/route.ts:17,30`, `deep/route.ts:8,33,45` — `Promise.all`, `no-store` verified via `grep`.
- `src/lib/db/migrate.ts:56,65` — `pg_try_advisory_lock(hashtext(...))` verified.
- `src/instrumentation.ts:6-28` — auto-seed on `districts count===0`; `instrumentation.ts:1-68` — OTel/Sentry only; `next.config.ts: experimental.instrumentationHook: true` — hook enabled.
- Live `curl -i http://localhost:3000/api/health` → 200, `cache-control: no-store`, `status:ok` (15:12:11 UTC).
- Live `curl -v --max-time 10 http://localhost:3000/api/health/ready` → **timeout 0 bytes after 10006ms** (same for Python `urllib`).
- `pg_isready -h localhost -p 5432` → `accepting connections`; `psql -c "SELECT count(*) FROM districts/temples/states"` → 26/78/36.
- `node --env-file=.env.local -e "checkDatabaseHealth()"` → `healthy:true, latencyMs:90, PostgreSQL 17.10, PostGIS 3.6`.
- `psql -c "SELECT pg_try_advisory_lock(hashtext('dvara_db_migrations_lock'))"` → `t`.

---

**Reviewer:** SRE / health child (parallel-8) — project-local only, no external calls. Evidence from live dev server (`localhost:3000`) and direct DB (`localhost:5432`).


# Kysely-Postgres Review — Dvara

**Date:** 2026-09-02
**Skill:** `.agents/skills/kysely-postgres/SKILL.md` (+ `migrations-and-codegen.md`, `seeding-pattern.md`, `set-lateral-locking.md`, `common-pitfalls.md`)
**Scope:** `src/lib/db/migrate.ts` (advisory lock), `src/lib/db/seed.ts` (idempotency), `src/lib/repositories/*` (isUuid guards, int8 parsers, FOR UPDATE)
**Mode:** Project-local static audit — no build/test/DB executed

## Summary

| # | Check | Verdict | Severity |
|---|-------|---------|----------|
| 1 | Advisory lock in `migrate.ts` | **PASS with note** | Low |
| 2 | Seed idempotency `seed.ts` | **FAIL** | High |
| 3 | isUuid guards in repositories | **PASS with gap** | Medium |
| 4 | int8 / numeric parsers (`pg.types.setTypeParser`) | **FAIL (intentional deviation)** | Medium |
| 5 | `FOR UPDATE` / `SKIP LOCKED` usage | **PASS with note** | Low |

---

## 1. Advisory Lock — `src/lib/db/migrate.ts` — PASS with note

**What is checked:** `migrations-and-codegen.md` + `set-lateral-locking.md` ordering/idempotency pattern: migrations must serialize concurrent runners via a Postgres advisory lock, released even on throw.

**Evidence:**

- Constant at `migrate.ts:39` `ADVISORY_LOCK_KEY = "dvara_db_migrations_lock"` and helpers `acquireAdvisoryLock` / `releaseAdvisoryLock` at `:53, :63`.
- `acquireAdvisoryLock` runs `SELECT pg_try_advisory_lock(hashtext($key)) as locked` via `sql` and throws if `!locked` at `:56-60`. Row alias fallback handles driver row key variance (`locked` vs `pg_try_advisory_lock`).
- `releaseAdvisoryLock` runs `SELECT pg_advisory_unlock(hashtext($key))` in a `try/catch` warning at `:64-68`.
- Both `migrateUp` (`:140` + `finally :174`) and `migrateDown` (`:187` + `finally :219`) bracket with `acquire` / `release` in `try/finally` — lock is always released.
- `ensureMigrationsTable` at `:42` uses `CREATE TABLE IF NOT EXISTS` before lock acquisition path (`getAppliedMigrations` calls it), ledger writes use `insertInto("_migrations")` at `:162`.

**Pass:**

- Mutual exclusion present and fail-closed on contention.
- `finally` guarantees unlock even when `migration.up()` throws or idempotency re-run fails.
- Idempotency driver itself is sound: `migrateUp` builds `appliedSet` at `:144` and skips `appliedSet.has(name)` at `:147`, plus CLI `--test` harness at `:232-237` asserts second `migrateUp` yields `appliedCount===0`.

**Notes / recommendations (non-blocking):**

- Session-level `pg_try_advisory_lock` + explicit unlock is correct but leaves a dangling lock if the Node process dies while holding a pooled connection (lock lives on that backend until the connection closes). A transaction-scoped `pg_try_advisory_xact_lock(hashtext(...))` inside the same `db.transaction()` that writes the ledger would auto-release on disconnect/rollback — strictly safer for pooled deploys. Current `try/catch` + `finally` is adequate for a single-host migrate job; consider switching to `*_xact_lock` if migrations ever run concurrently across multiple deploy instances.
- `CREATE TABLE` uses `` sql`CREATE TABLE IF NOT EXISTS ${sql.raw(MIGRATIONS_TABLE)}`` at `:44`. `sql.raw` interpolates raw SQL without identifier quoting. The value is a file-private constant, so no injection, but the skill's canonical form is `sql.ref` for identifiers / `sql.lit` for literals. Prefer `sql.ref(MIGRATIONS_TABLE)` for consistency.
- No migration transaction wraps individual `migration.up(db)` + ledger insert — intentional (migrations manage their own DDL transactions). Ledger insert and `up()` are not atomic together; a crash between them would leave the migration applied in the DB but not recorded. Acceptable given checksum-ledger audit at `:96-111`, but worth documenting.

**Verdict:** PASS — advisory lock contract satisfied. Switch to `*_xact_lock` when hardening for pooled multi-instance deploys.

---

## 2. Seed Idempotency — `src/lib/db/seed.ts` — FAIL

**What is checked:** `seeding-pattern.md`: seeds run on every preview deploy with no ledger, in directory-read order. Hard contract = order-independent + idempotent (second run throws nothing, duplicates nothing). Checklist: shared `DbLike` factories without test-framework imports, monotonic `nextSeq()` for unique fields, `onConflict(col => column(naturalKey).doNothing/doUpdateSet)` for stable rows, direct state build (no app transition imports), validity harness (double-run).

**Evidence:**

- Every table insert uses `onConflict(...).doNothing()` — traditions `:107`, settings `:130`, `admin_roles` `:128`, `sources` `:114`, `boundary_versions` `:69` / `:193`, `states` `:74`, `districts` `:200` / `:214`, `temples` `:267`, link tables `:272, :277`. Good faith idempotency attempt.
- `createUuidV7()` from `@/lib/db` at `:147, :162, :188-191` etc, with slug-derived deterministic fallbacks for temple `tid` / district UUID mapping.
- District refresh from DB at `:219-222` `districtIdBySlug.clear()` + re-read `districts` by `state_id`/`status` — explicitly compensates for FK correctness across re-seeds.
- Cooperative error swallowing via `.catch(()=>{})` on boundary_versions, districts, states, sources at e.g. `:69, :133, :193, :200`; temple insert warns at `:267`.
- `sql DELETE` cleanup of non-UUID `sources` at `:175`.

**Fail — why:**

1. **Random ID per run defeats `onConflict(...column("id")...)` idempotency.** `src/lib/db/seed.ts:147-157` (`sourceIdMap`), `:187-192` (`districtIdBySlug`), `:228-249` (`templesToSeed` → `createUuidV7()` for each `district`/`boundary_version`/`temple tid`) generate a *new* `uuidv7()` each invocation. `onConflict(oc=>oc.column("id").doNothing())` therefore never conflicts on the second run: new random `id` ≠ prior `id`. Uniqueness is enforced by natural keys (`districts.slug`, `districts.code`, `temples.canonical_slug`, `sources.title+...` depending on DDL), not by `id`. The second run hits `duplicate key value violates unique constraint "uq_districts_slug"` / `"uq_temples_canonical_slug"` etc — which is only hidden by `.catch(()=>{})` / warning log. `seeding-pattern.md` explicitly warns: *DON'T hardcode a unique literal in a plain insertInto — second run throws* and prescribes `onConflict(col=>col.column(email|slug).doUpdateSet/doNothing)`. The correct fix is `onConflict(column("slug").doNothing())` (or `doUpdateSet` for stable anchor rows), not `column("id")`.

2. **Suppressed errors mask constraint drift.** The bare `.catch(()=>{})` at multiple sites makes the seed *appear* idempotent (no throw) while hiding that the second run still violates a constraint. The skill's validity harness (run every seed twice, assert no throw) would surface this as a real throw; swallowing converts it to a silent P0 coverage bug (third preview deploy would still attempt duplicate work). Errors should be allowed to surface, or the conflict target should be the natural key so no error arises.

3. **Monotonic-counter uniqueness not used.** Skill requires `nextSeq()`-driven uniqueness for synthetic fields; seed uses schema-valid synthetic strings (`Synthetic Temple ${synthIdx}` at `:240`) which are unique within one run but still rely on `canonical_slug` uniqueness + swallowed error across runs, not a counter-keyed stable identity.

4. **Order shadowing.** Seed is not order-independent: districts synthesis (`:187-222`) must precede temples (`:228-278`), and boundary_versions must precede their entity. Because Dvara has only one `seed.ts` file, ordering across files is moot, but the random-ID + slug-unique coupling still means a re-seed with a different `INITIAL_DISTRICTS` shape would leave orphans.

5. **No validity harness.** `seeding-pattern.md` requires one test that auto-discovers every seed file, runs the full set twice in a rolled-back transaction, and asserts no throw. No such harness was found under `tests/` (`tests/` contains 2 files, neither is a seeding harness). Typegen + typecheck would still miss the runtime slug-unique violation above.

**Impact:** Second `seed()` silently logs warnings and re-attempts duplicate slugs; preview redeploys appear green but do extra failing work. Synthetic temple count (`targetCount=78` at `:230`) is append-only in intent but would need manual cleanup if `districtIdBySlug` ever changes.

**Required fix (minimal, project-local):**

- Change conflict targets to natural keys: `districts` → `oc.column("slug").doNothing()`, `temples` → `oc.column("canonical_slug").doNothing()` (or `doUpdateSet` mapping for updatable fields), `sources` → use stable deterministic UUIDv5 from `slug`/title *or* `oc.column("title").doNothing()` if that is the unique key, `boundary_versions` → `oc.columns(["entity_type","entity_id"])` or `id` if `id` were stable.
- Or keep random `id` generation but derive it deterministically (UUIDv5 seeded by `slug`, or `nextSeq()`-derived slug suffix) so the second run generates the *same* `id`.
- Remove bare `.catch(()=>{})` once the conflict target is correct; let FK/constraint drift fail loudly.
- Add validity harness: `tests/seed.validity.test.ts` that migrates to latest, runs `seed()` twice in a rolled-back txn, asserts `templeCount===78 && districtCount===26` stable and no throw. Auto-discover seed files so a new seed cannot be missed.

**Verdict:** FAIL — seed is *effectively* re-runnable only because errors are suppressed; true `seeding-pattern.md` idempotency (natural-key `onConflict`) is not implemented.

---

## 3. isUuid Guards in Repositories — PASS with gap

**What is checked:** `common-pitfalls.md` (typing, raw `sql` surface) and repo safety for `uuid` columns: `WHERE uuid_col = $text` with a slug literal throws `invalid input syntax for type uuid` (pg error `22P02`) unless guarded. Skill pattern is to test `isUuid` via regex and only compare to `uuid` column when the input is a UUID; otherwise compare to `slug`/`code`.

**Evidence:**

- `src/lib/repositories/temple-repository.ts:62` `isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.districtSlug!)` guards `districtSlug` filter: if UUID, `eb.or([eb("d.slug","=",v), eb("d.id","=",v)])` else `eb("d.slug","=",v)` at `:63-65`. Correct — prevents slug→uuid syntax error.
- `temple-repository.ts:294` (`getPublishedTempleBySlug`) same pattern `isSlugUuid` → `canonical_slug OR id` else `canonical_slug` only at `:300`. Correct.
- `geography-repository.ts:23` `getStateBySlug` → UUID path includes `id`, `slug`, `code.toUpperCase()`; non-UUID excludes `id` at `:28-36`. Correct.
- `geography-repository.ts:132` `getDistrictBySlug` same at `:138`. Correct.
- Both repos sanitize slug compare only when non-UUID, code lookup via `toUpperCase()` for case-insensitive code match.

**Gap:**

- `temple-repository.ts:67-68` `districtId` filter is `where("t.district_id","=",params.districtId)` with **no** `isUuid` guard. If a caller (or future API layer) passes a district slug through `districtId` (easy confusion given the dual `districtSlug`/`districtId` params — see `TempleFilterParams` `:6-7`), Postgres will throw `22P02`. This surface is currently cold (public API maps `district` → `districtSlug` at the service layer), but the repository's contract is to be safe even when called directly. Same risk for any other `district_id = $text` filter added later.

**Recommendation:**

- Wrap `districtId` at `:67` with the same guard or early return:
  ```ts
  if (params.districtId) {
    if (!UUID_RE.test(params.districtId)) throw Object.assign(new Error("districtId must be a UUID"), { status: 400 });
    query = query.where("t.district_id","=", params.districtId);
  }
  ```
  or skip the `where` and return empty set when non-UUID, matching the slug-path behavior.

**Verdict:** PASS with gap — all slug→UUID ambiguity paths that are exercised today are guarded; `districtId` direct-UUID column write lacks the guard required by the skill.

---

## 4. int8 / numeric Parsers — `src/lib/db/index.ts:10-12` — FAIL (intentional deviation)

**What is checked:** `common-pitfalls.md` §1 tail: *Why `bigint` comes back as a string — and don't "fix" it globally.* The `pg` driver intentionally deserializes `int8`/`bigint` as `string` because JS `number` (float64) is exact only to `2^53-1`. Fixing via `pg.types.setTypeParser(20, val=>parseInt(val,10))` silently truncates IDs beyond that. The skill prescribes keeping the string default and casting per-query where a JS number is needed: `` .select(eb=>eb.cast<number>(eb.fn.countAll(),"integer").as("count")) ``.

**Evidence:**

- `src/lib/db/index.ts:10-12`
  ```ts
  // ── pg type parsers: int8 (20) and numeric (1700) as JS numbers ─────────────
  pg.types.setTypeParser(20, (val: string) => parseInt(val, 10));
  pg.types.setTypeParser(1700, (val: string) => parseFloat(val));
  ```

**Why marked FAIL despite being deliberate:**

- It directly contradicts `common-pitfalls.md`'s hard guidance and the companion codegen note (codegen has no `--bigint-parser` flag; generated types still assume `string` for `int8`, so the runtime and types drift).
- `temple-repository.ts` does not cast its `count` at `geography-repository.ts:97` `` sql<number>`count(distinct "t"."id")::int` `` + `Number(...)` at `geography-repository.ts:104` / `:146` — the `::int` cast is redundant *because* the global parser already coerces. In contrast, `publishing.ts:54` uses `sql<number>coalesce(max(revision_number),0)` and `Number(latestRev?.maxRev ?? 0)` at `:59` — also redundant given the parser.
- The project accepts this because Dvara uses only UUIDv7 primary keys (text) and small counts, so `int8` overflow is not reachable today. The parser also covers `numeric` columns (`centroid_lat/lng` at `DistrictTable`, `latitude/longitude` at `TempleTable`) where `parseFloat` precision loss is tolerable. The choice is recorded as intentional (see prior Dvara review notes), but it remains a skill violation.

**Risk:** Any future `bigint` PK or snowflake ID (`> 9_007_199_254_740_991`) would silently corrupt in JS. Regenerating types via `kysely-codegen` will still emit `string` for `int8` columns, widening the type/runtime mismatch until handlers are rewritten.

**Required fix if strict skill adherence is desired:**

- Remove both `setTypeParser` lines and handle per-query:
  ```ts
  // keep pg default (int8 → string), cast where number is needed
  .select(eb => eb.cast<number>(eb.fn.countAll(), "integer").as("count"))
  .select(sql<number>`count(*)::int`.as("count"))
  ```
  Update `DB` column types for `numeric` (`centroid_lat/lng`, coords) to `string` in the select type and coerce at the service boundary (`parseFloat`) — or generate with `--numeric-parser` and keep explicit.
- Document the deviation if keeping it intentionally (e.g., comment linking to this review).

**Verdict:** FAIL — global `setTypeParser` contradicts `common-pitfalls.md`. Downgrade to PASS-with-waiver if the team records an intentional deviation for Dvara's UUID-only PK scope.

---

## 5. `FOR UPDATE` / `SKIP LOCKED` — PASS with note

**What is checked:** `set-lateral-locking.md` — row locking: `forUpdate().skipLocked()` / `forUpdate().noWait()` inside `db.transaction().execute(...)` for read-modify-write and job-queue patterns.

**Evidence:**

- **Publishing (pessimistic, correct):** `src/lib/editorial/publishing.ts:28-33`
  ```ts
  await trx.selectFrom("temples").selectAll().where("id","=",input.templeId).forUpdate().executeTakeFirst();
  ```
  Same pattern at `:243` for `unpublishTemple`. Both are inside `db.transaction().execute(async trx=>{...})` at `:25` / `:250`. Followed by `record_revisions` max read (`:46`), gate validation, snapshot insert, and status update — all under the same row lock and revision optimistic-concurrency check at `:60`. Correct read-modify-write serialization.

- **Worker queue (SKIP LOCKED via optimistic claim):** `src/worker/index.ts:73-122`
  ```ts
  // Use SKIP LOCKED style via conditional update; limit 5 preserves concurrency
  jobs = await db.selectFrom("background_jobs").selectAll()
    .where("status","=","queued").where("scheduled_at","<=",now).orderBy("scheduled_at","asc").limit(5).execute();
  // ...
  const claimed = await db.updateTable("background_jobs")
    .set({ status:"processing", attempts:(job.attempts??0)+1 })
    .where("id","=",job.id).where("status","=","queued").executeTakeFirst();
  if (claimed.numUpdatedRows===0) continue;
  ```
  Then handlers at `:5-34`, and completion via `status="succeeded"/"failed"` / requeue with `backoffMs` at `:135-172`.
  The file's own comment at `:159-161` distinguishes this dev polling loop from production:
  > *Production uses Graphile Worker's own runner against the same `background_jobs` table with `FOR UPDATE SKIP LOCKED`*
  and points to `docs/operations/runbooks.md#ingest-*`.

**Pass:**

- The only read-modify-write surface that requires `FOR UPDATE` (publish/unpublish) implements it correctly inside a transaction.
- Worker queue achieves equivalent concurrency safety via atomic `WHERE status="queued"` claim + limit 5; no lock leak.

**Notes:**

- The dev worker tick is *not* `SELECT ... FOR UPDATE SKIP LOCKED` — it is a two-step read + conditional update, which under high concurrency could select the same 5 rows on two workers before either claims, causing redundant `claimed.numUpdatedRows===0` retries. For Dvara's single-process dev mode this is acceptable; production's Graphile Worker path is the true `FOR UPDATE SKIP LOCKED` implementation. If the dev loop is ever run with multiple workers, convert to:
  ```ts
  await trx.selectFrom("background_jobs").selectAll()
    .where("status","=","queued").where("scheduled_at","<=",now)
    .orderBy("scheduled_at","asc").limit(5)
    .forUpdate().skipLocked().execute();
  ```
  inside a transaction before claiming.

**Verdict:** PASS — `FOR UPDATE` present where the skill requires it; worker's missing `SKIP LOCKED` is a deliberate, documented dev-mode trade-off with a production-equivalent path identified.

---

## Other Pitfalls Spot-Checked (informational)

- `.execute()` — all repository branches terminate with `execute()` / `executeTakeFirst()` / `executeTakeFirstOrThrow()`; no lazy-query omission found.
- `whereRef` — `temple-repository.ts:68` `whereRef("tt.temple_id","=","t.id")` etc. correctly uses `whereRef` for column-to-column joins at `:63-65, :81-95`; no literal-column misuse.
- Typed `sql` — `temple-repository.ts:33` `sql<string>CASE...` and `geography-repository.ts:97` `sql<number>count(...)::int` are typed; `spatial.ts` helpers use `sql<boolean>`/`sql<number>` consistently. Good.
- FK indexing — out of scope for this repo-layer review; migration files (`src/lib/db/migrations/v001_initial.ts`, `v002_governance_and_jobs.ts`) should be separately audited for `createIndex` on every FK (`temple_traditions.temple_id`, `temple_settings.temple_id`, `temples.district_id`, etc.).

---

## Required Follow-Ups

**Must-fix (before next preview beta):**

1. `seed.ts` — change `onConflict` conflict targets from `column("id")` to natural keys (`column("slug")` / `column("canonical_slug")` / `columns(["entity_type","entity_id"])`); make synthetic IDs deterministic (UUIDv5/seq) and remove `.catch(()=>{})` — see §2.
2. `seed.ts` — add `tests/seed.validity.test.ts` harness (double-run, assert 26 districts / 78 temples stable, no throw) — `seeding-pattern.md` gate.
3. `temple-repository.ts:67` — guard `districtId` param with `isUuid` / 400 before binding to `t.district_id`.

**Should-fix (skill-strict or tech-debt):**

4. `src/lib/db/index.ts:10-12` — remove global `setTypeParser` for `20`/`1700`; cast per-query where numbers are needed, or record a formal waiver for Dvara's UUID-only scope — see §4.
5. `migrate.ts:44` — `sql.ref(MIGRATIONS_TABLE)` instead of `sql.raw(...)`.
6. `worker/index.ts:73` — consider `forUpdate().skipLocked()` in a transaction if dev worker is ever multi-process.
7. `migrate.ts:56` — evaluate `pg_try_advisory_xact_lock` to auto-release on pooled-connection failure.

---

## Files Reviewed

- `src/lib/db/migrate.ts:1-277`
- `src/lib/db/seed.ts:1-290`
- `src/lib/repositories/temple-repository.ts:1-596`
- `src/lib/repositories/geography-repository.ts:1-185`
- `src/lib/db/index.ts:1-728` (parsers at :10-12, DB types, pool)
- `src/lib/db/spatial.ts:1-142`
- `src/lib/editorial/publishing.ts:1-280` (FOR UPDATE)
- `src/worker/index.ts:1-206` (job queue)
- `.agents/skills/kysely-postgres/SKILL.md` and `references/{migrations-and-codegen,seeding-pattern,set-lateral-locking,common-pitfalls}.md`

## Method

Static read only (project-local, 2 batches). No `pnpm install`, build, typecheck, migration, seed, or browser verification — per task cap.

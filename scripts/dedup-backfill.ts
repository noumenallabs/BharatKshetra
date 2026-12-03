/** One-off: backfill slug_redirects + audit_events for dedup merges applied
 * before the redirect/audit writes matched the real table schemas.
 * Dry-run by default; --apply writes.
 */
function loadEnvLocal(): void {
  try {
    const fs = require("fs");
    const path = require("path");
    const p = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(p)) return;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        let v = m[2];
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        process.env[m[1]] = v;
      }
    }
  } catch {}
}
loadEnvLocal();

import { getDb, createUuidV7, sql } from "../src/lib/db";
import { findCoarseDuplicate, type ExistingEntity } from "../src/lib/ingest/entity-matcher";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();
  const losers: any[] = await sql`
    SELECT t.id, t.canonical_slug AS slug, t.name_en AS name, t.latitude AS lat,
           t.longitude AS lng, t.shrine_type AS "shrineType",
           t.district_id AS "districtId", t.state_id AS "stateId"
    FROM temples t
    WHERE t.status = 'archived'
      AND NOT EXISTS (SELECT 1 FROM slug_redirects r WHERE r.old_slug = t.canonical_slug)
    LIMIT 1000
  `.execute(db).then((r: any) => r.rows || []);

  console.log(`[backfill] archived-without-redirect: ${losers.length} apply=${apply}`);
  for (const loser of losers) {
    const actives: any[] = await sql`
      SELECT id, name_en AS name, latitude, longitude, shrine_type
      FROM temples
      WHERE district_id = ${loser.districtId} AND status != 'archived' AND id != ${loser.id}
      LIMIT 5000
    `.execute(db).then((r: any) => r.rows || []);
    const entities: ExistingEntity[] = actives.map((r: any) => ({
      id: r.id, name: r.name, latitude: Number(r.latitude), longitude: Number(r.longitude),
      shrineType: r.shrine_type || "standalone",
    }));
    const res = findCoarseDuplicate(
      { name: loser.name, latitude: Number(loser.lat), longitude: Number(loser.lng) },
      entities
    );
    if (!res) {
      console.log(`[backfill] NO-MATCH ${loser.slug} (manual triage)`);
      continue;
    }
    console.log(`[backfill] ${loser.slug} -> ${res.matchedEntityId} [${res.tier} ${Math.round(res.distanceMeters)}m]`);
    if (!apply) continue;
    const now = new Date().toISOString();
    await db.insertInto("slug_redirects").values({
      id: createUuidV7(), entity_type: "temple", entity_id: res.matchedEntityId,
      old_slug: loser.slug, state_id: loser.stateId,
    } as any).execute();
    await db.insertInto("audit_events").values({
      id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "DELETE", entity_type: "temple",
      entity_id: loser.id, actor_role: "system", success: true, request_id: createUuidV7(),
      reason: `Dedup merge into ${res.matchedEntityId} (${res.tier}, ${Math.round(res.distanceMeters)}m): ${res.reasons[0]}`.slice(0, 2000),
      diff: { dedupTier: res.tier, winnerId: res.matchedEntityId } as any, created_at: now,
    } as any).execute();
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error("[backfill] FATAL", e?.message || e); process.exit(1); });

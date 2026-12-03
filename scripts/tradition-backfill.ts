/**
 * Tradition backfill (evidence campaign): re-derives connector traditionSlugs
 * for draft temples that have none, by re-running each connector's
 * normalize() over its raw-vault payloads. Inserts only MISSING
 * temple_traditions rows (never overwrites curator data) and logs one
 * audit_events row per temple touched. Connector vocab is resolved through
 * the same alias map as import Step 6c.
 *
 *   pnpm tsx scripts/tradition-backfill.ts --dry        # report only
 *   pnpm tsx scripts/tradition-backfill.ts --apply      # write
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
  } catch { /* ignore */ }
}
loadEnvLocal();

import { getDb } from "../src/lib/db";
import { osmConnector } from "../src/lib/ingest/connectors/osm";
import { wikidataConnector } from "../src/lib/ingest/connectors/wikidata";
import type { Connector } from "../src/lib/ingest/connector";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

const CONNECTORS: Record<string, Connector> = {
  osm: osmConnector as Connector,
  wikidata: wikidataConnector as Connector,
};

// Mirror of import-process Step 6c — keep in sync.
const TRADITION_ALIASES: Record<string, string> = {
  shaiva: "shiva", shaivism: "shiva", shiva: "shiva",
  vaishnava: "vishnu", vaishnavism: "vishnu", vishnu: "vishnu",
  shakta: "shakti", shaktism: "shakti", shakti: "shakti",
  ganapati: "ganapati", rama: "rama", hanuman: "hanuman",
  narasimha: "narasimha", subrahmanya: "subrahmanya", sun: "sun",
};

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();

  const trads = await db.selectFrom("traditions").select(["id", "slug"]).execute();
  const bySlug = new Map(trads.map((r: any) => [String(r.slug).toLowerCase(), String(r.id)]));

  const rows = (await db
    .selectFrom("entity_clusters as c")
    .innerJoin("entity_cluster_members as m", "m.cluster_id", "c.id")
    .innerJoin("raw_records as r", "r.id", "m.raw_record_id")
    .innerJoin("temples as t", "t.id", "c.canonical_temple_id")
    .leftJoin("temple_traditions as tt", "tt.temple_id", "t.id")
    .select(["t.id as templeId", "r.connector_id as connectorId", "r.external_id as externalId", "r.source_url as sourceUrl", "r.license as license", "r.raw_payload as payload"])
    .where("t.status", "=", "draft")
    .where("m.is_anchor", "=", true)
    .where("tt.temple_id", "is", null)
    .execute()) as any[];

  let derived = 0, noSignal = 0, normalizeFail = 0, unknownSlug = 0, inserted = 0;
  const perTrad = new Map<string, number>();
  for (const row of rows) {
    const connector = CONNECTORS[row.connectorId];
    if (!connector) { noSignal++; continue; }
    let slugs: string[] | undefined;
    try {
      const patch = connector.normalize({
        externalId: row.externalId, sourceUrl: row.sourceUrl || undefined,
        license: row.license, checksum: "backfill", fetchedAt: new Date().toISOString(),
        payload: row.payload,
      } as any);
      slugs = patch.traditionSlugs;
    } catch { normalizeFail++; continue; }
    const clean = [...new Set((slugs || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
    if (clean.length === 0) { noSignal++; continue; }
    let order = 0, templeTouched = false;
    for (const raw of clean) {
      const canonical = TRADITION_ALIASES[raw] || raw;
      const traditionId = bySlug.get(canonical);
      if (!traditionId) { unknownSlug++; continue; }
      perTrad.set(canonical, (perTrad.get(canonical) || 0) + 1);
      if (!apply) continue;
      await db.insertInto("temple_traditions")
        .values({ temple_id: row.templeId, tradition_id: traditionId, is_primary: order === 0 } as any)
        .onConflict((oc: any) => oc.columns(["temple_id", "tradition_id"]).doNothing())
        .execute();
      inserted++;
      templeTouched = true;
      order++;
    }
    if (clean.length > 0) derived++;
    if (apply && templeTouched) {
      await db.insertInto("audit_events").values({
        id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "UPDATE", entity_type: "temple",
        entity_id: row.templeId, actor_role: "system", success: true, request_id: createUuidV7(),
        reason: `Tradition backfill from ${row.connectorId} raw ${row.externalId}: ${clean.join(",")}`.slice(0, 2000),
        diff: { traditionSlugs: clean, connector: row.connectorId } as any, created_at: new Date().toISOString(),
      } as any).execute();
    }
  }
  console.log(`[tradition-backfill] mode=${apply ? "APPLY" : "DRY"} candidates=${rows.length} derived=${derived} noSignal=${noSignal} normalizeFail=${normalizeFail} unknownSlug=${unknownSlug} rowsInserted=${inserted}`);
  for (const [s, n] of [...perTrad.entries()].sort((a, b) => b[1] - a[1])) console.log(`[tradition-backfill]   ${s}: ${n} temples`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[tradition-backfill] FATAL", e?.message || e); process.exit(1); });

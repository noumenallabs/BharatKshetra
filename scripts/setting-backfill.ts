/**
 * Setting backfill (evidence campaign, lever 1): re-derives connector
 * settingSlugs for draft temples that have none, by re-running each
 * connector's normalize() over its raw-vault payloads. Inserts only
 * MISSING temple_settings rows (never overwrites curator data) and logs
 * one audit_events row per temple touched.
 *
 *   pnpm tsx scripts/setting-backfill.ts --dry        # report only
 *   pnpm tsx scripts/setting-backfill.ts --apply      # write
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
import { asiConnector } from "../src/lib/ingest/connectors/asi";
import { contemporaryTrustsConnector } from "../src/lib/ingest/connectors/contemporary-trusts";
import type { Connector } from "../src/lib/ingest/connector";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

const CONNECTORS: Record<string, Connector> = {
  osm: osmConnector as Connector,
  asi: asiConnector as Connector,
  "contemporary-trusts": contemporaryTrustsConnector as Connector,
};

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();

  const settings = await db.selectFrom("settings").select(["id", "slug"]).execute();
  const bySlug = new Map(settings.map((r: any) => [String(r.slug).toLowerCase(), String(r.id)]));

  // Draft temples with no settings, joined to their anchor raw records.
  const rows = (await db
    .selectFrom("entity_clusters as c")
    .innerJoin("entity_cluster_members as m", "m.cluster_id", "c.id")
    .innerJoin("raw_records as r", "r.id", "m.raw_record_id")
    .innerJoin("temples as t", "t.id", "c.canonical_temple_id")
    .leftJoin("temple_settings as ts", "ts.temple_id", "t.id")
    .select(["t.id as templeId", "t.canonical_slug as slug", "r.connector_id as connectorId", "r.external_id as externalId", "r.source_url as sourceUrl", "r.license as license", "r.raw_payload as payload"])
    .where("t.status", "=", "draft")
    .where("m.is_anchor", "=", true)
    .where("ts.temple_id", "is", null)
    .execute()) as any[];

  let derived = 0, unknownSlug = 0, noSignal = 0, normalizeFail = 0, inserted = 0;
  const perSetting = new Map<string, number>();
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
      slugs = patch.settingSlugs;
    } catch { normalizeFail++; continue; }
    const clean = [...new Set((slugs || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean))];
    if (clean.length === 0) { noSignal++; continue; }
    let templeTouched = false;
    for (const slug of clean) {
      const settingId = bySlug.get(slug);
      if (!settingId) { unknownSlug++; continue; }
      perSetting.set(slug, (perSetting.get(slug) || 0) + 1);
      if (!apply) continue;
      await db.insertInto("temple_settings")
        .values({ temple_id: row.templeId, setting_id: settingId } as any)
        .onConflict((oc: any) => oc.columns(["temple_id", "setting_id"]).doNothing())
        .execute();
      inserted++;
      templeTouched = true;
    }
    if (clean.length > 0) derived++;
    if (apply && templeTouched) {
      await db.insertInto("audit_events").values({
        id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "UPDATE", entity_type: "temple",
        entity_id: row.templeId, actor_role: "system", success: true, request_id: createUuidV7(),
        reason: `Setting backfill from ${row.connectorId} raw ${row.externalId}: ${clean.join(",")}`.slice(0, 2000),
        diff: { settingSlugs: clean, connector: row.connectorId } as any, created_at: new Date().toISOString(),
      } as any).execute();
    }
  }
  console.log(`[setting-backfill] mode=${apply ? "APPLY" : "DRY"} candidates=${rows.length} derived=${derived} noSignal=${noSignal} normalizeFail=${normalizeFail} unknownSlug=${unknownSlug} rowsInserted=${inserted}`);
  for (const [s, n] of [...perSetting.entries()].sort((a, b) => b[1] - a[1])) console.log(`[setting-backfill]   ${s}: ${n} temples`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[setting-backfill] FATAL", e?.message || e); process.exit(1); });

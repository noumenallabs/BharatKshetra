/**
 * Nominatim setting backfill: applies cached reverse-geocode derivations
 * (/tmp/nominatim-cache.jsonl) as temple_settings. Only inserts MISSING rows;
 * one audit_events row per temple. Conservative mapping:
 *   city/town/suburb/city_district/neighbourhood/quarter/municipality -> town
 *   village/hamlet/isolated_dwelling/farm -> rural
 * county/state_district/country and anything else -> skipped (honest unknown).
 *
 *   pnpm tsx scripts/nominatim-backfill.ts --dry
 *   pnpm tsx scripts/nominatim-backfill.ts --apply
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

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

const TOWN_TYPES = new Set(["city", "town", "suburb", "city_district", "neighbourhood", "quarter", "municipality"]);
const RURAL_TYPES = new Set(["village", "hamlet", "isolated_dwelling", "farm"]);

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const fs = require("fs");
  const cachePath = "/tmp/nominatim-cache.jsonl";
  const lines = fs.readFileSync(cachePath, "utf8").split("\n").filter(Boolean);
  const db = getDb();

  const settings = await db.selectFrom("settings").select(["id", "slug"]).execute();
  const bySlug = new Map(settings.map((r: any) => [String(r.slug).toLowerCase(), String(r.id)]));
  const have = new Set((await db.selectFrom("temple_settings").select(["temple_id"]).execute()).map((r: any) => String(r.temple_id)));

  let town = 0, rural = 0, skipped = 0, alreadyHave = 0, inserted = 0;
  const seen = new Set<string>();
  for (const line of lines) {
    let rec: any;
    try { rec = JSON.parse(line); } catch { skipped++; continue; }
    if (!rec.templeId || seen.has(rec.templeId)) continue;
    seen.add(rec.templeId);
    let slug: string | null = null;
    if (rec.setting === "town" || rec.setting === "rural") slug = rec.setting;
    else if (rec.addressType && TOWN_TYPES.has(rec.addressType)) slug = "town";
    else if (rec.addressType && RURAL_TYPES.has(rec.addressType)) slug = "rural";
    if (!slug) { skipped++; continue; }
    if (slug === "town") town++; else rural++;
    if (have.has(rec.templeId)) { alreadyHave++; continue; }
    if (!apply) continue;
    const settingId = bySlug.get(slug);
    if (!settingId) { skipped++; continue; }
    await db.insertInto("temple_settings")
      .values({ temple_id: rec.templeId, setting_id: settingId } as any)
      .onConflict((oc: any) => oc.columns(["temple_id", "setting_id"]).doNothing())
      .execute();
    inserted++;
    have.add(rec.templeId);
    await db.insertInto("audit_events").values({
      id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "UPDATE", entity_type: "temple",
      entity_id: rec.templeId, actor_role: "system", success: true, request_id: createUuidV7(),
      reason: `Setting backfill from Nominatim reverse-geocode (${rec.addressType} @ ${rec.lat},${rec.lon}): ${slug}`.slice(0, 2000),
      diff: { settingSlug: slug, addressType: rec.addressType, connector: "nominatim" } as any, created_at: new Date().toISOString(),
    } as any).execute();
  }
  console.log(`[nominatim-backfill] mode=${apply ? "APPLY" : "DRY"} cached=${lines.length} town=${town} rural=${rural} skipped=${skipped} alreadyHave=${alreadyHave} rowsInserted=${inserted}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[nominatim-backfill] FATAL", e?.message || e); process.exit(1); });

/**
 * Claims backfill (evidence campaign): emits connector statement-claims for
 * draft temples whose raw-vault payloads carry them but whose import predates
 * the extractor. Skips claim texts already present on the temple (idempotent
 * reruns). Logs one audit_events row per temple touched.
 *
 * Currently: wikidata P571/P1435 via wikidataStatementClaims.
 *
 *   pnpm tsx scripts/claims-backfill.ts --dry        # report only
 *   pnpm tsx scripts/claims-backfill.ts --apply      # write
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
import { wikidataStatementClaims } from "../src/lib/ingest/connectors/wikidata";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();
  let displayOrder = 0;

  // Source resolution: map externalId -> source id by title pattern.
  const srcRows = (await db.selectFrom("sources").select(["id", "title"])
    .where("title", "like", "WIKIDATA Source Record:%").execute()) as any[];
  const srcByExt = new Map(srcRows.map((s) => [String(s.title).replace("WIKIDATA Source Record: ", ""), String(s.id)]));

  let templesTouched = 0, claimsInserted = 0, skippedExisting = 0, noSource = 0;
  const wdRows = (await db
    .selectFrom("entity_clusters as c")
    .innerJoin("entity_cluster_members as m", "m.cluster_id", "c.id")
    .innerJoin("raw_records as r", "r.id", "m.raw_record_id")
    .innerJoin("temples as t", "t.id", "c.canonical_temple_id")
    .select(["t.id as templeId", "r.raw_payload as payload", "r.external_id as externalId"])
    .where("t.status", "=", "draft")
    .where("m.is_anchor", "=", true)
    .where("m.connector_id", "=", "wikidata")
    .execute()) as any[];

  for (const row of wdRows) {
    const sourceId = srcByExt.get(row.externalId);
    if (!sourceId) { noSource++; continue; }
    const entity: any = (row.payload as any)?.entity || {};
    const descEn: string = entity.descriptions?.en?.value || "";
    const claims = wikidataStatementClaims(entity, descEn) || [];
    // Only statement claims (P571/P1435): descriptions were handled at import.
    const fresh = claims.filter((c) => c.text.startsWith("Wikidata inception") || c.text.startsWith("Wikidata heritage"));
    if (fresh.length === 0) continue;
    const existing = (await db.selectFrom("temple_claims").select(["text"])
      .where("temple_id", "=", row.templeId).execute()) as any[];
    const have = new Set(existing.map((e) => e.text));
    const toAdd = fresh.filter((c) => !have.has(c.text));
    skippedExisting += fresh.length - toAdd.length;
    if (toAdd.length === 0) continue;
    templesTouched++;
    if (!apply) { claimsInserted += toAdd.length; continue; }
    for (const c of toAdd) {
      const claimId = createUuidV7();
      await db.insertInto("temple_claims").values({
        id: claimId, temple_id: row.templeId, locale: c.locale, kind: c.kind,
        text: c.text.slice(0, 2000), confidence: c.confidence, disputed: false,
        display_order: displayOrder++,
      } as any).execute();
      await db.insertInto("claim_sources")
        .values({ claim_id: claimId, source_id: sourceId, detail: "wikidata-statement" } as any).execute();
      claimsInserted++;
    }
    await db.insertInto("audit_events").values({
      id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "UPDATE", entity_type: "temple",
      entity_id: row.templeId, actor_role: "system", success: true, request_id: createUuidV7(),
      reason: `Claims backfill from wikidata raw ${row.externalId}: ${toAdd.length} statement claim(s)`.slice(0, 2000),
      diff: { claims: toAdd.map((c) => c.text), connector: "wikidata" } as any, created_at: new Date().toISOString(),
    } as any).execute();
  }
  console.log(`[claims-backfill] mode=${apply ? "APPLY" : "DRY"} temples=${templesTouched} claimsInserted=${claimsInserted} skippedExisting=${skippedExisting} noSource=${noSource}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[claims-backfill] FATAL", e?.message || e); process.exit(1); });

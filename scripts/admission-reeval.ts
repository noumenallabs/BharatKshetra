/**
 * Admission re-evaluation: quarantined drafts whose evidence grew AFTER
 * import (new connector members, curated catalog rows) never get a second
 * admission look — until now. For each quarantined draft, merges ALL anchor
 * raw payloads into one candidate (strongest evidence wins per field),
 * re-runs evaluateAdmission, and clears quarantine ONLY on admit.
 * Still-failing records are left untouched (no reason churn).
 * One audit_events row per cleared temple.
 *
 *   pnpm tsx scripts/admission-reeval.ts --dry
 *   pnpm tsx scripts/admission-reeval.ts --apply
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
import { evaluateAdmission } from "../src/lib/ingest/admission-evaluator";
import {
  extractYearEstablished, extractEstimatedCentury, extractInscriptions,
  extractDynasty, extractProtectionStatus, extractTraditionalCircuits,
} from "../src/lib/ingest/jobs/import-process";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();

  const rows = (await db
    .selectFrom("temples as t")
    .innerJoin("entity_clusters as c", "c.canonical_temple_id", "t.id")
    .innerJoin("entity_cluster_members as m", "m.cluster_id", "c.id")
    .innerJoin("raw_records as r", "r.id", "m.raw_record_id")
    .select(["t.id as templeId", "t.canonical_slug as slug", "t.name_en as name", "r.raw_payload as payload"])
    .where("t.status", "=", "draft")
    .where("t.quarantine_reason", "is not", null)
    .execute()) as any[];

  // Group payloads per temple; strongest evidence wins per field.
  const byTemple = new Map<string, { slug: string; name: string; payloads: any[] }>();
  for (const row of rows) {
    let e = byTemple.get(row.templeId);
    if (!e) { e = { slug: row.slug, name: row.name, payloads: [] as any[] }; byTemple.set(row.templeId, e); }
    e.payloads.push(row.payload);
  }

  let cleared = 0, stillBlocked = 0;
  const clearedSlugs: string[] = [];
  for (const [templeId, e] of byTemple) {
    let year: number | null = null;
    let century: number | null = null;
    let inscriptions: any[] | undefined;
    let dynasty: string | null = null;
    let protection: any = null;
    let circuits: string[] | undefined;
    let landmark = false, trustYear: number | null = null;
    for (const p of e.payloads) {
      const y = extractYearEstablished(p);
      if (y != null && (year == null || y < year)) year = y;
      const c = extractEstimatedCentury(p);
      if (c != null && (century == null || c < century)) century = c;
      const ins = extractInscriptions(p);
      if (ins && ins.length > 0) inscriptions = [...(inscriptions || []), ...ins];
      dynasty = extractDynasty(p) || dynasty;
      protection = extractProtectionStatus(p) || protection;
      circuits = extractTraditionalCircuits(p) || circuits;
      if ((p as any)?.isContemporaryLandmark) landmark = true;
      if (typeof (p as any)?.publicTrustRegisteredYear === "number") trustYear = (p as any).publicTrustRegisteredYear;
    }
    const res = evaluateAdmission({
      name: e.name, yearEstablished: year, estimatedCentury: century,
      inscriptions, dynasty, protectionStatus: protection, traditionalCircuits: circuits,
      isContemporaryLandmark: landmark, publicTrustRegisteredYear: trustYear,
    });
    if (!res.admitted || !res.track) { stillBlocked++; continue; }
    cleared++;
    clearedSlugs.push(`${e.slug} [${res.track} ${res.reasons[0] || ""}]`.slice(0, 160));
    if (!apply) continue;
    await db.updateTable("temples").set({
      quarantine_reason: null, quarantine_at: null,
      admission_track: res.track, era_category: res.eraCategory || "ancient",
      updated_at: new Date().toISOString(),
    } as any).where("id", "=", templeId).execute();
    await db.insertInto("audit_events").values({
      id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "STATUS_CHANGE", entity_type: "temple",
      entity_id: templeId, actor_role: "system", success: true, request_id: createUuidV7(),
      reason: `Admission re-evaluation cleared quarantine: ${res.track} (${res.reasons.join("; ").slice(0, 1500)})`,
      diff: { from: "quarantined", to: res.track, reasons: res.reasons } as any, created_at: new Date().toISOString(),
    } as any).execute();
  }
  console.log(`[admission-reeval] mode=${apply ? "APPLY" : "DRY"} quarantined=${byTemple.size} cleared=${cleared} stillBlocked=${stillBlocked}`);
  for (const s of clearedSlugs.slice(0, 20)) console.log(`[admission-reeval]   CLEAR ${s}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[admission-reeval] FATAL", e?.message || e); process.exit(1); });

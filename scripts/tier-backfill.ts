/**
 * Evidence-tier backfill: stamps evidence_tier / admission_confidence /
 * auto_admission_reason on existing draft temples that predate v007.
 *
 * For each draft, merges all anchor raw payloads into one admission candidate
 * (same extractors as import-process), re-runs evaluateAdmission, and derives
 * the tier via deriveEvidenceTier — the single shared definition also used at
 * ingest time. Records already carrying a non-default tier are skipped so the
 * sweep is idempotent. One audit_events row per updated temple.
 *
 *   pnpm tsx scripts/tier-backfill.ts --dry
 *   pnpm tsx scripts/tier-backfill.ts --apply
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
import { deriveEvidenceTier } from "../src/lib/ingest/evidence-tier";
import {
  extractYearEstablished, extractEstimatedCentury, extractInscriptions,
  extractDynasty, extractProtectionStatus, extractTraditionalCircuits,
} from "../src/lib/ingest/jobs/import-process";
import { listConnectors } from "../src/lib/ingest/registry";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();

  // Connector quality per raw record, via the anchor cluster member.
  const qualityByConnector = new Map(listConnectors().map((c) => [c.id, c.sourceQuality]));

  const rows = (await db
    .selectFrom("temples as t")
    .innerJoin("entity_clusters as c", "c.canonical_temple_id", "t.id")
    .innerJoin("entity_cluster_members as m", "m.cluster_id", "c.id")
    .innerJoin("raw_records as r", "r.id", "m.raw_record_id")
    .select([
      "t.id as templeId", "t.canonical_slug as slug", "t.name_en as name",
      "t.evidence_tier as tier", "t.quarantine_reason as quarantineReason",
      "r.raw_payload as payload", "m.connector_id as connectorId",
    ])
    .where("t.status", "=", "draft")
    .execute()) as any[];

  // Group payloads per temple; strongest evidence wins per field.
  const byTemple = new Map<string, {
    slug: string; name: string; tier: string; quarantined: boolean;
    payloads: any[]; qualities: string[];
  }>();
  for (const row of rows) {
    let e = byTemple.get(row.templeId);
    if (!e) {
      e = {
        slug: row.slug, name: row.name, tier: row.tier ?? "governed",
        quarantined: row.quarantineReason != null, payloads: [], qualities: [],
      };
      byTemple.set(row.templeId, e);
    }
    e.payloads.push(row.payload);
    e.qualities.push(qualityByConnector.get(row.connectorId) ?? "C");
  }

  let updated = 0;
  let quarantined = 0;
  const counts: Record<string, number> = {};
  const samples: string[] = [];
  for (const [templeId, e] of byTemple) {
    if (e.tier !== "governed") continue; // already stamped — idempotent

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
    // Best connector quality across the cluster's evidence.
    const bestQuality = e.qualities.includes("A") ? "A" : e.qualities.includes("B") ? "B" : "C";
    const tierResult = deriveEvidenceTier({
      evaluation: res,
      sourceQuality: bestQuality,
      // Quarantined rows are placeable by construction — they tier as
      // community pins (see evidence-tier.ts policy).
      quarantined: e.quarantined,
    });
    if (e.quarantined) quarantined++;
    counts[tierResult.tier] = (counts[tierResult.tier] ?? 0) + 1;
    if (samples.length < 20) samples.push(`${e.slug} → ${tierResult.tier}`);
    if (!apply) continue;

    updated++;
    await db.updateTable("temples").set({
      evidence_tier: tierResult.tier,
      admission_confidence: tierResult.confidence,
      auto_admission_reason: tierResult.reason,
      updated_at: new Date().toISOString(),
    } as any).where("id", "=", templeId).execute();
    await db.insertInto("audit_events").values({
      id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "EVIDENCE_TIER_BACKFILL",
      entity_type: "temple", entity_id: templeId, actor_role: "system", success: true,
      request_id: createUuidV7(), reason: tierResult.reason.slice(0, 1500),
      diff: { from: "governed", to: tierResult.tier } as any,
      created_at: new Date().toISOString(),
    } as any).execute();
  }

  console.log(`[tier-backfill] mode=${apply ? "APPLY" : "DRY"} drafts=${byTemple.size} quarantined=${quarantined} updated=${updated}`);
  for (const [tier, n] of Object.entries(counts)) console.log(`[tier-backfill]   ${tier}: ${n}`);
  for (const s of samples) console.log(`[tier-backfill]   ${s}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[tier-backfill] FATAL", e?.message || e); process.exit(1); });

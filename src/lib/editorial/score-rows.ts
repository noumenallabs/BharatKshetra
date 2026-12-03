/**
 * Shared scorer-row query (single source of truth for the review pipeline).
 * Used by scripts/review-score.ts, scripts/auto-advance.ts, the batch-queue
 * certificate builder, and the nightly pipeline worker task. Any gate-input
 * change here must mirror validatePublishingGates + publishTemple's gathering.
 */
import { getDb, sql } from "../db";
import type { ReviewScoreInput } from "./review-score";

export async function fetchScoredRows(states: string[], status: string = "draft"): Promise<any[]> {
  const db = getDb();
  const rows: any[] = await sql`
    SELECT t.id, t.canonical_slug AS slug, t.status,
           t.quarantine_reason AS "quarantineReason",
           t.state_id AS "stateId", t.district_id AS "districtId",
           t.name_en AS "nameEn", t.name_te AS "nameTe",
           t.summary_en AS "summaryEn",
           t.latitude, t.longitude, t.prominence,
           t.evidence_tier AS "evidenceTier",
           t.admission_confidence AS "admissionConfidence",
           t.auto_admission_reason AS "autoAdmissionReason",
           COALESCE(trad.c, 0) AS "traditionsCount",
           COALESCE(st.c, 0) AS "settingsCount",
           COALESCE(adm.c, 0) AS "admissibleSourceCount",
           COALESCE(cl.cited, 0) AS "citedClaimsCount",
           COALESCE(cl.classified, 0) AS "classifiedClaimsCount",
           COALESCE(conn.list, '') AS connectors,
           (prim.id IS NOT NULL) AS "hasPrimaryImage",
           COALESCE(cor.c, 0) AS "openCorrectionsCount",
           (fc.id IS NOT NULL) AS "factCheckApproved"
    FROM temples t
    JOIN states s ON s.id = t.state_id
    LEFT JOIN (SELECT temple_id, COUNT(*) AS c FROM temple_traditions GROUP BY 1) trad ON trad.temple_id = t.id
    LEFT JOIN (SELECT temple_id, COUNT(*) AS c FROM temple_settings GROUP BY 1) st ON st.temple_id = t.id
    LEFT JOIN (
      SELECT tc.temple_id, COUNT(DISTINCT so.id) AS c
      FROM temple_claims tc
      JOIN claim_sources cs ON cs.claim_id = tc.id
      JOIN sources so ON so.id = cs.source_id AND so.quality_level IN ('A','B','C')
      GROUP BY 1
    ) adm ON adm.temple_id = t.id
    LEFT JOIN (
      SELECT tc.temple_id,
             COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM claim_sources cs WHERE cs.claim_id = tc.id)) AS cited,
             COUNT(*) FILTER (WHERE tc.kind IS NOT NULL AND tc.kind <> '' AND tc.review_status IS NOT NULL) AS classified
      FROM temple_claims tc GROUP BY 1
    ) cl ON cl.temple_id = t.id
    LEFT JOIN (
      SELECT ec.canonical_temple_id AS temple_id, STRING_AGG(DISTINCT m.connector_id, ',') AS list
      FROM entity_clusters ec
      JOIN entity_cluster_members m ON m.cluster_id = ec.id
      WHERE ec.canonical_temple_id IS NOT NULL
      GROUP BY 1
    ) conn ON conn.temple_id = t.id
    LEFT JOIN temple_media tm ON tm.temple_id = t.id AND tm.is_primary
    LEFT JOIN media_assets prim ON prim.id = tm.media_id
    LEFT JOIN LATERAL (
      SELECT COUNT(*) AS c FROM correction_submissions cs2
      WHERE cs2.temple_id = t.id AND cs2.status IN ('new','triaged','needs_source','accepted')
    ) cor ON true
    LEFT JOIN LATERAL (
      SELECT er.id FROM editorial_reviews er
      WHERE er.record_id = t.id AND er.stage = 'fact_check' AND er.decision = 'approved'
      ORDER BY er.reviewed_at DESC LIMIT 1
    ) fc ON true
    WHERE s.slug IN (${sql.join(states.map((x) => sql`${x}`), sql`, `)})
      AND t.status = ${status}
  `.execute(db).then((r: any) => r.rows || []);
  return rows;
}

export function toReviewScoreInput(r: any): ReviewScoreInput {
  return {
    id: r.id,
    slug: r.slug,
    status: r.status,
    quarantineReason: r.quarantineReason,
    stateId: r.stateId,
    districtId: r.districtId,
    nameEn: r.nameEn,
    nameTe: r.nameTe,
    summaryEn: r.summaryEn,
    latitude: r.latitude == null ? null : Number(r.latitude),
    longitude: r.longitude == null ? null : Number(r.longitude),
    traditionsCount: Number(r.traditionsCount),
    settingsCount: Number(r.settingsCount),
    admissibleSourceCount: Number(r.admissibleSourceCount),
    citedClaimsCount: Number(r.citedClaimsCount),
    classifiedClaimsCount: Number(r.classifiedClaimsCount),
    evidenceConnectors: String(r.connectors || "").split(",").filter(Boolean),
    hasPrimaryImage: !!r.hasPrimaryImage,
    openCorrectionsCount: Number(r.openCorrectionsCount),
    factCheckApproved: !!r.factCheckApproved,
    isFlagship: String((r as any).prominence || "").toLowerCase() === "flagship",
  };
}

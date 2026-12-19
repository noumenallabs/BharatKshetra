/**
 * Shared scorer-row query (single source of truth for the review pipeline).
 * Used by scripts/review-score.ts, scripts/auto-advance.ts, the batch-queue
 * certificate builder, and the nightly pipeline worker task. Any gate-input
 * change here must mirror validatePublishingGates + publishTemple's gathering.
 */
import { getDb, sql } from "../db";
import type { ReviewScoreInput } from "./review-score";

export const DEFAULT_SCORE_PAGE_SIZE = 500;

export interface FetchScoredRowsOptions {
  /** Keyset cursor: fetch temples with `t.id > afterId` ordered by `t.id ASC`. */
  afterId?: string | null;
  /** Maximum number of target temples to fetch in this page. Omit for unbounded scan. */
  limit?: number;
  /** Optional evidence_tier filter applied inside the target CTE. */
  tiers?: string[];
}

export function buildScoredRowsQuery(
  states: string[],
  status: string = "draft",
  options: FetchScoredRowsOptions = {},
) {
  const tierClause =
    options.tiers && options.tiers.length > 0
      ? sql`AND t.evidence_tier IN (${sql.join(
          options.tiers.map((tier) => sql`${tier}`),
          sql`, `,
        )})`
      : sql``;
  const afterIdClause = options.afterId
    ? sql`AND t.id > ${options.afterId}::uuid`
    : sql``;
  const limitClause =
    options.limit !== undefined ? sql`LIMIT ${options.limit}` : sql``;

  return sql`
    WITH target AS MATERIALIZED (
      SELECT t.id, t.canonical_slug, t.status,
             t.quarantine_reason, t.state_id, t.district_id,
             t.name_en, t.name_te, t.summary_en,
             t.latitude, t.longitude, t.prominence,
             t.evidence_tier, t.admission_confidence, t.auto_admission_reason
      FROM temples t
      JOIN states s ON s.id = t.state_id
      WHERE s.slug IN (${sql.join(
        states.map((x) => sql`${x}`),
        sql`, `,
      )})
        AND t.status = ${status}
        ${tierClause}
        ${afterIdClause}
      ORDER BY t.id ASC
      ${limitClause}
    ),
    trad AS (
      SELECT tt.temple_id, COUNT(*) AS c
      FROM temple_traditions tt
      JOIN target t ON t.id = tt.temple_id
      GROUP BY tt.temple_id
    ),
    st AS (
      SELECT ts.temple_id, COUNT(*) AS c
      FROM temple_settings ts
      JOIN target t ON t.id = ts.temple_id
      GROUP BY ts.temple_id
    ),
    claims AS (
      SELECT tc.temple_id,
             COUNT(DISTINCT so.id) AS admissible,
             COUNT(DISTINCT tc.id) FILTER (WHERE cs.claim_id IS NOT NULL) AS cited,
             COUNT(DISTINCT tc.id) FILTER (
               WHERE tc.kind IS NOT NULL AND tc.kind <> '' AND tc.review_status IS NOT NULL
             ) AS classified
      FROM temple_claims tc
      JOIN target t ON t.id = tc.temple_id
      LEFT JOIN claim_sources cs ON cs.claim_id = tc.id
      LEFT JOIN sources so ON so.id = cs.source_id AND so.quality_level IN ('A','B','C')
      GROUP BY tc.temple_id
    ),
    conn AS (
      SELECT ec.canonical_temple_id AS temple_id,
             STRING_AGG(DISTINCT m.connector_id, ',') AS list
      FROM entity_clusters ec
      JOIN target t ON t.id = ec.canonical_temple_id
      JOIN entity_cluster_members m ON m.cluster_id = ec.id
      GROUP BY ec.canonical_temple_id
    ),
    cor AS (
      SELECT cs2.temple_id, COUNT(*) AS c
      FROM correction_submissions cs2
      JOIN target t ON t.id = cs2.temple_id
      WHERE cs2.status IN ('new','triaged','needs_source','accepted')
      GROUP BY cs2.temple_id
    )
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
           COALESCE(claims.admissible, 0) AS "admissibleSourceCount",
           COALESCE(claims.cited, 0) AS "citedClaimsCount",
           COALESCE(claims.classified, 0) AS "classifiedClaimsCount",
           COALESCE(conn.list, '') AS connectors,
           EXISTS (
             SELECT 1
             FROM temple_media tm
             JOIN media_assets prim ON prim.id = tm.media_id
             WHERE tm.temple_id = t.id AND tm.is_primary
           ) AS "hasPrimaryImage",
           COALESCE(cor.c, 0) AS "openCorrectionsCount",
           (fc.id IS NOT NULL) AS "factCheckApproved"
    FROM target t
    LEFT JOIN trad ON trad.temple_id = t.id
    LEFT JOIN st ON st.temple_id = t.id
    LEFT JOIN claims ON claims.temple_id = t.id
    LEFT JOIN conn ON conn.temple_id = t.id
    LEFT JOIN cor ON cor.temple_id = t.id
    LEFT JOIN LATERAL (
      SELECT er.id
      FROM editorial_reviews er
      WHERE er.record_id = t.id
        AND er.stage = 'fact_check'
        AND er.decision = 'approved'
      ORDER BY er.reviewed_at DESC
      LIMIT 1
    ) fc ON true
    ORDER BY t.id ASC
  `;
}

export async function fetchScoredRows(
  states: string[],
  status: string = "draft",
  options: FetchScoredRowsOptions = {},
): Promise<any[]> {
  if (states.length === 0) return [];
  if (options.tiers && options.tiers.length === 0) return [];
  if (options.limit !== undefined && options.limit <= 0) return [];

  const db = getDb();
  const rows: any[] = await buildScoredRowsQuery(states, status, options)
    .execute(db)
    .then((r: any) => r.rows || []);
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

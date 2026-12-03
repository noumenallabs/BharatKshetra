/**
 * State auto-activation: a draft state goes public automatically once its
 * content bar is met — ≥80% of its districts have ≥1 published temple AND
 * ≥15 published temples overall. Public pages and the sitemap fail closed on
 * states.status='active', so this is the single valve between published data
 * and a visible state.
 */
import { getDb, sql, createUuidV7 } from "../db";

export const STATE_ACTIVATION_MIN_DISTRICT_COVERAGE = 0.8;
export const STATE_ACTIVATION_MIN_PUBLISHED_TEMPLES = 15;

export interface StateActivationResult {
  evaluated: number;
  activated: string[];
  progress: Array<{ stateSlug: string; districtCoverage: number; publishedTemples: number }>;
}

export async function runStateActivation(
  options: { apply?: boolean; minDistrictCoverage?: number; minPublishedTemples?: number } = {}
): Promise<StateActivationResult> {
  const { apply = false } = options;
  const minCoverage = options.minDistrictCoverage ?? STATE_ACTIVATION_MIN_DISTRICT_COVERAGE;
  const minTemples = options.minPublishedTemples ?? STATE_ACTIVATION_MIN_PUBLISHED_TEMPLES;

  const db = getDb();
  const rows: any[] = await sql`
    SELECT s.slug AS "stateSlug", s.name_en AS "nameEn",
           COUNT(d.id) AS "districtsTotal",
           COUNT(DISTINCT pub.district_id) AS "districtsPublished",
           COUNT(pub.temple_id) AS "publishedTemples"
    FROM states s
    LEFT JOIN districts d ON d.state_id = s.id AND d.status = 'active'
    LEFT JOIN LATERAL (
      SELECT t.district_id, t.id AS temple_id
      FROM temples t
      WHERE t.state_id = s.id AND t.status = 'published'
    ) pub ON pub.district_id = d.id
    WHERE s.status = 'draft'
    GROUP BY s.id, s.slug, s.name_en
    ORDER BY s.slug
  `.execute(db).then((r: any) => r.rows || []);

  const result: StateActivationResult = { evaluated: rows.length, activated: [], progress: [] };

  for (const row of rows) {
    const total = Number(row.districtsTotal);
    const coverage = total > 0 ? Number(row.districtsPublished) / total : 0;
    const published = Number(row.publishedTemples);
    result.progress.push({
      stateSlug: row.stateSlug,
      districtCoverage: Math.round(coverage * 100) / 100,
      publishedTemples: published,
    });

    const qualifies = coverage >= minCoverage && published >= minTemples;
    if (!qualifies) continue;

    result.activated.push(row.stateSlug);
    if (!apply) continue;

    const now = new Date().toISOString();
    await db
      .updateTable("states")
      .set({ status: "active", name_en_status: "verified", updated_at: now } as any)
      .where("slug", "=", row.stateSlug)
      .where("status", "=", "draft")
      .execute();

    await db
      .insertInto("audit_events")
      .values({
        id: createUuidV7(),
        actor_id: "00000000-0000-0000-0000-000000000001",
        action: "state_auto_activation",
        entity_type: "state",
        entity_id: row.stateSlug,
        actor_role: "system",
        diff: { from: "draft", to: "active", districtCoverage: coverage, publishedTemples: published } as any,
        request_id: createUuidV7(),
        reason: `State met auto-activation bar: ${Math.round(coverage * 100)}% district coverage, ${published} published temples`,
        success: true,
      } as any)
      .execute();
  }

  return result;
}

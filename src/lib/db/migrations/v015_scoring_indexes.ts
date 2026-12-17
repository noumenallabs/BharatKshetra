import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

/**
 * B-tree indexes supporting the scoped CTE scoring query in
 * src/lib/editorial/score-rows.ts and keyset pagination over target drafts.
 */
export async function up(db: Kysely<DB>): Promise<void> {
  await sql`
    CREATE INDEX IF NOT EXISTS idx_correction_submissions_temple_status
      ON correction_submissions (temple_id, status);
    CREATE INDEX IF NOT EXISTS idx_editorial_reviews_record_stage_decision_reviewed
      ON editorial_reviews (record_id, stage, decision, reviewed_at DESC);
    CREATE INDEX IF NOT EXISTS idx_temple_claims_temple_id
      ON temple_claims (temple_id);
    CREATE INDEX IF NOT EXISTS idx_entity_clusters_canonical_temple_id
      ON entity_clusters (canonical_temple_id)
      WHERE canonical_temple_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_temples_status_id
      ON temples (status, id);
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`
    DROP INDEX IF EXISTS idx_temples_status_id;
    DROP INDEX IF EXISTS idx_entity_clusters_canonical_temple_id;
    DROP INDEX IF EXISTS idx_temple_claims_temple_id;
    DROP INDEX IF EXISTS idx_editorial_reviews_record_stage_decision_reviewed;
    DROP INDEX IF EXISTS idx_correction_submissions_temple_status;
  `.execute(db);
}

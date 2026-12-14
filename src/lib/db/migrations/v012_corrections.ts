import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

export async function up(db: Kysely<DB>) {
  await sql`
    ALTER TABLE correction_submissions
      ADD COLUMN place_id uuid REFERENCES places(id),
      ADD COLUMN reported_name text;
    CREATE INDEX corrections_place ON correction_submissions(place_id);
    CREATE TABLE IF NOT EXISTS rate_limit_buckets (
      bucket_key text PRIMARY KEY, hits integer NOT NULL DEFAULT 1, reset_at timestamptz NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rate_limit_expiry ON rate_limit_buckets(reset_at);
    GRANT SELECT, INSERT, UPDATE ON rate_limit_buckets, correction_submissions TO bk_admin;
  `.execute(db);
}

// rate_limit_buckets is created IF NOT EXISTS and may predate this migration,
// so rollback leaves it and only revokes the grant.
export async function down(db: Kysely<DB>) {
  await sql`
    REVOKE ALL ON rate_limit_buckets, correction_submissions FROM bk_admin;
    DROP INDEX IF EXISTS corrections_place;
    ALTER TABLE correction_submissions DROP COLUMN IF EXISTS reported_name, DROP COLUMN IF EXISTS place_id;
  `.execute(db);
}

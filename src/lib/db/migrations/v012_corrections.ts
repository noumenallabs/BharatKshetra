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

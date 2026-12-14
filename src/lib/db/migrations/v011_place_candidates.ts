import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

export async function up(db: Kysely<DB>) {
  await sql`
    CREATE TABLE place_candidates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      connector_id text NOT NULL, external_id text NOT NULL, checksum text NOT NULL,
      source_url text, source_license text NOT NULL, fetched_at timestamptz NOT NULL,
      payload jsonb NOT NULL, normalized jsonb NOT NULL,
      place_id uuid REFERENCES places(id),
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','linked','rejected')),
      UNIQUE (connector_id, external_id, checksum)
    );
    CREATE TABLE suggested_claims (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      candidate_id uuid REFERENCES place_candidates(id),
      place_id uuid REFERENCES places(id),
      source_name text NOT NULL, source_url text NOT NULL CHECK (source_url ~* '^https?://'),
      kind text NOT NULL, body text NOT NULL CHECK (btrim(body) <> ''),
      fingerprint text NOT NULL UNIQUE,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','accepted','rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (candidate_id IS NOT NULL OR place_id IS NOT NULL)
    );
    CREATE INDEX suggestions_queue ON suggested_claims(status, created_at);
    GRANT SELECT, INSERT ON place_candidates, suggested_claims TO bk_worker;
    GRANT UPDATE(place_id,status) ON place_candidates TO bk_worker;
    GRANT SELECT, UPDATE ON place_candidates,suggested_claims TO bk_admin;
    GRANT SELECT ON states TO bk_worker;
    GRANT SELECT, INSERT ON background_jobs TO bk_worker;
    GRANT SELECT(status,created_at,contact_email), UPDATE(contact_email) ON correction_submissions TO bk_worker;
  `.execute(db);
}

export async function down(db: Kysely<DB>) {
  await sql`
    REVOKE ALL ON states, background_jobs FROM bk_worker;
    REVOKE ALL ON correction_submissions FROM bk_worker;
    DROP TABLE IF EXISTS suggested_claims, place_candidates;
  `.execute(db);
}

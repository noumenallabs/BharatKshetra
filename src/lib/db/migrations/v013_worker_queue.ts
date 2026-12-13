import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

export async function up(db: Kysely<DB>) {
  // Graphile creates its versioned tables on first worker startup. Bootstrap
  // its ledger so the runtime role never needs CREATE on the database.
  await sql`
    CREATE SCHEMA graphile_worker;
    GRANT USAGE, CREATE ON SCHEMA graphile_worker TO bk_worker;
    GRANT USAGE ON SCHEMA graphile_worker TO bk_admin;
    GRANT SELECT (job_type, payload, created_at) ON background_jobs TO bk_admin;

    SET LOCAL ROLE bk_worker;
    CREATE TABLE graphile_worker.migrations (
      id integer PRIMARY KEY, ts timestamptz NOT NULL DEFAULT now(),
      breaking boolean NOT NULL DEFAULT false
    );
    CREATE FUNCTION graphile_worker.enqueue_import(connector text, state_slug text)
      RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
    DECLARE
      identity_key text := 'ingest:' || connector || ':' || coalesce(state_slug, 'all');
      job_id text;
    BEGIN
      SELECT id::text INTO job_id FROM graphile_worker.add_job(
        'import_process', json_build_object('connector',connector,'stateSlug',state_slug),
        queue_name := identity_key, job_key := identity_key, max_attempts := 3);
      RETURN job_id;
    END;
    $$;
    REVOKE ALL ON FUNCTION graphile_worker.enqueue_import(text,text) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION graphile_worker.enqueue_import(text,text) TO bk_admin;
    RESET ROLE;
  `.execute(db);
}

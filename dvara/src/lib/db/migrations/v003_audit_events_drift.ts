import type { Kysely } from "kysely";
import type { DB } from "@/lib/db";

/**
 * v003 — audit_events drift repair.
 *
 * The editorial publishing path (`src/lib/editorial/publishing.ts`) and ingest
 * jobs (`src/lib/ingest/jobs/import-process.ts`) insert `actor_role` and `diff`
 * into `audit_events`, but v001 DDL never created those columns. Every
 * publish/unpublish therefore 500s with:
 *   column "actor_role" of relation "audit_events" does not exist
 * Both columns are nullable so pre-existing rows are unaffected.
 */
export async function up(db: Kysely<DB>): Promise<void> {
  await db.schema
    .alterTable("audit_events")
    .addColumn("actor_role", "text")
    .execute();
  await db.schema
    .alterTable("audit_events")
    .addColumn("diff", "jsonb")
    .execute();
}

export async function down(db: Kysely<DB>): Promise<void> {
  await db.schema.alterTable("audit_events").dropColumn("diff").execute();
  await db.schema.alterTable("audit_events").dropColumn("actor_role").execute();
}

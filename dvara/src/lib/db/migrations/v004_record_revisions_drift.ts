import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

/**
 * v004 — record_revisions naming drift repair.
 *
 * v001 DDL created `record_type` / `record_id` with no `revision_number`, but
 * the DB type (`RecordRevisionTable`) and every reader/writer
 * (editorial/publishing.ts, admin_catalog_service.ts, revisions route) use
 * `entity_type` / `entity_id` / `revision_number`. Publishing can never have
 * worked against v001 DDL — align the table to the code.
 */
export async function up(db: Kysely<DB>): Promise<void> {
  const hasOld = await sql<{ exists: boolean }>`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'record_revisions' AND column_name = 'record_type'
    ) AS "exists"
  `.execute(db);
  if (hasOld.rows[0]?.exists) {
    await db.schema
      .alterTable("record_revisions")
      .renameColumn("record_type", "entity_type")
      .execute();
    await db.schema
      .alterTable("record_revisions")
      .renameColumn("record_id", "entity_id")
      .execute();
  }
  const hasRev = await sql<{ exists: boolean }>`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'record_revisions' AND column_name = 'revision_number'
    ) AS "exists"
  `.execute(db);
  if (!hasRev.rows[0]?.exists) {
    await db.schema
      .alterTable("record_revisions")
      .addColumn("revision_number", "integer", (col) => col.notNull().defaultTo(1))
      .execute();
  }
}

export async function down(db: Kysely<DB>): Promise<void> {
  await db.schema.alterTable("record_revisions").dropColumn("revision_number").execute();
  await db.schema.alterTable("record_revisions").renameColumn("entity_id", "record_id").execute();
  await db.schema.alterTable("record_revisions").renameColumn("entity_type", "record_type").execute();
}

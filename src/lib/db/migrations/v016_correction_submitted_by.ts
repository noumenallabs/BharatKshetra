import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

export async function up(db: Kysely<DB>): Promise<void> {
  await sql`
    ALTER TABLE correction_submissions
      ADD COLUMN IF NOT EXISTS submitted_by text;
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`
    ALTER TABLE correction_submissions
      DROP COLUMN IF EXISTS submitted_by;
  `.execute(db);
}

import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

/**
 * Composite indexes supporting server-side tradition, setting, and facility
 * EXISTS predicates on filtered MVT tile and temple list queries.
 *
 * Complements existing primary keys:
 *  - pk_temple_traditions (temple_id, tradition_id)
 *  - pk_temple_settings   (temple_id, setting_id)
 *  - pk_temple_facilities (temple_id, facility_id)
 */
export async function up(db: Kysely<DB>): Promise<void> {
  await sql`
    CREATE INDEX IF NOT EXISTS idx_temple_traditions_tradition_temple
      ON temple_traditions (tradition_id, temple_id);

    CREATE INDEX IF NOT EXISTS idx_temple_settings_setting_temple
      ON temple_settings (setting_id, temple_id);

    CREATE INDEX IF NOT EXISTS idx_temple_facilities_available_temple_facility
      ON temple_facilities (temple_id, facility_id)
      WHERE status IN ('available', 'limited');

    CREATE INDEX IF NOT EXISTS idx_temple_facilities_available_facility_temple
      ON temple_facilities (facility_id, temple_id)
      WHERE status IN ('available', 'limited');
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`
    DROP INDEX IF EXISTS idx_temple_facilities_available_facility_temple;
    DROP INDEX IF EXISTS idx_temple_facilities_available_temple_facility;
    DROP INDEX IF EXISTS idx_temple_settings_setting_temple;
    DROP INDEX IF EXISTS idx_temple_traditions_tradition_temple;
  `.execute(db);
}

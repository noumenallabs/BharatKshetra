import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // ── Quarantine columns ────────────────────────────────────────────────────
  // Rejected-but-placeable intake becomes a draft flagged for human evidence
  // review instead of vanishing into the raw vault. quarantine_reason carries
  // the admission evaluator's reasons verbatim; NULL means not quarantined.
  await sql`
    ALTER TABLE temples
      ADD COLUMN IF NOT EXISTS quarantine_reason TEXT,
      ADD COLUMN IF NOT EXISTS quarantine_at TIMESTAMPTZ;
  `.execute(db);

  // ── Admission track: undecided ────────────────────────────────────────────
  // Quarantined drafts have no determined track yet; forcing the
  // heritage_track_a default would assert an unevaluated classification.
  await sql`
    ALTER TABLE temples DROP CONSTRAINT IF EXISTS temples_admission_track_check;
  `.execute(db);
  await sql`
    ALTER TABLE temples
      ADD CONSTRAINT temples_admission_track_check
      CHECK (admission_track IN ('heritage_track_a', 'contemporary_track_b', 'undecided'));
  `.execute(db);
  await sql`
    ALTER TABLE temples ALTER COLUMN admission_track SET DEFAULT 'undecided';
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`
    ALTER TABLE temples ALTER COLUMN admission_track SET DEFAULT 'heritage_track_a';
  `.execute(db);
  await sql`
    ALTER TABLE temples DROP CONSTRAINT IF EXISTS temples_admission_track_check;
  `.execute(db);
  await sql`
    ALTER TABLE temples
      ADD CONSTRAINT temples_admission_track_check
      CHECK (admission_track IN ('heritage_track_a', 'contemporary_track_b'));
  `.execute(db);
  await sql`
    ALTER TABLE temples
      DROP COLUMN IF EXISTS quarantine_at,
      DROP COLUMN IF EXISTS quarantine_reason;
  `.execute(db);
}

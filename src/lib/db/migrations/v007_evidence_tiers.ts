import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // ── Evidence tier ─────────────────────────────────────────────────────────
  // How a record's public content is backed:
  //   source_attributed    — antiquity/authority evidence (inscriptions,
  //                          statutory protection, Level-A source); citations shown
  //   community_attributed — single crowd-sourced evidence (OSM et al.); map pin
  //                          + name + location only, no factual history content
  //   governed             — full human editorial workflow (default; all legacy rows)
  await sql`
    ALTER TABLE temples
      ADD COLUMN IF NOT EXISTS evidence_tier TEXT NOT NULL DEFAULT 'governed';
  `.execute(db);
  await sql`
    ALTER TABLE temples DROP CONSTRAINT IF EXISTS temples_evidence_tier_check;
  `.execute(db);
  await sql`
    ALTER TABLE temples
      ADD CONSTRAINT temples_evidence_tier_check
      CHECK (evidence_tier IN ('source_attributed', 'community_attributed', 'governed'));
  `.execute(db);

  // ── Auto-admission provenance ─────────────────────────────────────────────
  // Populated when the automated admission pipeline admits and publishes a
  // record. admission_confidence carries the raw-record evaluator's confidence;
  // auto_admission_reason carries its reasons[] verbatim. NULL for governed
  // records and for drafts not yet auto-admitted.
  await sql`
    ALTER TABLE temples
      ADD COLUMN IF NOT EXISTS auto_admitted_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS admission_confidence NUMERIC(4, 3),
      ADD COLUMN IF NOT EXISTS auto_admission_reason TEXT;
  `.execute(db);

  // ── Correction triage columns ─────────────────────────────────────────────
  // updateCorrectionStatus (admin triage workbench) writes these; the v001
  // table predates them and PATCH /api/v1/admin/corrections/[id] would 500.
  await sql`
    ALTER TABLE correction_submissions
      ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
      ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS notes TEXT,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
  `.execute(db);

  // Auto-admission candidate selection repeatedly filters on (status, tier).
  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_evidence_tier
      ON temples (evidence_tier, status)
      WHERE evidence_tier <> 'governed';
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`
    DROP INDEX IF EXISTS idx_temples_evidence_tier;
  `.execute(db);
  await sql`
    ALTER TABLE correction_submissions
      DROP COLUMN IF EXISTS updated_at,
      DROP COLUMN IF EXISTS notes,
      DROP COLUMN IF EXISTS reviewed_at,
      DROP COLUMN IF EXISTS reviewed_by;
  `.execute(db);
  await sql`
    ALTER TABLE temples
      DROP COLUMN IF EXISTS auto_admission_reason,
      DROP COLUMN IF EXISTS admission_confidence,
      DROP COLUMN IF EXISTS auto_admitted_at,
      DROP COLUMN IF EXISTS evidence_tier;
  `.execute(db);
}

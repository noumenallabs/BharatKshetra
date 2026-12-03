import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // ── Verification metrics (one row per temple, upserted) ──────────────────
  // Persisted verification state that automated verification agents (web
  // search loops) read and move. verification_score is recomputed
  // deterministically from DB content + event aggregates on every update —
  // agents change inputs (findings), never the score directly.
  await sql`
    CREATE TABLE IF NOT EXISTS verification_metrics (
      temple_id UUID PRIMARY KEY REFERENCES temples(id) ON DELETE CASCADE,
      verification_score INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'needs_verification'
        CHECK (verification_status IN ('needs_verification', 'in_progress', 'well_sourced', 'verified', 'disputed')),
      content_score INTEGER NOT NULL DEFAULT 0,
      authoritative_count INTEGER NOT NULL DEFAULT 0,
      citation_count INTEGER NOT NULL DEFAULT 0,
      contradiction_count INTEGER NOT NULL DEFAULT 0,
      note_count INTEGER NOT NULL DEFAULT 0,
      rounds INTEGER NOT NULL DEFAULT 0,
      last_checked_at TIMESTAMPTZ,
      last_checked_by TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `.execute(db);

  // ── Verification events (append-only audit of agent findings) ────────────
  await sql`
    CREATE TABLE IF NOT EXISTS verification_events (
      id UUID PRIMARY KEY,
      temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
      agent_id TEXT NOT NULL,
      kind TEXT NOT NULL
        CHECK (kind IN ('citation', 'contradiction', 'note')),
      text TEXT NOT NULL,
      source_url TEXT,
      claim_id UUID,
      score_delta INTEGER NOT NULL DEFAULT 0,
      score_after INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `.execute(db);

  // Queue ordering: worst-verified first within a status band.
  await sql`
    CREATE INDEX IF NOT EXISTS idx_verification_queue
      ON verification_metrics (verification_score, last_checked_at NULLS FIRST);
  `.execute(db);
  await sql`
    CREATE INDEX IF NOT EXISTS idx_verification_events_temple
      ON verification_events (temple_id, created_at);
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`DROP INDEX IF EXISTS idx_verification_events_temple;`.execute(db);
  await sql`DROP INDEX IF EXISTS idx_verification_queue;`.execute(db);
  await sql`DROP TABLE IF EXISTS verification_events;`.execute(db);
  await sql`DROP TABLE IF EXISTS verification_metrics;`.execute(db);
}

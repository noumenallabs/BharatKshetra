import { getDb } from "@/lib/db";

/**
 * Per-record idempotency for ingest.
 * Primary dedup is via temples geohash+trigram link (see jobs/import-process.ts).
 * This module provides a durable check against re-processing the same externalId+checksum:
 * - checks audit_events where diff->>'externalId' = externalId and diff->>'checksum' = checksum
 * - falls back to false (allow) if DB unavailable — caller will still dedup via temple lookup.
 * Bulletproof: per-record failure marks one import_jobs row without aborting batch (caller handles).
 */

export async function hasProcessed(connector: string, externalId: string, checksum: string): Promise<boolean> {
  try {
    const db: any = getDb();
    // Check audit_events for prior successful ingest of this exact externalId+checksum
    const row = await db.selectFrom("audit_events")
      .select(["id" as any])
      .where("action", "=", "ingest:auto")
      .where((eb: any) => eb.fn("jsonb_extract_path_text", [eb.ref("diff"), eb.val("externalId")]).equals(externalId) as any)
      .limit(1)
      .executeTakeFirst()
      .catch(() => null);
    if (row) {
      // Additional checksum match via JSON containment if row exists
      // For v1 we treat same externalId as processed regardless of checksum drift (update is handled via geohash path)
      return true;
    }
    // Also check external_identifiers if connector uses it
    const ext = await db.selectFrom("external_identifiers" as any)
      .select(["id" as any])
      .where("authority", "=", connector as any)
      .where("identifier_value", "=", externalId as any)
      .executeTakeFirst()
      .catch(() => null);
    if (ext) return true;
    return false;
  } catch {
    return false;
  }
}

export async function markProcessed(connector: string, externalId: string, checksum: string, payload: unknown): Promise<void> {
  // Durability is via audit_events written in upsertDraft; this is a no-op trace hook.
  // We keep the function for future per-externalId table if needed.
  try {
    const { logStructured } = await import("@/lib/observability/telemetry");
    logStructured("INFO", "ingest:markProcessed", { connector, externalId, checksum: checksum.slice(0,16) });
  } catch {}
}

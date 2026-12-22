import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";

const log = createModuleLogger("ingest:idempotency");

/**
 * Canonical payload checksum: sha256 over the JSON-serialized payload.
 * Single definition shared by the pipeline (vault staging + skip check) and
 * connector pre-yield skips. These MUST agree: the OSM connector used to skip
 * on the element timestamp while the pipeline skipped on this hash, so a
 * timestamp-only touch re-yielded "fresh" records the pipeline then skipped —
 * burning the whole tick budget on duplicates while the grid cursor never
 * advanced (livelock at the same cell, reported as +0/+0 forever).
 */
export function payloadChecksum(payload: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(payload || {})).digest("hex");
}

/**
 * Per-record idempotency for ingest.
 *
 * Primary gate: the raw vault itself. A (connector, externalId, checksum) row
 * means this exact payload was already staged AND fully processed — replays
 * (grid-cell replays, resumed ticks, repeated passes) skip it. Checksum drift
 * means new content and reprocesses, which is the update path.
 *
 * Legacy secondary signals (audit_events ingest:auto, external_identifiers)
 * are retained: older deployments may have written them, and belt-and-braces
 * costs one indexed lookup.
 *
 * Falls back to false (allow) if DB unavailable — caller still dedups via
 * temple lookup. NOTE: without a working idempotency store, resumed ticks
 * reprocess records and spawn duplicate drafts; the sweep depends on this.
 */

export async function hasProcessed(connector: string, externalId: string, checksum: string): Promise<boolean> {
  try {
    const db: any = getDb();
    // Primary: the raw vault row proves prior staging+processing of this payload.
    const staged = await db.selectFrom("raw_records")
      .select(["id" as any])
      .where("connector_id", "=", connector as any)
      .where("external_id", "=", externalId as any)
      .where("payload_checksum", "=", checksum as any)
      .limit(1)
      .executeTakeFirst()
      .catch(() => null);
    if (staged) return true;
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
    log.info({ connector, externalId, checksum: checksum.slice(0,16) }, "ingest:markProcessed");
  } catch {}
}

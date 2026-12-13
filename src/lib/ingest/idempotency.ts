import { sql } from "kysely";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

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

// A committed candidate proves that its matching and suggestions committed too.
export async function hasProcessed(connector: string, externalId: string, checksum: string) {
  const result = await sql`SELECT 1 FROM place_candidates WHERE connector_id=${connector}
    AND external_id=${externalId} AND checksum=${checksum}`.execute(getDb());
  return result.rows.length > 0;
}

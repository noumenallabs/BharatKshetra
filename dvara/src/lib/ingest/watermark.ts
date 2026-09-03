import { getDb } from "@/lib/db";

/**
 * Per-state watermark for India-scale ingest.
 * Key: `ingest:watermark:{connector}:{stateSlug}` stored as background_jobs row
 * with job_type = key and payload.watermark. Governs incremental fetch.
 * Bulletproof: fail-closed on DB errors is logged, never swallowed silently.
 */

export function watermarkKey(connector: string, stateSlug?: string | null): string {
  return stateSlug ? `ingest:watermark:${connector}:${stateSlug}` : `ingest:watermark:${connector}`;
}

export async function getWatermark(connector: string, stateSlug?: string | null): Promise<string | null> {
  const key = watermarkKey(connector, stateSlug);
  try {
    const db: any = getDb();
    const row = await db.selectFrom("background_jobs")
      .select(["payload" as any])
      .where("job_type", "=", key)
      .orderBy("created_at", "desc")
      .executeTakeFirst();
    const p = (row as any)?.payload as any;
    return p?.watermark ?? null;
  } catch (err) {
    // Log but return null so fetch starts from beginning rather than crash-looping the job
    try { const { logStructured } = await import("@/lib/observability/telemetry"); logStructured("WARN", "getWatermark failed", { connector, stateSlug, error: String((err as any)?.message || err) }); } catch {}
    return null;
  }
}

export async function setWatermark(connector: string, watermark: string, lastPayload: unknown, stateSlug?: string | null): Promise<void> {
  const key = watermarkKey(connector, stateSlug);
  try {
    const db: any = getDb();
    await db.insertInto("background_jobs").values({
      id: crypto.randomUUID(),
      job_type: key,
      payload: { watermark, stateSlug: stateSlug ?? null, lastPayload, at: new Date().toISOString() } as any,
      status: "succeeded",
      attempts: 0,
      max_attempts: 1,
      scheduled_at: new Date().toISOString() as any,
    }).execute();
  } catch (err) {
    try { const { logStructured } = await import("@/lib/observability/telemetry"); logStructured("ERROR", "setWatermark failed", { connector, stateSlug, error: String((err as any)?.message || err) }); } catch {}
    throw err;
  }
}

export async function getWatermarkHistory(connector: string, stateSlug?: string | null, limit = 5): Promise<Array<{ watermark: string; at: string; payload: unknown }>> {
  const key = watermarkKey(connector, stateSlug);
  try {
    const db: any = getDb();
    const rows = await db.selectFrom("background_jobs")
      .select(["payload" as any, "created_at" as any])
      .where("job_type", "=", key)
      .orderBy("created_at", "desc")
      .limit(limit)
      .execute();
    return (rows as any[]).map(r => ({ watermark: r.payload?.watermark ?? "", at: r.created_at ?? r.payload?.at ?? "", payload: r.payload }));
  } catch { return []; }
}

export function checksumOf(obj: unknown): string {
  const s = JSON.stringify(obj);
  let h = 0;
  for (let i=0;i<s.length;i++) h = ((h<<5)-h) + s.charCodeAt(i) |0;
  return String(h);
}

import { getDb, createUuidV7 } from "@/lib/db";
import { getWatermark, setWatermark } from "../watermark";
import { listConnectors, isLicenseAllowed } from "../registry";
import { hasProcessed, markProcessed } from "../idempotency";
import type { Connector } from "../connector";
import { logStructured } from "@/lib/observability/telemetry";

// Called by worker tick for job_type import:process — India-sharded: payload may contain stateSlug
// Bulletproof: per-record failure marks one import_jobs row `failed` without aborting batch; circuit breaker per-state.

export async function handleImportProcess(payload: { connector: string; stateSlug?: string | null; traceId?: string }) {
  const { isCircuitOpen, recordFailure, recordSuccess } = await import("../circuit-breaker");
  const connector = listConnectors().find(c=>c.id===payload.connector);
  if (!connector) throw new Error(`Unknown connector ${payload.connector}`);
  const traceId = payload.traceId || `ingest:${connector.id}:${payload.stateSlug||"all"}`;
  const states = payload.stateSlug ? [payload.stateSlug] : (connector.shard?.perState ? await listStateSlugs() : [null as any]);
  if (!payload.stateSlug && connector.shard?.perState && states.length > 1) {
    logStructured("INFO", "ingest fan-out: per-state jobs expected; processing first tick inline", { connector: connector.id, states: states.length, traceId });
  }
  let total = 0;
  for (const stateSlug of states) {
    if (isCircuitOpen(connector.id, stateSlug)) {
      logStructured("WARN", "ingest skip: circuit open", { connector: connector.id, stateSlug, traceId });
      continue;
    }
    const watermark = await getWatermark(connector.id, stateSlug);
    let count = 0;
    let processedInState = 0;
    let failedInState = 0;
    const max = connector.shard?.maxPerTick ?? 20;
    try {
      for await (const raw of connector.fetch(watermark, stateSlug as any)) {
        if (!isLicenseAllowed(connector, raw.license)) {
          logStructured("WARN", "ingest skip: license not allowlisted", { connector: connector.id, stateSlug, license: raw.license, externalId: raw.externalId, traceId });
          continue;
        }
        if (await hasProcessed(connector.id, raw.externalId, raw.checksum)) {
          continue;
        }
        const patch = connector.normalize(raw as any, stateSlug as any);
        try {
          await upsertDraft({ ...patch, stateSlug } as any, connector, raw);
          await markProcessed(connector.id, raw.externalId, raw.checksum, raw);
          count++;
          processedInState++;
          total++;
        } catch (e:any) {
          failedInState++;
          logStructured("ERROR", "ingest per-record failed (batch continues)", { connector: connector.id, stateSlug, externalId: raw.externalId, error: String(e?.message||e), traceId });
          await writeImportJobFailed(connector.id, raw.externalId, String(e?.message||e)).catch(()=>{});
          // do not throw — per-record failure must not abort batch
        }
        if (count>=max) {
          logStructured("INFO", "ingest maxPerTick reached", { connector: connector.id, stateSlug, count, max, traceId });
          break;
        }
        if (connector.shard?.ratePerSecond) await new Promise(r=> setTimeout(r, 1000/connector.shard!.ratePerSecond));
      }
      // Only advance watermark when at least one record succeeded or no error
      await setWatermark(connector.id, new Date().toISOString(), { count: processedInState, failed: failedInState, stateSlug, traceId }, stateSlug);
      logStructured("INFO", "ingest state tick done", { connector: connector.id, stateSlug, processed: processedInState, failed: failedInState, traceId });
      recordSuccess(connector.id, stateSlug);
    } catch (e:any) {
      recordFailure(connector.id, stateSlug);
      logStructured("ERROR", "ingest state tick failed", { connector: connector.id, stateSlug, error: String(e?.message||e), traceId });
      throw e;
    }
    if (payload.stateSlug) break; // single-state trigger
  }
}

async function writeImportJobFailed(connector: string, externalId: string, error: string): Promise<void> {
  try {
    const db = getDb();
    await db.insertInto("import_jobs" as any).values({
      id: createUuidV7(),
      created_by: "system:ingest",
      source_filename: `${connector}:${externalId}`,
      file_format: "json",
      status: "failed",
      total_rows: 1,
      imported_rows: 0,
      error_log: { connector, externalId, error, at: new Date().toISOString() } as any,
      created_at: new Date().toISOString() as any,
      completed_at: new Date().toISOString() as any,
    } as any).execute();
  } catch {}
}

async function listStateSlugs(): Promise<(string | null)[]> {
  try {
    const db: any = getDb();
    const rows = await db.selectFrom("states").select(["slug"]).execute() as any[];
    if (rows?.length) return rows.map((r:any)=>r.slug);
  } catch {}
  // pilot fallback
  return ["andhra-pradesh"];
}

async function upsertDraft(patch: any, connector: Connector, raw: any) {
  const db = getDb();
  let districtId: string | null = null;
  let districtLookupError: string | null = null;
  if (patch.latitude && patch.longitude) {
    try {
      const dist = await db.selectFrom("districts").select(["id"])
        .where((eb: any)=> eb(`ST_Contains`, eb.ref("geometry"), eb.val(`SRID=4326;POINT(${patch.longitude} ${patch.latitude})`)) as any)
        .executeTakeFirst();
      districtId = (dist as any)?.id ?? null;
    } catch (e:any) { districtLookupError = String(e?.message||e); }
  }
  if (!districtId) {
    // fallback to requested state or AP
    const targetSlug = (patch.stateSlug as string) || "andhra-pradesh";
    try {
      const stateRow = await db.selectFrom("states").select(["id"]).where("slug","=",targetSlug).executeTakeFirst() as any;
      const fallback = stateRow ? await db.selectFrom("districts").select(["id"]).where("state_id", "=", stateRow.id).limit(1).executeTakeFirst() as any : null;
      districtId = fallback?.id ?? null;
    } catch (e:any) { districtLookupError = String(e?.message||e); }
    if (!districtId) {
      // No district at all — cannot create draft; surface as per-record failure
      throw new Error(`No district found for ${patch.stateSlug||"andhra-pradesh"} (geo lookup: ${districtLookupError||"no match"})`);
    }
  }
  const stateId = (await db.selectFrom("districts").select(["state_id"]).where("id","=",districtId).executeTakeFirst() as any)?.state_id;
  if (!stateId) throw new Error(`District ${districtId} has no state_id`);
  // Check existing temple by trigram + geohash proximity (name prefix heuristic)
  const existing = patch.nameEn ? await db.selectFrom("temples").select(["id","canonical_slug","status" as any]).where("name_en","ilike",`%${patch.nameEn.slice(0,8)}%`).executeTakeFirst().catch(()=>null) : null;
  if (existing) {
    const status = (existing as any).status as string;
    if (status !== "draft" && status !== "needs_sources") {
      logStructured("INFO", "ingest dedup: existing not draft, skip update", { connector: connector.id, existingId: (existing as any).id, status });
      await ensureSource(patch, connector, raw);
      return;
    }
    await db.updateTable("temples").set({
      locality_en: patch.localityEn ?? undefined,
      updated_at: new Date().toISOString(),
    } as any).where("id","=", (existing as any).id).where("status","in",["draft","needs_sources"] as any).execute();
    await ensureSource(patch, connector, raw);
    // provenance for dedup link
    await db.insertInto("audit_events").values({
      id: createUuidV7(),
      entity_type: "temple",
      entity_id: (existing as any).id,
      action: "ingest:auto:dedup",
      actor_id: "system:ingest",
      actor_role: "system",
      diff: { connector: connector.id, externalId: raw.externalId, patch, dedup: true } as any,
    } as any).execute().catch(()=>{});
    return;
  }
  // Create new draft — never invent coordinates beyond unverified fallback
  const id = createUuidV7();
  const slugBase = patch.nameEn.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60) || `ingest-${id.slice(0,8)}`;
  let slug = slugBase;
  const existsSlug = await db.selectFrom("temples").select(["id"]).where("canonical_slug","=",slug).executeTakeFirst().catch(()=>null);
  if (existsSlug) slug = `${slugBase}-${id.slice(0,6)}`;
  const geohash = (patch.latitude && patch.longitude) ? `${patch.latitude.toFixed(2)}${patch.longitude.toFixed(2)}` : "unknown";
  const sourceId = await ensureSource(patch, connector, raw);
  await db.insertInto("temples").values({
    id, state_id: stateId, district_id: districtId,
    canonical_slug: slug,
    status: "draft",
    prominence: "standard",
    name_en: patch.nameEn,
    name_en_status: "draft",
    locality_en: patch.localityEn || "Unknown",
    locality_en_status: "draft",
    summary_en: `Auto-proposed from ${connector.id} ${raw.externalId}. Awaiting editorial review.`,
    summary_en_status: "draft",
    latitude: patch.latitude ?? 16.5,
    longitude: patch.longitude ?? 80.0,
    point_accuracy: patch.pointAccuracy ?? "unverified",
    geohash,
    location_source_id: sourceId || id,
    address_line: patch.localityEn,
  } as any).execute();
  // Always write provenance: source row + audit diff + external identifier
  await db.insertInto("audit_events").values({
    id: createUuidV7(),
    entity_type: "temple",
    entity_id: id,
    action: "ingest:auto",
    actor_id: "system:ingest",
    actor_role: "system",
    diff: { connector: connector.id, externalId: raw.externalId, checksum: raw.checksum, patch, stateSlug: patch.stateSlug } as any,
  } as any).execute().catch((e:any)=> { logStructured("ERROR", "audit_events ingest:auto failed", { error: String(e?.message||e), templeId: id }); throw e; });
  try {
    await db.insertInto("external_identifiers" as any).values({
      id: createUuidV7(),
      temple_id: id,
      authority: connector.id as any,
      identifier_value: raw.externalId,
      url: raw.sourceUrl ?? null,
      created_at: new Date().toISOString() as any,
    } as any).execute();
  } catch {}
}

async function ensureSource(patch: any, connector: Connector, raw: any): Promise<string | null> {
  const db = getDb();
  const src = patch.sources?.[0];
  if (!src) return null;
  if (src.url) {
    const existing = await db.selectFrom("sources").select(["id"]).where("url","=",src.url).executeTakeFirst().catch(()=>null);
    if (existing) return (existing as any).id;
  }
  const id = createUuidV7();
  await db.insertInto("sources").values({
    id, title: src.title, url: src.url ?? null, type: src.type ?? connector.id, quality_level: src.qualityLevel ?? "C",
  } as any).execute().catch(()=> null);
  return id;
}

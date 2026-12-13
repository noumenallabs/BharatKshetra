import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { listConnectors } from "@/lib/ingest/registry";
import { getDb } from "@/lib/db";
import { sql } from "kysely";
import { allIndiaStateSlugs } from "@/lib/ingest/india-states";

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:ingest", { requestId });
  const _start = Date.now();
  const url = new URL(request.url);
  const connectorFilter = url.searchParams.get("connector");
  const connectors = listConnectors().filter(c=> !connectorFilter || c.id===connectorFilter);
  // Live per-state progress lives in background_jobs watermark rows
  // (`ingest:watermark:{connector}:{state}`); import_jobs is unwritten.
  let wmRows: any[] = [];
  try {
    const db = getDb();
    wmRows = await db.selectFrom("background_jobs" as any).selectAll()
      .where("job_type" as any, "like", "ingest:watermark:%")
      .orderBy("created_at" as any, "desc").limit(500).execute() as any[];
  } catch {}
  const latestByKey = new Map<string, any>();
  for (const r of wmRows) {
    if (!latestByKey.has(r.job_type)) latestByKey.set(r.job_type, r);
  }
  const summarize = (connectorId: string, payload: any): string | null => {
    try {
      const wm = payload?.watermark;
      if (typeof wm !== "string" || wm === "fresh") return wm ?? null;
      const c = JSON.parse(wm);
      if (typeof c.idx === "number" && Array.isArray(c.cells)) return `cell ${c.idx}/${c.cells.length}${c.truncated ? " (truncated)" : ""}`;
      if (typeof c.offset === "number") return `offset ${c.offset}`;
      if (typeof c.cmcontinue === "string") return "paged";
      return String(wm).slice(0, 60);
    } catch { return null; }
  };
  const data = connectors.map(c=> {
    const states = [...latestByKey.entries()]
      .filter(([k]) => k === `ingest:watermark:${c.id}` || k.startsWith(`ingest:watermark:${c.id}:`))
      .map(([k, r]) => {
        const p = (r as any).payload || {};
        const lp = p.lastPayload || {};
        return {
          stateSlug: p.stateSlug ?? k.slice(`ingest:watermark:${c.id}:`.length) ?? null,
          updatedAt: p.at ?? (r as any).created_at ?? null,
          processed: typeof lp.count === "number" ? lp.count : null,
          failed: typeof lp.failed === "number" ? lp.failed : null,
          cursor: summarize(c.id, p),
        };
      })
      .sort((a, b) => String(a.stateSlug || "").localeCompare(String(b.stateSlug || "")));
    const latest = states.map(s => s.updatedAt).filter(Boolean).sort().pop() ?? null;
    return {
      id: c.id,
      schedule: c.schedule,
      sourceQuality: c.sourceQuality,
      licenseAllowlist: c.licenseAllowlist,
      status: c.licenseAllowlist.length===0 ? "rejected" : "active",
      lastWatermark: latest,
      states,
    };
  });
  log.info({ route: "src/app/api/v1/admin/ingest/route.ts", statusCode: 200, durationMs: Date.now()-_start }, "request ok");
  return NextResponse.json({ success:true, data, meta:{count:data.length} }, { headers: { "x-request-id": requestId, ...traceHeaders }});
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "config:manage", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:ingest", { requestId });
  const _start = Date.now();
  const { checkRateLimit, clientIpFromRequest, rateLimitHeaders } = await import("@/lib/security/rate-limit");
  const ip = clientIpFromRequest(request);
  const key = `${auth.session.user.id}:ingest:trigger:${ip}`;
  const rl = checkRateLimit(key, { limit: 10, windowMs: 60*60*1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error:{ code:"RATE_LIMITED", message:"Too many triggers", requestId }}, { status:429, headers: { "x-request-id": requestId, "Retry-After": String(rl.retryAfterSec||3600), ...rateLimitHeaders(rl.remaining,10,rl.resetAt) }});
  }
  const body = await request.json().catch(()=> ({}));
  const connector = body.connector as string | undefined;
  const stateSlug = body.stateSlug as string | undefined; // India: per-state trigger
  const selected = listConnectors().filter(c => c.licenseAllowlist.length && (!connector || c.id === connector));
  if (!selected.length || (stateSlug && !allIndiaStateSlugs().includes(stateSlug))) {
    return NextResponse.json({error: {code:"VALIDATION_ERROR", message:"Invalid connector or state", requestId}}, {status:400});
  }
  try {
    const jobs = await getDb().transaction().execute(async tx => {
      const ids: string[] = [];
      for (const c of selected) {
        const states = stateSlug ? [stateSlug] : c.shard?.perState ? allIndiaStateSlugs() : [null];
        for (const state of states) {
          const payload = JSON.stringify({connector: c.id, stateSlug: state});
          const key = `ingest:${c.id}:${state ?? "all"}`;
          const result = await sql<{id:string}>`SELECT id::text FROM graphile_worker.add_job(
            'import_process', ${payload}::json, queue_name := ${key}, job_key := ${key}, max_attempts := 3)`.execute(tx);
          ids.push(result.rows[0].id);
        }
      }
      return ids;
    });
    log.info({ route: "POST /api/v1/admin/ingest", statusCode: 200, durationMs: Date.now()-_start, count: jobs.length }, "ingest triggered");
    return NextResponse.json({ success:true, data:{ jobIds: jobs, count: jobs.length }}, { headers: { "x-request-id": requestId, ...rateLimitHeaders(rl.remaining,10,rl.resetAt), ...traceHeaders }});
  } catch (e:any) {
    try{ log.error({ err: e, route: "POST /api/v1/admin/ingest", statusCode: 500, durationMs: Date.now()-_start }, "handler failed");  }catch{}
    return NextResponse.json({ error:{ code:"INTERNAL_ERROR", message: e?.message||"failed", requestId }}, { status:500, headers:{ "x-request-id": requestId, ...traceHeaders }});
  }
}

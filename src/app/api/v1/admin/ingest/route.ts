import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { listConnectors } from "@/lib/ingest/registry";
import { getDb } from "@/lib/db";
import "@/lib/ingest/connectors/osm";
import "@/lib/ingest/connectors/wikidata";
import "@/lib/ingest/connectors/commons";
import "@/lib/ingest/connectors/ap-endowments";
import { osmConnector } from "@/lib/ingest/connectors/osm";
import { wikidataConnector } from "@/lib/ingest/connectors/wikidata";
import { commonsConnector } from "@/lib/ingest/connectors/commons";
import { apEndowmentsConnector } from "@/lib/ingest/connectors/ap-endowments";
import { register } from "@/lib/ingest/registry";

// ensure registry populated
try { register(osmConnector); } catch {}
try { register(wikidataConnector); } catch {}
try { register(commonsConnector); } catch {}
try { register(apEndowmentsConnector); } catch {}

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:ingest", { requestId });
  tagSentry(requestId);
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
  tagSentry(requestId);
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
  // Bulletproof India: if perState connector and no stateSlug, fan-out per state (AP pilot default)
  const jobs: string[] = [];
  try {
    const db = getDb();
    const targetStates: (string|null)[] = stateSlug ? [stateSlug] : await (async ()=>{
      if (!connector) return [null];
      const { getConnector } = await import("@/lib/ingest/registry");
      const c = getConnector(connector);
      if (c?.shard?.perState) {
        const rows = await (db as any).selectFrom("states").select(["slug"]).execute().catch(()=>[]);
        return rows.length ? rows.map((r:any)=>r.slug) : ["andhra-pradesh"];
      }
      return [null];
    })();
    for (const s of targetStates) {
      const id = crypto.randomUUID();
      await db.insertInto("background_jobs").values({
        id, job_type: "import:process", payload: { connector: connector || "all", stateSlug: s } as any, status:"queued", attempts:0, max_attempts:3, scheduled_at: new Date().toISOString() as any,
      } as any).execute();
      jobs.push(id);
    }
    log.info({ route: "POST /api/v1/admin/ingest", statusCode: 200, durationMs: Date.now()-_start, count: jobs.length }, "ingest triggered");
    return NextResponse.json({ success:true, data:{ jobIds: jobs, count: jobs.length }}, { headers: { "x-request-id": requestId, ...rateLimitHeaders(rl.remaining,10,rl.resetAt), ...traceHeaders }});
  } catch (e:any) {
    try{ log.error({ err: e, route: "POST /api/v1/admin/ingest", statusCode: 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(e); }catch{}
    return NextResponse.json({ error:{ code:"INTERNAL_ERROR", message: e?.message||"failed", requestId }}, { status:500, headers:{ "x-request-id": requestId, ...traceHeaders }});
  }
}

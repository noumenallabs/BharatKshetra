import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const _module = "api:admin:imports";
  const log = createModuleLogger(_module, { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const db = getDb();
    // import_jobs is unwritten at runtime; recent ingest activity is the
    // background_jobs watermark stream (one row per connector tick).
    const wmRows = await db.selectFrom("background_jobs" as any).selectAll()
      .where("job_type" as any, "like", "ingest:watermark:%")
      .orderBy("created_at" as any, "desc").limit(50).execute() as any[];
    const rows = wmRows.map((r: any) => {
      const parts = String(r.job_type || "").split(":");
      const p = r.payload || {};
      const lp = p.lastPayload || {};
      return {
        id: r.id,
        connector: parts[2] ?? null,
        external_id: p.stateSlug ?? null,
        status: typeof lp.failed === "number" && lp.failed > 0 ? "failed" : (r.status ?? "succeeded"),
        watermark: typeof lp.count === "number" ? `+${lp.count}/+${lp.failed ?? 0}` : null,
        created_at: r.created_at,
      };
    });
    log.info({ route: "GET /api/v1/admin/imports", statusCode: 200, durationMs: Date.now()-_start, count: rows.length }, "request ok");
  return NextResponse.json({ success:true, data: rows }, { headers:{ "x-request-id": requestId, ...traceHeaders }});
  } catch (e:any) {
    try{ log.error({ err: e, route: "GET /api/v1/admin/imports", statusCode: 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(e); }catch{}
    return NextResponse.json({ error:{ code:"INTERNAL_ERROR", message:e?.message||"failed", requestId }}, {status:500, headers:{ "x-request-id": requestId, ...traceHeaders }});
  }
}

import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:revisions", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  const { id } = await context.params;
  try {
    const db = getDb();
    const rows = await db
      .selectFrom("record_revisions")
      .selectAll()
      .where("entity_type", "=", "temple")
      .where("entity_id", "=", id)
      .orderBy("revision_number", "desc")
      .execute();
    log.info({ route: "GET /api/v1/admin/temples/:id/revisions", statusCode: 200, durationMs: Date.now()-_start, count: rows.length }, "request ok");
  return NextResponse.json({ success: true, data: rows }, { headers: { "x-request-id": requestId, "Cache-Control": "no-store", ...traceHeaders } });
  } catch (err: any) {
    try{ log.error({ err: err, route: "GET /api/v1/admin/temples/:id/revisions", statusCode: 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(err); }catch{}
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: err?.message || "Failed", requestId } },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

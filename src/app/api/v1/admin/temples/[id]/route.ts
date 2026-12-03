import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { adminCatalogService } from "@/lib/services/admin_catalog_service";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "temple:edit_draft", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:temples:update", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  const { id } = await context.params;

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid temple patch.", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    const updated = await adminCatalogService.updateTemple(id, body, { role: auth.session.user.role });
    if (!updated) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Temple not found.", requestId } },
        { status: 404, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    log.info({ route: "PUT /api/v1/admin/temples/:id", statusCode: 200, durationMs: Date.now()-_start }, "update ok");
    return NextResponse.json({ success: true, data: updated }, { headers: { "x-request-id": requestId, ...traceHeaders } });
  } catch (err) {
    log.error({ err, route: "PUT /api/v1/admin/temples/:id", statusCode: 400, durationMs: Date.now()-_start }, "handler failed");
    captureSentry(err);
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: err instanceof Error ? err.message : "Failed to update temple", requestId } },
      { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

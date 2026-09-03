import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { unpublishTemple } from "@/lib/editorial/publishing";
import { z } from "zod";

const bodySchema = z.object({ reason: z.string().min(10) });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "temple:unpublish", request);
  if (perm) return perm.response;
  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:unpublish", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  const { id } = await context.params;
  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      log.warn({ route: "POST /api/v1/admin/temples/:id/unpublish", statusCode: 400, durationMs: Date.now()-_start }, "request ok");
  return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Reason is required", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    await unpublishTemple({ templeId: id, actorId: auth.session.user.id, actorRole: auth.session.user.role as any, reason: parsed.data.reason, requestId });
    log.info({ route: "POST /api/v1/admin/temples/:id/unpublish", statusCode: 200, durationMs: Date.now()-_start }, "unpublish ok");
    return NextResponse.json({ success: true }, { headers: { "x-request-id": requestId, ...traceHeaders } });
  } catch (err: any) {
    try{ log.error({ err: err, route: "POST /api/v1/admin/temples/:id/unpublish", statusCode: 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(err); }catch{}
    const status = err?.status ?? 500;
    return NextResponse.json(
      { error: { code: status === 404 ? "NOT_FOUND" : "INTERNAL_ERROR", message: err?.message || "Failed", requestId } },
      { status, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

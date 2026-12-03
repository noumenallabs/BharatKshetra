import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { buildBatchCertificate } from "@/lib/editorial/batch-queue";

/**
 * GET batch-queue: the approver's certificate for the next publishable batch.
 * Advisory only — POST /batch re-checks every gate per record at publish time.
 */
export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "temple:fact_check", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:temples:batch-queue", { requestId });
  tagSentry(requestId);
  const _start = Date.now();

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "ready_for_editorial_review";
    const batchSize = Math.min(Math.max(Number(url.searchParams.get("limit") || 500), 1), 500);
    if (!["ready_for_editorial_review", "ready_to_publish", "draft"].includes(status)) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "status must be draft|ready_for_editorial_review|ready_to_publish.", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    const cert = await buildBatchCertificate(status, batchSize);
    log.info({ route: "GET batch-queue", statusCode: 200, durationMs: Date.now() - _start, count: cert.count }, "queue ok");
    return NextResponse.json({ success: true, data: cert }, { status: 200, headers: { "x-request-id": requestId, ...traceHeaders } });
  } catch (err) {
    captureSentry(err);
    log.error({ err, route: "GET batch-queue", statusCode: 500 }, "handler failed");
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Batch queue failed.", requestId } },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

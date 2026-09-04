import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { publishTemple } from "@/lib/editorial/publishing";
import { z } from "zod";

const bodySchema = z.object({
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  expectedRevisionNumber: z.number().int().min(0).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "temple:publish", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:publish", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  const { id } = await context.params;

  // If-Match header for optimistic concurrency
  const ifMatch = request.headers.get("if-match");
  let expectedRev: number | undefined;
  if (ifMatch) {
    const m = ifMatch.match(/W\/"(\d+)"/);
    if (m) expectedRev = Number(m[1]);
    else {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid If-Match header", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
  }

  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const iss of parsed.error.issues) fieldErrors[iss.path.join(".")] = iss.message;
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Publish reason is required", fieldErrors, requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    if (expectedRev != null && parsed.data.expectedRevisionNumber != null && expectedRev !== parsed.data.expectedRevisionNumber) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "If-Match and body expectedRevisionNumber conflict", requestId } },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }
    const revNum = expectedRev ?? parsed.data.expectedRevisionNumber;
    const result = await publishTemple({
      templeId: id,
      actorId: auth.session.user.id,
      actorRole: auth.session.user.role as any,
      expectedRevisionNumber: revNum,
      reason: parsed.data.reason,
      publisherId: auth.session.user.id,
      requestId,
    });

    log.info({ route: "POST /api/v1/admin/temples/:id/publish", statusCode: 200, durationMs: Date.now()-_start }, "publish ok");
    return NextResponse.json(
      { success: true, data: result },
      {
        status: 200,
        headers: {
          "x-request-id": requestId,
          ETag: `W/"${result.revisionNumber}"`,
          "Cache-Control": "no-store",
          ...traceHeaders,
        },
      }
    );
  } catch (err: any) {
    try{ log.error({ err: err, route: "POST /api/v1/admin/temples/:id/publish", statusCode: err?.status ?? 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(err); }catch{}
    const status = err?.status ?? 500;
    const code =
      err?.code === "PUBLISHING_GATE_FAILED"
        ? "PUBLISHING_GATE_FAILED"
        : status === 412
          ? "CONFLICT"
          : status === 404
            ? "NOT_FOUND"
            : status === 400
              ? "VALIDATION_ERROR"
              : "INTERNAL_ERROR";
    return NextResponse.json(
      {
        error: {
          code,
          message: err?.message || "Failed to publish temple",
          ...(err?.blockingIssues ? { blockingIssues: err.blockingIssues } : {}),
          requestId,
        },
      },
      { status, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

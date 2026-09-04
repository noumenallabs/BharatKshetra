import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import { updateCorrectionSchema } from "@/lib/validations";
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "correction:triage", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:[id]", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const { id } = await context.params;
    const correction = await adminCatalogService.getCorrection(id);

    if (!correction) {
      log.warn({ route: "GET /api/v1/admin/corrections/:id", statusCode: 404, durationMs: Date.now()-_start }, "correction not found");
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: `Correction with ID '${id}' was not found.`,
            requestId,
          },
        },
        { status: 404, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }

    log.info({ route: "GET /api/v1/admin/corrections/:id", statusCode: 200, durationMs: Date.now()-_start, id }, "request ok");
    return NextResponse.json(
      { success: true, data: correction },
      { headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  } catch (err) {
    log.error({ err, route: "GET /api/v1/admin/corrections/:id", statusCode: 500, durationMs: Date.now()-_start }, "handler failed");
    try{ captureSentry(err); }catch{}
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to fetch correction", requestId },
      },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  // correction:accept for approved flow, correction:triage for triage steps
  const bodyPreview = await request.clone().json().catch(() => ({}));
  const isAccept = bodyPreview?.status === "approved" || bodyPreview?.status === "accepted";
  const neededPerm = isAccept ? "correction:accept" : "correction:triage";
  const perm = requirePermission(auth.session, neededPerm as any, request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:[id]", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const { id } = await context.params;
    const body = await request.json();

    const parseResult = updateCorrectionSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid correction update payload",
            details: parseResult.error.format(),
            requestId,
          },
        },
        { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } }
      );
    }

    const { status, notes } = parseResult.data;
    const updated = await adminCatalogService.updateCorrectionStatus(id, status, notes, {
      role: auth.session.user.role,
      reviewedBy: auth.session.user.name,
    });
    log.info({ route: "PATCH /api/v1/admin/corrections/:id", statusCode: 200, durationMs: Date.now()-_start, id, newStatus: status }, "correction updated");
    return NextResponse.json(
      {
        success: true,
        data: updated,
        message: `Correction status updated to '${status}'.`,
      },
      { headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  } catch (error: any) {
    try{ log.error({ err: error, route: "PATCH /api/v1/admin/corrections/:id", statusCode: error?.status ?? 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(error); }catch{}
    const isNotFound = error instanceof Error && error.message.includes("not found");
    return NextResponse.json(
      {
        success: false,
        error: {
          code: isNotFound ? "NOT_FOUND" : "INTERNAL_ERROR",
          message: error instanceof Error ? error.message : "Failed to update correction",
          requestId,
        },
      },
      { status: isNotFound ? 404 : 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

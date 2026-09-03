import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import { AuditEntityType } from "@/types";
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const _module = "api:admin:audit";
  const log = createModuleLogger(_module, { requestId });
  tagSentry(requestId);
  const _start = Date.now();

  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType") as AuditEntityType | null;
    const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : 100;

    const logs = await adminCatalogService.listAuditEvents({
      role: auth.session.user.role,
      entityType: entityType || undefined,
      limit,
    });

    log.info({ route: "GET /api/v1/admin/audit", statusCode: 200, durationMs: Date.now()-_start, count: logs.length }, "request ok");
  return NextResponse.json(
      {
        success: true,
        data: logs,
        meta: { total: logs.length },
      },
      { headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  } catch (error) {
    try{ log.error({ err: error, route: "GET /api/v1/admin/audit", statusCode: 500, durationMs: Date.now()-_start }, "handler failed"); captureSentry(error); }catch{}
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: error instanceof Error ? error.message : "Failed to fetch audit logs",
          requestId,
        },
      },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

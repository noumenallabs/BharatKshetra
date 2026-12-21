import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import { requireAdminSession, requirePermission } from "@/lib/auth/guards";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";

function errorResponse(
  code: string,
  message: string,
  status: number,
  requestId: string,
  traceHeaders: Record<string, string> = {},
) {
  return NextResponse.json(
    { error: { code, message, requestId } },
    { status, headers: { "x-request-id": requestId, ...traceHeaders } },
  );
}

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;

  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:stats", { requestId });
  const _start = Date.now();

  try {
    const stats = await adminCatalogService.getCatalogStats({
      role: auth.session.user.role,
    });
    log.info(
      {
        route: "GET /api/v1/admin/stats",
        statusCode: 200,
        durationMs: Date.now() - _start,
        totalTemples: stats.totalTemples,
      },
      "request ok",
    );
    return NextResponse.json(
      {
        success: true,
        data: stats,
      },
      { headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/admin/stats",
        statusCode: 500,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    return errorResponse(
      "INTERNAL_ERROR",
      "Failed to fetch catalog stats.",
      500,
      requestId,
      traceHeaders,
    );
  }
}

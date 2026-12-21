import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import { requireAdminSession, requirePermission } from "@/lib/auth/guards";

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "correction:triage", request);
  if (perm) return perm.response;

  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const _module = "api:admin:corrections";
  const log = createModuleLogger(_module, { requestId });
  const _start = Date.now();
  const corrections = await adminCatalogService.listCorrections({ role: auth.session.user.role });
  log.info({ route: "src/app/api/v1/admin/corrections/route.ts", statusCode: 200, durationMs: Date.now()-_start }, "request ok");
  return NextResponse.json(
    {
      success: true,
      data: corrections,
      meta: { total: corrections.length },
    },
    { headers: { "x-request-id": requestId, ...traceHeaders } }
  );
}

import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string) {
  try {
    const S = eval("require")("@sentry/nextjs") as any;
    S.setTag?.("requestId", requestId);
    S.setContext?.("request", { id: requestId });
  } catch {}
}
function captureSentry(err: unknown) {
  try {
    const S = eval("require")("@sentry/nextjs") as any;
    S.captureException?.(err);
  } catch {}
}
function getTraceHeaders(req: Request): Record<string, string> {
  const h: Record<string, string> = {};
  const tp = req.headers.get("traceparent");
  if (tp) h["traceparent"] = tp;
  const bg = req.headers.get("baggage");
  if (bg) h["baggage"] = bg;
  return h;
}
import {
  requireAdminSession,
  requirePermission,
  getRequestIdForGuard,
} from "@/lib/auth/guards";
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import {
  adminTempleUpdateSchema,
  formatZodFieldErrors,
} from "@/lib/validations";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:temples:get", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  const { id } = await context.params;

  try {
    const temple = UUID_REGEX.test(id)
      ? await adminCatalogService.getTempleById(id, {
          role: auth.session.user.role,
          includeDrafts: true,
        })
      : await adminCatalogService.getTempleBySlug(id, {
          role: auth.session.user.role,
          includeDrafts: true,
        });

    if (!temple) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Temple not found.", requestId },
        },
        {
          status: 404,
          headers: { "x-request-id": requestId, ...traceHeaders },
        },
      );
    }

    log.info(
      {
        route: "GET /api/v1/admin/temples/:id",
        statusCode: 200,
        durationMs: Date.now() - _start,
      },
      "request ok",
    );
    return NextResponse.json(
      { success: true, data: temple },
      { headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/admin/temples/:id",
        statusCode: 500,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    captureSentry(err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to load temple.",
          requestId,
        },
      },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid temple patch.",
            fieldErrors: { _root: "Request body must be a JSON object." },
            requestId,
          },
        },
        {
          status: 400,
          headers: { "x-request-id": requestId, ...traceHeaders },
        },
      );
    }

    const parsed = adminTempleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodFieldErrors(parsed.error);
      log.warn(
        {
          route: "PUT /api/v1/admin/temples/:id",
          statusCode: 400,
          durationMs: Date.now() - _start,
          fieldErrors,
        },
        "validation failed",
      );
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid temple update payload.",
            fieldErrors,
            requestId,
          },
        },
        {
          status: 400,
          headers: { "x-request-id": requestId, ...traceHeaders },
        },
      );
    }

    const updated = await adminCatalogService.updateTemple(
      id,
      parsed.data as any,
      {
        role: auth.session.user.role,
        reviewedBy: auth.session.user.name,
      },
    );
    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Temple not found.", requestId },
        },
        {
          status: 404,
          headers: { "x-request-id": requestId, ...traceHeaders },
        },
      );
    }
    log.info(
      {
        route: "PUT /api/v1/admin/temples/:id",
        statusCode: 200,
        durationMs: Date.now() - _start,
      },
      "update ok",
    );
    return NextResponse.json(
      { success: true, data: updated },
      { headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  } catch (err) {
    const isClientError =
      err instanceof Error &&
      /not found|not authorized|invalid|unique|duplicate/i.test(err.message);
    const statusCode = isClientError ? 400 : 500;
    log.error(
      {
        err,
        route: "PUT /api/v1/admin/temples/:id",
        statusCode,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    captureSentry(err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: isClientError ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
          message:
            err instanceof Error ? err.message : "Failed to update temple",
          requestId,
        },
      },
      {
        status: statusCode,
        headers: { "x-request-id": requestId, ...traceHeaders },
      },
    );
  }
}

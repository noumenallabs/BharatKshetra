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
import { adminCatalogService } from "@/lib/services/admin_catalog_service";
import {
  requireAdminSession,
  requirePermission,
  getRequestIdForGuard,
} from "@/lib/auth/guards";
import {
  adminTempleCreateSchema,
  formatZodFieldErrors,
} from "@/lib/validations";

function errorResponse(
  code: string,
  message: string,
  status: number,
  requestId: string,
  traceHeaders: Record<string, string> = {},
  fieldErrors?: Record<string, string>,
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
        requestId,
      },
    },
    { status, headers: { "x-request-id": requestId, ...traceHeaders } },
  );
}

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "audit:view", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const url = new URL(request.url);
  const log = createModuleLogger("api:admin:temples:list", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const stateSlug = url.searchParams.get("stateSlug") || undefined;
    const status = url.searchParams.get("status") || undefined;
    const search = url.searchParams.get("search") || undefined;
    const cursor = url.searchParams.get("cursor") || undefined;
    const limit = Math.min(
      Math.max(Number(url.searchParams.get("limit") || 100), 1),
      500,
    );
    const temples = await adminCatalogService.listTemples(
      { ...(status ? { status } : {}), ...(search ? { search } : {}) },
      {
        role: auth.session.user.role,
        includeDrafts: true,
        ...(stateSlug && stateSlug !== "all" ? { stateSlug } : {}),
        ...(cursor ? { cursor } : {}),
        limit,
      },
    );
    log.info(
      {
        route: "GET /api/v1/admin/temples",
        statusCode: 200,
        durationMs: Date.now() - _start,
        count: temples.items.length,
      },
      "request ok",
    );
    return NextResponse.json(
      {
        success: true,
        data: temples.items,
        meta: {
          total: temples.total ?? temples.items.length,
          hasMore: temples.hasMore,
          nextCursor: temples.nextCursor,
        },
      },
      { headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/admin/temples",
        statusCode: 500,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "Failed to fetch temples.",
      500,
      requestId,
      traceHeaders,
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;

  const perm = requirePermission(auth.session, "temple:create_draft", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:temples:create", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      log.warn(
        {
          route: "POST /api/v1/admin/temples",
          statusCode: 400,
          durationMs: Date.now() - _start,
        },
        "validation failed",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid temple payload.",
        400,
        requestId,
        traceHeaders,
        { _root: "Request body must be a JSON object." },
      );
    }

    const parsed = adminTempleCreateSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = formatZodFieldErrors(parsed.error);
      log.warn(
        {
          route: "POST /api/v1/admin/temples",
          statusCode: 400,
          durationMs: Date.now() - _start,
          fieldErrors,
        },
        "validation failed",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid temple payload.",
        400,
        requestId,
        traceHeaders,
        fieldErrors,
      );
    }

    const created = await adminCatalogService.createTemple(parsed.data as any, {
      role: auth.session.user.role,
    });
    log.info(
      {
        route: "POST /api/v1/admin/temples",
        statusCode: 201,
        durationMs: Date.now() - _start,
        id: created.id,
      },
      "temple created",
    );
    return NextResponse.json(
      { success: true, data: created },
      { status: 201, headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  } catch (err) {
    const isClientError =
      err instanceof Error &&
      /not found|not authorized|invalid|unique|duplicate/i.test(err.message);
    const statusCode = isClientError ? 400 : 500;
    log.error(
      {
        err,
        route: "POST /api/v1/admin/temples",
        statusCode,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      isClientError ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
      err instanceof Error ? err.message : "Failed to create temple",
      statusCode,
      requestId,
      traceHeaders,
    );
  }
}

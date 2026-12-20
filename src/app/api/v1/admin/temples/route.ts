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
import { createUuidV7 } from "@/lib/db";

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

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const url = new URL(request.url);
  const log = createModuleLogger("api:admin:temples:list", { requestId });
  tagSentry(requestId);
  const _start = Date.now();
  try {
    const rawStateSlug = url.searchParams.get("stateSlug") || undefined;
    const rawDistrictSlug =
      url.searchParams.get("districtSlug") ||
      url.searchParams.get("district") ||
      undefined;
    const rawStatus = url.searchParams.get("status") || undefined;
    const rawDeity = url.searchParams.get("deity") || undefined;
    const rawTradition = url.searchParams.get("tradition") || undefined;
    const search = url.searchParams.get("search") || undefined;
    const rawSortBy = url.searchParams.get("sortBy") || undefined;
    const rawSortOrder = url.searchParams.get("sortOrder") || undefined;
    const cursor = url.searchParams.get("cursor") || undefined;
    const limit = Math.min(
      Math.max(Number(url.searchParams.get("limit") || 100), 1),
      500,
    );

    const stateSlug =
      rawStateSlug && rawStateSlug !== "all" ? rawStateSlug : undefined;
    const districtSlug =
      rawDistrictSlug && rawDistrictSlug !== "all"
        ? rawDistrictSlug
        : undefined;
    const status = rawStatus && rawStatus !== "all" ? rawStatus : undefined;
    const deity = rawDeity && rawDeity !== "all" ? rawDeity : undefined;
    const tradition =
      rawTradition && rawTradition !== "all" ? rawTradition : undefined;
    const validSortBy = new Set(["name", "district", "century", "updated"]);
    const sortBy =
      rawSortBy && validSortBy.has(rawSortBy)
        ? (rawSortBy as "name" | "district" | "century" | "updated")
        : undefined;
    const sortOrder =
      rawSortOrder === "asc" || rawSortOrder === "desc"
        ? rawSortOrder
        : undefined;

    const temples = await adminCatalogService.listTemples(
      {
        ...(status ? { status } : {}),
        ...(search ? { search } : {}),
        ...(districtSlug ? { districtSlug } : {}),
        ...(deity ? { deity } : {}),
        ...(tradition ? { tradition } : {}),
        ...(sortBy ? { sortBy } : {}),
        ...(sortOrder ? { sortOrder } : {}),
      },
      {
        role: auth.session.user.role,
        includeDrafts: true,
        ...(stateSlug ? { stateSlug } : {}),
        ...(districtSlug ? { districtSlug } : {}),
        ...(status ? { status } : {}),
        ...(deity ? { deity } : {}),
        ...(tradition ? { tradition } : {}),
        ...(sortBy ? { sortBy } : {}),
        ...(sortOrder ? { sortOrder } : {}),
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
    const body = await request.json();
    if (!body || typeof body !== "object") {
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
      );
    }
    const created = await adminCatalogService.createTemple(body, {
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
    log.error(
      {
        err,
        route: "POST /api/v1/admin/temples",
        statusCode: 400,
        durationMs: Date.now() - _start,
      },
      "handler failed",
    );
    captureSentry(err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            err instanceof Error ? err.message : "Failed to create temple",
          requestId,
        },
      },
      { status: 400, headers: { "x-request-id": requestId, ...traceHeaders } },
    );
  }
}

import { NextResponse } from "next/server";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { filtersSchema, localeSchema } from "@/lib/domain/schemas";
import {
  templeFilterQuerySchema,
  correctionSubmissionSchema,
} from "@/lib/validations";
import { createUuidV7 } from "@/lib/db";
import { parseBBox } from "@/lib/db/spatial";
import { parseNear } from "@/lib/repositories/temple-repository";
import crypto from "crypto";
import { createModuleLogger } from "@/lib/logger";

// ── HTTP Transport Helpers ───────────────────────────────────────────────────

function getRequestId(request?: Request): string {
  return request?.headers.get("x-request-id") || createUuidV7();
}

function getTraceHeaders(request?: Request): Record<string, string> {
  const h: Record<string, string> = {};
  const tp = request?.headers.get("traceparent");
  if (tp) h["traceparent"] = tp;
  const bg = request?.headers.get("baggage");
  if (bg) h["baggage"] = bg;
  return h;
}

function tagSentry(_requestId: string): void {
  // Telemetry correlation is handled via structured Pino logs and x-request-id headers.
}

function captureSentry(_err: unknown): void {
  // Errors are captured via structured Pino logging.
}

function computeETag(data: unknown): string {
  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(data))
    .digest("hex")
    .slice(0, 16);
  return `W/"${hash}"`;
}

function jsonOk(
  data: unknown,
  requestId: string,
  options: {
    etag?: string;
    ifNoneMatch?: string | null;
    cacheControl?: string;
    status?: number;
    traceHeaders?: Record<string, string>;
  } = {},
) {
  const etag = options.etag || computeETag(data);

  if (options.ifNoneMatch && options.ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "x-request-id": requestId,
        "Cache-Control":
          options.cacheControl || "public, max-age=60, s-maxage=300",
        ...options.traceHeaders,
      },
    });
  }

  return NextResponse.json(data, {
    status: options.status || 200,
    headers: {
      ETag: etag,
      "x-request-id": requestId,
      "Cache-Control":
        options.cacheControl || "public, max-age=60, s-maxage=300",
      ...options.traceHeaders,
    },
  });
}

function errorResponse(
  code: string,
  message: string,
  status: number,
  requestId: string,
  fieldErrors?: Record<string, string>,
  traceHeaders?: Record<string, string>,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
        requestId,
      },
    },
    {
      status,
      headers: {
        "x-request-id": requestId,
        ...traceHeaders,
      },
    },
  );
}

// ── GET /api/v1/states/{stateSlug} ───────────────────────────────────────────

export async function GET_state(
  request: Request,
  context: { params: Promise<{ stateSlug: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:states", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    let slug = "andhra-pradesh";
    if (context?.params) {
      const p = await context.params;
      if (p.stateSlug) slug = p.stateSlug;
    }

    const state = await publicCatalogService.getState(slug);
    if (!state) {
      log.warn(
        {
          route: "GET /api/v1/states/:stateSlug",
          statusCode: 404,
          slug,
          durationMs: Date.now() - start,
        },
        "state not found",
      );
      return errorResponse(
        "NOT_FOUND",
        `State '${slug}' was not found.`,
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    const ifNoneMatch = request?.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/states/:stateSlug",
        statusCode: 200,
        durationMs: Date.now() - start,
        slug,
      },
      "request ok",
    );
    return jsonOk(state, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/states/:stateSlug",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/states/{stateSlug}/districts & GET /api/v1/districts ─────────

export async function GET_districts(
  request: Request,
  context?: { params?: Promise<{ stateSlug?: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:districts", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { searchParams } = new URL(request.url);
    let stateSlug =
      searchParams.get("state") || searchParams.get("stateSlug") || "all";
    if (context?.params) {
      const p = await context.params;
      if (p.stateSlug) stateSlug = p.stateSlug;
    }

    const includeGeometry = searchParams.get("includeGeometry") === "true";
    const localeResult = localeSchema.safeParse(
      searchParams.get("locale") ?? "en",
    );
    const locale = localeResult.success ? localeResult.data : "en";

    const filtersResult = filtersSchema.safeParse({
      tradition: searchParams.getAll("tradition"),
      setting: searchParams.getAll("setting"),
      facility: searchParams.getAll("facility"),
      district: searchParams.get("district") ?? undefined,
    });

    const districts = await publicCatalogService.listDistricts(
      stateSlug,
      filtersResult.success ? filtersResult.data : undefined,
      { includeGeometry, locale },
    );

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/districts",
        statusCode: 200,
        durationMs: Date.now() - start,
        count: districts.length,
      },
      "request ok",
    );
    return jsonOk({ items: districts }, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/districts",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/districts/{districtSlug} ─────────────────────────────────────

export async function GET_district(
  request: Request,
  context: { params: Promise<{ districtSlug: string; stateSlug?: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:district", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { districtSlug, stateSlug = "all" } = await context.params;

    const district = await publicCatalogService.getDistrict(
      stateSlug,
      districtSlug,
    );
    if (!district) {
      log.warn(
        {
          route: "GET /api/v1/districts/:districtSlug",
          statusCode: 404,
          districtSlug,
          durationMs: Date.now() - start,
        },
        "district not found",
      );
      return errorResponse(
        "NOT_FOUND",
        `District '${districtSlug}' was not found.`,
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/districts/:districtSlug",
        statusCode: 200,
        durationMs: Date.now() - start,
        districtSlug,
      },
      "request ok",
    );
    return jsonOk(district, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/districts/:districtSlug",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/temples ──────────────────────────────────────────────────────

export async function GET_temples(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:temples", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { searchParams } = new URL(request.url);

    // `near` is parsed here; the cross-field rule (sort=distance needs near) is enforced below.
    const nearRaw = searchParams.get("near") || undefined;
    const sortRaw = searchParams.get("sort") || undefined;
    const near = nearRaw !== undefined ? parseNear(nearRaw) : null;
    // Default ordering becomes distance when `near` is given and no sort is requested.
    const effectiveSort = sortRaw ?? (near ? "distance" : "name");

    const rawParams = {
      state:
        searchParams.get("state") || searchParams.get("stateSlug") || undefined,
      search: searchParams.get("search") || searchParams.get("q") || undefined,
      district: searchParams.get("district") || undefined,
      tradition:
        searchParams.getAll("tradition").length > 0
          ? searchParams.getAll("tradition")
          : searchParams.get("tradition") || undefined,
      setting:
        searchParams.getAll("setting").length > 0
          ? searchParams.getAll("setting")
          : searchParams.get("setting") || undefined,
      facility:
        searchParams.getAll("facility").length > 0
          ? searchParams.getAll("facility")
          : searchParams.get("facility") || undefined,
      bbox: searchParams.get("bbox") || undefined,
      locale: searchParams.get("locale") || "en",
      sort: effectiveSort,
      order: searchParams.get("order") || "asc",
      cursor: searchParams.get("cursor") || undefined,
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 20,
    };

    const parsedQuery = templeFilterQuerySchema.safeParse({
      ...rawParams,
      sort: effectiveSort,
    });
    const fieldErrors: Record<string, string> = {};
    if (!parsedQuery.success) {
      for (const issue of parsedQuery.error.issues) {
        fieldErrors[issue.path.join(".")] = issue.message;
      }
    }
    if (nearRaw !== undefined && !near) {
      fieldErrors.near =
        "near must be 'lat,lng' in decimal degrees (lat -90..90, lng -180..180).";
    }
    if (effectiveSort === "distance" && !near) {
      fieldErrors.sort = "sort=distance requires near=<lat>,<lng>.";
    }
    if (Object.keys(fieldErrors).length > 0 || !parsedQuery.success) {
      log.warn(
        {
          route: "GET /api/v1/temples",
          statusCode: 400,
          durationMs: Date.now() - start,
          fieldErrors,
        },
        "validation failed",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "The request query parameters could not be validated.",
        400,
        requestId,
        fieldErrors,
        traceHeaders,
      );
    }

    const bbox = rawParams.bbox
      ? (parseBBox(rawParams.bbox) ?? undefined)
      : undefined;
    const stateParam = rawParams.state || "all";

    const result = await publicCatalogService.listTemples(stateParam, {
      ...rawParams,
      limit: Math.min(rawParams.limit, 100),
      bbox,
      near: near ?? undefined,
      locale: rawParams.locale as "en" | "te",
      sort: effectiveSort as
        | "name"
        | "recently-reviewed"
        | "prominence"
        | "centuryCe"
        | "district"
        | "recent"
        | "distance",
      order: rawParams.order as "asc" | "desc",
    });

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/temples",
        statusCode: 200,
        durationMs: Date.now() - start,
      },
      "request ok",
    );
    return jsonOk(result, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      traceHeaders,
    });
  } catch (err) {
    // Repository-raised request errors (e.g. a malformed distance cursor) carry status 400.
    const status = (err as { status?: unknown })?.status;
    if (status === 400) {
      const message = err instanceof Error ? err.message : "Invalid request.";
      log.warn(
        {
          route: "GET /api/v1/temples",
          statusCode: 400,
          durationMs: Date.now() - start,
        },
        "validation failed",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "The request query parameters could not be validated.",
        400,
        requestId,
        { request: message },
        traceHeaders,
      );
    }
    log.error(
      {
        err,
        route: "GET /api/v1/temples",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/temples/{templeSlug} ─────────────────────────────────────────

export async function GET_temple(
  request: Request,
  context: { params: Promise<{ templeSlug: string; stateSlug?: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:temple", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { templeSlug, stateSlug = "all" } = await context.params;
    const { searchParams } = new URL(request.url);
    const localeResult = localeSchema.safeParse(
      searchParams.get("locale") ?? "en",
    );
    const locale = localeResult.success ? localeResult.data : "en";

    const temple = await publicCatalogService.getTemple(
      stateSlug,
      templeSlug,
      locale,
    );

    // Strictly fail closed for unpublished or missing records
    if (!temple) {
      log.warn(
        {
          route: "GET /api/v1/temples/:templeSlug",
          statusCode: 404,
          templeSlug,
          durationMs: Date.now() - start,
        },
        "temple not found",
      );
      return errorResponse(
        "NOT_FOUND",
        `Temple '${templeSlug}' was not found or is not published.`,
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/temples/:templeSlug",
        statusCode: 200,
        durationMs: Date.now() - start,
        templeSlug,
      },
      "request ok",
    );
    return jsonOk(temple, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=60, s-maxage=600, stale-while-revalidate=1800",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/temples/:templeSlug",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/search ───────────────────────────────────────────────────────

export async function GET_search(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:search", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || searchParams.get("query");
    const ifNoneMatch = request.headers.get("if-none-match");

    if (!q || q.trim().length === 0) {
      log.info(
        {
          route: "GET /api/v1/search",
          statusCode: 200,
          durationMs: Date.now() - start,
        },
        "empty query",
      );
      return jsonOk(
        { query: "", results: [], nextCursor: null, totalCount: 0 },
        requestId,
        {
          ifNoneMatch,
          cacheControl: "public, max-age=30, s-maxage=60",
          traceHeaders,
        },
      );
    }

    if (q.length > 100) {
      log.warn(
        {
          route: "GET /api/v1/search",
          statusCode: 400,
          durationMs: Date.now() - start,
        },
        "query too long",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "Search query must be between 1 and 100 characters.",
        400,
        requestId,
        {
          q: "Exceeds maximum length of 100 characters.",
        },
        traceHeaders,
      );
    }

    const locale = searchParams.get("locale") === "te" ? "te" : "en";
    const limitParam = searchParams.get("limit");
    let limit = 20;
    if (limitParam !== null && limitParam !== "") {
      const parsedLimit = Number(limitParam);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
        log.warn(
          {
            route: "GET /api/v1/search",
            statusCode: 400,
            durationMs: Date.now() - start,
          },
          "invalid limit",
        );
        return errorResponse(
          "VALIDATION_ERROR",
          "Invalid search pagination parameters.",
          400,
          requestId,
          {
            limit: "limit must be a positive integer between 1 and 50.",
          },
          traceHeaders,
        );
      }
      limit = Math.min(parsedLimit, 50);
    }

    const offsetParam = searchParams.get("offset");
    let offset: number | undefined;
    if (offsetParam !== null && offsetParam !== "") {
      const parsedOffset = Number(offsetParam);
      if (!Number.isInteger(parsedOffset) || parsedOffset < 0) {
        log.warn(
          {
            route: "GET /api/v1/search",
            statusCode: 400,
            durationMs: Date.now() - start,
          },
          "invalid offset",
        );
        return errorResponse(
          "VALIDATION_ERROR",
          "Invalid search pagination parameters.",
          400,
          requestId,
          {
            offset: "offset must be a non-negative integer.",
          },
          traceHeaders,
        );
      }
      offset = parsedOffset;
    }

    const cursorParam = searchParams.get("cursor") || undefined;
    if (cursorParam !== undefined) {
      const { decodeSearchCursor } = await import("@/lib/search/pagination");
      if (decodeSearchCursor(cursorParam) === null) {
        log.warn(
          {
            route: "GET /api/v1/search",
            statusCode: 400,
            durationMs: Date.now() - start,
          },
          "invalid cursor",
        );
        return errorResponse(
          "VALIDATION_ERROR",
          "Invalid search pagination parameters.",
          400,
          requestId,
          {
            cursor: "cursor must be a valid pagination cursor.",
          },
          traceHeaders,
        );
      }
    }

    const stateParam =
      searchParams.get("state") || searchParams.get("stateSlug") || undefined;

    const searchResult = await publicCatalogService.search(q, locale, {
      limit,
      offset,
      cursor: cursorParam,
      stateSlug: stateParam,
    });

    log.info(
      {
        route: "GET /api/v1/search",
        statusCode: 200,
        durationMs: Date.now() - start,
        qLength: q.length,
      },
      "request ok",
    );
    return jsonOk(searchResult, requestId, {
      ifNoneMatch,
      cacheControl: "public, max-age=30, s-maxage=60",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/search",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/routes ───────────────────────────────────────────────────────

export async function GET_routes(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:routes", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const routes = await publicCatalogService.listRoutes("andhra-pradesh");

    const ifNoneMatch = request?.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/routes",
        statusCode: 200,
        durationMs: Date.now() - start,
        count: routes.length,
      },
      "request ok",
    );
    return jsonOk({ items: routes }, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/routes",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── GET /api/v1/routes/{routeSlug} ───────────────────────────────────────────

export async function GET_route(
  request: Request,
  context: { params: Promise<{ routeSlug: string; stateSlug?: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:route", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const { routeSlug, stateSlug = "andhra-pradesh" } = await context.params;

    const route = await publicCatalogService.getRoute(stateSlug, routeSlug);
    if (!route) {
      log.warn(
        {
          route: "GET /api/v1/routes/:routeSlug",
          statusCode: 404,
          routeSlug,
          durationMs: Date.now() - start,
        },
        "route not found",
      );
      return errorResponse(
        "NOT_FOUND",
        `Sacred route '${routeSlug}' was not found.`,
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/routes/:routeSlug",
        statusCode: 200,
        durationMs: Date.now() - start,
        routeSlug,
      },
      "request ok",
    );
    return jsonOk(route, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/routes/:routeSlug",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

// ── POST /api/v1/corrections ─────────────────────────────────────────────────

export async function POST_corrections(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:corrections", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const {
      checkRateLimitPersistent,
      clientIpFromRequest,
      LIMITS,
      rateLimitHeaders,
    } = await import("@/lib/security/rate-limit");
    const ip = clientIpFromRequest(request);
    const rl = await checkRateLimitPersistent(
      `corrections:${ip}`,
      LIMITS.corrections,
    );
    if (!rl.allowed) {
      log.warn(
        { route: "POST /api/v1/corrections", statusCode: 429, ip },
        "rate limited",
      );
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many correction submissions. Please try again later.",
            requestId,
          },
        },
        {
          status: 429,
          headers: {
            "x-request-id": requestId,
            "Retry-After": String(rl.retryAfterSec ?? 60),
            ...rateLimitHeaders(
              rl.remaining,
              LIMITS.corrections.limit,
              rl.resetAt,
            ),
            ...traceHeaders,
          },
        },
      );
    }

    const body = await request.json();
    const parseResult = correctionSubmissionSchema.safeParse(body);

    if (!parseResult.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parseResult.error.issues) {
        fieldErrors[issue.path.join(".")] = issue.message;
      }
      log.warn(
        {
          route: "POST /api/v1/corrections",
          statusCode: 400,
          durationMs: Date.now() - start,
          fieldErrors,
        },
        "validation failed",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid correction submission payload.",
        400,
        requestId,
        fieldErrors,
        traceHeaders,
      );
    }

    const { checkChallenge } = await import("@/lib/security/turnstile");
    const challenge = await checkChallenge(
      (body as { captchaToken?: unknown })?.captchaToken,
      ip,
    );
    if (challenge === "unavailable") {
      log.warn(
        { route: "POST /api/v1/corrections", statusCode: 503 },
        "verification unavailable",
      );
      return errorResponse(
        "SERVICE_UNAVAILABLE",
        "Verification is temporarily unavailable.",
        503,
        requestId,
        undefined,
        traceHeaders,
      );
    }
    if (challenge !== "passed") {
      return errorResponse(
        "VALIDATION_ERROR",
        "Please complete verification again.",
        400,
        requestId,
        { captchaToken: "Verification failed or expired." },
        traceHeaders,
      );
    }

    const created = await publicCatalogService.submitCorrection(
      parseResult.data,
    );
    log.info(
      {
        route: "POST /api/v1/corrections",
        statusCode: 202,
        durationMs: Date.now() - start,
        id: created.id,
      },
      "correction accepted",
    );
    return jsonOk(
      { status: "accepted", id: created.id, requestId },
      requestId,
      { status: 202, traceHeaders },
    );
  } catch (err) {
    log.error(
      {
        err,
        route: "POST /api/v1/corrections",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
    captureSentry(err);
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while processing the request.",
      500,
      requestId,
      undefined,
      traceHeaders,
    );
  }
}

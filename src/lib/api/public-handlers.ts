import { NextResponse } from "next/server";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { filtersSchema, localeSchema } from "@/lib/domain/schemas";
import {
  templeFilterQuerySchema,
  correctionSubmissionSchema,
} from "@/lib/validations";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";
import { isValidCorrectionId } from "@/lib/corrections-helpers";
import { parseBBox } from "@/lib/db/spatial";
import { parseNear } from "@/lib/repositories/temple-repository";
import {
  SEARCH_MAX_LIMIT,
  decodeSearchCursor,
  parseSearchLimit,
  parseSearchSetting,
  parseSearchTradition,
  parseSearchType,
} from "@/lib/search/search-cursor";
import crypto from "crypto";
import { createModuleLogger } from "@/lib/logger";

// ── HTTP Transport Helpers ───────────────────────────────────────────────────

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
      openNow: searchParams.get("openNow") || undefined,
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
    const openNow = parsedQuery.data.openNow === true;

    const result = await publicCatalogService.listTemples(stateParam, {
      ...rawParams,
      openNow: openNow || undefined,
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
      cacheControl: openNow
        ? "public, max-age=30, s-maxage=60, stale-while-revalidate=60"
        : "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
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
  const start = Date.now();
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = searchParams.get("q") ?? searchParams.get("query") ?? "";
    const q = rawQuery.trim();
    const ifNoneMatch = request.headers.get("if-none-match");

    const fieldErrors: Record<string, string> = {};

    if (rawQuery.length > 100) {
      fieldErrors.q = "Exceeds maximum length of 100 characters.";
    }

    const typeParam = parseSearchType(searchParams.get("type"));
    if (typeParam === null) {
      fieldErrors.type =
        "type must be one of: all, temple, district, circuit, route, state.";
    }

    const settingParam = parseSearchSetting(searchParams.get("setting"));
    if (settingParam === null) {
      fieldErrors.setting = "setting must be a valid landscape setting slug.";
    }

    const traditionParam = parseSearchTradition(searchParams.get("tradition"));
    if (traditionParam === null) {
      fieldErrors.tradition = "tradition must be a valid tradition slug.";
    }

    const limitParam = parseSearchLimit(searchParams.get("limit"));
    if (limitParam === null) {
      fieldErrors.limit = `limit must be an integer between 1 and ${SEARCH_MAX_LIMIT}.`;
    }

    const cursorParam = searchParams.get("cursor") || undefined;
    if (cursorParam !== undefined) {
      try {
        decodeSearchCursor(cursorParam);
      } catch (err) {
        fieldErrors.cursor =
          err instanceof Error ? err.message : "Invalid cursor.";
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      log.warn(
        {
          route: "GET /api/v1/search",
          statusCode: 400,
          durationMs: Date.now() - start,
          fieldErrors,
        },
        "validation failed",
      );
      const message = fieldErrors.q
        ? "Search query must be between 1 and 100 characters."
        : "The request query parameters could not be validated.";
      return errorResponse(
        "VALIDATION_ERROR",
        message,
        400,
        requestId,
        fieldErrors,
        traceHeaders,
      );
    }

    const rawState =
      searchParams.get("state") || searchParams.get("stateSlug") || undefined;
    const stateParam =
      rawState && rawState !== "all" && rawState !== "pan-india"
        ? rawState
        : undefined;

    if (q.length === 0 && !settingParam && !traditionParam && !stateParam) {
      log.info(
        {
          route: "GET /api/v1/search",
          statusCode: 200,
          durationMs: Date.now() - start,
        },
        "empty query",
      );
      return jsonOk({ query: "", results: [], nextCursor: null }, requestId, {
        ifNoneMatch,
        cacheControl: "public, max-age=30, s-maxage=60",
        traceHeaders,
      });
    }

    const locale = searchParams.get("locale") === "te" ? "te" : "en";

    const searchResult = await publicCatalogService.search(q, locale, {
      limit: limitParam!,
      stateSlug: stateParam,
      type: typeParam!,
      setting: settingParam ?? undefined,
      ...(traditionParam ? { tradition: traditionParam } : {}),
      cursor: cursorParam,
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
    const status = (err as { status?: unknown })?.status;
    if (status === 400) {
      const message = err instanceof Error ? err.message : "Invalid request.";
      log.warn(
        {
          route: "GET /api/v1/search",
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
        route: "GET /api/v1/search",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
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
  const start = Date.now();
  try {
    // The atlas filters routes by state; without the state on each item, Andhra Pradesh's own
    // routes band said its circuits were "being compiled" while five were published.
    const routes = (
      await publicCatalogService.listRoutes("andhra-pradesh")
    ).map((route) => ({ ...route, stateSlug: "andhra-pradesh" }));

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

// ── GET /api/v1/rivers ───────────────────────────────────────────────────────

const RIVER_FILTER_SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;

/** Repeated or comma-separated slug values for one filter, invalid slugs dropped. */
function riverFilterValues(params: URLSearchParams, key: string): string[] {
  return Array.from(
    new Set(
      params
        .getAll(key)
        .flatMap((v) => v.split(","))
        .map((v) => v.trim().toLowerCase())
        .filter((v) => RIVER_FILTER_SLUG_RE.test(v)),
    ),
  ).slice(0, 20);
}

export async function GET_rivers(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:rivers", { requestId });
  const start = Date.now();
  try {
    const rivers = publicCatalogService.listSacredRivers();
    const ifNoneMatch = request?.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/rivers",
        statusCode: 200,
        durationMs: Date.now() - start,
        count: rivers.features.length,
      },
      "request ok",
    );
    return jsonOk(rivers, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/rivers",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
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

// ── GET /api/v1/rivers/{riverSlug} ───────────────────────────────────────────

export async function GET_river(
  request: Request,
  context: { params: Promise<{ riverSlug: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:river", { requestId });
  const start = Date.now();
  try {
    const { riverSlug } = await context.params;
    const search = new URL(request.url).searchParams;
    const result = await publicCatalogService.getRiverTemples(riverSlug, {
      tradition: riverFilterValues(search, "tradition"),
      setting: riverFilterValues(search, "setting"),
      facility: riverFilterValues(search, "facility"),
    });
    if (!result) {
      log.warn(
        {
          route: "GET /api/v1/rivers/:riverSlug",
          statusCode: 404,
          riverSlug,
          durationMs: Date.now() - start,
        },
        "river not found",
      );
      return errorResponse(
        "NOT_FOUND",
        `River '${riverSlug}' was not found.`,
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    const ifNoneMatch = request.headers.get("if-none-match");
    log.info(
      {
        route: "GET /api/v1/rivers/:riverSlug",
        statusCode: 200,
        durationMs: Date.now() - start,
        riverSlug,
        count: result.count,
      },
      "request ok",
    );
    return jsonOk(result, requestId, {
      ifNoneMatch,
      cacheControl:
        "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/rivers/:riverSlug",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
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

// ── GET /api/v1/corrections/{id} ─────────────────────────────────────────────

export async function GET_correctionById(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:correction-status", { requestId });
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
      `correction_status:${ip}`,
      LIMITS.public_read,
    );
    if (!rl.allowed) {
      log.warn(
        { route: "GET /api/v1/corrections/:id", statusCode: 429, ip },
        "rate limited",
      );
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message:
              "Too many status lookup requests. Please try again shortly.",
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
              LIMITS.public_read.limit,
              rl.resetAt,
            ),
            ...traceHeaders,
          },
        },
      );
    }

    const { id } = await context.params;
    const trimmedId = (id ?? "").trim();
    if (!isValidCorrectionId(trimmedId)) {
      log.warn(
        {
          route: "GET /api/v1/corrections/:id",
          statusCode: 400,
          durationMs: Date.now() - start,
        },
        "invalid reference id",
      );
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid Archival Reference ID format. Expected a valid UUID.",
        400,
        requestId,
        { id: "Archival Reference ID must be a valid UUID." },
        traceHeaders,
      );
    }

    const record = await publicCatalogService.getCorrectionStatus(trimmedId);
    if (!record) {
      log.warn(
        {
          route: "GET /api/v1/corrections/:id",
          statusCode: 404,
          durationMs: Date.now() - start,
        },
        "correction not found",
      );
      return errorResponse(
        "NOT_FOUND",
        "No submission was found with that Archival Reference ID.",
        404,
        requestId,
        undefined,
        traceHeaders,
      );
    }

    log.info(
      {
        route: "GET /api/v1/corrections/:id",
        statusCode: 200,
        durationMs: Date.now() - start,
      },
      "request ok",
    );
    return jsonOk(record, requestId, {
      cacheControl: "no-store",
      traceHeaders,
    });
  } catch (err) {
    log.error(
      {
        err,
        route: "GET /api/v1/corrections/:id",
        statusCode: 500,
        durationMs: Date.now() - start,
      },
      "handler failed",
    );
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

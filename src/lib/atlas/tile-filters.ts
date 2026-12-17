import {
  facilityFilterValues,
  settingFilterValues,
  traditionFilterValues,
} from "@/lib/domain/schemas";

export interface AtlasFilterSelection {
  tradition?: readonly string[];
  setting?: readonly string[];
  facility?: readonly string[];
}

export interface NormalizedTileFilters {
  tradition: string[];
  setting: string[];
  facility: string[];
}

export type ParseTileFiltersResult =
  | { ok: true; filters: NormalizedTileFilters; hasFacetFilters: boolean }
  | { ok: false; error: string };

const ALLOWED_TRADITIONS = new Set<string>(traditionFilterValues);
const ALLOWED_SETTINGS = new Set<string>(settingFilterValues);
const ALLOWED_FACILITIES = new Set<string>(facilityFilterValues);

/**
 * Normalizes a multi-value filter list: trims, lowercases, drops empty values,
 * deduplicates, and sorts alphabetically for deterministic cache keys.
 */
export function normalizeFilterValues(
  values: readonly string[] | undefined,
): string[] {
  if (!values || values.length === 0) return [];
  const seen = new Set<string>();
  for (const raw of values) {
    const normalized = raw.trim().toLowerCase();
    if (normalized.length > 0) {
      seen.add(normalized);
    }
  }
  return Array.from(seen).sort();
}

function validateCategory(
  name: "tradition" | "setting" | "facility",
  rawValues: string[],
  allowed: Set<string>,
): { ok: true; values: string[] } | { ok: false; error: string } {
  const normalized = new Set<string>();
  for (const raw of rawValues) {
    const value = raw.trim().toLowerCase();
    if (!value || !allowed.has(value)) {
      return {
        ok: false,
        error: `Invalid ${name} filter value: ${JSON.stringify(raw)}`,
      };
    }
    normalized.add(value);
  }
  return { ok: true, values: Array.from(normalized).sort() };
}

/**
 * Parses and validates repeated `tradition`, `setting`, and `facility` query
 * parameters on `/api/v1/tiles/[z]/[x]/[y]`. Rejects any unknown or empty slug
 * so arbitrary query strings cannot pollute edge caches.
 */
export function parseTileFilterParams(
  searchParams: URLSearchParams,
): ParseTileFiltersResult {
  const tradRes = validateCategory(
    "tradition",
    searchParams.getAll("tradition"),
    ALLOWED_TRADITIONS,
  );
  if (!tradRes.ok) return tradRes;

  const setRes = validateCategory(
    "setting",
    searchParams.getAll("setting"),
    ALLOWED_SETTINGS,
  );
  if (!setRes.ok) return setRes;

  const facRes = validateCategory(
    "facility",
    searchParams.getAll("facility"),
    ALLOWED_FACILITIES,
  );
  if (!facRes.ok) return facRes;

  const hasFacetFilters =
    tradRes.values.length > 0 ||
    setRes.values.length > 0 ||
    facRes.values.length > 0;

  return {
    ok: true,
    filters: {
      tradition: tradRes.values,
      setting: setRes.values,
      facility: facRes.values,
    },
    hasFacetFilters,
  };
}

/**
 * Appends normalized, deduplicated, alphabetically sorted `tradition`, `setting`,
 * and `facility` query parameters in a fixed key order.
 */
export function appendCanonicalFilterParams(
  params: URLSearchParams,
  filters: AtlasFilterSelection | undefined,
): URLSearchParams {
  if (!filters) return params;
  for (const value of normalizeFilterValues(filters.tradition)) {
    params.append("tradition", value);
  }
  for (const value of normalizeFilterValues(filters.setting)) {
    params.append("setting", value);
  }
  for (const value of normalizeFilterValues(filters.facility)) {
    params.append("facility", value);
  }
  return params;
}

/**
 * Builds the canonical query string (including leading `?`, or `""` when empty)
 * for `/api/v1/tiles/{z}/{x}/{y}`. Unfiltered overview requests preserve the exact
 * existing URLs (`""` for pan-India, `"?state=<slug>"` for a single state).
 */
export function buildMvtTileQueryString(
  stateSlug: string | undefined,
  filters?: AtlasFilterSelection,
): string {
  const params = new URLSearchParams();
  if (stateSlug && stateSlug !== "all" && stateSlug !== "pan-india") {
    params.set("state", stateSlug);
  }
  appendCanonicalFilterParams(params, filters);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Builds the full MVT tile template URL for MapLibre's `temples-mvt` vector source.
 */
export function buildMvtTileUrl(
  origin: string,
  stateSlug: string | undefined,
  filters?: AtlasFilterSelection,
): string {
  return `${origin}/api/v1/tiles/{z}/{x}/{y}${buildMvtTileQueryString(stateSlug, filters)}`;
}

/**
 * Builds the canonical `/api/v1/temples` URL for a selected district with active filters.
 */
export function buildDistrictTemplesUrl(
  districtSlug: string,
  filters?: AtlasFilterSelection,
  limit = 100,
): string {
  const params = new URLSearchParams();
  params.set("district", districtSlug);
  params.set("limit", String(limit));
  appendCanonicalFilterParams(params, filters);
  return `/api/v1/temples?${params.toString()}`;
}

/**
 * Builds the canonical `/api/v1/temples` URL for the viewport explore sheet.
 */
export function buildExploreTemplesUrl(options: {
  bbox: string;
  limit: number;
  locale: "en" | "te";
  near?: string | null;
  filters?: AtlasFilterSelection;
}): string {
  const base = options.near
    ? `bbox=${options.bbox}&limit=${options.limit}&near=${options.near}&sort=distance&locale=${options.locale}`
    : `bbox=${options.bbox}&limit=${options.limit}&sort=prominence&locale=${options.locale}`;
  const filterParams = appendCanonicalFilterParams(
    new URLSearchParams(),
    options.filters,
  ).toString();
  return filterParams
    ? `/api/v1/temples?${base}&${filterParams}`
    : `/api/v1/temples?${base}`;
}

/**
 * Selects Cache-Control headers for MVT tile responses:
 * - Unfiltered requests keep long CDN TTLs.
 * - Filtered requests use bounded TTLs to control edge cache cardinality.
 */
export function getTileCacheControl(
  status: 200 | 204,
  isFiltered: boolean,
): string {
  if (isFiltered) {
    return status === 204
      ? "public, max-age=300, s-maxage=1800"
      : "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600";
  }
  return status === 204
    ? "public, max-age=86400, s-maxage=604800"
    : "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
}

/**
 * Strict facility filter predicate: when any facility filter is active, temples
 * with no verified facility records (`features.length === 0`) are excluded.
 */
export function matchesFacilityFilter(
  features: readonly string[],
  wanted: readonly string[],
): boolean {
  if (wanted.length === 0) return true;
  return wanted.some((f) => features.includes(f));
}

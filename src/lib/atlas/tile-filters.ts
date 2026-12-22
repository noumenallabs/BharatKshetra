export const TILE_FILTER_SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;
export const TILE_FILTER_MAX_VALUES = 12;

export interface AtlasFilterValues {
  tradition?: readonly string[];
  setting?: readonly string[];
  facility?: readonly string[];
  openNow?: boolean;
}

export function isScopedState(
  state: string | null | undefined,
): state is string {
  return Boolean(state && state !== "all" && state !== "pan-india");
}

/**
 * Normalizes multi-value filter slugs: splits comma-delimited entries, trims,
 * lowercases, validates against the slug pattern, deduplicates, and sorts
 * alphabetically so identical filter sets share one canonical cache key.
 */
export function normalizeFilterValues(
  raw: string | readonly string[] | null | undefined,
): string[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  const seen = new Set<string>();
  for (const entry of list) {
    for (const part of entry.split(",")) {
      const value = part.trim().toLowerCase();
      if (!value) continue;
      if (TILE_FILTER_SLUG_RE.test(value)) {
        seen.add(value);
      }
      if (seen.size >= TILE_FILTER_MAX_VALUES) break;
    }
    if (seen.size >= TILE_FILTER_MAX_VALUES) break;
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

/**
 * Builds the canonical query string (including leading `?`, or `""` when unfiltered)
 * for `/api/v1/tiles/{z}/{x}/{y}`. Multi-value filters are deduplicated and sorted
 * so identical filter combinations share one CDN cache key, while the unfiltered
 * Pan-India URL remains completely free of query parameters.
 */
export function buildTileQueryString(params: {
  stateSlug?: string | null;
  tradition?: readonly string[];
  setting?: readonly string[];
  facility?: readonly string[];
  era?: string | null;
  track?: string | null;
}): string {
  const qs = new URLSearchParams();

  const normalizedState = params.stateSlug?.trim().toLowerCase() ?? null;
  if (
    isScopedState(normalizedState) &&
    TILE_FILTER_SLUG_RE.test(normalizedState)
  ) {
    qs.set("state", normalizedState);
  }

  for (const value of normalizeFilterValues(params.tradition)) {
    qs.append("tradition", value);
  }
  for (const value of normalizeFilterValues(params.setting)) {
    qs.append("setting", value);
  }
  for (const value of normalizeFilterValues(params.facility)) {
    qs.append("facility", value);
  }

  if (params.era && params.era !== "all") {
    qs.set("era", params.era);
  }
  if (params.track) {
    qs.set("track", params.track);
  }

  const serialized = qs.toString();
  return serialized ? `?${serialized}` : "";
}

/**
 * Builds the canonical `/api/v1/temples` URL for a selected district with active filters.
 */
export function buildDistrictTemplesUrl(
  districtSlug: string,
  filters?: AtlasFilterValues,
  limit = 100,
): string {
  const qs = new URLSearchParams();
  qs.set("district", districtSlug);
  qs.set("limit", String(limit));
  for (const value of normalizeFilterValues(filters?.tradition)) {
    qs.append("tradition", value);
  }
  for (const value of normalizeFilterValues(filters?.setting)) {
    qs.append("setting", value);
  }
  for (const value of normalizeFilterValues(filters?.facility)) {
    qs.append("facility", value);
  }
  if (filters?.openNow) {
    qs.set("openNow", "true");
  }
  return `/api/v1/temples?${qs.toString()}`;
}

/**
 * Builds the `/api/v1/temples` request URL for the explore sheet, forwarding
 * state scope and canonical sorted `tradition`, `setting`, and `facility` filters
 * to the server.
 */
export function buildTemplesListUrl(params: {
  bbox: string;
  limit: number;
  locale: "en" | "te";
  near?: string | null;
  stateSlug?: string | null;
  tradition?: readonly string[];
  setting?: readonly string[];
  facility?: readonly string[];
  openNow?: boolean;
}): string {
  const qs = new URLSearchParams();
  qs.set("bbox", params.bbox);
  qs.set("limit", String(params.limit));
  if (params.near) {
    qs.set("near", params.near);
    qs.set("sort", "distance");
  } else {
    qs.set("sort", "prominence");
  }
  qs.set("locale", params.locale);

  const normalizedState = params.stateSlug?.trim().toLowerCase() ?? null;
  if (
    isScopedState(normalizedState) &&
    TILE_FILTER_SLUG_RE.test(normalizedState)
  ) {
    qs.set("state", normalizedState);
  }

  for (const value of normalizeFilterValues(params.tradition)) {
    qs.append("tradition", value);
  }
  for (const value of normalizeFilterValues(params.setting)) {
    qs.append("setting", value);
  }
  for (const value of normalizeFilterValues(params.facility)) {
    qs.append("facility", value);
  }
  if (params.openNow) {
    qs.set("openNow", "true");
  }

  return `/api/v1/temples?${qs.toString()}`;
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

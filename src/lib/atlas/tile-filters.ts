export const TILE_FILTER_SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;
export const TILE_FILTER_MAX_VALUES = 12;

export interface AtlasFilterValues {
  tradition?: string[];
  setting?: string[];
  facility?: string[];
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
  raw: string | string[] | null | undefined,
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
  tradition?: string[];
  setting?: string[];
  facility?: string[];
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
  tradition?: string[];
  setting?: string[];
  facility?: string[];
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

  return `/api/v1/temples?${qs.toString()}`;
}

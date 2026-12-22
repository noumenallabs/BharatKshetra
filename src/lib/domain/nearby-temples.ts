import { formatCamera } from "@/lib/atlas/url-state";

export const DEFAULT_NEARBY_LIMIT = 6;
export const DEFAULT_NEARBY_RADIUS_METERS = 150_000;
export const DEFAULT_NEARBY_MAP_ZOOM = 10;

export interface NearbyTemple {
  id: string;
  slug: string;
  stateSlug: string;
  name: string;
  nameTe: string | null;
  tradition: string | null;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  canonicalUrl: string;
  /** Straight-line (great-circle) distance in kilometres. Never a road or driving time. */
  distanceKm: number;
  lat: number | null;
  lng: number | null;
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeTradition(value: unknown): string | null {
  const cleaned = cleanText(value);
  if (!cleaned || cleaned.toLowerCase() === "unknown") return null;
  return cleaned;
}

/**
 * Builds an interactive atlas URL centered on the given coordinates so pilgrims
 * can explore nearby shrines on the map.
 */
export function buildExploreNearbyMapHref(
  lat: number,
  lng: number,
  zoom: number = DEFAULT_NEARBY_MAP_ZOOM,
): string {
  return `/?@${formatCamera({ lat, lng, zoom })}`;
}

/**
 * Builds the public API URL used by TempleDrawer (via SWR) to fetch nearby shrines.
 * Requests `limit=7` by default so filtering out the active temple leaves up to 6 neighbors.
 */
export function buildNearbyTemplesApiUrl(
  lat: number,
  lng: number,
  locale: "en" | "te" = "en",
  limit: number = DEFAULT_NEARBY_LIMIT + 1,
): string {
  const near = `${lat},${lng}`;
  return `/api/v1/temples?near=${encodeURIComponent(near)}&sort=distance&limit=${limit}&locale=${locale}`;
}

/**
 * Normalizes a `GET /api/v1/temples?near=...&sort=distance` response into
 * `NearbyTemple[]`, excluding the active temple and capping to `maxCount`.
 */
export function normalizeNearbyTemplesResponse(
  raw: unknown,
  exclude: { id?: string | null; slug?: string | null },
  maxCount: number = DEFAULT_NEARBY_LIMIT,
): NearbyTemple[] {
  if (!raw || typeof raw !== "object") return [];
  const envelope = raw as Record<string, unknown>;
  const data = (envelope.data ?? envelope) as Record<string, unknown>;
  const items = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(envelope.items)
      ? envelope.items
      : [];

  const excludeId = cleanText(exclude.id);
  const excludeSlug = cleanText(exclude.slug)?.toLowerCase() ?? null;
  const result: NearbyTemple[] = [];

  for (const entry of items) {
    if (result.length >= maxCount) break;
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const id = cleanText(item.id);
    const slug = cleanText(item.slug);
    if (!id || !slug) continue;
    if (
      (excludeId && id === excludeId) ||
      (excludeSlug && slug.toLowerCase() === excludeSlug)
    ) {
      continue;
    }

    const distanceKm = item.distanceKm;
    if (
      typeof distanceKm !== "number" ||
      !Number.isFinite(distanceKm) ||
      distanceKm < 0
    ) {
      continue;
    }

    const nameObj =
      item.name && typeof item.name === "object"
        ? (item.name as Record<string, unknown>)
        : null;
    const districtObj =
      item.district && typeof item.district === "object"
        ? (item.district as Record<string, unknown>)
        : null;
    const locationObj =
      item.location && typeof item.location === "object"
        ? (item.location as Record<string, unknown>)
        : null;

    const canonicalUrl =
      cleanText(item.canonicalUrl) ??
      `/${cleanText(item.stateSlug) ?? "andhra-pradesh"}/temples/${slug}`;
    const stateSlugFromUrl = canonicalUrl.split("/").filter(Boolean)[0] ?? null;
    const stateSlug =
      cleanText(item.stateSlug) ?? stateSlugFromUrl ?? "andhra-pradesh";

    const lat =
      typeof locationObj?.latitude === "number" &&
      Number.isFinite(locationObj.latitude)
        ? locationObj.latitude
        : null;
    const lng =
      typeof locationObj?.longitude === "number" &&
      Number.isFinite(locationObj.longitude)
        ? locationObj.longitude
        : null;

    result.push({
      id,
      slug,
      stateSlug,
      name: cleanText(nameObj?.primary) ?? slug,
      nameTe: cleanText(nameObj?.local),
      tradition: normalizeTradition(item.tradition),
      districtName: cleanText(districtObj?.name) ?? "",
      districtSlug: cleanText(districtObj?.slug) ?? "",
      districtNameTe: cleanText(districtObj?.localName),
      canonicalUrl,
      distanceKm,
      lat,
      lng,
    });
  }

  return result;
}

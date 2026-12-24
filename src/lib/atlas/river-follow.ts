import type { BoundsTuple } from "./map-sync";

/**
 * "Follow a river" (docs/design/revamp-spec.md, section 5.17): tap a sacred river and only
 * the temples within its corridor stay on, in order from source to mouth.
 */

export interface RiverInfo {
  slug: string;
  nameEn: string;
  nameLocal: string[];
  sourceLabel: string;
  mouthLabel: string;
  mouthKind: "sea" | "confluence";
  lengthKm: number;
  corridorKm: number;
  coordinates: Array<[number, number]>;
}

export interface RiverTemple {
  id: string;
  slug: string;
  nameEn: string;
  prominence: string;
  pointAccuracy: string;
  districtSlug: string;
  districtName: string;
  lat: number;
  lng: number;
  /** Kilometres from the source along the river. */
  alongKm: number;
  /** The raw item, in the shape the explore list already reads. */
  raw: Record<string, unknown>;
}

export interface RiverFollow {
  river: RiverInfo;
  temples: RiverTemple[];
}

export type RiverFollowState =
  | { status: "idle" }
  | { status: "loading"; slug: string }
  | { status: "ready"; slug: string; follow: RiverFollow }
  | { status: "error"; slug: string; errorKind: "not-found" | "network" };

function num(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function coordsOf(v: unknown): Array<[number, number]> {
  const coords = (v as { coordinates?: unknown } | null)?.coordinates;
  if (!Array.isArray(coords)) return [];
  const out: Array<[number, number]> = [];
  for (const c of coords) {
    if (!Array.isArray(c)) continue;
    const lng = num(c[0]);
    const lat = num(c[1]);
    if (lng !== null && lat !== null) out.push([lng, lat]);
  }
  return out;
}

/** Parses `GET /api/v1/rivers/{riverSlug}`; null when the body is not a river. */
export function parseRiverFollowPayload(json: unknown): RiverFollow | null {
  const body = json as Record<string, any> | null;
  const r = body?.river;
  if (!r || typeof r.slug !== "string") return null;
  const coordinates = coordsOf(r.geometry);
  if (coordinates.length < 2) return null;
  const river: RiverInfo = {
    slug: r.slug,
    nameEn: str(r.nameEn) || r.slug,
    nameLocal: Array.isArray(r.nameLocal)
      ? r.nameLocal.filter((n: unknown): n is string => typeof n === "string")
      : [],
    sourceLabel: str(r.sourceLabel),
    mouthLabel: str(r.mouthLabel),
    mouthKind: r.mouthKind === "confluence" ? "confluence" : "sea",
    lengthKm: num(r.lengthKm) ?? 0,
    corridorKm: num(r.corridorKm) ?? 6,
    coordinates,
  };
  const items: unknown[] = Array.isArray(body?.items) ? body.items : [];
  const temples: RiverTemple[] = [];
  for (const it of items) {
    const t = it as Record<string, any>;
    const lat = num(t?.location?.latitude);
    const lng = num(t?.location?.longitude);
    if (!t || typeof t.id !== "string" || lat === null || lng === null) {
      continue;
    }
    temples.push({
      id: t.id,
      slug: str(t.slug) || t.id,
      nameEn: str(t.name?.primary) || str(t.slug),
      prominence: str(t.prominence) || "local",
      pointAccuracy: str(t.location?.pointAccuracy) || "approximate",
      districtSlug: str(t.district?.slug),
      districtName: str(t.district?.name),
      lat,
      lng,
      alongKm: num(t.alongKm) ?? 0,
      raw: t,
    });
  }
  return { river, temples };
}

/**
 * The river's temples as GeoJSON points with the same properties as the live temple tiles,
 * so the map's pin handlers treat them alike. `district_slug` is left out on purpose:
 * tapping a temple on a river keeps the river view instead of opening its district.
 */
export function buildRiverTemplesGeoJson(temples: readonly RiverTemple[]) {
  return {
    type: "FeatureCollection" as const,
    features: temples.map((t, i) => ({
      type: "Feature" as const,
      id: i,
      properties: {
        canonical_slug: t.slug,
        name_en: t.nameEn,
        prominence: t.prominence,
        point_accuracy: t.pointAccuracy,
      },
      geometry: { type: "Point" as const, coordinates: [t.lng, t.lat] },
    })),
  };
}

/** Bounds of the river line, for framing it on the map. */
export function computeRiverBounds(
  coordinates: ReadonlyArray<[number, number]>,
): BoundsTuple | null {
  if (coordinates.length === 0) return null;
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of coordinates) {
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

/** Runs of consecutive temples in the same district, for the list's stretch headings. */
export function groupRiverStretches<T extends { districtSlug: string }>(
  temples: readonly T[],
): Array<{ districtSlug: string; start: number; count: number }> {
  const out: Array<{ districtSlug: string; start: number; count: number }> = [];
  temples.forEach((t, i) => {
    const last = out[out.length - 1];
    if (last && last.districtSlug === t.districtSlug) last.count += 1;
    else out.push({ districtSlug: t.districtSlug, start: i, count: 1 });
  });
  return out;
}

/** One line under the river's name: how many temples, how close, and which way. */
export function riverSummaryLine(follow: RiverFollow): string {
  const { river, temples } = follow;
  const n = temples.length;
  const noun = n === 1 ? "temple" : "temples";
  const to =
    river.mouthKind === "sea"
      ? `the ${river.mouthLabel}`
      : `where it meets the ${river.mouthLabel.replace(/ at .*$/, "")}`;
  return `${n} ${noun} within ${river.corridorKm} km of the river, in order from the source at ${river.sourceLabel} to ${to}.`;
}

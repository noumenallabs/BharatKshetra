import data from "./sacred-rivers-data.json";

/**
 * Sacred rivers for "follow a river" (docs/design/revamp-spec.md, section 5.17).
 *
 * Built by scripts/geo/build-sacred-rivers.py from Natural Earth. Each line runs from the
 * source to the mouth, so a temple's position along it orders temples source first.
 */
export interface SacredRiver {
  slug: string;
  nameEn: string;
  /** Local names in the scripts of the states the river crosses. */
  nameLocal: string[];
  sourceLabel: string;
  mouthLabel: string;
  /** "sea" for a river that reaches the sea, "confluence" for one that joins another river. */
  mouthKind: "sea" | "confluence";
  lengthKm: number;
  /** [lng, lat] pairs, source first. */
  coordinates: Array<[number, number]>;
}

/** Temples within this distance of a river's line are on that river. */
export const RIVER_CORRIDOR_METERS = 6000;

export const SACRED_RIVERS: readonly SacredRiver[] = (
  data as unknown as { rivers: SacredRiver[] }
).rivers;

export const SACRED_RIVERS_SOURCE: string = (data as { source: string }).source;

export function getSacredRiver(slug: string): SacredRiver | null {
  const key = slug.trim().toLowerCase();
  return SACRED_RIVERS.find((r) => r.slug === key) ?? null;
}

/** GeoJSON LineString for a river, for PostGIS (ST_GeomFromGeoJSON) and MapLibre. */
export function sacredRiverLine(river: SacredRiver): {
  type: "LineString";
  coordinates: Array<[number, number]>;
} {
  return { type: "LineString", coordinates: river.coordinates };
}

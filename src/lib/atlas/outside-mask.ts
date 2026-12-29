type Ring = number[][];
interface Geometry {
  type?: string;
  coordinates?: unknown;
}
export interface OutsideMask {
  type: "Feature";
  properties: Record<string, never>;
  geometry: { type: "Polygon"; coordinates: Ring[] };
}

/**
 * A world polygon with India cut out of it, from the Survey of India outline, for washing out
 * everything beyond the border. Null when the outline is not a polygon or multipolygon.
 */
export function buildOutsideMask(india: unknown): OutsideMask | null {
  const src = india as {
    features?: Array<{ geometry?: Geometry }>;
    geometry?: Geometry;
  } | null;
  const geom = src?.features?.[0]?.geometry ?? src?.geometry ?? null;
  const polys: Ring[][] =
    geom?.type === "MultiPolygon"
      ? (geom.coordinates as Ring[][])
      : geom?.type === "Polygon"
        ? [geom.coordinates as Ring[]]
        : [];
  const holes = polys
    .map((p) => p?.[0])
    .filter((ring) => Array.isArray(ring) && ring.length >= 4);
  if (holes.length === 0) return null;
  const world = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [world, ...holes] },
  };
}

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

type Filter = unknown[];

const COMPARE = new Set(["==", "!=", "<", "<=", ">", ">="]);

function legacyKey(key: string): unknown[] {
  if (key === "$type") return ["geometry-type"];
  if (key === "$id") return ["id"];
  return ["get", key];
}

/** True when a style filter is in MapLibre's old (pre-expression) form. */
function isLegacyFilter(f: unknown): boolean {
  if (!Array.isArray(f) || f.length === 0) return false;
  const [op, a, b] = f as [unknown, unknown, unknown];
  if (op === "all" || op === "any") return f.slice(1).some(isLegacyFilter);
  if (op === "none" || op === "!in" || op === "!has") return true;
  if (COMPARE.has(String(op))) return typeof a === "string";
  if (op === "in") {
    return typeof a === "string" && (f.length !== 3 || !Array.isArray(b));
  }
  if (op === "has") return typeof a === "string" && a.startsWith("$");
  return false;
}

/** Converts an old-form style filter into an expression. */
export function legacyFilterToExpression(f: unknown): unknown {
  if (!isLegacyFilter(f)) return f;
  const arr = f as unknown[];
  const op = String(arr[0]);
  if (op === "all" || op === "any") {
    return [op, ...arr.slice(1).map(legacyFilterToExpression)];
  }
  if (op === "none") {
    return ["!", ["any", ...arr.slice(1).map(legacyFilterToExpression)]];
  }
  const key = String(arr[1]);
  if (COMPARE.has(op)) return [op, legacyKey(key), arr[2]];
  if (op === "in" || op === "!in") {
    const values = arr.slice(2);
    if (values.length === 0) return op === "!in";
    return ["match", legacyKey(key), values, op === "in", op !== "in"];
  }
  if (op === "has")
    return key === "$type" || key === "$id" ? true : ["has", key];
  if (op === "!has") {
    return key === "$type" || key === "$id" ? false : ["!", ["has", key]];
  }
  return f;
}

/**
 * A basemap label layer's filter, narrowed to features inside India, so neighbouring capitals
 * do not sit on the map at the weight of Indian towns.
 */
export function withinIndiaFilter(
  existing: unknown,
  india: { type: string; geometry?: unknown },
): Filter {
  const parts: unknown[] = ["all"];
  if (existing !== undefined && existing !== null) {
    parts.push(legacyFilterToExpression(existing) as unknown);
  }
  parts.push(["within", india]);
  return parts;
}

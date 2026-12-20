// Geographic scope: a new record must lie inside India.
//
// The boundary is the Survey of India polygon the map already ships
// (public/tiles/india-soi-polygon.geojson), so the gate and the map agree on
// where India is. That polygon is simplified: it leaves out small islands and
// cuts a little off the coast (Mumbai, Dwarka, the Sundarbans) and off the land
// border (Bhimnagar, Dawki, Tripura's border towns). So a point off the polygon
// is "in" when it is near the coast and away from the land border
// (india-soi-boundary.geojson), and "border" — undecidable at this resolution,
// left to the reviewer — within a few km of the land border. Further out it is
// "out": Lahore is 21 km past the border, Kathmandu 80. Lakshadweep, missing
// from the polygon, is allowed by its extent. See docs/data/pipeline.md, L1.

import { readFileSync } from "node:fs";
import { join } from "node:path";

type Ring = Array<[number, number]>;
type MultiPolygon = Ring[][];

const POLYGON_FILE = join(
  process.cwd(),
  "public/tiles/india-soi-polygon.geojson",
);
const LAND_BORDER_FILE = join(
  process.cwd(),
  "public/tiles/india-soi-boundary.geojson",
);

/** Off the simplified polygon, within this much of its edge, away from the land border. */
export const COAST_MARGIN_KM = 25;

/** Within this much of the land border, the simplified polygon cannot decide. */
export const BORDER_MARGIN_KM = 6;

export type IndiaPlacement = "in" | "border" | "out";

/** Lakshadweep, which the simplified polygon leaves out. */
const LAKSHADWEEP = { minLat: 8, maxLat: 12.5, minLng: 71.5, maxLng: 74.2 };

/** Distance in km from (lat, lng) to the nearest segment of a line. */
export function distanceToLineKm(lat: number, lng: number, line: Ring): number {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  const ky = 110.57;
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][0] - lng) * kx;
    const ay = (line[i - 1][1] - lat) * ky;
    const bx = (line[i][0] - lng) * kx;
    const by = (line[i][1] - lat) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t =
      len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Ray casting: is (lng, lat) inside the ring? */
function inRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Inside a MultiPolygon: inside some polygon's outer ring and none of its holes. */
export function inMultiPolygon(
  lat: number,
  lng: number,
  polygons: MultiPolygon,
): boolean {
  return polygons.some(
    ([outer, ...holes]) =>
      inRing(lng, lat, outer) && !holes.some((h) => inRing(lng, lat, h)),
  );
}

export interface IndiaGeometry {
  polygons: MultiPolygon;
  landBorder: Ring[];
}

/** Where the point lies, allowing for the simplified coastline and border. */
export function placeInIndia(
  lat: number,
  lng: number,
  geo: IndiaGeometry,
): IndiaPlacement {
  if (inMultiPolygon(lat, lng, geo.polygons)) return "in";
  if (
    lat >= LAKSHADWEEP.minLat &&
    lat <= LAKSHADWEEP.maxLat &&
    lng >= LAKSHADWEEP.minLng &&
    lng <= LAKSHADWEEP.maxLng
  ) {
    return "in";
  }
  const toBorder = Math.min(
    ...geo.landBorder.map((line) => distanceToLineKm(lat, lng, line)),
  );
  if (toBorder <= BORDER_MARGIN_KM) return "border";
  if (toBorder <= COAST_MARGIN_KM) return "out";
  const toEdge = Math.min(
    ...geo.polygons.flat().map((ring) => distanceToLineKm(lat, lng, ring)),
  );
  return toEdge <= COAST_MARGIN_KM ? "in" : "out";
}

function readGeometry(
  file: string,
): Array<{ type: string; coordinates: unknown }> {
  const geo = JSON.parse(readFileSync(file, "utf8")) as {
    features: Array<{ geometry: { type: string; coordinates: unknown } }>;
  };
  return geo.features.map((f) => f.geometry);
}

let india: IndiaGeometry | null = null;

/** Loads the India boundary once and returns a point test. */
export function loadIndiaBoundary(
  polygonFile: string = POLYGON_FILE,
  landBorderFile: string = LAND_BORDER_FILE,
): (lat: number, lng: number) => IndiaPlacement {
  if (!india) {
    india = {
      polygons: readGeometry(polygonFile).flatMap((g) =>
        g.type === "Polygon"
          ? [g.coordinates as Ring[]]
          : (g.coordinates as MultiPolygon),
      ),
      landBorder: readGeometry(landBorderFile).flatMap((g) =>
        g.type === "LineString"
          ? [g.coordinates as Ring]
          : (g.coordinates as Ring[]),
      ),
    };
  }
  const geo = india;
  return (lat, lng) => placeInIndia(lat, lng, geo);
}

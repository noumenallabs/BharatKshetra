import { sql, type RawBuilder } from "kysely";

// ── Bounding Box Interface ───────────────────────────────────────────────────

export interface BoundingBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

// ── BBox Parser & Validator ──────────────────────────────────────────────────

/**
 * Validates coordinate bounds.
 * WGS84: Longitude [-180, 180], Latitude [-90, 90]
 */
export function validateCoordinates(lng: number, lat: number): boolean {
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    !isNaN(lng) &&
    !isNaN(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

/**
 * Parses a standard comma-separated bounding box string: "minLng,minLat,maxLng,maxLat"
 * Example: "76.75,12.62,84.78,19.91" (Andhra Pradesh extent)
 */
export function parseBBox(bboxStr: string | null | undefined): BoundingBox | null {
  if (!bboxStr || typeof bboxStr !== "string") return null;

  const parts = bboxStr.split(",").map((p) => parseFloat(p.trim()));
  if (parts.length !== 4 || parts.some(isNaN)) {
    return null;
  }

  const [minLng, minLat, maxLng, maxLat] = parts;

  if (
    !validateCoordinates(minLng, minLat) ||
    !validateCoordinates(maxLng, maxLat) ||
    minLng > maxLng ||
    minLat > maxLat
  ) {
    return null;
  }

  return { minLng, minLat, maxLng, maxLat };
}

// ── PostGIS SQL Query Builders (Kysely) ───────────────────────────────────────

/**
 * PostGIS ST_SetSRID(ST_MakePoint(lng, lat), 4326)
 * Coordinate order in PostGIS is (X, Y) -> (Longitude, Latitude).
 */
export function stPoint(lng: number, lat: number): RawBuilder<unknown> {
  return sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`;
}

/**
 * PostGIS ST_MakeEnvelope(minLng, minLat, maxLng, maxLat, 4326)
 * Creates a rectangular bounding polygon in WGS84 coordinates.
 */
export function stMakeEnvelope(
  minLng: number,
  minLat: number,
  maxLng: number,
  maxLat: number
): RawBuilder<unknown> {
  return sql`ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326)`;
}

/**
 * Spatial Index Bounding Box Intersect Operator (&&)
 * Utilizes GiST spatial index on `temples.location` or `districts.geometry`.
 */
export function stBBoxIntersects(
  columnRef: string,
  minLng: number,
  minLat: number,
  maxLng: number,
  maxLat: number
): RawBuilder<boolean> {
  return sql<boolean>`${sql.ref(columnRef)} && ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326)`;
}

/**
 * PostGIS ST_DWithin on Geography Spheroid
 * Calculates accurate geodesic distance on the WGS84 spheroid in meters.
 */
export function stDWithinMeters(
  columnRef: string,
  lng: number,
  lat: number,
  radiusMeters: number
): RawBuilder<boolean> {
  return sql<boolean>`ST_DWithin(
    ${sql.ref(columnRef)}::geography,
    ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
    ${radiusMeters}
  )`;
}

/**
 * PostGIS ST_Distance on Geography Spheroid
 * Returns the shortest distance in meters between a geometry column and a point.
 */
export function stDistanceMeters(
  columnRef: string,
  lng: number,
  lat: number
): RawBuilder<number> {
  return sql<number>`ST_Distance(
    ${sql.ref(columnRef)}::geography,
    ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
  )`;
}

/**
 * PostGIS ST_Contains (Point in Polygon)
 * Checks whether a polygon (e.g. district boundary) contains a given point.
 */
export function stContainsPoint(
  polygonColumnRef: string,
  lng: number,
  lat: number
): RawBuilder<boolean> {
  return sql<boolean>`ST_Contains(
    ${sql.ref(polygonColumnRef)},
    ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)
  )`;
}

/**
 * PostGIS ST_AsGeoJSON
 * Converts PostGIS geometry to a standard GeoJSON JSON string on the database server.
 */
export function stAsGeoJSON(geometryColumnRef: string): RawBuilder<string> {
  return sql<string>`ST_AsGeoJSON(${sql.ref(geometryColumnRef)})`;
}

/**
 * PostGIS ST_Extent
 * Calculates the 2D bounding box encompassing all matching geometry records.
 */
export function stExtent(geometryColumnRef: string): RawBuilder<string | null> {
  return sql<string | null>`ST_Extent(${sql.ref(geometryColumnRef)})`;
}

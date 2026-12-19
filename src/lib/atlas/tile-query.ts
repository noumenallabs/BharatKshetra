import { sql, type RawBuilder } from "kysely";
import {
  facilityFilterValues,
  settingFilterValues,
  traditionFilterValues,
} from "@/lib/domain/schemas";
import { templeFilterQuerySchema } from "@/lib/validations";
import {
  isScopedState,
  TILE_FILTER_MAX_VALUES,
  TILE_FILTER_SLUG_RE,
} from "@/lib/atlas/tile-filters";

export interface TileQueryFilters {
  state: string | null;
  era: string | null;
  track: string | null;
  traditions: string[];
  settings: string[];
  facilities: string[];
}

export type ParseTileFiltersResult =
  | { ok: true; filters: TileQueryFilters; hasFacetFilters: boolean }
  | { ok: false; error: string };

const ALLOWED_TRADITIONS = new Set<string>(traditionFilterValues);
const ALLOWED_SETTINGS = new Set<string>(settingFilterValues);
const ALLOWED_FACILITIES = new Set<string>(facilityFilterValues);

function extractAndValidateSlugs(
  searchParams: URLSearchParams,
  key: "tradition" | "setting" | "facility",
  allowed: Set<string>,
): { ok: true; values: string[] } | { ok: false; error: string } {
  const rawAll = searchParams.getAll(key);
  if (rawAll.length === 0) return { ok: true, values: [] };

  const tokens: string[] = [];
  for (const entry of rawAll) {
    const parts = entry.split(",");
    for (const part of parts) {
      const trimmed = part.trim().toLowerCase();
      if (
        !trimmed ||
        !TILE_FILTER_SLUG_RE.test(trimmed) ||
        !allowed.has(trimmed)
      ) {
        return { ok: false, error: `Invalid ${key} filter value` };
      }
      tokens.push(trimmed);
    }
  }

  const deduped = Array.from(new Set(tokens)).sort((a, b) =>
    a.localeCompare(b),
  );
  if (deduped.length > TILE_FILTER_MAX_VALUES) {
    return { ok: false, error: `Too many ${key} filter values` };
  }
  return { ok: true, values: deduped };
}

/**
 * Parses and validates tile route query parameters (`state`, `era`, `track`,
 * `tradition`, `setting`, `facility`), rejecting unknown or empty filter slugs
 * so arbitrary query strings cannot pollute edge caches.
 */
export function parseTileFilterParams(
  searchParams: URLSearchParams,
): ParseTileFiltersResult {
  const stateRaw = searchParams.get("state")?.trim().toLowerCase() || null;
  const eraRaw = searchParams.get("era")?.trim() || null;
  const trackRaw = searchParams.get("track")?.trim() || null;

  if (stateRaw && !TILE_FILTER_SLUG_RE.test(stateRaw)) {
    return { ok: false, error: "Invalid state filter value" };
  }

  const tradParsed = extractAndValidateSlugs(
    searchParams,
    "tradition",
    ALLOWED_TRADITIONS,
  );
  if (!tradParsed.ok) return tradParsed;

  const setParsed = extractAndValidateSlugs(
    searchParams,
    "setting",
    ALLOWED_SETTINGS,
  );
  if (!setParsed.ok) return setParsed;

  const facParsed = extractAndValidateSlugs(
    searchParams,
    "facility",
    ALLOWED_FACILITIES,
  );
  if (!facParsed.ok) return facParsed;

  const schemaCheck = templeFilterQuerySchema.safeParse({
    state: stateRaw ?? undefined,
    tradition: tradParsed.values.length > 0 ? tradParsed.values : undefined,
    setting: setParsed.values.length > 0 ? setParsed.values : undefined,
    facility: facParsed.values.length > 0 ? facParsed.values : undefined,
  });
  if (!schemaCheck.success) {
    return { ok: false, error: "Invalid filter parameters" };
  }

  const hasFacetFilters =
    tradParsed.values.length > 0 ||
    setParsed.values.length > 0 ||
    facParsed.values.length > 0;

  return {
    ok: true,
    hasFacetFilters,
    filters: {
      state: isScopedState(stateRaw) ? stateRaw : null,
      era: eraRaw && eraRaw !== "all" ? eraRaw : null,
      track: trackRaw || null,
      traditions: tradParsed.values,
      settings: setParsed.values,
      facilities: facParsed.values,
    },
  };
}

/**
 * Builds the PostGIS MVT SQL query for `GET /api/v1/tiles/[z]/[x]/[y]`.
 * Applies `tradition`, `setting`, and `facility` EXISTS predicates (matching
 * `temple-repository.ts`) BEFORE low-zoom (`z <= 7`) `ST_SnapToGrid` spatial
 * thinning so sparse matching shrines are never dropped by non-matching neighbors.
 */
export function buildTileMvtQuery(
  z: number,
  x: number,
  y: number,
  filters: TileQueryFilters,
): RawBuilder<{ mvt: Buffer | null }> {
  const stateFilter = filters.state
    ? sql`AND t.state_id = (SELECT id FROM states WHERE slug = ${filters.state} LIMIT 1)`
    : sql``;
  const eraFilter = filters.era
    ? sql`AND t.era_category = ${filters.era}`
    : sql``;
  const trackFilter = filters.track
    ? sql`AND t.admission_track = ${filters.track}`
    : sql``;

  const traditionFilter =
    filters.traditions.length > 0
      ? sql`AND EXISTS (
          SELECT 1
          FROM temple_traditions tt
          INNER JOIN traditions tr ON tr.id = tt.tradition_id
          WHERE tt.temple_id = t.id
            AND tr.slug IN (${sql.join(filters.traditions.map((v) => sql`${v}`))})
        )`
      : sql``;

  const settingFilter =
    filters.settings.length > 0
      ? sql`AND EXISTS (
          SELECT 1
          FROM temple_settings ts
          INNER JOIN settings s ON s.id = ts.setting_id
          WHERE ts.temple_id = t.id
            AND s.slug IN (${sql.join(filters.settings.map((v) => sql`${v}`))})
        )`
      : sql``;

  const facilityFilter =
    filters.facilities.length > 0
      ? sql`AND EXISTS (
          SELECT 1
          FROM temple_facilities tf
          INNER JOIN facility_types ft ON ft.id = tf.facility_id
          WHERE tf.temple_id = t.id
            AND ft.slug IN (${sql.join(filters.facilities.map((v) => sql`${v}`))})
            AND tf.status IN ('available', 'limited')
        )`
      : sql``;

  // At low zoom levels (z <= 7), thousands of shrines fall into the same few pixels.
  // Snap to a zoom-scaled degree grid and keep the highest-prominence shrine per cell.
  // All filters run in the WHERE clause before DISTINCT ON so sparse matching shrines survive thinning.
  // At z >= 8, return every matching shrine in the tile with full detail.
  // Coarser at country zoom: one pin per ~40 km cell keeps all-India readable (thousands of
  // pins otherwise merge into a grey smear); detail returns as the reader zooms in.
  const gridSize =
    z <= 3
      ? 0.7
      : z === 4
        ? 0.36
        : z === 5
          ? 0.18
          : z === 6
            ? 0.08
            : z === 7
              ? 0.03
              : 0;

  if (gridSize > 0) {
    return sql<{ mvt: Buffer | null }>`
      WITH bounds AS (
        SELECT
          ST_TileEnvelope(${z}, ${x}, ${y}) AS env_3857,
          ST_Transform(ST_TileEnvelope(${z}, ${x}, ${y}), 4326) AS env_4326,
          ${gridSize}::double precision AS g
      ),
      candidates AS (
        SELECT DISTINCT ON (ST_SnapToGrid(t.location, bounds.g))
          t.location,
          t.canonical_slug,
          t.name_en,
          t.prominence,
          t.point_accuracy,
          d.slug AS district_slug
        FROM temples t
        CROSS JOIN bounds
        LEFT JOIN districts d ON d.id = t.district_id
        WHERE t.location IS NOT NULL
          AND t.status = 'published'
          AND EXISTS (SELECT 1 FROM public_places pp WHERE pp.id = t.id)
          AND t.location && bounds.env_4326
          ${stateFilter}
          ${eraFilter}
          ${trackFilter}
          ${traditionFilter}
          ${settingFilter}
          ${facilityFilter}
        ORDER BY
          ST_SnapToGrid(t.location, bounds.g),
          CASE t.prominence
            WHEN 'flagship' THEN 0
            WHEN 'standard' THEN 1
            ELSE 2
          END,
          t.id
      ),
      mvtgeom AS (
        SELECT
          ST_AsMVTGeom(
            ST_Transform(c.location, 3857),
            bounds.env_3857,
            4096,
            256,
            true
          ) AS geom,
          c.canonical_slug,
          c.name_en,
          c.prominence,
          c.point_accuracy,
          c.district_slug
        FROM candidates c
        CROSS JOIN bounds
      )
      SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
    `;
  }

  return sql<{ mvt: Buffer | null }>`
    WITH bounds AS (
      SELECT
        ST_TileEnvelope(${z}, ${x}, ${y}) AS env_3857,
        ST_Transform(ST_TileEnvelope(${z}, ${x}, ${y}), 4326) AS env_4326
    ),
    mvtgeom AS (
      SELECT
        ST_AsMVTGeom(
          ST_Transform(t.location, 3857),
          bounds.env_3857,
          4096,
          256,
          true
        ) AS geom,
        t.canonical_slug,
        t.name_en,
        t.prominence,
        t.point_accuracy,
        d.slug AS district_slug
      FROM temples t
      CROSS JOIN bounds
      LEFT JOIN districts d ON d.id = t.district_id
      WHERE t.location IS NOT NULL
        AND t.status = 'published'
        AND EXISTS (SELECT 1 FROM public_places pp WHERE pp.id = t.id)
        AND t.location && bounds.env_4326
        ${stateFilter}
        ${eraFilter}
        ${trackFilter}
        ${traditionFilter}
        ${settingFilter}
        ${facilityFilter}
    )
    SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
  `;
}

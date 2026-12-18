import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { sql } from "kysely";

export const dynamic = "force-dynamic";

/**
 * Dynamic PostGIS Mapbox Vector Tile (MVT) Server
 * Route: /api/v1/tiles/[z]/[x]/[y]
 *
 * Supports Pan-India vector tile rendering of 33,000+ shrines with zero DOM overhead.
 * Performance optimizations:
 *  - Low-zoom spatial thinning (z <= 7) via grid snap prioritizing flagship/standard shrines
 *  - Minimal column payload matching what MapLibre layers actually read
 *  - Compression by the platform (Next.js / Vercel), not by this handler
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ z: string; x: string; y: string }> }
): Promise<NextResponse> {
  const { z: zStr, x: xStr, y: yStr } = await context.params;
  const z = parseInt(zStr, 10);
  const x = parseInt(xStr, 10);
  const y = parseInt(yStr, 10);

  if (Number.isNaN(z) || Number.isNaN(x) || Number.isNaN(y) || z < 0 || z > 18) {
    return new NextResponse("Invalid tile coordinates", { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const era = searchParams.get("era");
  const track = searchParams.get("track");
  const state = searchParams.get("state");

  try {
    const db = getDb();

    const stateFilter =
      state && state !== "all" && state !== "pan-india"
        ? sql`AND t.state_id = (SELECT id FROM states WHERE slug = ${state} LIMIT 1)`
        : sql``;
    const eraFilter =
      era && era !== "all" ? sql`AND t.era_category = ${era}` : sql``;
    const trackFilter = track ? sql`AND t.admission_track = ${track}` : sql``;

    // At low zoom levels (z <= 7), thousands of shrines fall into the same few pixels.
    // Snap to a zoom-scaled degree grid and keep the highest-prominence shrine per cell.
    // At z >= 8, return every shrine in the tile with full detail.
    const gridSize =
      z <= 4 ? 0.18 : z === 5 ? 0.09 : z === 6 ? 0.045 : z === 7 ? 0.02 : 0;

    const query =
      gridSize > 0
        ? sql`
      WITH bounds AS (
        SELECT
          ST_TileEnvelope(${z}, ${x}, ${y}) AS env_3857,
          ST_Transform(ST_TileEnvelope(${z}, ${x}, ${y}), 4326) AS env_4326,
          ${gridSize}::double precision AS g
      ),
      candidates AS (
        SELECT DISTINCT ON (ST_SnapToGrid(t.location, bounds.g))
          t.id,
          t.location,
          t.canonical_slug,
          t.name_en,
          t.prominence,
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
          c.district_slug,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT tr.slug, '|' ORDER BY tr.slug) || '|'
              FROM temple_traditions tt
              INNER JOIN traditions tr ON tr.id = tt.tradition_id
              WHERE tt.temple_id = c.id
            ),
            ''
          ) AS tradition_slugs,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT s.slug, '|' ORDER BY s.slug) || '|'
              FROM temple_settings ts
              INNER JOIN settings s ON s.id = ts.setting_id
              WHERE ts.temple_id = c.id
            ),
            ''
          ) AS setting_slugs,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT ft.slug, '|' ORDER BY ft.slug) || '|'
              FROM temple_facilities tf
              INNER JOIN facility_types ft ON ft.id = tf.facility_id
              WHERE tf.temple_id = c.id
                AND tf.status IN ('available', 'limited')
            ),
            ''
          ) AS facility_slugs
        FROM candidates c
        CROSS JOIN bounds
      )
      SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
    `
        : sql`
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
          d.slug AS district_slug,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT tr.slug, '|' ORDER BY tr.slug) || '|'
              FROM temple_traditions tt
              INNER JOIN traditions tr ON tr.id = tt.tradition_id
              WHERE tt.temple_id = t.id
            ),
            ''
          ) AS tradition_slugs,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT s.slug, '|' ORDER BY s.slug) || '|'
              FROM temple_settings ts
              INNER JOIN settings s ON s.id = ts.setting_id
              WHERE ts.temple_id = t.id
            ),
            ''
          ) AS setting_slugs,
          COALESCE(
            (
              SELECT '|' || string_agg(DISTINCT ft.slug, '|' ORDER BY ft.slug) || '|'
              FROM temple_facilities tf
              INNER JOIN facility_types ft ON ft.id = tf.facility_id
              WHERE tf.temple_id = t.id
                AND tf.status IN ('available', 'limited')
            ),
            ''
          ) AS facility_slugs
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
      )
      SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
    `;

    const result: any = await query.execute(db);
    const mvtBuffer: Buffer | undefined = result.rows?.[0]?.mvt;

    if (!mvtBuffer || mvtBuffer.length === 0) {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=604800",
          "Surrogate-Key": "catalog:all mvt:tiles",
        },
      });
    }

    // Compression is left to the platform (Next.js / Vercel). Gzipping here relied on a
    // hand-set Content-Encoding header, which Next 16.4 strips, so clients got gzip bytes
    // they could not parse as a tile.
    const body = mvtBuffer;
    const headers: Record<string, string> = {
      "Content-Type": "application/vnd.mapbox-vector-tile",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "Surrogate-Key": "catalog:all mvt:tiles",
    };

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers,
    });
  } catch (err: any) {
    console.error("MVT generation error:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { sql } from "kysely";

export const dynamic = "force-dynamic";

/**
 * Dynamic PostGIS Mapbox Vector Tile (MVT) Server
 * Route: /api/v1/tiles/[z]/[x]/[y]
 *
 * Supports Pan-India vector tile rendering of 50,000+ shrines with zero DOM overhead.
 * Filtering by:
 *  - era: all | ancient | medieval | pre_modern | contemporary_landmark
 *  - track: heritage_track_a | contemporary_track_b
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

  try {
    const db = getDb();

    // Query PostGIS for Mapbox Vector Tile
    let query;
    if (era && era !== "all") {
      query = sql`
        WITH mvtgeom AS (
          SELECT
            ST_AsMVTGeom(
              location,
              ST_TileEnvelope(${z}, ${x}, ${y}),
              4096,
              256,
              true
            ) AS geom,
            id,
            canonical_slug,
            name_en,
            name_te,
            prominence,
            shrine_type,
            era_category,
            admission_track,
            latitude,
            longitude,
            point_accuracy
          FROM temples
          WHERE location IS NOT NULL
            AND status = 'published'
            AND location && ST_TileEnvelope(${z}, ${x}, ${y})
            AND era_category = ${era}
        )
        SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
      `;
    } else if (track) {
      query = sql`
        WITH mvtgeom AS (
          SELECT
            ST_AsMVTGeom(
              location,
              ST_TileEnvelope(${z}, ${x}, ${y}),
              4096,
              256,
              true
            ) AS geom,
            id,
            canonical_slug,
            name_en,
            name_te,
            prominence,
            shrine_type,
            era_category,
            admission_track,
            latitude,
            longitude,
            point_accuracy
          FROM temples
          WHERE location IS NOT NULL
            AND status = 'published'
            AND location && ST_TileEnvelope(${z}, ${x}, ${y})
            AND admission_track = ${track}
        )
        SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
      `;
    } else {
      query = sql`
        WITH mvtgeom AS (
          SELECT
            ST_AsMVTGeom(
              location,
              ST_TileEnvelope(${z}, ${x}, ${y}),
              4096,
              256,
              true
            ) AS geom,
            id,
            canonical_slug,
            name_en,
            name_te,
            prominence,
            shrine_type,
            era_category,
            admission_track,
            latitude,
            longitude,
            point_accuracy
          FROM temples
          WHERE location IS NOT NULL
            AND status = 'published'
            AND location && ST_TileEnvelope(${z}, ${x}, ${y})
        )
        SELECT ST_AsMVT(mvtgeom.*, 'temples') AS mvt FROM mvtgeom;
      `;
    }

    const result: any = await query.execute(db);
    const mvtBuffer = result.rows?.[0]?.mvt;

    if (!mvtBuffer || mvtBuffer.length === 0) {
      // 204 No Content for empty tiles saves mobile bandwidth
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Cache-Control": "public, max-age=86400, s-maxage=604800",
          "Surrogate-Key": "catalog:all mvt:tiles",
        },
      });
    }

    return new NextResponse(mvtBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.mapbox-vector-tile",
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        "Surrogate-Key": "catalog:all mvt:tiles",
      },
    });
  } catch (err: any) {
    console.error("MVT generation error:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

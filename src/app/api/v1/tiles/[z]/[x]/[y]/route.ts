import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getTileCacheControl } from "@/lib/atlas/tile-filters";
import {
  buildTileMvtQuery,
  parseTileFilterParams,
} from "@/lib/atlas/tile-query";

export const dynamic = "force-dynamic";

/**
 * Dynamic PostGIS Mapbox Vector Tile (MVT) Server
 * Route: /api/v1/tiles/[z]/[x]/[y]
 *
 * Supports Pan-India vector tile rendering of 33,000+ shrines with zero DOM overhead.
 * Performance optimizations:
 *  - Low-zoom spatial thinning (z <= 7) via grid snap prioritizing flagship/standard shrines
 *  - Server-side tradition, setting, and facility EXISTS predicates applied before thinning
 *  - Minimal column payload matching what MapLibre layers actually read
 *  - Bounded CDN cache TTLs on filtered tile requests
 *  - Compression by the platform (Next.js / Vercel), not by this handler
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ z: string; x: string; y: string }> },
): Promise<NextResponse> {
  const { z: zStr, x: xStr, y: yStr } = await context.params;
  const z = parseInt(zStr, 10);
  const x = parseInt(xStr, 10);
  const y = parseInt(yStr, 10);

  if (
    Number.isNaN(z) ||
    Number.isNaN(x) ||
    Number.isNaN(y) ||
    z < 0 ||
    z > 18
  ) {
    return new NextResponse("Invalid tile coordinates", { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = parseTileFilterParams(searchParams);
  if (!parsed.ok) {
    return new NextResponse(parsed.error, { status: 400 });
  }

  const isFiltered =
    parsed.hasFacetFilters ||
    Boolean(parsed.filters.era) ||
    Boolean(parsed.filters.track);

  try {
    const db = getDb();
    const query = buildTileMvtQuery(z, x, y, parsed.filters);

    const result = await query.execute(db);
    const mvtBuffer: Buffer | null | undefined = result.rows?.[0]?.mvt;

    if (!mvtBuffer || mvtBuffer.length === 0) {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Cache-Control": getTileCacheControl(204, isFiltered),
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
      "Cache-Control": getTileCacheControl(200, isFiltered),
      "Surrogate-Key": "catalog:all mvt:tiles",
    };

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers,
    });
  } catch (err: unknown) {
    console.error("MVT generation error:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { getDb } from "../../src/lib/db";
import { GET as GET_tile } from "../../src/app/api/v1/tiles/[z]/[x]/[y]/route";

// Slippy-map tile coordinates covering Srisailam / Andhra Pradesh (lat 16.074, lng 78.8683)
function lonLatToTile(
  lng: number,
  lat: number,
  z: number,
): { x: number; y: number } {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  );
  return { x, y };
}

const AP_LOW_ZOOM = { z: 6, ...lonLatToTile(78.8683, 16.074, 6) };
const AP_HIGH_ZOOM = { z: 10, ...lonLatToTile(78.8683, 16.074, 10) };

async function fetchTile(
  coords: { z: number; x: number; y: number },
  query = "",
): Promise<{ status: number; contentType: string | null; byteLength: number }> {
  const url = `http://localhost:3000/api/v1/tiles/${coords.z}/${coords.x}/${coords.y}${query}`;
  const res = await GET_tile(new NextRequest(url), {
    params: Promise.resolve({
      z: String(coords.z),
      x: String(coords.x),
      y: String(coords.y),
    }),
  });
  const buf = await res.arrayBuffer();
  return {
    status: res.status,
    contentType: res.headers.get("content-type"),
    byteLength: buf.byteLength,
  };
}

describe("GET /api/v1/tiles/[z]/[x]/[y] server-side filter parity (database)", () => {
  let dbAvailable = false;

  before(async () => {
    try {
      const db = getDb();
      await db.selectFrom("states").select("id").limit(1).execute();
      dbAvailable = true;
    } catch {
      dbAvailable = false;
    }
  });

  function needDb(t: { skip?: (reason?: string) => void }): boolean {
    if (!dbAvailable) {
      t.skip?.("DB not available");
      return true;
    }
    return false;
  }

  it("filters by single tradition, setting, and facility parameters", async (t) => {
    if (needDb(t)) return;

    const unfiltered = await fetchTile(AP_LOW_ZOOM);
    assert.equal(unfiltered.status, 200);
    assert.equal(unfiltered.contentType, "application/vnd.mapbox-vector-tile");
    assert.ok(unfiltered.byteLength > 0);

    const byTradition = await fetchTile(AP_LOW_ZOOM, "?tradition=shiva");
    assert.equal(byTradition.status, 200);
    assert.ok(byTradition.byteLength > 0);

    const bySetting = await fetchTile(AP_LOW_ZOOM, "?setting=hill");
    assert.equal(bySetting.status, 200);
    assert.ok(bySetting.byteLength > 0);

    const unknownTradition = await fetchTile(
      AP_LOW_ZOOM,
      "?tradition=no-such-tradition",
    );
    assert.equal(unknownTradition.status, 400);

    const unknownFacility = await fetchTile(
      AP_LOW_ZOOM,
      "?facility=no-such-facility",
    );
    assert.equal(unknownFacility.status, 400);
  });

  it("filters by combined tradition, setting, and state at both low zoom (z <= 7) and high zoom (z >= 8)", async (t) => {
    if (needDb(t)) return;

    const lowZoom = await fetchTile(
      AP_LOW_ZOOM,
      "?state=andhra-pradesh&tradition=shiva&setting=hill",
    );
    assert.equal(lowZoom.status, 200);
    assert.ok(lowZoom.byteLength > 0);

    // Srisailam (lat 16.0744, lng 78.8683) is seeded with tradition=shiva and setting=forest.
    const highZoomMatch = await fetchTile(
      AP_HIGH_ZOOM,
      "?state=andhra-pradesh&tradition=shiva&setting=forest",
    );
    assert.equal(highZoomMatch.status, 200);
    assert.ok(highZoomMatch.byteLength > 0);

    const highZoomNonMatch = await fetchTile(
      AP_HIGH_ZOOM,
      "?state=andhra-pradesh&tradition=shiva&setting=hill",
    );
    assert.equal(highZoomNonMatch.status, 204);

    const combinedFacility = await fetchTile(
      AP_LOW_ZOOM,
      "?tradition=shiva&setting=hill&facility=annadanam",
    );
    assert.ok(
      combinedFacility.status === 200 || combinedFacility.status === 204,
      `expected 200 or 204, got ${combinedFacility.status}`,
    );
  });
});

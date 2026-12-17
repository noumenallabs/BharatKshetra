import { describe, it } from "node:test";
import assert from "node:assert";
import { NextRequest } from "next/server";
import { GET as getMvtTile } from "../../src/app/api/v1/tiles/[z]/[x]/[y]/route";
import { GET_temples } from "../../src/lib/api/public-handlers";

// Needs a migrated, seeded database (DATABASE_URL). Run with `pnpm test:integration`.

// Tile covering Andhra Pradesh / South India at z=5 (x=23, y=14) and z=8 (x=184, y=116)
const LOW_ZOOM = { z: "5", x: "23", y: "14" };
const HIGH_ZOOM = { z: "8", x: "184", y: "116" };

describe("GET /api/v1/tiles/[z]/[x]/[y] server-side filtering (database)", () => {
  it("preserves long Cache-Control headers on unfiltered overview tiles", async () => {
    const req = new NextRequest(
      `http://localhost:3000/api/v1/tiles/${LOW_ZOOM.z}/${LOW_ZOOM.x}/${LOW_ZOOM.y}`,
    );
    const res = await getMvtTile(req, { params: Promise.resolve(LOW_ZOOM) });
    assert.ok(res.status === 200 || res.status === 204);
    const cacheControl = res.headers.get("cache-control") ?? "";
    assert.ok(
      cacheControl.includes("s-maxage=86400") ||
        cacheControl.includes("s-maxage=604800"),
      `expected long CDN TTL on unfiltered tile, got ${cacheControl}`,
    );
  });

  it("applies bounded Cache-Control headers and filters at both low zoom (z<=7) and high zoom (z>=8)", async () => {
    for (const coords of [LOW_ZOOM, HIGH_ZOOM]) {
      const req = new NextRequest(
        `http://localhost:3000/api/v1/tiles/${coords.z}/${coords.x}/${coords.y}?tradition=shiva&setting=hill`,
      );
      const res = await getMvtTile(req, { params: Promise.resolve(coords) });
      assert.ok(
        res.status === 200 || res.status === 204,
        `expected 200 or 204 at z=${coords.z}, got ${res.status}`,
      );
      const cacheControl = res.headers.get("cache-control") ?? "";
      assert.ok(
        cacheControl.includes("s-maxage=1800"),
        `expected bounded CDN TTL on filtered tile, got ${cacheControl}`,
      );
      if (res.status === 200) {
        assert.strictEqual(
          res.headers.get("content-type"),
          "application/vnd.mapbox-vector-tile",
        );
      }
    }
  });

  it("returns HTTP 204 when no published temple matches the active filter combination", async () => {
    // Ocean tile far from India (z=5, x=0, y=0) with active filters guarantees zero matches.
    const req = new NextRequest(
      "http://localhost:3000/api/v1/tiles/5/0/0?tradition=shiva&facility=step_free_approach",
    );
    const res = await getMvtTile(req, {
      params: Promise.resolve({ z: "5", x: "0", y: "0" }),
    });
    assert.strictEqual(res.status, 204);
    assert.strictEqual(
      res.headers.get("cache-control"),
      "public, max-age=300, s-maxage=1800",
    );
  });

  it("returns HTTP 400 for invalid filter slugs without querying PostGIS", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/tiles/5/23/14?tradition=invalid_tradition",
    );
    const res = await getMvtTile(req, { params: Promise.resolve(LOW_ZOOM) });
    assert.strictEqual(res.status, 400);
  });

  it("aligns GET /api/v1/temples facility filtering so every returned item has the requested facility", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/temples?facility=annadanam&limit=20",
      { headers: { "x-request-id": "req-fac-filter-1" } },
    );
    const res = await GET_temples(req);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    for (const item of json.items) {
      assert.ok(
        Array.isArray(item.features) && item.features.includes("annadanam"),
        `expected temple ${item.slug} to include annadanam in features`,
      );
    }
  });
});

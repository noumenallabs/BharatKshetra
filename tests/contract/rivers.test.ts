import { describe, it } from "node:test";
import assert from "node:assert";
import { GET_river, GET_rivers } from "@/lib/api/public-handlers";

describe("GET /api/v1/rivers (static lines, no database)", () => {
  it("returns every sacred river as a GeoJSON line", async () => {
    const res = await GET_rivers(
      new Request("http://localhost:3000/api/v1/rivers", {
        headers: { "x-request-id": "req-rivers-1" },
      }),
    );
    assert.strictEqual(res.status, 200);
    assert.ok(res.headers.get("etag"));
    assert.strictEqual(res.headers.get("x-request-id"), "req-rivers-1");
    const json = await res.json();
    assert.strictEqual(json.type, "FeatureCollection");
    const slugs = json.features.map(
      (f: { properties: { slug: string } }) => f.properties.slug,
    );
    for (const slug of ["ganga", "yamuna", "godavari", "krishna", "kaveri"]) {
      assert.ok(slugs.includes(slug), `${slug} must be listed`);
    }
    for (const f of json.features) {
      assert.strictEqual(f.geometry.type, "LineString");
      assert.ok(f.geometry.coordinates.length > 20);
      assert.ok(f.properties.lengthKm > 100);
      assert.ok(["sea", "confluence"].includes(f.properties.mouthKind));
    }
  });
});

describe("GET /api/v1/rivers/{riverSlug}: unknown river (no database)", () => {
  it("returns a 404 envelope", async () => {
    const res = await GET_river(
      new Request("http://localhost:3000/api/v1/rivers/not-a-river", {
        headers: { "x-request-id": "req-river-404" },
      }),
      { params: Promise.resolve({ riverSlug: "not-a-river" }) },
    );
    assert.strictEqual(res.status, 404);
    const json = await res.json();
    assert.strictEqual(json.error.code, "NOT_FOUND");
    assert.strictEqual(json.error.requestId, "req-river-404");
  });
});

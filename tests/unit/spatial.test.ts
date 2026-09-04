import { describe, it } from "node:test";
import assert from "node:assert";
import { parseBBox, validateCoordinates } from "@/lib/db/spatial";

describe("PostGIS Spatial Helpers", () => {
  it("validates coordinates correctly within WGS84 bounds", () => {
    assert.strictEqual(validateCoordinates(80.12, 16.30), true);
    assert.strictEqual(validateCoordinates(0, 0), true);
    assert.strictEqual(validateCoordinates(-180, -90), true);
    assert.strictEqual(validateCoordinates(180, 90), true);

    // Invalid bounds
    assert.strictEqual(validateCoordinates(181, 20), false);
    assert.strictEqual(validateCoordinates(-181, 20), false);
    assert.strictEqual(validateCoordinates(80, 91), false);
    assert.strictEqual(validateCoordinates(80, -91), false);
    assert.strictEqual(validateCoordinates(NaN, 16), false);
  });

  it("parses valid bounding box strings", () => {
    const apBBox = "76.75,12.62,84.78,19.91";
    const parsed = parseBBox(apBBox);

    assert.ok(parsed);
    assert.strictEqual(parsed.minLng, 76.75);
    assert.strictEqual(parsed.minLat, 12.62);
    assert.strictEqual(parsed.maxLng, 84.78);
    assert.strictEqual(parsed.maxLat, 19.91);
  });

  it("rejects malformed or invalid bounding box strings", () => {
    assert.strictEqual(parseBBox(null), null);
    assert.strictEqual(parseBBox(""), null);
    assert.strictEqual(parseBBox("76.75,12.62"), null);
    assert.strictEqual(parseBBox("abc,12.62,84.78,19.91"), null);
    // Inverted bounds (minLng > maxLng)
    assert.strictEqual(parseBBox("85.0,12.62,80.0,19.91"), null);
    // Inverted bounds (minLat > maxLat)
    assert.strictEqual(parseBBox("76.75,20.0,84.78,15.0"), null);
  });
});

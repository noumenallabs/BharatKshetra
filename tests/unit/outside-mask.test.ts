import { describe, it } from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { buildOutsideMask } from "../../src/lib/atlas/outside-mask";

describe("outside-India mask", () => {
  it("cuts every part of India out of a world polygon", () => {
    const india = JSON.parse(
      readFileSync("public/tiles/india-soi-polygon.geojson", "utf8"),
    );
    const parts = india.features[0].geometry.coordinates.length;
    const mask = buildOutsideMask(india);
    assert.ok(mask);
    assert.equal(mask.geometry.type, "Polygon");
    // The world ring, then one hole per part of India (mainland and islands).
    assert.equal(mask.geometry.coordinates.length, 1 + parts);
    assert.deepEqual(mask.geometry.coordinates[0][0], [-180, -85]);
  });

  it("returns null for anything that is not a polygon", () => {
    assert.equal(buildOutsideMask(null), null);
    assert.equal(
      buildOutsideMask({ type: "Feature", geometry: { type: "Point" } }),
      null,
    );
  });
});

import { describe, it } from "node:test";
import assert from "node:assert";
import { parseNear } from "@/lib/repositories/temple-repository";

describe("parseNear (GET /api/v1/temples near= parameter)", () => {
  it("parses a valid lat,lng pair", () => {
    assert.deepStrictEqual(parseNear("16.074,78.8683"), { lat: 16.074, lng: 78.8683 });
    assert.deepStrictEqual(parseNear(" -90 , -180 "), { lat: -90, lng: -180 });
    assert.deepStrictEqual(parseNear("90,180"), { lat: 90, lng: 180 });
    assert.deepStrictEqual(parseNear("+12.5,.5"), { lat: 12.5, lng: 0.5 });
  });

  it("rejects out-of-range coordinates", () => {
    assert.strictEqual(parseNear("90.001,0"), null);
    assert.strictEqual(parseNear("-90.5,0"), null);
    assert.strictEqual(parseNear("0,180.1"), null);
    assert.strictEqual(parseNear("0,-181"), null);
  });

  it("rejects malformed values", () => {
    for (const raw of ["", "16.07", "16,78,1", "a,b", "16.07,", ",78.8", "1e3,2", "NaN,1", "Infinity,1", "16.0 7,78"]) {
      assert.strictEqual(parseNear(raw), null, `expected null for ${JSON.stringify(raw)}`);
    }
  });

  it("returns null for missing input", () => {
    assert.strictEqual(parseNear(null), null);
    assert.strictEqual(parseNear(undefined), null);
  });
});

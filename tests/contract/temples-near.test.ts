import { describe, it } from "node:test";
import assert from "node:assert";
import { GET_temples } from "@/lib/api/public-handlers";

const SRISAILAM = "16.074,78.8683";

describe("GET /api/v1/temples proximity search: validation (no database)", () => {
  it("returns a 400 validation envelope for an invalid near value", async () => {
    for (const near of ["91,78", "16.07", "abc,def", "16,181"]) {
      const req = new Request(`http://localhost:3000/api/v1/temples?near=${encodeURIComponent(near)}`, {
        headers: { "x-request-id": `req-near-bad-${near}` },
      });
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 400, `near=${near} must be rejected`);
      const json = await res.json();
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors.near, "fieldErrors.near must be set");
      assert.strictEqual(json.error.requestId, `req-near-bad-${near}`);
    }
  });

  it("returns a 400 when sort=distance is requested without near", async () => {
    const req = new Request("http://localhost:3000/api/v1/temples?sort=distance", {
      headers: { "x-request-id": "req-near-sort-1" },
    });
    const res = await GET_temples(req);
    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.ok(json.error.fieldErrors.sort);
  });

});

import { describe, it } from "node:test";
import assert from "node:assert";
import { GET_temples } from "@/lib/api/public-handlers";

const SRISAILAM = "16.074,78.8683";

describe("GET /api/v1/temples proximity search (near / sort=distance)", () => {
  it("orders by distance ascending and adds distanceKm to each item when near is given", async () => {
    const req = new Request(`http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=5`, {
      headers: { "x-request-id": "req-near-order-1" },
    });
    const res = await GET_temples(req);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("x-request-id"), "req-near-order-1");

    const json = await res.json();
    assert.ok(json.items.length > 0, "expected seeded temples");
    let prev = -Infinity;
    for (const item of json.items) {
      assert.strictEqual(typeof item.distanceKm, "number", "distanceKm must be a number");
      assert.ok(item.distanceKm >= prev, "distances must be non-decreasing");
      // 2-decimal rounding
      assert.strictEqual(Math.round(item.distanceKm * 100) / 100, item.distanceKm);
      prev = item.distanceKm;
    }
    // Srisailam itself is the nearest seeded record.
    assert.ok(json.items[0].distanceKm < 5, `nearest should be within 5 km, got ${json.items[0].distanceKm}`);
  });

  it("omits distanceKm when near is not given", async () => {
    const req = new Request("http://localhost:3000/api/v1/temples?limit=3", {
      headers: { "x-request-id": "req-near-absent-1" },
    });
    const res = await GET_temples(req);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    for (const item of json.items) {
      assert.strictEqual("distanceKm" in item, false);
    }
  });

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

  it("paginates distance ordering with a keyset cursor without repeats", async () => {
    const first = await (await GET_temples(new Request(`http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=3`))).json();
    assert.strictEqual(first.hasMore, true);
    assert.ok(first.nextCursor, "distance pages must carry a cursor");
    const second = await (
      await GET_temples(new Request(`http://localhost:3000/api/v1/temples?near=${SRISAILAM}&limit=3&cursor=${encodeURIComponent(first.nextCursor)}`))
    ).json();
    const firstIds = new Set(first.items.map((i: { id: string }) => i.id));
    for (const item of second.items) {
      assert.ok(!firstIds.has(item.id), "second page must not repeat first-page items");
      assert.ok(item.distanceKm >= first.items[first.items.length - 1].distanceKm);
    }
  });

  it("returns 400 for a malformed cursor under sort=distance", async () => {
    const bogus = Buffer.from(JSON.stringify({ name: "x", id: "y" })).toString("base64");
    const res = await GET_temples(new Request(`http://localhost:3000/api/v1/temples?near=${SRISAILAM}&cursor=${encodeURIComponent(bogus)}`));
    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
  });
});

import { describe, it } from "node:test";
import assert from "node:assert";
import { GET as GET_sources } from "@/app/api/v1/sources/route";
import { GET as GET_media } from "@/app/api/v1/media/route";
import { GET_search, GET_temples } from "@/lib/api/public-handlers";

describe("Public API Contract & Section 13.1 Compliance", () => {
  it("decommissions public /api/v1/sources returning Section 13.1 404 error envelope", async () => {
    const req = new Request("http://localhost:3000/api/v1/sources", {
      headers: { "x-request-id": "req-test-sources-1" },
    });

    const res = await GET_sources(req);
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.headers.get("x-request-id"), "req-test-sources-1");

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "NOT_FOUND");
    assert.strictEqual(json.error.requestId, "req-test-sources-1");
  });

  it("decommissions public /api/v1/media returning Section 13.1 404 error envelope", async () => {
    const req = new Request("http://localhost:3000/api/v1/media", {
      headers: { "x-request-id": "req-test-media-1" },
    });

    const res = await GET_media(req);
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.headers.get("x-request-id"), "req-test-media-1");

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "NOT_FOUND");
    assert.strictEqual(json.error.requestId, "req-test-media-1");
  });

  it("returns empty result on empty search query without database connection", async () => {
    const req = new Request("http://localhost:3000/api/v1/search?q=", {
      headers: { "x-request-id": "req-test-search-1" },
    });

    const res = await GET_search(req);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("x-request-id"), "req-test-search-1");
    assert.ok(res.headers.get("etag"));

    const json = await res.json();
    assert.deepStrictEqual(json.results, []);
    assert.strictEqual(json.query, "");
  });

  it("returns Section 13.1 validation error envelope when search query exceeds 100 characters", async () => {
    const longQuery = "a".repeat(101);
    const req = new Request(`http://localhost:3000/api/v1/search?q=${longQuery}`, {
      headers: { "x-request-id": "req-test-search-2" },
    });

    const res = await GET_search(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.strictEqual(json.error.requestId, "req-test-search-2");
    assert.ok(json.error.fieldErrors);
  });

  it("validates query parameters in GET_temples and returns fieldErrors on invalid params", async () => {
    const req = new Request("http://localhost:3000/api/v1/temples?limit=invalid_number", {
      headers: { "x-request-id": "req-test-temples-1" },
    });

    const res = await GET_temples(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.strictEqual(json.error.requestId, "req-test-temples-1");
  });
});

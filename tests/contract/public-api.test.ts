import { describe, it } from "node:test";
import assert from "node:assert";
import { GET as GET_sources } from "@/app/api/v1/sources/route";
import { GET as GET_media } from "@/app/api/v1/media/route";
import { GET_search, GET_temples } from "@/lib/api/public-handlers";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { encodeSearchCursor } from "@/lib/search/search-cursor";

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

  it("forwards setting, type, cursor, and limit to publicCatalogService.search", async () => {
    const origSearch = publicCatalogService.search;
    let capturedArgs: unknown[] = [];
    const cursor = encodeSearchCursor(20);
    publicCatalogService.search = async (...args) => {
      capturedArgs = args;
      return {
        query: "srisailam",
        results: [
          {
            id: "0199e0d2-0000-7000-8000-000000000001",
            kind: "temple",
            slug: "srisailam-mallikarjuna",
            title: "Bhramaramba Mallikarjuna Swamy Temple",
            subtitle: "Srisailam • Nandyal • Andhra Pradesh",
            districtSlug: "nandyal",
            districtName: "Nandyal",
            stateSlug: "andhra-pradesh",
            setting: "hill",
            settings: ["hill"],
            deity: "Shaiva",
          },
        ],
        nextCursor: encodeSearchCursor(40),
      };
    };

    try {
      const req = new Request(
        `http://localhost:3000/api/v1/search?q=srisailam&type=temple&setting=Hill&limit=20&cursor=${cursor}`,
        { headers: { "x-request-id": "req-test-search-3" } },
      );
      const res = await GET_search(req);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers.get("x-request-id"), "req-test-search-3");

      const json = await res.json();
      assert.strictEqual(json.results.length, 1);
      assert.strictEqual(json.results[0].setting, "hill");
      assert.strictEqual(json.results[0].deity, "Shaiva");
      assert.strictEqual(json.nextCursor, encodeSearchCursor(40));

      assert.strictEqual(capturedArgs[0], "srisailam");
      assert.strictEqual(capturedArgs[1], "en");
      assert.deepStrictEqual(capturedArgs[2], {
        limit: 20,
        stateSlug: undefined,
        type: "temple",
        setting: "hill",
        cursor,
      });
    } finally {
      publicCatalogService.search = origSearch;
    }
  });

  it("allows setting-only search queries without q", async () => {
    const origSearch = publicCatalogService.search;
    let called = false;
    publicCatalogService.search = async (q, _locale, opts) => {
      called = true;
      assert.strictEqual(q, "");
      assert.strictEqual(opts?.setting, "hill");
      return { query: "", results: [], nextCursor: null };
    };

    try {
      const req = new Request("http://localhost:3000/api/v1/search?setting=hill", {
        headers: { "x-request-id": "req-test-search-setting-only" },
      });
      const res = await GET_search(req);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(called, true);
    } finally {
      publicCatalogService.search = origSearch;
    }
  });

  it("rejects malformed cursor, invalid type, invalid setting, invalid tradition, and out-of-range limit with HTTP 400", async () => {
    const cases = [
      { url: "http://localhost:3000/api/v1/search?q=shiva&cursor=not-a-cursor!!!", field: "cursor" },
      { url: "http://localhost:3000/api/v1/search?q=shiva&type=invalid", field: "type" },
      { url: "http://localhost:3000/api/v1/search?q=shiva&setting=../bad", field: "setting" },
      { url: "http://localhost:3000/api/v1/search?q=shiva&tradition=../bad", field: "tradition" },
      { url: "http://localhost:3000/api/v1/search?q=shiva&limit=999", field: "limit" },
    ];

    for (const c of cases) {
      const req = new Request(c.url, {
        headers: { "x-request-id": `req-test-search-invalid-${c.field}` },
      });
      const res = await GET_search(req);
      assert.strictEqual(res.status, 400, `expected 400 for ${c.field}`);
      const json = await res.json();
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors?.[c.field], `expected fieldErrors.${c.field}`);
    }
  });

  it("allows tradition-only and state-only search queries without q", async () => {
    const origSearch = publicCatalogService.search;
    const seen: Array<{ q: string; tradition?: string; stateSlug?: string }> = [];
    publicCatalogService.search = async (q, _locale, opts) => {
      seen.push({
        q,
        tradition: opts?.tradition,
        stateSlug: opts?.stateSlug,
      });
      return { query: q, results: [], nextCursor: null };
    };

    try {
      const resTrad = await GET_search(
        new Request("http://localhost:3000/api/v1/search?tradition=Shiva", {
          headers: { "x-request-id": "req-test-search-tradition-only" },
        }),
      );
      assert.strictEqual(resTrad.status, 200);

      const resState = await GET_search(
        new Request("http://localhost:3000/api/v1/search?state=andhra-pradesh", {
          headers: { "x-request-id": "req-test-search-state-only" },
        }),
      );
      assert.strictEqual(resState.status, 200);

      assert.deepStrictEqual(seen, [
        { q: "", tradition: "shiva", stateSlug: undefined },
        { q: "", tradition: undefined, stateSlug: "andhra-pradesh" },
      ]);
    } finally {
      publicCatalogService.search = origSearch;
    }
  });
});

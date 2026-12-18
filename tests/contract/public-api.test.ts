import { describe, it } from "node:test";
import assert from "node:assert";
import { GET as GET_sources } from "@/app/api/v1/sources/route";
import { GET as GET_media } from "@/app/api/v1/media/route";
import { GET_search, GET_temples } from "@/lib/api/public-handlers";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { encodeSearchCursor } from "@/lib/search/pagination";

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
    const req = new Request(
      `http://localhost:3000/api/v1/search?q=${longQuery}`,
      {
        headers: { "x-request-id": "req-test-search-2" },
      },
    );

    const res = await GET_search(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.strictEqual(json.error.requestId, "req-test-search-2");
    assert.ok(json.error.fieldErrors);
  });

  it("validates query parameters in GET_temples and returns fieldErrors on invalid params", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/temples?limit=invalid_number",
      {
        headers: { "x-request-id": "req-test-temples-1" },
      },
    );

    const res = await GET_temples(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.ok(json.error);
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.strictEqual(json.error.requestId, "req-test-temples-1");
  });

  it("validates invalid limit, offset, and cursor params on GET_search", async () => {
    const badCases = [
      {
        url: "http://localhost:3000/api/v1/search?q=shiva&limit=0",
        field: "limit",
      },
      {
        url: "http://localhost:3000/api/v1/search?q=shiva&offset=-1",
        field: "offset",
      },
      {
        url: "http://localhost:3000/api/v1/search?q=shiva&cursor=not-valid!!",
        field: "cursor",
      },
    ];

    for (const c of badCases) {
      const req = new Request(c.url, {
        headers: { "x-request-id": `req-search-bad-${c.field}` },
      });
      const res = await GET_search(req);
      assert.strictEqual(res.status, 400);
      const json = await res.json();
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors[c.field]);
    }
  });

  it("forwards bounded limit, offset, and cursor to publicCatalogService.search and returns totalCount, nextCursor, and temple metadata", async () => {
    const origSearch = publicCatalogService.search;
    const captured: Array<{ query: string; locale: string; options: unknown }> =
      [];
    const cursor20 = encodeSearchCursor(20);

    publicCatalogService.search = async (
      query,
      locale = "en",
      options = {},
    ) => {
      captured.push({ query, locale, options });
      return {
        query,
        results: [
          {
            id: "t-1",
            kind: "temple",
            slug: "mallikarjuna-swamy",
            title: "Mallikarjuna Swamy Temple",
            subtitle: "Srisailam • Nandyal • Andhra Pradesh",
            districtSlug: "nandyal",
            stateSlug: "andhra-pradesh",
            deity: "Shaiva",
            setting: "Hill / Mountain Sanctuary",
            settings: ["Hill / Mountain Sanctuary"],
          },
        ],
        nextCursor: encodeSearchCursor(40),
        totalCount: 64,
      };
    };

    try {
      const req = new Request(
        `http://localhost:3000/api/v1/search?q=Shiva&limit=100&cursor=${cursor20}`,
        { headers: { "x-request-id": "req-search-page-2" } },
      );
      const res = await GET_search(req);
      assert.strictEqual(res.status, 200);
      const json = await res.json();
      assert.strictEqual(json.totalCount, 64);
      assert.strictEqual(json.nextCursor, encodeSearchCursor(40));
      assert.strictEqual(json.results[0].deity, "Shaiva");
      assert.strictEqual(json.results[0].setting, "Hill / Mountain Sanctuary");
      assert.deepStrictEqual(json.results[0].settings, [
        "Hill / Mountain Sanctuary",
      ]);

      assert.strictEqual(captured.length, 1);
      assert.deepStrictEqual(captured[0].options, {
        limit: 50,
        offset: undefined,
        cursor: cursor20,
        stateSlug: undefined,
      });
    } finally {
      publicCatalogService.search = origSearch;
    }
  });
});

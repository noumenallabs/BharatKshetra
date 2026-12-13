import { after, before, describe, it } from "node:test";
import assert from "node:assert";
import {
  GET_state,
  GET_district,
  GET_temples,
  GET_temple,
  GET_search,
  GET_routes,
  GET_route,
  POST_corrections,
} from "@/lib/api/public-handlers";
import { GET as GET_sources } from "@/app/api/v1/sources/route";
import { GET as GET_media } from "@/app/api/v1/media/route";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

// These mocked transport tests use process-local rate limiting. Real writes
// and the PostgreSQL bucket are exercised by integration/correction-queue.
const databaseUrl = process.env.DATABASE_URL;
before(() => {
  delete process.env.DATABASE_URL;
});
after(() => {
  if (databaseUrl !== undefined) process.env.DATABASE_URL = databaseUrl;
});

describe("Adversarial Contract Testing Suite - Milestone M1", () => {
  // ── 1. Section 13.1 Error Envelope Adherence ────────────────────────────────

  describe("1. Section 13.1 Error Envelope Adherence Across Failure Modes", () => {
    it("returns Section 13.1 404 error envelope when state is not found", async () => {
      const origGetState = publicCatalogService.getState;
      publicCatalogService.getState = async () => null;

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/states/non-existent-state",
          {
            headers: { "x-request-id": "req-state-404" },
          },
        );
        const res = await GET_state(req, {
          params: Promise.resolve({ stateSlug: "non-existent-state" }),
        });

        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.headers.get("x-request-id"), "req-state-404");

        const json = await res.json();
        assert.ok(json.error, "Envelope must contain error object");
        assert.strictEqual(json.error.code, "NOT_FOUND");
        assert.strictEqual(typeof json.error.message, "string");
        assert.strictEqual(json.error.requestId, "req-state-404");
      } finally {
        publicCatalogService.getState = origGetState;
      }
    });

    it("returns Section 13.1 404 error envelope when district is not found", async () => {
      const origGetDistrict = publicCatalogService.getDistrict;
      publicCatalogService.getDistrict = async () => null;

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/districts/non-existent-district",
          {
            headers: { "x-request-id": "req-district-404" },
          },
        );
        const res = await GET_district(req, {
          params: Promise.resolve({ districtSlug: "non-existent-district" }),
        });

        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.headers.get("x-request-id"), "req-district-404");

        const json = await res.json();
        assert.ok(json.error);
        assert.strictEqual(json.error.code, "NOT_FOUND");
        assert.strictEqual(typeof json.error.message, "string");
        assert.strictEqual(json.error.requestId, "req-district-404");
      } finally {
        publicCatalogService.getDistrict = origGetDistrict;
      }
    });

    it("returns Section 13.1 404 error envelope when temple is not found or unpublished", async () => {
      const origGetTemple = publicCatalogService.getTemple;
      publicCatalogService.getTemple = async () => null;

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/temples/unknown-temple",
          {
            headers: { "x-request-id": "req-temple-404" },
          },
        );
        const res = await GET_temple(req, {
          params: Promise.resolve({ templeSlug: "unknown-temple" }),
        });

        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.headers.get("x-request-id"), "req-temple-404");

        const json = await res.json();
        assert.ok(json.error);
        assert.strictEqual(json.error.code, "NOT_FOUND");
        assert.strictEqual(typeof json.error.message, "string");
        assert.strictEqual(json.error.requestId, "req-temple-404");
      } finally {
        publicCatalogService.getTemple = origGetTemple;
      }
    });

    it("returns Section 13.1 404 error envelope when sacred route is not found", async () => {
      const origGetRoute = publicCatalogService.getRoute;
      publicCatalogService.getRoute = async () => null;

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/routes/unknown-route",
          {
            headers: { "x-request-id": "req-route-404" },
          },
        );
        const res = await GET_route(req, {
          params: Promise.resolve({ routeSlug: "unknown-route" }),
        });

        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.headers.get("x-request-id"), "req-route-404");

        const json = await res.json();
        assert.ok(json.error);
        assert.strictEqual(json.error.code, "NOT_FOUND");
        assert.strictEqual(typeof json.error.message, "string");
        assert.strictEqual(json.error.requestId, "req-route-404");
      } finally {
        publicCatalogService.getRoute = origGetRoute;
      }
    });

    it("returns Section 13.1 400 VALIDATION_ERROR on invalid search query (>100 characters)", async () => {
      const longQuery = "k".repeat(101);
      const req = new Request(
        `http://localhost:3000/api/v1/search?q=${longQuery}`,
        {
          headers: { "x-request-id": "req-search-400" },
        },
      );

      const res = await GET_search(req);
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.headers.get("x-request-id"), "req-search-400");

      const json = await res.json();
      assert.ok(json.error);
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors);
      assert.ok(json.error.fieldErrors.q);
      assert.strictEqual(json.error.requestId, "req-search-400");
    });

    it("returns Section 13.1 400 VALIDATION_ERROR on invalid GET_temples query parameters", async () => {
      const req = new Request(
        "http://localhost:3000/api/v1/temples?limit=invalid_limit&order=sideways",
        {
          headers: { "x-request-id": "req-temple-validation-1" },
        },
      );

      const res = await GET_temples(req);
      assert.strictEqual(res.status, 400);
      assert.strictEqual(
        res.headers.get("x-request-id"),
        "req-temple-validation-1",
      );

      const json = await res.json();
      assert.ok(json.error);
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors);
      assert.ok(json.error.fieldErrors.limit || json.error.fieldErrors.order);
      assert.strictEqual(json.error.requestId, "req-temple-validation-1");
    });

    it("returns Section 13.1 400 VALIDATION_ERROR on invalid POST_corrections payload", async () => {
      const req = new Request("http://localhost:3000/api/v1/corrections", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-id": "req-corr-validation-1",
        },
        body: JSON.stringify({
          templeName: "",
          submittedBy: "",
          email: "invalid-email-format",
          category: "invalid_category",
          proposedChanges: "short",
        }),
      });

      const res = await POST_corrections(req);
      assert.strictEqual(res.status, 400);
      assert.strictEqual(
        res.headers.get("x-request-id"),
        "req-corr-validation-1",
      );

      const json = await res.json();
      assert.ok(json.error);
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors);
      assert.strictEqual(json.error.requestId, "req-corr-validation-1");
    });

    it("returns Section 13.1 500 INTERNAL_ERROR on malformed JSON body in POST_corrections", async () => {
      const req = new Request("http://localhost:3000/api/v1/corrections", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-id": "req-corr-malformed-json",
        },
        body: "NOT_VALID_JSON{{{",
      });

      const res = await POST_corrections(req);
      assert.strictEqual(res.status, 500);
      assert.strictEqual(
        res.headers.get("x-request-id"),
        "req-corr-malformed-json",
      );

      const json = await res.json();
      assert.ok(json.error);
      assert.strictEqual(json.error.code, "INTERNAL_ERROR");
      assert.strictEqual(json.error.requestId, "req-corr-malformed-json");
    });
  });

  // ── 2. x-request-id Header & Body Correlation ───────────────────────────────

  describe("2. x-request-id Header Presence and Propagation", () => {
    it("preserves client-provided x-request-id across successful and error responses", async () => {
      const customRequestId = "client-trace-id-abc-123";

      // 1. GET_search with empty query
      const reqSearch = new Request("http://localhost:3000/api/v1/search?q=", {
        headers: { "x-request-id": customRequestId },
      });
      const resSearch = await GET_search(reqSearch);
      assert.strictEqual(
        resSearch.headers.get("x-request-id"),
        customRequestId,
      );

      // 2. GET_sources decommissioned route
      const reqSources = new Request("http://localhost:3000/api/v1/sources", {
        headers: { "x-request-id": customRequestId },
      });
      const resSources = await GET_sources(reqSources);
      assert.strictEqual(
        resSources.headers.get("x-request-id"),
        customRequestId,
      );
      const jsonSources = await resSources.json();
      assert.strictEqual(jsonSources.error.requestId, customRequestId);

      // 3. GET_media decommissioned route
      const reqMedia = new Request("http://localhost:3000/api/v1/media", {
        headers: { "x-request-id": customRequestId },
      });
      const resMedia = await GET_media(reqMedia);
      assert.strictEqual(resMedia.headers.get("x-request-id"), customRequestId);
      const jsonMedia = await resMedia.json();
      assert.strictEqual(jsonMedia.error.requestId, customRequestId);
    });

    it("auto-generates valid UUIDv7/UUID x-request-id header when client does not provide one", async () => {
      const req = new Request("http://localhost:3000/api/v1/sources");
      const res = await GET_sources(req);

      const resRequestId = res.headers.get("x-request-id");
      assert.ok(resRequestId, "x-request-id header must be generated");
      assert.match(
        resRequestId,
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        "Generated requestId must be a standard UUID format",
      );

      const json = await res.json();
      assert.strictEqual(
        json.error.requestId,
        resRequestId,
        "Envelope requestId must match header",
      );
    });
  });

  // ── 3. ETag Generation & If-None-Match 304 Handling ─────────────────────────

  describe("3. ETag Generation & If-None-Match Conditional 304 Handling", () => {
    it("generates weak ETag header and responds with 304 Not Modified on exact match (GET_routes)", async () => {
      const origListRoutes = publicCatalogService.listRoutes;
      publicCatalogService.listRoutes = async () => [];

      try {
        // Step 1: Initial GET to obtain ETag
        const req1 = new Request("http://localhost:3000/api/v1/routes", {
          headers: { "x-request-id": "req-etag-1" },
        });
        const res1 = await GET_routes(req1);
        assert.strictEqual(res1.status, 200);

        const etag = res1.headers.get("etag");
        assert.ok(etag, "ETag header must be returned");
        assert.match(
          etag,
          /^W\/"[0-9a-f]{16}"$/,
          'ETag must follow W/"[16 hex chars]" format',
        );

        // Step 2: Conditional GET with matching If-None-Match
        const req2 = new Request("http://localhost:3000/api/v1/routes", {
          headers: {
            "x-request-id": "req-etag-2",
            "if-none-match": etag,
          },
        });
        const res2 = await GET_routes(req2);
        assert.strictEqual(
          res2.status,
          304,
          "Must return HTTP 304 Not Modified",
        );
        assert.strictEqual(
          res2.headers.get("etag"),
          etag,
          "Must preserve ETag in 304 response",
        );
        assert.strictEqual(
          res2.headers.get("x-request-id"),
          "req-etag-2",
          "Must preserve x-request-id in 304 response",
        );
        assert.ok(
          res2.headers.get("cache-control"),
          "Must preserve Cache-Control header in 304 response",
        );

        // Step 3: Body of 304 response must be empty
        const bodyText = await res2.text();
        assert.strictEqual(
          bodyText,
          "",
          "HTTP 304 response body must be empty",
        );
      } finally {
        publicCatalogService.listRoutes = origListRoutes;
      }
    });

    it("returns HTTP 200 with full body when If-None-Match does not match", async () => {
      const origListRoutes = publicCatalogService.listRoutes;
      publicCatalogService.listRoutes = async () => [];

      try {
        const req = new Request("http://localhost:3000/api/v1/routes", {
          headers: {
            "x-request-id": "req-etag-mismatch",
            "if-none-match": 'W/"0000000000000000"',
          },
        });
        const res = await GET_routes(req);
        assert.strictEqual(res.status, 200);

        const json = await res.json();
        assert.deepStrictEqual(json.items, []);
        assert.ok(res.headers.get("etag"));
      } finally {
        publicCatalogService.listRoutes = origListRoutes;
      }
    });
  });

  // ── 4. Decommissioned Public Routes ─────────────────────────────────────────

  describe("4. Decommissioned /api/v1/sources and /api/v1/media Containment", () => {
    it("strictly returns 404 NOT_FOUND for GET /api/v1/sources", async () => {
      const req = new Request("http://localhost:3000/api/v1/sources", {
        headers: { "x-request-id": "req-sources-decom" },
      });
      const res = await GET_sources(req);
      assert.strictEqual(res.status, 404);

      const json = await res.json();
      assert.strictEqual(json.error.code, "NOT_FOUND");
      assert.ok(json.error.message.includes("decommissioned"));
      assert.strictEqual(json.error.requestId, "req-sources-decom");
    });

    it("strictly returns 404 NOT_FOUND for GET /api/v1/media", async () => {
      const req = new Request("http://localhost:3000/api/v1/media", {
        headers: { "x-request-id": "req-media-decom" },
      });
      const res = await GET_media(req);
      assert.strictEqual(res.status, 404);

      const json = await res.json();
      assert.strictEqual(json.error.code, "NOT_FOUND");
      assert.ok(json.error.message.includes("decommissioned"));
      assert.strictEqual(json.error.requestId, "req-media-decom");
    });
  });

  // ── 5. Keyset Cursor Pagination Boundaries ───────────────────────────────

  describe("5. Keyset Cursor Pagination Boundaries", () => {
    it("handles Base64 encoded keyset cursor properly in catalog service mock", async () => {
      const mockResult = {
        items: [
          {
            id: "01912345-6789-7000-8000-000000000001",
            slug: "tirumala-venkateswara",
            name: {
              primary: "Tirumala Venkateswara Temple",
              local: "తిరుమల వేంకటేశ్వర ఆలయం",
            },
            district: {
              id: "dist-tirupati",
              slug: "tirupati",
              name: "Tirupati",
              localName: "తిరుపతి",
            },
            locality: "Tirumala",
            tradition: "Vaishnavism",
            settings: ["Hill"],
            location: {
              latitude: 13.6833,
              longitude: 79.35,
              accuracy: "site_centroid_verified" as const,
            },
            thumbnail: null,
            scheduleStatus: "verified" as const,
            sourceStatus: "reviewed" as const,
            saved: false,
            canonicalUrl: "/andhra-pradesh/temples/tirumala-venkateswara",
          },
        ],
        hasMore: true,
        nextCursor: Buffer.from(
          JSON.stringify({
            name: "Tirumala Venkateswara Temple",
            id: "01912345-6789-7000-8000-000000000001",
          }),
        ).toString("base64"),
        total: 1,
      };

      const origListTemples = publicCatalogService.listTemples;
      publicCatalogService.listTemples = async () => mockResult;

      try {
        const cursor = Buffer.from(
          JSON.stringify({
            name: "Ahobilam Narasimha Temple",
            id: "01912345-0000-7000-8000-000000000000",
          }),
        ).toString("base64");

        const req = new Request(
          `http://localhost:3000/api/v1/temples?cursor=${encodeURIComponent(cursor)}&limit=1`,
          {
            headers: { "x-request-id": "req-cursor-test" },
          },
        );

        const res = await GET_temples(req);
        assert.strictEqual(res.status, 200);

        const json = await res.json();
        assert.strictEqual(json.items.length, 1);
        assert.strictEqual(json.hasMore, true);
        assert.ok(json.nextCursor);

        // Decode next cursor to verify shape
        const decoded = JSON.parse(
          Buffer.from(json.nextCursor, "base64").toString("utf8"),
        );
        assert.strictEqual(decoded.name, "Tirumala Venkateswara Temple");
        assert.strictEqual(decoded.id, "01912345-6789-7000-8000-000000000001");
      } finally {
        publicCatalogService.listTemples = origListTemples;
      }
    });

    it("enforces limit boundary ceiling (clamping/validating limit <= 100)", async () => {
      const req = new Request(
        "http://localhost:3000/api/v1/temples?limit=101",
        {
          headers: { "x-request-id": "req-limit-101" },
        },
      );
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 400);

      const json = await res.json();
      assert.strictEqual(json.error.code, "VALIDATION_ERROR");
      assert.ok(json.error.fieldErrors.limit);
    });

    it("rejects negative or zero limit", async () => {
      const reqZero = new Request(
        "http://localhost:3000/api/v1/temples?limit=0",
        {
          headers: { "x-request-id": "req-limit-0" },
        },
      );
      const resZero = await GET_temples(reqZero);
      assert.strictEqual(resZero.status, 400);

      const jsonZero = await resZero.json();
      assert.strictEqual(jsonZero.error.code, "VALIDATION_ERROR");
      assert.ok(jsonZero.error.fieldErrors.limit);
    });
  });

  // ── 6. Empirical Challenger Bug Remediation Verification Harness ───────────

  describe("6. Empirical Bug Remediation Verification (Fixed Findings)", () => {
    it("VERIFIES REMEDIATION 1: GET_search respects if-none-match and returns 304", async () => {
      const req1 = new Request("http://localhost:3000/api/v1/search?q=", {
        headers: { "x-request-id": "bug1-etag-1" },
      });
      const res1 = await GET_search(req1);
      const etag = res1.headers.get("etag");
      assert.ok(etag, "ETag is generated");

      const req2 = new Request("http://localhost:3000/api/v1/search?q=", {
        headers: {
          "x-request-id": "bug1-etag-2",
          "if-none-match": etag!,
        },
      });
      const res2 = await GET_search(req2);
      assert.strictEqual(
        res2.status,
        304,
        "Verified Remediation 1: GET_search returns 304 on matching If-None-Match",
      );
      assert.strictEqual(res2.headers.get("etag"), etag);
      assert.strictEqual(res2.headers.get("x-request-id"), "bug1-etag-2");
    });

    it("VERIFIES REMEDIATION 2: GET_temples?tradition=shiva succeeds with 200", async () => {
      const origListTemples = publicCatalogService.listTemples;
      publicCatalogService.listTemples = async () => ({
        items: [],
        hasMore: false,
        nextCursor: null,
      });

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/temples?tradition=shiva",
          {
            headers: { "x-request-id": "bug2-tradition" },
          },
        );
        const res = await GET_temples(req);
        assert.strictEqual(
          res.status,
          200,
          "Verified Remediation 2: GET_temples?tradition=shiva returns 200",
        );
      } finally {
        publicCatalogService.listTemples = origListTemples;
      }
    });

    it("VERIFIES REMEDIATION 3: GET_temples?setting=hill succeeds with 200", async () => {
      const origListTemples = publicCatalogService.listTemples;
      publicCatalogService.listTemples = async () => ({
        items: [],
        hasMore: false,
        nextCursor: null,
      });

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/temples?setting=hill",
          {
            headers: { "x-request-id": "bug3-setting" },
          },
        );
        const res = await GET_temples(req);
        assert.strictEqual(
          res.status,
          200,
          "Verified Remediation 3: GET_temples?setting=hill returns 200",
        );
      } finally {
        publicCatalogService.listTemples = origListTemples;
      }
    });

    it("VERIFIES REMEDIATION 4: GET_temples?sort=recently-reviewed succeeds with 200", async () => {
      const origListTemples = publicCatalogService.listTemples;
      publicCatalogService.listTemples = async () => ({
        items: [],
        hasMore: false,
        nextCursor: null,
      });

      try {
        const req = new Request(
          "http://localhost:3000/api/v1/temples?sort=recently-reviewed",
          {
            headers: { "x-request-id": "bug4-sort" },
          },
        );
        const res = await GET_temples(req);
        assert.strictEqual(
          res.status,
          200,
          "Verified Remediation 4: GET_temples?sort=recently-reviewed returns 200",
        );
      } finally {
        publicCatalogService.listTemples = origListTemples;
      }
    });
  });
});

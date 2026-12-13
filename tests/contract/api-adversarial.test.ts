import { after, before, describe, it } from "node:test";
import assert from "node:assert";
import {
  GET_temples,
  GET_search,
  GET_state,
  POST_corrections,
} from "@/lib/api/public-handlers";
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

describe("Adversarial Public API Edge-Case Tests", () => {
  it("rejects unsupported sort options with Section 13.1 VALIDATION_ERROR", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/temples?sort=malicious_injection",
      {
        headers: { "x-request-id": "req-adv-sort-1" },
      },
    );

    const res = await GET_temples(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.ok(json.error.fieldErrors?.sort);
  });

  it("handles negative and out-of-range limit bounds with Section 13.1 VALIDATION_ERROR", async () => {
    const reqNegative = new Request(
      "http://localhost:3000/api/v1/temples?limit=-10",
      {
        headers: { "x-request-id": "req-adv-limit-1" },
      },
    );

    const resNeg = await GET_temples(reqNegative);
    assert.strictEqual(resNeg.status, 400);
    const jsonNeg = await resNeg.json();
    assert.strictEqual(jsonNeg.error.code, "VALIDATION_ERROR");
    assert.ok(jsonNeg.error.fieldErrors?.limit);

    const reqMax = new Request(
      "http://localhost:3000/api/v1/temples?limit=500",
      {
        headers: { "x-request-id": "req-adv-limit-2" },
      },
    );
    const resMax = await GET_temples(reqMax);
    assert.strictEqual(resMax.status, 400);
    const jsonMax = await resMax.json();
    assert.strictEqual(jsonMax.error.code, "VALIDATION_ERROR");
    assert.ok(jsonMax.error.fieldErrors?.limit);
  });

  it("accepts repeated array parameters for multi-value filters like tradition and setting", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => ({
      items: [],
      hasMore: false,
      nextCursor: null,
    });

    try {
      // Repeated params: ?tradition=shaivism&tradition=vaishnavism
      const req = new Request(
        "http://localhost:3000/api/v1/temples?tradition=shaivism&tradition=vaishnavism&setting=Hill&facility=annadanam",
        {
          headers: { "x-request-id": "req-adv-trad-1" },
        },
      );

      const res = await GET_temples(req);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-trad-1");
    } finally {
      publicCatalogService.listTemples = origListTemples;
    }
  });

  it("accepts all valid sort enum options in GET_temples", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => ({
      items: [],
      hasMore: false,
      nextCursor: null,
    });

    try {
      const sortOptions = [
        "name",
        "recently-reviewed",
        "prominence",
        "centuryCe",
        "district",
        "recent",
      ] as const;
      for (const sort of sortOptions) {
        const req = new Request(
          `http://localhost:3000/api/v1/temples?sort=${sort}`,
          {
            headers: { "x-request-id": `req-adv-sort-${sort}` },
          },
        );
        const res = await GET_temples(req);
        assert.strictEqual(
          res.status,
          200,
          `Sort option '${sort}' must be accepted with 200 OK`,
        );
      }
    } finally {
      publicCatalogService.listTemples = origListTemples;
    }
  });

  it("handles valid bounding box query parameter in GET_temples", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => ({
      items: [],
      hasMore: false,
      nextCursor: null,
    });

    try {
      const req = new Request(
        "http://localhost:3000/api/v1/temples?bbox=76.75,12.62,84.78,19.91",
        {
          headers: { "x-request-id": "req-adv-bbox-valid" },
        },
      );
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 200);
    } finally {
      publicCatalogService.listTemples = origListTemples;
    }
  });

  it("handles empty search query returning 200 without DB connection", async () => {
    const req = new Request("http://localhost:3000/api/v1/search?q=%20%20", {
      headers: { "x-request-id": "req-adv-empty-search" },
    });

    const res = await GET_search(req);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.query, "");
    assert.deepStrictEqual(json.results, []);
  });

  it("returns Section 13.1 500 INTERNAL_ERROR on unhandled service exception in GET_state", async () => {
    const origGetState = publicCatalogService.getState;
    publicCatalogService.getState = async () => {
      throw new Error("Simulated unhandled database crash");
    };

    try {
      const req = new Request(
        "http://localhost:3000/api/v1/states/andhra-pradesh",
        {
          headers: { "x-request-id": "req-adv-500-state" },
        },
      );
      const res = await GET_state(req, {
        params: Promise.resolve({ stateSlug: "andhra-pradesh" }),
      });
      assert.strictEqual(res.status, 500);
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-500-state");

      const json = await res.json();
      assert.strictEqual(json.error.code, "INTERNAL_ERROR");
      assert.strictEqual(json.error.requestId, "req-adv-500-state");
      assert.strictEqual(
        json.error.message,
        "An unexpected error occurred while processing the request.",
      );
    } finally {
      publicCatalogService.getState = origGetState;
    }
  });

  it("returns Section 13.1 500 INTERNAL_ERROR on unhandled service exception in GET_temples", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => {
      throw new Error("Simulated unhandled query crash");
    };

    try {
      const req = new Request("http://localhost:3000/api/v1/temples", {
        headers: { "x-request-id": "req-adv-500-temples" },
      });
      const res = await GET_temples(req);
      assert.strictEqual(res.status, 500);
      assert.strictEqual(
        res.headers.get("x-request-id"),
        "req-adv-500-temples",
      );

      const json = await res.json();
      assert.strictEqual(json.error.code, "INTERNAL_ERROR");
      assert.strictEqual(json.error.requestId, "req-adv-500-temples");
    } finally {
      publicCatalogService.listTemples = origListTemples;
    }
  });

  it("returns Section 13.1 500 INTERNAL_ERROR on unhandled service exception in GET_search", async () => {
    const origSearch = publicCatalogService.search;
    publicCatalogService.search = async () => {
      throw new Error("Simulated search engine crash");
    };

    try {
      const req = new Request(
        "http://localhost:3000/api/v1/search?q=tirupati",
        {
          headers: { "x-request-id": "req-adv-500-search" },
        },
      );
      const res = await GET_search(req);
      assert.strictEqual(res.status, 500);
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-500-search");

      const json = await res.json();
      assert.strictEqual(json.error.code, "INTERNAL_ERROR");
      assert.strictEqual(json.error.requestId, "req-adv-500-search");
    } finally {
      publicCatalogService.search = origSearch;
    }
  });

  it("successfully handles POST_corrections with valid payload and mocked service", async () => {
    const origSubmitCorrection = publicCatalogService.submitCorrection;
    publicCatalogService.submitCorrection = async (_input) => ({
      id: "0199e0d2-0000-7000-8000-000000000099",
      status: "accepted",
    });

    try {
      const req = new Request("http://localhost:3000/api/v1/corrections", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-id": "req-adv-corr-success",
        },
        body: JSON.stringify({
          templeName: "Tirumala Venkateswara Temple",
          submittedBy: "Devotee",
          email: "devotee@example.com",
          category: "sthala_purana",
          proposedChanges:
            "Updated historical information regarding the temple inscriptions.",
        }),
      });

      const res = await POST_corrections(req);
      assert.strictEqual(res.status, 202);
      assert.strictEqual(
        res.headers.get("x-request-id"),
        "req-adv-corr-success",
      );

      const json = await res.json();
      assert.strictEqual(json.status, "accepted");
      assert.strictEqual(json.id, "0199e0d2-0000-7000-8000-000000000099");
    } finally {
      publicCatalogService.submitCorrection = origSubmitCorrection;
    }
  });
});

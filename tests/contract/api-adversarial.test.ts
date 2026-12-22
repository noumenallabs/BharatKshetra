import { describe, it } from "node:test";
import assert from "node:assert";
import { GET_temples, GET_search, GET_state, POST_corrections, GET_correctionById } from "@/lib/api/public-handlers";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

describe("Adversarial Public API Edge-Case Tests", () => {
  it("rejects unsupported sort options with Section 13.1 VALIDATION_ERROR", async () => {
    const req = new Request("http://localhost:3000/api/v1/temples?sort=malicious_injection", {
      headers: { "x-request-id": "req-adv-sort-1" },
    });

    const res = await GET_temples(req);
    assert.strictEqual(res.status, 400);

    const json = await res.json();
    assert.strictEqual(json.error.code, "VALIDATION_ERROR");
    assert.ok(json.error.fieldErrors?.sort);
  });

  it("handles negative and out-of-range limit bounds with Section 13.1 VALIDATION_ERROR", async () => {
    const reqNegative = new Request("http://localhost:3000/api/v1/temples?limit=-10", {
      headers: { "x-request-id": "req-adv-limit-1" },
    });

    const resNeg = await GET_temples(reqNegative);
    assert.strictEqual(resNeg.status, 400);
    const jsonNeg = await resNeg.json();
    assert.strictEqual(jsonNeg.error.code, "VALIDATION_ERROR");
    assert.ok(jsonNeg.error.fieldErrors?.limit);

    const reqMax = new Request("http://localhost:3000/api/v1/temples?limit=500", {
      headers: { "x-request-id": "req-adv-limit-2" },
    });
    const resMax = await GET_temples(reqMax);
    assert.strictEqual(resMax.status, 400);
    const jsonMax = await resMax.json();
    assert.strictEqual(jsonMax.error.code, "VALIDATION_ERROR");
    assert.ok(jsonMax.error.fieldErrors?.limit);
  });

  it("accepts repeated array parameters for multi-value filters like tradition and setting", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => ({ items: [], hasMore: false, nextCursor: null });

    try {
      // Repeated params: ?tradition=shaivism&tradition=vaishnavism
      const req = new Request(
        "http://localhost:3000/api/v1/temples?tradition=shaivism&tradition=vaishnavism&setting=Hill&facility=annadanam",
        {
          headers: { "x-request-id": "req-adv-trad-1" },
        }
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
    publicCatalogService.listTemples = async () => ({ items: [], hasMore: false, nextCursor: null });

    try {
      const sortOptions = ["name", "recently-reviewed", "prominence", "centuryCe", "district", "recent"] as const;
      for (const sort of sortOptions) {
        const req = new Request(`http://localhost:3000/api/v1/temples?sort=${sort}`, {
          headers: { "x-request-id": `req-adv-sort-${sort}` },
        });
        const res = await GET_temples(req);
        assert.strictEqual(res.status, 200, `Sort option '${sort}' must be accepted with 200 OK`);
      }
    } finally {
      publicCatalogService.listTemples = origListTemples;
    }
  });

  it("handles valid bounding box query parameter in GET_temples", async () => {
    const origListTemples = publicCatalogService.listTemples;
    publicCatalogService.listTemples = async () => ({ items: [], hasMore: false, nextCursor: null });

    try {
      const req = new Request("http://localhost:3000/api/v1/temples?bbox=76.75,12.62,84.78,19.91", {
        headers: { "x-request-id": "req-adv-bbox-valid" },
      });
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
      const req = new Request("http://localhost:3000/api/v1/states/andhra-pradesh", {
        headers: { "x-request-id": "req-adv-500-state" },
      });
      const res = await GET_state(req, { params: Promise.resolve({ stateSlug: "andhra-pradesh" }) });
      assert.strictEqual(res.status, 500);
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-500-state");

      const json = await res.json();
      assert.strictEqual(json.error.code, "INTERNAL_ERROR");
      assert.strictEqual(json.error.requestId, "req-adv-500-state");
      assert.strictEqual(json.error.message, "An unexpected error occurred while processing the request.");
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
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-500-temples");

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
      const req = new Request("http://localhost:3000/api/v1/search?q=tirupati", {
        headers: { "x-request-id": "req-adv-500-search" },
      });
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
          proposedChanges: "Updated historical information regarding the temple inscriptions.",
        }),
      });

      const res = await POST_corrections(req);
      assert.strictEqual(res.status, 202);
      assert.strictEqual(res.headers.get("x-request-id"), "req-adv-corr-success");

      const json = await res.json();
      assert.strictEqual(json.status, "accepted");
      assert.strictEqual(json.id, "0199e0d2-0000-7000-8000-000000000099");
    } finally {
      publicCatalogService.submitCorrection = origSubmitCorrection;
    }
  });

  it("accepts missing_temple submissions via POST_corrections with HTTP 202", async () => {
    const origSubmitCorrection = publicCatalogService.submitCorrection;
    let capturedCategory = "";
    publicCatalogService.submitCorrection = async (input) => {
      capturedCategory = input.category;
      return {
        id: "0199e0d2-0000-7000-8000-000000000100",
        status: "accepted",
      };
    };

    try {
      const req = new Request("http://localhost:3000/api/v1/corrections", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-id": "req-adv-missing-temple",
        },
        body: JSON.stringify({
          templeName: "Sri Kodandarama Swamy Temple",
          submittedBy: "Archival Researcher",
          email: "researcher@example.edu",
          category: "missing_temple",
          proposedChanges: "16th-century Vijayanagara temple in Kadapa district with prominent gopuram.",
          sourceReferences: "ASI Kadapa Gazetteer",
          missingTemple: {
            state: "Andhra Pradesh",
            district: "Kadapa",
            latitude: 14.3958,
            longitude: 79.0265,
            primaryDeity: "Sri Rama",
            photoReference: {
              url: "https://commons.wikimedia.org/wiki/File:Vontimitta.jpg",
              license: "CC BY-SA 4.0",
              credit: "A. Rao",
            },
          },
        }),
      });

      const res = await POST_corrections(req);
      assert.strictEqual(res.status, 202);
      assert.strictEqual(capturedCategory, "missing_temple");
      const json = await res.json();
      assert.strictEqual(json.id, "0199e0d2-0000-7000-8000-000000000100");
    } finally {
      publicCatalogService.submitCorrection = origSubmitCorrection;
    }
  });

  it("GET_correctionById returns 400 for malformed ID, 404 for unknown UUID, and 200 with no PII for known UUID", async () => {
    const origGetStatus = publicCatalogService.getCorrectionStatus;
    const validUuid = "01947c2e-8a11-7d2f-b34a-9f12c0e5a811";
    const missingUuid = "01947c2e-8a11-7d2f-b34a-9f12c0e5a999";

    publicCatalogService.getCorrectionStatus = async (id) => {
      if (id === validUuid) {
        return {
          id: validUuid,
          status: "in_review",
          templeName: "Sri Venkateswara Swamy Temple, Tirumala",
          category: "epigraphy",
          submittedAt: "2026-12-14T10:00:00.000Z",
          reviewedAt: "2026-12-16T15:30:00.000Z",
        };
      }
      return null;
    };

    try {
      // 400 malformed ID
      const badReq = new Request("http://localhost:3000/api/v1/corrections/not-a-uuid", {
        headers: { "x-request-id": "req-status-400" },
      });
      const badRes = await GET_correctionById(badReq, {
        params: Promise.resolve({ id: "not-a-uuid" }),
      });
      assert.strictEqual(badRes.status, 400);
      const badJson = await badRes.json();
      assert.strictEqual(badJson.error.code, "VALIDATION_ERROR");

      // 404 unknown UUID
      const notFoundReq = new Request(`http://localhost:3000/api/v1/corrections/${missingUuid}`, {
        headers: { "x-request-id": "req-status-404" },
      });
      const notFoundRes = await GET_correctionById(notFoundReq, {
        params: Promise.resolve({ id: missingUuid }),
      });
      assert.strictEqual(notFoundRes.status, 404);
      const notFoundJson = await notFoundRes.json();
      assert.strictEqual(notFoundJson.error.code, "NOT_FOUND");

      // 200 valid UUID
      const okReq = new Request(`http://localhost:3000/api/v1/corrections/${validUuid}`, {
        headers: { "x-request-id": "req-status-200" },
      });
      const okRes = await GET_correctionById(okReq, {
        params: Promise.resolve({ id: validUuid }),
      });
      assert.strictEqual(okRes.status, 200);
      assert.strictEqual(okRes.headers.get("cache-control"), "no-store");
      const okJson = await okRes.json();
      assert.strictEqual(okJson.id, validUuid);
      assert.strictEqual(okJson.status, "in_review");
      assert.strictEqual(okJson.templeName, "Sri Venkateswara Swamy Temple, Tirumala");
      assert.strictEqual(okJson.category, "epigraphy");
      assert.strictEqual(okJson.submittedAt, "2026-12-14T10:00:00.000Z");
      assert.strictEqual(okJson.reviewedAt, "2026-12-16T15:30:00.000Z");
      assert.strictEqual("email" in okJson, false);
      assert.strictEqual("contact_email" in okJson, false);
      assert.strictEqual("submittedBy" in okJson, false);
      assert.strictEqual("submitted_by" in okJson, false);
      assert.strictEqual("reviewedBy" in okJson, false);
      assert.strictEqual("reviewed_by" in okJson, false);
      assert.strictEqual("notes" in okJson, false);
    } finally {
      publicCatalogService.getCorrectionStatus = origGetStatus;
    }
  });
});

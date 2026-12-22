import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  NORMALIZED_EDITORIAL_STATUSES,
  buildAdminTemplesQueryParams,
  createEmptyCatalogStats,
  expandEditorialStatusToRawStatuses,
  filterDistrictsByState,
  normalizeEditorialStatus,
  resolveTraditionFilter,
} from "../../src/lib/admin/admin-catalog-filters";

describe("editorial status normalization and expansion", () => {
  it("normalizes raw DB statuses into the 6 editorial statuses", () => {
    assert.equal(normalizeEditorialStatus("published"), "published");
    assert.equal(normalizeEditorialStatus("draft"), "draft");
    assert.equal(normalizeEditorialStatus("unpublished"), "draft");
    assert.equal(
      normalizeEditorialStatus("ready_for_editorial_review"),
      "review",
    );
    assert.equal(normalizeEditorialStatus("in_editorial_review"), "review");
    assert.equal(normalizeEditorialStatus("ready_for_fact_check"), "review");
    assert.equal(normalizeEditorialStatus("in_fact_check"), "review");
    assert.equal(normalizeEditorialStatus("under_review"), "review");
    assert.equal(normalizeEditorialStatus("needs_sources"), "needs_sources");
    assert.equal(normalizeEditorialStatus("needs_revision"), "needs_sources");
    assert.equal(
      normalizeEditorialStatus("correction_required"),
      "needs_sources",
    );
    assert.equal(normalizeEditorialStatus("fact_checked"), "ready_to_publish");
    assert.equal(
      normalizeEditorialStatus("publish_queued"),
      "ready_to_publish",
    );
    assert.equal(
      normalizeEditorialStatus("ready_to_publish"),
      "ready_to_publish",
    );
    assert.equal(normalizeEditorialStatus("archived"), "archived");
    assert.equal(normalizeEditorialStatus(null), "draft");
    assert.equal(normalizeEditorialStatus(undefined), "draft");
    assert.equal(normalizeEditorialStatus("unknown_legacy"), "draft");
  });

  it("expands normalized UI statuses to all matching raw DB statuses", () => {
    const reviewRaw = expandEditorialStatusToRawStatuses("review");
    assert.ok(reviewRaw.includes("ready_for_editorial_review"));
    assert.ok(reviewRaw.includes("in_editorial_review"));
    assert.ok(reviewRaw.includes("ready_for_fact_check"));
    assert.ok(reviewRaw.includes("in_fact_check"));
    assert.ok(reviewRaw.includes("under_review"));

    const needsSourcesRaw = expandEditorialStatusToRawStatuses("needs_sources");
    assert.ok(needsSourcesRaw.includes("needs_sources"));
    assert.ok(needsSourcesRaw.includes("needs_revision"));
    assert.ok(needsSourcesRaw.includes("correction_required"));

    const draftRaw = expandEditorialStatusToRawStatuses("draft");
    assert.ok(draftRaw.includes("draft"));
    assert.ok(draftRaw.includes("unpublished"));

    assert.deepEqual(expandEditorialStatusToRawStatuses("all"), []);
    assert.deepEqual(expandEditorialStatusToRawStatuses(""), []);
    assert.deepEqual(expandEditorialStatusToRawStatuses("custom_status"), [
      "custom_status",
    ]);

    for (const status of NORMALIZED_EDITORIAL_STATUSES) {
      const expanded = expandEditorialStatusToRawStatuses(status);
      assert.ok(expanded.length >= 1);
      for (const raw of expanded) {
        assert.equal(normalizeEditorialStatus(raw), status);
      }
    }
  });
});

describe("resolveTraditionFilter", () => {
  it("maps UI tradition labels to canonical DB tradition slugs and name patterns", () => {
    const shaiva = resolveTraditionFilter("Shaiva");
    assert.ok(shaiva.slugs.includes("shiva"));
    assert.equal(shaiva.namePattern, "shaiva");

    const vaishnava = resolveTraditionFilter("Vaishnava");
    assert.ok(vaishnava.slugs.includes("vishnu"));
    assert.equal(vaishnava.namePattern, "vaishnava");

    const surya = resolveTraditionFilter("Surya");
    assert.ok(surya.slugs.includes("sun"));
    assert.equal(surya.namePattern, "surya");

    const shakta = resolveTraditionFilter("Shakta");
    assert.ok(shakta.slugs.includes("shakti"));

    const ganapatya = resolveTraditionFilter("Ganapatya");
    assert.ok(ganapatya.slugs.includes("ganapati"));
  });
});

describe("buildAdminTemplesQueryParams", () => {
  it("forwards all active filters, sort, cursor, and caps limit at 500", () => {
    const params = buildAdminTemplesQueryParams(
      {
        stateSlug: "tamil-nadu",
        districtSlug: "thanjavur",
        status: "review",
        deity: "Shiva",
        tradition: "Shaiva",
        search: "  Brihadeeswara  ",
        sortBy: "updated",
        sortOrder: "desc",
      },
      "cursor-abc",
      999,
    );

    assert.equal(params.get("limit"), "500");
    assert.equal(params.get("stateSlug"), "tamil-nadu");
    assert.equal(params.get("districtSlug"), "thanjavur");
    assert.equal(params.get("status"), "review");
    assert.equal(params.get("deity"), "Shiva");
    assert.equal(params.get("tradition"), "Shaiva");
    assert.equal(params.get("search"), "Brihadeeswara");
    assert.equal(params.get("sortBy"), "updated");
    assert.equal(params.get("sortOrder"), "desc");
    assert.equal(params.get("cursor"), "cursor-abc");
  });

  it("omits 'all' sentinel values and empty search", () => {
    const params = buildAdminTemplesQueryParams({
      stateSlug: "all",
      districtSlug: "all",
      status: "all",
      deity: "all",
      tradition: "all",
      search: "   ",
    });

    assert.equal(params.get("limit"), "500");
    assert.equal(params.get("stateSlug"), null);
    assert.equal(params.get("districtSlug"), null);
    assert.equal(params.get("status"), null);
    assert.equal(params.get("deity"), null);
    assert.equal(params.get("tradition"), null);
    assert.equal(params.get("search"), null);
    assert.equal(params.get("cursor"), null);
  });
});

describe("filterDistrictsByState", () => {
  const sampleDistricts = [
    { slug: "chittoor", stateSlug: "andhra-pradesh" },
    { slug: "guntur", stateSlug: "andhra-pradesh" },
    { slug: "thanjavur", stateSlug: "tamil-nadu" },
    { slug: "madurai", stateSlug: "tamil-nadu" },
  ];

  it("returns all districts when stateSlug is 'all' or empty", () => {
    assert.equal(filterDistrictsByState(sampleDistricts, "all").length, 4);
    assert.equal(filterDistrictsByState(sampleDistricts, "").length, 4);
  });

  it("scopes districts strictly to the selected stateSlug", () => {
    const tn = filterDistrictsByState(sampleDistricts, "tamil-nadu");
    assert.deepEqual(
      tn.map((d) => d.slug),
      ["thanjavur", "madurai"],
    );

    const kerala = filterDistrictsByState(sampleDistricts, "kerala");
    assert.deepEqual(kerala, []);
  });
});

describe("createEmptyCatalogStats", () => {
  it("initializes all normalized status buckets to zero", () => {
    const empty = createEmptyCatalogStats();
    assert.equal(empty.totalTemples, 0);
    assert.deepEqual(empty.stateCoverage, []);
    for (const status of NORMALIZED_EDITORIAL_STATUSES) {
      assert.equal(empty.byStatus[status], 0);
    }
  });
});

describe("GET /api/v1/admin/stats auth guard", () => {
  it("rejects unauthorized requests with 401 when ALLOW_DEV_BYPASS is false", async () => {
    const prevBypass = process.env.ALLOW_DEV_BYPASS;
    process.env.ALLOW_DEV_BYPASS = "false";
    try {
      const { GET } = await import("../../src/app/api/v1/admin/stats/route");
      const req = new Request("http://localhost:3000/api/v1/admin/stats");
      const res = await GET(req);
      assert.equal(res.status, 401);
    } finally {
      if (prevBypass === undefined) {
        delete process.env.ALLOW_DEV_BYPASS;
      } else {
        process.env.ALLOW_DEV_BYPASS = prevBypass;
      }
    }
  });
});

import { describe, it } from "node:test";
import assert from "node:assert";
import {
  appendCanonicalFilterParams,
  buildDistrictTemplesUrl,
  buildExploreTemplesUrl,
  buildMvtTileQueryString,
  buildMvtTileUrl,
  getTileCacheControl,
  matchesFacilityFilter,
  normalizeFilterValues,
  parseTileFilterParams,
} from "@/lib/atlas/tile-filters";

describe("tile-filters canonicalization & validation", () => {
  it("normalizes, deduplicates, and alphabetically sorts filter values", () => {
    assert.deepStrictEqual(normalizeFilterValues(undefined), []);
    assert.deepStrictEqual(normalizeFilterValues([]), []);
    assert.deepStrictEqual(
      normalizeFilterValues([
        "  Vishnu ",
        "shiva",
        "SHIVA",
        "",
        "   ",
        "narasimha",
      ]),
      ["narasimha", "shiva", "vishnu"],
    );
  });

  it("parses valid repeated tradition, setting, and facility query params", () => {
    const params = new URLSearchParams(
      "tradition=vishnu&tradition=shiva&tradition=shiva&setting=river&setting=hill&facility=step_free_approach&facility=annadanam",
    );
    const parsed = parseTileFilterParams(params);
    assert.strictEqual(parsed.ok, true);
    if (parsed.ok) {
      assert.strictEqual(parsed.hasFacetFilters, true);
      assert.deepStrictEqual(parsed.filters, {
        tradition: ["shiva", "vishnu"],
        setting: ["hill", "river"],
        facility: ["annadanam", "step_free_approach"],
      });
    }
  });

  it("reports hasFacetFilters=false when no filter params are present", () => {
    const parsed = parseTileFilterParams(
      new URLSearchParams("state=andhra-pradesh"),
    );
    assert.strictEqual(parsed.ok, true);
    if (parsed.ok) {
      assert.strictEqual(parsed.hasFacetFilters, false);
      assert.deepStrictEqual(parsed.filters, {
        tradition: [],
        setting: [],
        facility: [],
      });
    }
  });

  it("rejects invalid or empty filter slugs", () => {
    for (const qs of [
      "tradition=invalid-slug",
      "tradition=",
      "setting=volcano",
      "setting=",
      "facility=free_wifi",
      "facility=",
      "tradition=shiva&facility=bogus",
    ]) {
      const parsed = parseTileFilterParams(new URLSearchParams(qs));
      assert.strictEqual(parsed.ok, false, `expected invalid for ${qs}`);
    }
  });

  it("preserves exact unfiltered MVT tile URLs for pan-India and single-state loads", () => {
    assert.strictEqual(
      buildMvtTileQueryString("all", {
        tradition: [],
        setting: [],
        facility: [],
      }),
      "",
    );
    assert.strictEqual(buildMvtTileQueryString("pan-india"), "");
    assert.strictEqual(buildMvtTileQueryString(undefined), "");
    assert.strictEqual(
      buildMvtTileUrl("https://bharatkshetra.in", "all", {
        tradition: [],
        setting: [],
        facility: [],
      }),
      "https://bharatkshetra.in/api/v1/tiles/{z}/{x}/{y}",
    );
    assert.strictEqual(
      buildMvtTileUrl("https://bharatkshetra.in", "andhra-pradesh", {
        tradition: [],
        setting: [],
        facility: [],
      }),
      "https://bharatkshetra.in/api/v1/tiles/{z}/{x}/{y}?state=andhra-pradesh",
    );
  });

  it("builds identical canonical MVT tile URLs regardless of filter selection order", () => {
    const urlA = buildMvtTileUrl("https://bharatkshetra.in", "andhra-pradesh", {
      tradition: ["vishnu", "shiva"],
      setting: ["river", "hill"],
      facility: ["step_free_approach", "annadanam"],
    });
    const urlB = buildMvtTileUrl("https://bharatkshetra.in", "andhra-pradesh", {
      tradition: ["shiva", "vishnu", "shiva"],
      setting: ["hill", "river"],
      facility: ["annadanam", "step_free_approach"],
    });
    assert.strictEqual(
      urlA,
      "https://bharatkshetra.in/api/v1/tiles/{z}/{x}/{y}?state=andhra-pradesh&tradition=shiva&tradition=vishnu&setting=hill&setting=river&facility=annadanam&facility=step_free_approach",
    );
    assert.strictEqual(urlA, urlB);
  });

  it("appends canonical filter params to district and explore /api/v1/temples URLs", () => {
    assert.strictEqual(
      buildDistrictTemplesUrl("tirupati", {
        tradition: [],
        setting: [],
        facility: [],
      }),
      "/api/v1/temples?district=tirupati&limit=100",
    );
    assert.strictEqual(
      buildDistrictTemplesUrl("tirupati", {
        tradition: ["vishnu", "narasimha"],
        setting: ["hill"],
        facility: ["step_free_approach"],
      }),
      "/api/v1/temples?district=tirupati&limit=100&tradition=narasimha&tradition=vishnu&setting=hill&facility=step_free_approach",
    );

    assert.strictEqual(
      buildExploreTemplesUrl({
        bbox: "76.000,12.000,84.000,19.000",
        limit: 60,
        locale: "en",
        near: null,
        filters: { tradition: [], setting: [], facility: [] },
      }),
      "/api/v1/temples?bbox=76.000,12.000,84.000,19.000&limit=60&sort=prominence&locale=en",
    );
    assert.strictEqual(
      buildExploreTemplesUrl({
        bbox: "76.000,12.000,84.000,19.000",
        limit: 60,
        locale: "te",
        near: "16.074,78.868",
        filters: {
          tradition: ["shiva"],
          setting: ["hill", "forest"],
          facility: ["step_free_approach"],
        },
      }),
      "/api/v1/temples?bbox=76.000,12.000,84.000,19.000&limit=60&near=16.074,78.868&sort=distance&locale=te&tradition=shiva&setting=forest&setting=hill&facility=step_free_approach",
    );
  });

  it("handles undefined filters cleanly in appendCanonicalFilterParams", () => {
    const params = new URLSearchParams("limit=60");
    assert.strictEqual(
      appendCanonicalFilterParams(params, undefined).toString(),
      "limit=60",
    );
  });

  it("selects long CDN TTLs for unfiltered tiles and bounded TTLs for filtered tiles", () => {
    assert.strictEqual(
      getTileCacheControl(200, false),
      "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    );
    assert.strictEqual(
      getTileCacheControl(204, false),
      "public, max-age=86400, s-maxage=604800",
    );
    assert.strictEqual(
      getTileCacheControl(200, true),
      "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600",
    );
    assert.strictEqual(
      getTileCacheControl(204, true),
      "public, max-age=300, s-maxage=1800",
    );
  });

  it("strictly excludes temples with empty features when any facility filter is active", () => {
    assert.strictEqual(matchesFacilityFilter([], []), true);
    assert.strictEqual(matchesFacilityFilter(["annadanam"], []), true);
    assert.strictEqual(
      matchesFacilityFilter([], ["step_free_approach"]),
      false,
    );
    assert.strictEqual(
      matchesFacilityFilter(["annadanam"], ["step_free_approach"]),
      false,
    );
    assert.strictEqual(
      matchesFacilityFilter(
        ["annadanam", "step_free_approach"],
        ["step_free_approach"],
      ),
      true,
    );
  });
});

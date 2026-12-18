import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildExploreTemplesUrl,
  buildMvtFilterExpression,
  combineMvtFilters,
} from "../../src/lib/atlas/mvt-filter";
import { FILTER_GROUPS } from "../../src/lib/atlas/filter-options";

/**
 * Minimal evaluator for the subset of MapLibre expressions produced by
 * `buildMvtFilterExpression` and `combineMvtFilters`, used to verify
 * feature-level filtering semantics.
 */
function evalMapLibreExpr(
  expr: unknown,
  props: Record<string, string | null | undefined>,
): unknown {
  if (!Array.isArray(expr)) return expr;
  const [op, ...args] = expr;
  switch (op) {
    case "get":
      return props[String(args[0])] ?? null;
    case "to-string": {
      const v = evalMapLibreExpr(args[0], props);
      return v == null ? "" : String(v);
    }
    case "literal":
      return args[0];
    case "coalesce": {
      for (const a of args) {
        const v = evalMapLibreExpr(a, props);
        if (v !== null && v !== undefined) return v;
      }
      return null;
    }
    case "in": {
      const needle = evalMapLibreExpr(args[0], props);
      const haystack = evalMapLibreExpr(args[1], props);
      if (typeof haystack === "string" && typeof needle === "string") {
        return haystack.includes(needle);
      }
      if (Array.isArray(haystack)) {
        return haystack.includes(needle);
      }
      return false;
    }
    case "!":
      return !evalMapLibreExpr(args[0], props);
    case "any":
      return args.some((a) => Boolean(evalMapLibreExpr(a, props)));
    case "all":
      return args.every((a) => Boolean(evalMapLibreExpr(a, props)));
    default:
      throw new Error(`Unsupported operator in test evaluator: ${String(op)}`);
  }
}

describe("buildExploreTemplesUrl", () => {
  const baseBbox: [number, number, number, number] = [
    68.1234, 6.5678, 97.4321, 35.9876,
  ];

  it("builds unfiltered national query without state or filter params", () => {
    const url = buildExploreTemplesUrl({
      bbox: baseBbox,
      limit: 60,
      locale: "en",
      stateSlug: "all",
      filters: { tradition: [], setting: [], facility: [] },
    });
    const parsed = new URL(url, "http://localhost");
    assert.equal(parsed.pathname, "/api/v1/temples");
    assert.equal(parsed.searchParams.get("bbox"), "68.123,6.568,97.432,35.988");
    assert.equal(parsed.searchParams.get("limit"), "60");
    assert.equal(parsed.searchParams.get("sort"), "prominence");
    assert.equal(parsed.searchParams.get("locale"), "en");
    assert.equal(parsed.searchParams.get("state"), null);
    assert.deepEqual(parsed.searchParams.getAll("tradition"), []);
    assert.deepEqual(parsed.searchParams.getAll("setting"), []);
    assert.deepEqual(parsed.searchParams.getAll("facility"), []);
  });

  it("omits state for pan-india or undefined stateSlug", () => {
    for (const stateSlug of ["pan-india", undefined, null, ""]) {
      const url = buildExploreTemplesUrl({
        bbox: baseBbox,
        limit: 60,
        locale: "en",
        stateSlug,
        filters: { tradition: [], setting: [], facility: [] },
      });
      const parsed = new URL(url, "http://localhost");
      assert.equal(parsed.searchParams.get("state"), null);
    }
  });

  it("appends state and active tradition, setting, and facility query params", () => {
    const url = buildExploreTemplesUrl({
      bbox: baseBbox,
      limit: 60,
      locale: "te",
      stateSlug: "andhra-pradesh",
      filters: {
        tradition: ["shakti", "shiva", "shakti"],
        setting: ["hill"],
        facility: ["step_free_approach", "annadanam"],
      },
    });
    const parsed = new URL(url, "http://localhost");
    assert.equal(parsed.searchParams.get("state"), "andhra-pradesh");
    assert.equal(parsed.searchParams.get("locale"), "te");
    assert.deepEqual(parsed.searchParams.getAll("tradition"), [
      "shakti",
      "shiva",
    ]);
    assert.deepEqual(parsed.searchParams.getAll("setting"), ["hill"]);
    assert.deepEqual(parsed.searchParams.getAll("facility"), [
      "annadanam",
      "step_free_approach",
    ]);
  });

  it("uses distance sort when user location is provided alongside filters", () => {
    const url = buildExploreTemplesUrl({
      bbox: baseBbox,
      limit: 60,
      locale: "en",
      near: { lat: 16.5152, lng: 80.6061 },
      filters: { tradition: ["shakti"], setting: ["hill"], facility: [] },
    });
    const parsed = new URL(url, "http://localhost");
    assert.equal(parsed.searchParams.get("sort"), "distance");
    assert.equal(parsed.searchParams.get("near"), "16.515,80.606");
    assert.deepEqual(parsed.searchParams.getAll("tradition"), ["shakti"]);
    assert.deepEqual(parsed.searchParams.getAll("setting"), ["hill"]);
  });
});

describe("buildMvtFilterExpression", () => {
  it("returns null when no filters are active", () => {
    assert.equal(
      buildMvtFilterExpression({ tradition: [], setting: [], facility: [] }),
      null,
    );
    assert.equal(
      buildMvtFilterExpression({
        tradition: ["  ", ""],
        setting: [],
        facility: [],
      }),
      null,
    );
  });

  it("builds a single substring predicate for one active value", () => {
    const expr = buildMvtFilterExpression({
      tradition: ["shakti"],
      setting: [],
      facility: [],
    });
    assert.deepEqual(expr, [
      "in",
      "|shakti|",
      ["coalesce", ["get", "tradition_slugs"], ""],
    ]);
  });

  it("uses OR (any) within a category and AND (all) across categories", () => {
    const expr = buildMvtFilterExpression({
      tradition: ["shiva", "shakti"],
      setting: ["hill"],
      facility: ["annadanam"],
    });
    assert.deepEqual(expr, [
      "all",
      [
        "any",
        ["in", "|shakti|", ["coalesce", ["get", "tradition_slugs"], ""]],
        ["in", "|shiva|", ["coalesce", ["get", "tradition_slugs"], ""]],
      ],
      ["in", "|hill|", ["coalesce", ["get", "setting_slugs"], ""]],
      ["in", "|annadanam|", ["coalesce", ["get", "facility_slugs"], ""]],
    ]);
  });

  it("matches exact delimited slugs without partial-slug collisions", () => {
    const expr = buildMvtFilterExpression({
      tradition: ["shakti"],
      setting: ["hill"],
      facility: [],
    });
    assert.ok(expr);

    // Exact match
    assert.equal(
      evalMapLibreExpr(expr, {
        tradition_slugs: "|shakti|shiva|",
        setting_slugs: "|hill|",
        facility_slugs: "",
      }),
      true,
    );

    // Wrong setting
    assert.equal(
      evalMapLibreExpr(expr, {
        tradition_slugs: "|shakti|",
        setting_slugs: "|river|",
      }),
      false,
    );

    // Substring collision guard: "shakti-peetha" must not match "|shakti|"
    assert.equal(
      evalMapLibreExpr(expr, {
        tradition_slugs: "|shakti-peetha|",
        setting_slugs: "|hill|",
      }),
      false,
    );

    // Missing properties safely coalesce to ""
    assert.equal(evalMapLibreExpr(expr, {}), false);
  });

  it("supports every option defined in FILTER_GROUPS", () => {
    for (const group of FILTER_GROUPS) {
      for (const opt of group.options) {
        const filters = {
          tradition: [] as string[],
          setting: [] as string[],
          facility: [] as string[],
        };
        filters[group.category] = [opt.value];
        const expr = buildMvtFilterExpression(filters);
        assert.ok(expr);
        const propName = `${group.category}_slugs`;
        assert.equal(
          evalMapLibreExpr(expr, { [propName]: `|${opt.value}|` }),
          true,
        );
        assert.equal(evalMapLibreExpr(expr, { [propName]: `|other|` }), false);
      }
    }
  });
});

describe("combineMvtFilters", () => {
  const notPinned = [
    "!",
    [
      "in",
      ["coalesce", ["get", "canonical_slug"], ["to-string", ["get", "id"]]],
      ["literal", ["kanaka-durga-temple"]],
    ],
  ];

  it("returns exclusion filter directly when attribute filter is null", () => {
    assert.deepEqual(combineMvtFilters(null, notPinned), notPinned);
  });

  it("combines single attribute predicate with exclusion filter using all", () => {
    const attr = buildMvtFilterExpression({
      tradition: ["shakti"],
      setting: [],
      facility: [],
    });
    const combined = combineMvtFilters(attr, notPinned);
    assert.equal(combined[0], "all");
    assert.equal(combined.length, 3);

    // Matches filter & not pinned -> visible
    assert.equal(
      evalMapLibreExpr(combined, {
        canonical_slug: "kamakhya-temple",
        tradition_slugs: "|shakti|",
      }),
      true,
    );
    // Matches filter & pinned -> hidden (avoid double pin)
    assert.equal(
      evalMapLibreExpr(combined, {
        canonical_slug: "kanaka-durga-temple",
        tradition_slugs: "|shakti|",
      }),
      false,
    );
    // Does not match filter & not pinned -> hidden
    assert.equal(
      evalMapLibreExpr(combined, {
        canonical_slug: "srisailam-temple",
        tradition_slugs: "|shiva|",
      }),
      false,
    );
  });

  it("flattens nested all expressions when combining multi-category filters", () => {
    const attr = buildMvtFilterExpression({
      tradition: ["shakti"],
      setting: ["hill"],
      facility: [],
    });
    const combined = combineMvtFilters(attr, notPinned);
    assert.equal(combined[0], "all");
    assert.equal(combined.length, 4);
    assert.notEqual((combined[1] as unknown[])[0], "all");
  });
});

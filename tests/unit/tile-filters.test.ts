import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from "kysely";
import {
  buildDistrictTemplesUrl,
  buildTemplesListUrl,
  buildTileQueryString,
  getTileCacheControl,
  matchesFacilityFilter,
  normalizeFilterValues,
} from "../../src/lib/atlas/tile-filters";
import {
  buildTileMvtQuery,
  parseTileFilterParams,
} from "../../src/lib/atlas/tile-query";
import { GET as GET_tile } from "../../src/app/api/v1/tiles/[z]/[x]/[y]/route";

const compilerDb = new Kysely<Record<string, never>>({
  dialect: {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => new DummyDriver(),
    createIntrospector: (db) => new PostgresIntrospector(db),
    createQueryCompiler: () => new PostgresQueryCompiler(),
  },
});

describe("normalizeFilterValues", () => {
  it("deduplicates, lowercases, splits commas, and sorts canonically", () => {
    assert.deepEqual(
      normalizeFilterValues(["Vishnu", "shiva,shakti", "SHIVA", ""]),
      ["shakti", "shiva", "vishnu"],
    );
  });

  it("handles empty or null inputs and drops invalid slugs", () => {
    assert.deepEqual(normalizeFilterValues(null), []);
    assert.deepEqual(normalizeFilterValues(undefined), []);
    assert.deepEqual(
      normalizeFilterValues(["step_free_approach", "bad slug!", "hill"]),
      ["hill", "step_free_approach"],
    );
  });

  it("caps normalized values at 12", () => {
    const many = Array.from(
      { length: 20 },
      (_, i) => `slug-${String(i).padStart(2, "0")}`,
    );
    assert.equal(normalizeFilterValues(many).length, 12);
  });
});

describe("buildTileQueryString", () => {
  it("returns empty string for unfiltered Pan-India views", () => {
    assert.equal(buildTileQueryString({}), "");
    assert.equal(buildTileQueryString({ stateSlug: "all" }), "");
    assert.equal(buildTileQueryString({ stateSlug: "pan-india" }), "");
    assert.equal(
      buildTileQueryString({
        stateSlug: "all",
        tradition: [],
        setting: [],
        facility: [],
      }),
      "",
    );
  });

  it("produces identical canonical sorted URLs for equivalent filter sets", () => {
    const a = buildTileQueryString({
      stateSlug: "andhra-pradesh",
      tradition: ["vishnu", "shiva"],
      setting: ["river", "hill"],
      facility: ["step_free_approach", "annadanam"],
    });
    const b = buildTileQueryString({
      stateSlug: "andhra-pradesh",
      tradition: ["shiva", "vishnu", "shiva"],
      setting: ["hill", "river"],
      facility: ["annadanam", "step_free_approach"],
    });
    assert.equal(a, b);
    assert.equal(
      a,
      "?state=andhra-pradesh&tradition=shiva&tradition=vishnu&setting=hill&setting=river&facility=annadanam&facility=step_free_approach",
    );
  });

  it("preserves era and track query parameters", () => {
    assert.equal(
      buildTileQueryString({ era: "medieval", track: "governed" }),
      "?era=medieval&track=governed",
    );
    assert.equal(buildTileQueryString({ era: "all" }), "");
  });
});

describe("buildTemplesListUrl", () => {
  it("forwards bbox, prominence sort, state scope, and sorted filters", () => {
    const url = buildTemplesListUrl({
      bbox: "77.000,13.000,82.000,18.000",
      limit: 60,
      locale: "en",
      stateSlug: "andhra-pradesh",
      tradition: ["vishnu", "shiva"],
      setting: ["hill"],
      facility: ["step_free_approach", "annadanam"],
    });
    assert.equal(
      url,
      "/api/v1/temples?bbox=77.000%2C13.000%2C82.000%2C18.000&limit=60&sort=prominence&locale=en&state=andhra-pradesh&tradition=shiva&tradition=vishnu&setting=hill&facility=annadanam&facility=step_free_approach",
    );
  });

  it("omits state for Pan-India and switches to distance sort when near is set", () => {
    const url = buildTemplesListUrl({
      bbox: "77.000,13.000,82.000,18.000",
      limit: 60,
      locale: "te",
      near: "16.074,78.868",
      stateSlug: "all",
      tradition: [],
      setting: [],
      facility: [],
    });
    assert.equal(
      url,
      "/api/v1/temples?bbox=77.000%2C13.000%2C82.000%2C18.000&limit=60&near=16.074%2C78.868&sort=distance&locale=te",
    );
  });
});

describe("parseTileFilterParams", () => {
  it("parses single and combined tradition, setting, facility, state, era, and track", () => {
    const parsed = parseTileFilterParams(
      new URLSearchParams(
        "state=andhra-pradesh&era=ancient&track=governed&tradition=vishnu&tradition=shiva&setting=hill,river&facility=step_free_approach",
      ),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.deepEqual(parsed.filters, {
      state: "andhra-pradesh",
      era: "ancient",
      track: "governed",
      traditions: ["shiva", "vishnu"],
      settings: ["hill", "river"],
      facilities: ["step_free_approach"],
    });
  });

  it("treats state=all and era=all as unscoped", () => {
    const parsed = parseTileFilterParams(
      new URLSearchParams("state=all&era=all"),
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.filters.state, null);
    assert.equal(parsed.filters.era, null);
  });

  it("rejects invalid filter slugs and excessive value counts", () => {
    assert.equal(
      parseTileFilterParams(new URLSearchParams("state=bad%20state")).ok,
      false,
    );
    assert.equal(
      parseTileFilterParams(new URLSearchParams("tradition=shiva;drop")).ok,
      false,
    );
    assert.equal(
      parseTileFilterParams(new URLSearchParams("setting=hill/cave")).ok,
      false,
    );
    assert.equal(
      parseTileFilterParams(new URLSearchParams("facility=bad$val")).ok,
      false,
    );
    const tooMany = Array.from(
      { length: 13 },
      (_, i) => `tradition=t${i}`,
    ).join("&");
    assert.equal(parseTileFilterParams(new URLSearchParams(tooMany)).ok, false);
  });
});

describe("buildTileMvtQuery", () => {
  it("applies tradition, setting, and facility EXISTS predicates before low-zoom ST_SnapToGrid thinning", () => {
    const compiled = buildTileMvtQuery(6, 46, 28, {
      state: "andhra-pradesh",
      era: "medieval",
      track: "governed",
      traditions: ["shiva"],
      settings: ["hill"],
      facilities: ["annadanam", "step_free_approach"],
    }).compile(compilerDb);

    assert.match(
      compiled.sql,
      /DISTINCT ON \(ST_SnapToGrid\(t\.location, bounds\.g\)\)/,
    );
    assert.match(compiled.sql, /FROM temple_traditions tt/);
    assert.match(compiled.sql, /FROM temple_settings ts/);
    assert.match(compiled.sql, /FROM temple_facilities tf/);
    assert.match(compiled.sql, /tf\.status IN \('available', 'limited'\)/);

    // Ensure all EXISTS predicates appear inside the candidates WHERE clause before ORDER BY ST_SnapToGrid
    const orderIdx = compiled.sql.indexOf("ORDER BY");
    assert.ok(orderIdx > 0);
    assert.ok(compiled.sql.indexOf("FROM temple_traditions tt") < orderIdx);
    assert.ok(compiled.sql.indexOf("FROM temple_settings ts") < orderIdx);
    assert.ok(compiled.sql.indexOf("FROM temple_facilities tf") < orderIdx);

    assert.ok(compiled.parameters.includes("andhra-pradesh"));
    assert.ok(compiled.parameters.includes("shiva"));
    assert.ok(compiled.parameters.includes("hill"));
    assert.ok(compiled.parameters.includes("annadanam"));
    assert.ok(compiled.parameters.includes("step_free_approach"));
  });

  it("omits thinning and applies filters directly at z >= 8", () => {
    const compiled = buildTileMvtQuery(10, 736, 462, {
      state: null,
      era: null,
      track: null,
      traditions: ["shiva", "vishnu"],
      settings: [],
      facilities: [],
    }).compile(compilerDb);

    assert.doesNotMatch(compiled.sql, /ST_SnapToGrid/);
    assert.match(compiled.sql, /FROM temple_traditions tt/);
    assert.doesNotMatch(compiled.sql, /FROM temple_settings ts/);
    assert.doesNotMatch(compiled.sql, /FROM temple_facilities tf/);
    assert.ok(compiled.parameters.includes("shiva"));
    assert.ok(compiled.parameters.includes("vishnu"));
  });

  it("omits all optional filter clauses when unfiltered", () => {
    const compiled = buildTileMvtQuery(4, 11, 7, {
      state: null,
      era: null,
      track: null,
      traditions: [],
      settings: [],
      facilities: [],
    }).compile(compilerDb);

    assert.match(compiled.sql, /ST_SnapToGrid/);
    assert.doesNotMatch(compiled.sql, /temple_traditions/);
    assert.doesNotMatch(compiled.sql, /temple_settings/);
    assert.doesNotMatch(compiled.sql, /temple_facilities/);
  });
});

describe("GET /api/v1/tiles/[z]/[x]/[y] input validation", () => {
  it("returns 400 for invalid tile coordinates", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/tiles/99/0/0");
    const res = await GET_tile(req, {
      params: Promise.resolve({ z: "99", x: "0", y: "0" }),
    });
    assert.equal(res.status, 400);
  });

  it("returns 400 for invalid filter query parameters", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/tiles/6/46/28?tradition=bad;sql",
    );
    const res = await GET_tile(req, {
      params: Promise.resolve({ z: "6", x: "46", y: "28" }),
    });
    assert.equal(res.status, 400);
  });

  it("returns 400 for unknown filter slugs not in the allowlist", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/tiles/6/46/28?tradition=unknown-tradition",
    );
    const res = await GET_tile(req, {
      params: Promise.resolve({ z: "6", x: "46", y: "28" }),
    });
    assert.equal(res.status, 400);
  });
});

describe("buildDistrictTemplesUrl, getTileCacheControl, and matchesFacilityFilter", () => {
  it("builds canonical district temples URLs with sorted filters", () => {
    assert.equal(
      buildDistrictTemplesUrl("tirupati"),
      "/api/v1/temples?district=tirupati&limit=100",
    );
    assert.equal(
      buildDistrictTemplesUrl(
        "tirupati",
        {
          tradition: ["vishnu", "shiva"],
          setting: ["hill"],
          facility: ["step_free_approach", "annadanam"],
        },
        50,
      ),
      "/api/v1/temples?district=tirupati&limit=50&tradition=shiva&tradition=vishnu&setting=hill&facility=annadanam&facility=step_free_approach",
    );
  });

  it("selects long CDN TTLs for unfiltered tiles and bounded TTLs for filtered tiles", () => {
    assert.equal(
      getTileCacheControl(200, false),
      "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    );
    assert.equal(
      getTileCacheControl(204, false),
      "public, max-age=86400, s-maxage=604800",
    );
    assert.equal(
      getTileCacheControl(200, true),
      "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600",
    );
    assert.equal(
      getTileCacheControl(204, true),
      "public, max-age=300, s-maxage=1800",
    );
  });

  it("excludes temples with empty facility lists when a facility filter is active", () => {
    assert.equal(matchesFacilityFilter([], []), true);
    assert.equal(matchesFacilityFilter([], ["annadanam"]), false);
    assert.equal(matchesFacilityFilter(["annadanam"], ["annadanam"]), true);
    assert.equal(
      matchesFacilityFilter(
        ["drinking_water"],
        ["annadanam", "step_free_approach"],
      ),
      false,
    );
  });
});

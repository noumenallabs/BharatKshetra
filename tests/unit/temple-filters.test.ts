import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from "kysely";
import {
  hasFacility,
  hasSetting,
  hasTradition,
} from "@/lib/repositories/temple-filters";
import { buildTileMvtQuery } from "@/lib/atlas/tile-query";
import { isUuid } from "@/lib/validations";

const compilerDb = new Kysely<Record<string, never>>({
  dialect: {
    createAdapter: () => new PostgresAdapter(),
    createDriver: () => new DummyDriver(),
    createIntrospector: (db) => new PostgresIntrospector(db),
    createQueryCompiler: () => new PostgresQueryCompiler(),
  },
});

describe("shared temple facet predicates (temple-filters.ts)", () => {
  it("compiles hasTradition with tt/tr aliases, column ref, and bound slug parameters", () => {
    const compiled = hasTradition("t.id", ["shiva", "vishnu"]).compile(
      compilerDb,
    );

    assert.match(compiled.sql, /EXISTS \(/);
    assert.match(compiled.sql, /FROM temple_traditions tt/);
    assert.match(
      compiled.sql,
      /INNER JOIN traditions tr ON tr\.id = tt\.tradition_id/,
    );
    assert.match(compiled.sql, /WHERE tt\.temple_id = "t"\."id"/);
    assert.match(compiled.sql, /AND tr\.slug IN \(\$1, \$2\)/);
    assert.deepEqual(compiled.parameters, ["shiva", "vishnu"]);
  });

  it("compiles hasSetting with ts/s aliases, custom column ref, and single slug", () => {
    const compiled = hasSetting("temples.id", ["hill"]).compile(compilerDb);

    assert.match(compiled.sql, /EXISTS \(/);
    assert.match(compiled.sql, /FROM temple_settings ts/);
    assert.match(
      compiled.sql,
      /INNER JOIN settings s ON s\.id = ts\.setting_id/,
    );
    assert.match(compiled.sql, /WHERE ts\.temple_id = "temples"\."id"/);
    assert.match(compiled.sql, /AND s\.slug IN \(\$1\)/);
    assert.deepEqual(compiled.parameters, ["hill"]);
  });

  it("compiles hasFacility with tf/ft aliases and available/limited status filter", () => {
    const compiled = hasFacility("t.id", [
      "annadanam",
      "step_free_approach",
    ]).compile(compilerDb);

    assert.match(compiled.sql, /EXISTS \(/);
    assert.match(compiled.sql, /FROM temple_facilities tf/);
    assert.match(
      compiled.sql,
      /INNER JOIN facility_types ft ON ft\.id = tf\.facility_id/,
    );
    assert.match(compiled.sql, /WHERE tf\.temple_id = "t"\."id"/);
    assert.match(compiled.sql, /AND ft\.slug IN \(\$1, \$2\)/);
    assert.match(compiled.sql, /AND tf\.status IN \('available', 'limited'\)/);
    assert.deepEqual(compiled.parameters, ["annadanam", "step_free_approach"]);
  });

  it("guards empty slug arrays by emitting FALSE instead of invalid IN () SQL", () => {
    for (const builder of [
      hasTradition("t.id", []),
      hasSetting("t.id", []),
      hasFacility("t.id", []),
    ]) {
      const compiled = builder.compile(compilerDb);
      assert.equal(compiled.sql, "FALSE");
      assert.deepEqual(compiled.parameters, []);
      assert.doesNotMatch(compiled.sql, /IN \(\)/);
    }
  });

  it("embeds inPublicProjection in buildTileMvtQuery at both low and high zoom", () => {
    const unfiltered = {
      state: null,
      era: null,
      track: null,
      traditions: [],
      settings: [],
      facilities: [],
    };

    const lowZoom = buildTileMvtQuery(6, 46, 28, unfiltered).compile(
      compilerDb,
    );
    const highZoom = buildTileMvtQuery(10, 736, 462, unfiltered).compile(
      compilerDb,
    );

    const expectedPublicGate =
      /EXISTS \(SELECT 1 FROM public_places pp WHERE pp\.id = "t"\."id"\)/;
    assert.match(lowZoom.sql, expectedPublicGate);
    assert.match(highZoom.sql, expectedPublicGate);
  });
});

describe("isUuid validator", () => {
  it("accepts valid UUIDs regardless of hex case", () => {
    assert.equal(isUuid("00000000-0000-0000-0000-000000000000"), true);
    assert.equal(isUuid("6ba7b810-9dad-11d1-80b4-00c04fd430c8"), true);
    assert.equal(isUuid("01960F4A-7C2E-7B3A-9D12-4F8A1E3C5B6D"), true);
    assert.equal(isUuid("aBcDeF01-2345-6789-aBcD-eF0123456789"), true);
  });

  it("rejects slugs, malformed strings, and partial matches", () => {
    assert.equal(isUuid(""), false);
    assert.equal(isUuid("andhra-pradesh"), false);
    assert.equal(isUuid("synth-temple-10-ntr"), false);
    assert.equal(isUuid("6ba7b8109dad11d180b400c04fd430c8"), false);
    assert.equal(isUuid("6ba7b810-9dad-11d1-80b4-00c04fd430c"), false);
    assert.equal(isUuid("6ba7b810-9dad-11d1-80b4-00c04fd430c89"), false);
    assert.equal(isUuid("6ba7b810-9dad-11d1-80b4-00c04fd430cg"), false);
    assert.equal(isUuid(" 6ba7b810-9dad-11d1-80b4-00c04fd430c8 "), false);
  });
});

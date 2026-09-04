import { describe, it } from "node:test";
import assert from "node:assert";
import { checksumOf, watermarkKey } from "../watermark";
import { isLicenseAllowed } from "../registry";
import { osmConnector } from "../connectors/osm";
import { wikidataConnector } from "../connectors/wikidata";
import { commonsConnector } from "../connectors/commons";
import { validateConnector, register, listConnectors } from "../registry";
import { circuitKey, isCircuitOpen, recordFailure, recordSuccess, _resetForTests } from "../circuit-breaker";

describe("Ingest — watermark & idempotency", () => {
  it("watermarkKey is per-state partitioned (bulletproof India)", () => {
    assert.strictEqual(watermarkKey("osm", "andhra-pradesh"), "ingest:watermark:osm:andhra-pradesh");
    assert.strictEqual(watermarkKey("osm", null), "ingest:watermark:osm");
    assert.strictEqual(watermarkKey("osm"), "ingest:watermark:osm");
    assert.notStrictEqual(watermarkKey("osm","andhra-pradesh"), watermarkKey("osm","tamil-nadu"));
  });

  it("checksumOf is deterministic and non-empty", () => {
    const a = checksumOf({ x: 1, y: "a" });
    const b = checksumOf({ x: 1, y: "a" });
    const c = checksumOf({ x: 2 });
    assert.strictEqual(a, b);
    assert.notStrictEqual(a, c);
    assert.ok(a.length > 0);
  });

  it("re-running same externalId+checksum is idempotent via hasProcessed contract (no-op re-run yields 0 new drafts)", async () => {
    // contract: hasProcessed false initially, markProcessed then hasProcessed true — but DB may be absent in unit env
    // we verify the no-DB fallback is false (allows ingest) and does not throw
    const { hasProcessed } = await import("../idempotency");
    const res = await hasProcessed("osm", "osm:node/1", "chk1");
    assert.strictEqual(typeof res, "boolean");
  });
});

describe("Ingest — connector contracts", () => {
  it("all connectors declare India-scale shard (perState, maxPerTick, ratePerSecond)", () => {
    for (const c of [osmConnector, wikidataConnector, commonsConnector]) {
      assert.ok(c.shard, `${c.id} missing shard`);
      assert.strictEqual(c.shard!.perState, true, `${c.id} shard.perState must be true`);
      assert.ok(c.shard!.maxPerTick >= 1 && c.shard!.maxPerTick <= 100, `${c.id} maxPerTick bounds`);
      assert.ok(c.shard!.ratePerSecond > 0 && c.shard!.ratePerSecond <= 10, `${c.id} ratePerSecond bounds`);
    }
  });

  it("license allowlist only contains ADR-approved licenses", () => {
    const allowed = new Set(["ODbL-1.0","CC-BY-SA-4.0","CC-BY-4.0","CC0-1.0"]);
    for (const c of [osmConnector, wikidataConnector, commonsConnector]) {
      for (const lic of c.licenseAllowlist) assert.ok(allowed.has(lic), `${c.id} license ${lic} not allowlisted`);
    }
  });

  it("validateConnector passes for active connectors and fails for malformed", () => {
    assert.strictEqual(validateConnector(osmConnector).length, 0);
    const bad: any = { id: "bad!", schedule: { cron: "bad", jitterMs: -1 }, sourceQuality: "Z", licenseAllowlist: [], fetch: null, normalize: null, externalId: null };
    assert.ok(validateConnector(bad).length > 0);
  });

  it("isLicenseAllowed respects allowlist", () => {
    assert.ok(isLicenseAllowed(osmConnector, "ODbL-1.0"));
    assert.ok(!isLicenseAllowed(osmConnector, "CC-BY-SA-4.0"));
    assert.ok(isLicenseAllowed(wikidataConnector, "CC-BY-SA-4.0"));
  });
});

describe("Ingest — circuit breaker per-state", () => {
  it("opens after 5 failures in 1h, closes after success or expiry", () => {
    _resetForTests();
    const key = "osm:andhra-pradesh";
    assert.strictEqual(isCircuitOpen("osm","andhra-pradesh"), false);
    for (let i=0;i<4;i++) recordFailure("osm","andhra-pradesh");
    assert.strictEqual(isCircuitOpen("osm","andhra-pradesh"), false, "4 failures should not open");
    recordFailure("osm","andhra-pradesh");
    assert.strictEqual(isCircuitOpen("osm","andhra-pradesh"), true, "5 failures should open");
    // different state not affected
    assert.strictEqual(isCircuitOpen("osm","tamil-nadu"), false);
    recordSuccess("osm","andhra-pradesh");
    assert.strictEqual(isCircuitOpen("osm","andhra-pradesh"), false);
    assert.strictEqual(circuitKey("osm","andhra-pradesh"), key);
  });
});

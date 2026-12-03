import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deriveSettingSlugs, deriveTraditionSlugs, osmConnector } from "../../src/lib/ingest/connectors/osm";

function normalizeWithTags(tags: Record<string, string>) {
  return (osmConnector.normalize as any)({
    externalId: "osm:node/1", sourceUrl: "https://www.openstreetmap.org/node/1",
    license: "ODbL-1.0", checksum: "x", fetchedAt: new Date().toISOString(),
    payload: { type: "node", id: 1, lat: 13.6, lon: 79.3, tags },
  });
}

describe("deriveSettingSlugs", () => {
  it("maps addr:city to town", () => {
    assert.deepEqual(deriveSettingSlugs({ "addr:city": "Tirupati" }), ["town"]);
  });
  it("maps addr:village and addr:hamlet to rural", () => {
    assert.deepEqual(deriveSettingSlugs({ "addr:village": "Kotappakonda" }), ["rural"]);
    assert.deepEqual(deriveSettingSlugs({ "addr:hamlet": "X" }), ["rural"]);
  });
  it("keeps legacy tourism -> town", () => {
    assert.deepEqual(deriveSettingSlugs({ tourism: "attraction" }), ["town"]);
  });
  it("prefers explicit addr over tourism", () => {
    assert.deepEqual(deriveSettingSlugs({ "addr:village": "V", tourism: "attraction" }), ["rural"]);
  });
  it("returns undefined when no signal (honest unknown)", () => {
    assert.equal(deriveSettingSlugs({ name: "X", religion: "hindu" }), undefined);
    assert.equal(deriveSettingSlugs({}), undefined);
  });
});

describe("deriveTraditionSlugs", () => {
  it("maps sampradaya families to canonical slugs", () => {
    assert.deepEqual(deriveTraditionSlugs({ denomination: "shaivism" }), ["shiva"]);
    assert.deepEqual(deriveTraditionSlugs({ denomination: "vaishnavism" }), ["vishnu"]);
    assert.deepEqual(deriveTraditionSlugs({ denomination: "shaktism" }), ["shakti"]);
    assert.deepEqual(deriveTraditionSlugs({ denomination: "gaanapathyam" }), ["ganapati"]);
    assert.deepEqual(deriveTraditionSlugs({ denomination: "saivam" }), ["shiva"]);
  });
  it("returns undefined for bare hindu and non-hindu values", () => {
    assert.equal(deriveTraditionSlugs({ denomination: "hindu" }), undefined);
    assert.equal(deriveTraditionSlugs({ denomination: "hinduism" }), undefined);
    assert.equal(deriveTraditionSlugs({ denomination: "catholic" }), undefined);
    assert.equal(deriveTraditionSlugs({}), undefined);
  });
  it("emits canonical slugs through normalize", () => {
    const patch = normalizeWithTags({ name: "T", denomination: "shaivism" });
    assert.deepEqual(patch.traditionSlugs, ["shiva"]);
  });
});

describe("osm normalize settingSlugs", () => {
  it("emits town for addr:city payloads", () => {
    const patch = normalizeWithTags({ name: "T", "addr:city": "C" });
    assert.deepEqual(patch.settingSlugs, ["town"]);
  });
  it("emits rural for addr:village payloads", () => {
    const patch = normalizeWithTags({ name: "T", "addr:village": "V" });
    assert.deepEqual(patch.settingSlugs, ["rural"]);
  });
  it("emits undefined when no address signal", () => {
    const patch = normalizeWithTags({ name: "T" });
    assert.equal(patch.settingSlugs, undefined);
  });
});

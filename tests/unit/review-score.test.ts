import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scoreTemple, coordsValidIndiaExtent, type ReviewScoreInput } from "../../src/lib/editorial/review-score";

function base(): ReviewScoreInput {
  return {
    id: "t1",
    slug: "test-temple",
    status: "draft",
    quarantineReason: null,
    stateId: "s1",
    districtId: "d1",
    nameEn: "Test Temple",
    nameTe: "టెస్ట్",
    summaryEn: "A test shrine.",
    latitude: 15.9,
    longitude: 79.4,
    traditionsCount: 1,
    settingsCount: 1,
    admissibleSourceCount: 1,
    citedClaimsCount: 2,
    classifiedClaimsCount: 2,
    evidenceConnectors: ["osm", "wikidata"],
    hasPrimaryImage: true,
    openCorrectionsCount: 0,
    factCheckApproved: false,
    isFlagship: false,
  };
}

describe("Review scorer", () => {
  it("passes a fully-evidenced draft on every machine gate", () => {
    const r = scoreTemple(base());
    assert.equal(r.machinePass, true);
    assert.deepEqual(r.blockers, []);
    assert.ok(r.score >= 90);
    assert.equal(r.corroboration.corroborated, true);
  });

  it("blocks on quarantine, missing tradition, and single-source", () => {
    const q = scoreTemple({ ...base(), quarantineReason: "admission pending" });
    assert.equal(q.machinePass, false);
    assert.ok(q.blockers.includes("quarantine_clear"));

    const t = scoreTemple({ ...base(), traditionsCount: 0 });
    assert.ok(t.blockers.includes("tradition"));

    const s = scoreTemple({ ...base(), evidenceConnectors: ["osm"] });
    assert.ok(s.blockers.includes("corroboration"));
    assert.equal(s.corroboration.independentCount, 1);
  });

  it("treats zero coords and out-of-India coords as blocking", () => {
    const z = scoreTemple({ ...base(), latitude: 0, longitude: 0 });
    assert.ok(z.blockers.includes("coordinates"));
    assert.equal(coordsValidIndiaExtent(0, 0), false);
    assert.equal(coordsValidIndiaExtent(51.5, -0.1), false);
    assert.equal(coordsValidIndiaExtent(15.9, 79.4), true);
  });

  it("never auto-passes on human gates", () => {
    const r = scoreTemple(base());
    const fc = r.gates.find((g) => g.gate === "fact_check_approval")!;
    assert.equal(fc.machine, false);
    assert.equal(fc.pass, false);
    assert.equal(r.machinePass, true, "human gates must not block review status");
  });

  it("requires flagship media only for flagships", () => {
    const f = scoreTemple({ ...base(), isFlagship: true, hasPrimaryImage: false });
    assert.ok(f.blockers.includes("flagship_media"));
    const s = scoreTemple({ ...base(), isFlagship: false, hasPrimaryImage: false });
    assert.ok(!s.blockers.includes("flagship_media"));
  });

  it("ranks blocked records by residual positives", () => {
    const thin = scoreTemple({ ...base(), traditionsCount: 0, settingsCount: 0, evidenceConnectors: [] });
    const thinner = scoreTemple({
      ...base(),
      traditionsCount: 0,
      settingsCount: 0,
      evidenceConnectors: [],
      citedClaimsCount: 0,
      classifiedClaimsCount: 0,
      nameTe: null,
      hasPrimaryImage: false,
    });
    assert.ok(thin.score < 70);
    assert.ok(thinner.score < thin.score, "fewer positives must rank lower");
  });
});

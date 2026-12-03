import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toReviewScoreInput } from "../../src/lib/editorial/score-rows";

describe("toReviewScoreInput", () => {
  it("maps scorer rows to ReviewScoreInput", () => {
    const input = toReviewScoreInput({
      id: "t1", slug: "s1", status: "draft", quarantineReason: null,
      stateId: "st", districtId: "d", nameEn: "T", nameTe: null, summaryEn: "S",
      latitude: "13.5", longitude: "79.3", prominence: "standard",
      traditionsCount: "1", settingsCount: "1", admissibleSourceCount: "2",
      citedClaimsCount: "3", classifiedClaimsCount: "3", connectors: "osm,wikidata",
      hasPrimaryImage: 1, openCorrectionsCount: "0", factCheckApproved: 0,
    });
    assert.equal(input.latitude, 13.5);
    assert.equal(input.longitude, 79.3);
    assert.deepEqual(input.evidenceConnectors, ["osm", "wikidata"]);
    assert.equal(input.traditionsCount, 1);
    assert.equal(input.isFlagship, false);
  });
  it("handles nulls and flagship", () => {
    const input = toReviewScoreInput({
      id: "t2", slug: "s2", status: "draft", quarantineReason: "q",
      stateId: null, districtId: null, nameEn: null, nameTe: null, summaryEn: null,
      latitude: null, longitude: null, prominence: "Flagship",
      traditionsCount: "0", settingsCount: "0", admissibleSourceCount: "0",
      citedClaimsCount: "0", classifiedClaimsCount: "0", connectors: "",
      hasPrimaryImage: 0, openCorrectionsCount: "2", factCheckApproved: 0,
    });
    assert.equal(input.latitude, null);
    assert.deepEqual(input.evidenceConnectors, []);
    assert.equal(input.isFlagship, true);
    assert.equal(input.openCorrectionsCount, 2);
  });
});

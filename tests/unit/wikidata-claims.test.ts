import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { wikidataStatementClaims } from "../../src/lib/ingest/connectors/wikidata";

const ent = (claims: any) => ({ claims });

describe("wikidataStatementClaims", () => {
  it("emits description claim when present", () => {
    const out = wikidataStatementClaims(ent({}), "Hindu temple in AP");
    assert.equal(out?.length, 1);
    assert.equal(out?.[0].kind, "scholarly_interpretation");
  });
  it("emits P571 year claim at year precision", () => {
    const out = wikidataStatementClaims(ent({
      P571: [{ mainsnak: { snaktype: "value", datavalue: { value: { time: "+1865-00-00T00:00:00Z", precision: 9 } } } }],
    }), "");
    assert.equal(out?.length, 1);
    assert.match(out?.[0].text || "", /year 1865/);
  });
  it("emits century claim at century precision", () => {
    const out = wikidataStatementClaims(ent({
      P571: [{ mainsnak: { snaktype: "value", datavalue: { value: { time: "+1000-00-00T00:00:00Z", precision: 7 } } } }],
    }), "");
    assert.match(out?.[0].text || "", /11th century/);
  });
  it("drops BCE and coarse precisions", () => {
    const out = wikidataStatementClaims(ent({
      P571: [
        { mainsnak: { snaktype: "value", datavalue: { value: { time: "-0300-00-00T00:00:00Z", precision: 9 } } } },
        { mainsnak: { snaktype: "value", datavalue: { value: { time: "+1500-00-00T00:00:00Z", precision: 5 } } } },
      ],
    }), "");
    assert.equal(out, undefined);
  });
  it("emits P1435 heritage QID verbatim", () => {
    const out = wikidataStatementClaims(ent({
      P1435: [{ mainsnak: { snaktype: "value", datavalue: { value: { id: "Q9259" } } } }],
    }), "");
    assert.equal(out?.length, 1);
    assert.match(out?.[0].text || "", /Q9259/);
  });
  it("skips novalue snaks and malformed QIDs", () => {
    const out = wikidataStatementClaims(ent({
      P1435: [
        { mainsnak: { snaktype: "novalue" } },
        { mainsnak: { snaktype: "value", datavalue: { value: { id: "not-a-qid" } } } },
      ],
    }), "");
    assert.equal(out, undefined);
  });
});

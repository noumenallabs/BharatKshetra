import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { resolvePeriod } from "../../src/lib/evidence/periods";
import {
  buildRibbon,
  type RibbonHistoryItem,
} from "../../src/lib/evidence/ribbon";
import {
  EvidenceRibbon,
  EvidenceSparkline,
} from "../../src/components/evidence/evidence-ribbon";

const MALLIKARJUNA: RibbonHistoryItem[] = [
  { kind: "inscription", periodLabel: "Kakatiya" },
  { kind: "official_record", periodLabel: "Vijayanagara" },
  { kind: "scholarly_interpretation", periodLabel: "Reddi" },
  { kind: "scholarly_interpretation", periodLabel: "Vijayanagara" },
  { kind: "oral_tradition" },
];

describe("resolvePeriod", () => {
  it("matches dynasty aliases as whole words, case-insensitively", () => {
    assert.equal(
      resolvePeriod("Kakatiya inscription, 12th c.")?.label,
      "Kakatiya",
    );
    assert.equal(resolvePeriod("Vijayanagar")?.key, "vijayanagara");
    assert.equal(resolvePeriod("the Vijayanagara Empire")?.key, "vijayanagara");
    assert.equal(resolvePeriod("cholas of old")?.key, "chola");
    assert.equal(resolvePeriod("KAKATIYAS")?.key, "kakatiya");
    assert.equal(resolvePeriod("Reddy patronage")?.key, "reddi");
  });

  it("does not match a dynasty inside a longer word", () => {
    assert.equal(resolvePeriod("Choladesha"), null);
  });

  it("prefers the qualified Chalukya line over the bare name", () => {
    assert.equal(
      resolvePeriod("Western Chalukya grant")?.key,
      "western-chalukya",
    );
    assert.equal(
      resolvePeriod("Eastern Chalukya grant")?.key,
      "eastern-chalukya",
    );
    assert.equal(resolvePeriod("Chalukya grant")?.key, "badami-chalukya");
  });

  it("parses explicit centuries", () => {
    const c12 = resolvePeriod("12th century");
    assert.equal(c12?.start, 1100);
    assert.equal(c12?.end, 1199);
    assert.equal(resolvePeriod("1st c.")?.start, 0);
    assert.equal(resolvePeriod("21st century")?.start, 2000);
  });

  it("parses approximate years", () => {
    const circa = resolvePeriod("c. 1450");
    assert.equal(circa?.start, 1440);
    assert.equal(circa?.end, 1460);
    const ce = resolvePeriod("1450 CE");
    assert.equal(ce?.start, 1440);
    assert.equal(ce?.end, 1460);
  });

  it("returns null when nothing is resolvable", () => {
    assert.equal(resolvePeriod(null), null);
    assert.equal(resolvePeriod(undefined), null);
    assert.equal(resolvePeriod(""), null);
    assert.equal(resolvePeriod("   "), null);
    assert.equal(resolvePeriod("local tradition"), null);
  });
});

describe("buildRibbon", () => {
  it("places Mallikarjuna-like claims in their lanes", () => {
    const model = buildRibbon(MALLIKARJUNA);
    const insc = model.lanes.inscription.map((s) => [s.label, s.start, s.end]);
    const schol = model.lanes.scholarship.map((s) => [s.label, s.start, s.end]);
    assert.deepEqual(insc, [
      ["Kakatiya", 1163, 1323],
      ["Vijayanagara", 1336, 1646],
    ]);
    assert.deepEqual(schol, [
      ["Reddi", 1325, 1448],
      ["Vijayanagara", 1336, 1646],
    ]);
    assert.deepEqual(model.lanes.tradition, { present: true, count: 1 });
    assert.deepEqual(model.counts, {
      inscription: 2,
      scholarship: 2,
      tradition: 1,
    });
    assert.equal(model.isEmpty, false);
  });

  it("is empty for empty history", () => {
    const model = buildRibbon([]);
    assert.equal(model.isEmpty, true);
    assert.deepEqual(model.axis, {
      from: 900,
      to: 1900,
      ticks: [900, 1100, 1300, 1500, 1700, 1900],
    });
  });

  it("marks undated-only claims as non-empty and undated-only", () => {
    const model = buildRibbon([
      { kind: "inscription", periodLabel: "local lore" },
    ]);
    assert.equal(model.isEmpty, false);
    assert.equal(model.isUndatedOnly, true);
    assert.equal(model.counts.inscription, 1);
    assert.equal(model.undatedCounts.inscription, 1);
    assert.equal(model.lanes.inscription.length, 0);
  });

  it("merges duplicate periods and sums counts", () => {
    const model = buildRibbon([
      { kind: "inscription", periodLabel: "Kakatiya" },
      { kind: "official_record", periodLabel: "Kakatiya inscription" },
      { kind: "inscription", periodLabel: "Kakatiyas" },
    ]);
    assert.equal(model.lanes.inscription.length, 1);
    assert.equal(model.lanes.inscription[0]?.count, 3);
  });

  it("counts unresolved claims without drawing a span", () => {
    const model = buildRibbon([
      { kind: "scholarly_interpretation", periodLabel: null },
    ]);
    assert.equal(model.counts.scholarship, 1);
    assert.equal(model.lanes.scholarship.length, 0);
  });

  it("widens the axis for a Pallava claim", () => {
    const model = buildRibbon([
      { kind: "inscription", periodLabel: "Pallava" },
    ]);
    assert.equal(model.axis.from, 200);
    assert.equal(model.axis.to, 1900);
    assert.equal(model.axis.ticks[0], 200);
    assert.equal(model.isEmpty, false);
  });

  it("widens the axis to the right for a Modern claim, rounded to 100", () => {
    const model = buildRibbon([
      { kind: "scholarly_interpretation", periodLabel: "Modern" },
    ]);
    assert.equal(model.axis.to, 2100);
  });

  it("uses a caller-supplied base axis and widens it to fit spans", () => {
    const model = buildRibbon(
      [{ kind: "inscription", periodLabel: "Vijayanagara" }],
      { from: 1400, to: 1600 },
    );
    assert.equal(model.axis.from, 1300);
    assert.equal(model.axis.to, 1700);
    assert.deepEqual(
      model.lanes.inscription.map((s) => [s.start, s.end]),
      [[1336, 1646]],
    );
  });
});

describe("EvidenceRibbon and EvidenceSparkline markup", () => {
  it("renders the empty state text", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceRibbon, { history: [] }),
    );
    assert.match(html, /No dated evidence yet/);
    assert.match(html, /role="img"/);
  });

  it("renders bar titles for the full case", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceRibbon, { history: MALLIKARJUNA }),
    );
    assert.match(html, /<title>Kakatiya · ~1163–1323 · 1 claim<\/title>/);
    assert.match(html, /<title>Vijayanagara · ~1336–1646 · 1 claim<\/title>/);
    assert.match(
      html,
      /1 inscription · 1 scholarly · 1 tradition|2 inscription · 2 scholarly · 1 tradition/,
    );
    assert.match(html, /Undated/);
  });

  it("renders the empty sparkline without a title-less bar", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceSparkline, { history: [] }),
    );
    assert.match(
      html,
      /aria-label="Evidence timeline: no dated evidence yet\."/,
    );
    assert.doesNotMatch(html, /<rect/);
  });

  it("renders undated-claims state rather than empty state for undated inscription or scholarly claims", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceRibbon, {
        history: [
          { kind: "inscription", periodLabel: "local lore" },
          { kind: "scholarly_interpretation", periodLabel: null },
        ],
      }),
    );
    assert.match(html, /Undated claims recorded/);
    assert.doesNotMatch(html, /No dated evidence yet/);
    assert.match(
      html,
      /aria-label="Evidence timeline: inscriptions, undated \(1 claim\); scholarship, undated \(1 claim\)\."/,
    );
    assert.match(html, /1 inscription · 1 scholarly · 0 tradition/);
    assert.match(html, /<li>Inscription: undated, 1 claim<\/li>/);
    assert.match(html, /<li>Scholarship: undated, 1 claim<\/li>/);
  });

  it("renders undated lane indicator when mixed with tradition claims", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceRibbon, {
        history: [
          { kind: "inscription", periodLabel: null },
          { kind: "oral_tradition" },
        ],
      }),
    );
    assert.doesNotMatch(html, /No dated evidence yet/);
    assert.match(
      html,
      /aria-label="Evidence timeline: inscriptions, undated \(1 claim\); tradition, undated \(1 claim\)\."/,
    );
    assert.match(html, /1 inscription · 0 scholarly · 1 tradition/);
  });

  it("renders sparkline bars and a summary for the full case", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceSparkline, { history: MALLIKARJUNA }),
    );
    assert.match(html, /<title>Evidence timeline: inscriptions in Kakatiya/);
    assert.match(html, /<rect/);
  });

  it("renders sparkline with accurate undated summary for undated claims", () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceSparkline, {
        history: [{ kind: "scholarly_interpretation", periodLabel: null }],
      }),
    );
    assert.match(
      html,
      /aria-label="Evidence timeline: scholarship, undated \(1 claim\)\."/,
    );
    assert.doesNotMatch(html, /no dated evidence yet/i);
  });
});

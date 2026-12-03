import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deriveEvidenceTier } from "../../src/lib/ingest/evidence-tier";
import { validatePublishingGates } from "../../src/lib/editorial/workflow";

// ── Fixtures ─────────────────────────────────────────────────────────────────

const admittedHeritage = {
  admitted: true,
  track: "heritage_track_a" as const,
  confidence: 1.0,
  matchedCriteria: {
    inscriptionsVerified: true,
    statutoryProtection: true,
    dynasticPatronage: true,
    classicalCircuit: true,
    architecturalFeat: false,
    highFootfall: false,
    globalPhilosophySeat: false,
  },
};

const admittedContemporary = {
  admitted: true,
  track: "contemporary_track_b" as const,
  confidence: 0.85,
  matchedCriteria: {
    inscriptionsVerified: false,
    statutoryProtection: false,
    dynasticPatronage: false,
    classicalCircuit: false,
    architecturalFeat: true,
    highFootfall: true,
    globalPhilosophySeat: false,
  },
};

const passingGateInput = {
  id: "0199e0d2-0000-7000-8000-000000000001",
  canonical_slug: "test-temple",
  state_id: "state-1",
  district_id: "district-1",
  name_en: "Test Temple",
  summary_en: "A test temple summary",
  latitude: 17.0,
  longitude: 81.0,
  prominence: "standard" as const,
  traditionsCount: 1,
  settingsCount: 1,
  admissibleSourceCount: 1,
  factCheckApproved: false,
  claims: [],
};

// ── Tier derivation ──────────────────────────────────────────────────────────

describe("deriveEvidenceTier", () => {
  it("assigns source_attributed on inscription evidence regardless of connector quality", () => {
    const r = deriveEvidenceTier({ evaluation: admittedHeritage, sourceQuality: "C", quarantined: false });
    assert.equal(r.tier, "source_attributed");
    assert.match(r.reason, /inscription/);
  });

  it("assigns source_attributed for a Level-A source alone", () => {
    const r = deriveEvidenceTier({
      evaluation: { ...admittedContemporary, matchedCriteria: { ...admittedContemporary.matchedCriteria, architecturalFeat: false, highFootfall: false } },
      sourceQuality: "A",
      quarantined: false,
    });
    assert.equal(r.tier, "source_attributed");
  });

  it("assigns community_attributed for single-evidence OSM-quality intake", () => {
    const r = deriveEvidenceTier({ evaluation: admittedContemporary, sourceQuality: "C", quarantined: false });
    assert.equal(r.tier, "community_attributed");
  });

  it("tiers quarantined (placeable) intake as community_attributed — corrections are the QA, not pre-publish review", () => {
    const r = deriveEvidenceTier({ evaluation: admittedHeritage, sourceQuality: "A", quarantined: true });
    assert.equal(r.tier, "community_attributed");
  });

  it("tiers rejected intake as community_attributed when a placeable row exists", () => {
    const r = deriveEvidenceTier({
      evaluation: { ...admittedContemporary, admitted: false, track: null, confidence: 0.3 },
      sourceQuality: "C",
      quarantined: false,
    });
    assert.equal(r.tier, "community_attributed");
  });

  it("assigns source_attributed for high-confidence heritage admission without explicit signals", () => {
    const evaluation = {
      ...admittedHeritage,
      confidence: 0.88,
      matchedCriteria: { ...admittedHeritage.matchedCriteria, inscriptionsVerified: false, statutoryProtection: false, dynasticPatronage: false, classicalCircuit: false },
    };
    const r = deriveEvidenceTier({ evaluation, sourceQuality: "C", quarantined: false });
    assert.equal(r.tier, "source_attributed");
  });
});

// ── Automated admission publishing gates ─────────────────────────────────────

describe("validatePublishingGates with autoAdmission", () => {
  it("passes without fact-check approval when the automated path is used", () => {
    const gate = validatePublishingGates(passingGateInput as any, {
      autoAdmission: { tier: "source_attributed" },
    });
    assert.equal(gate.passed, true, gate.blockingIssues.join("; "));
  });

  it("fails without fact-check approval on the human path", () => {
    const gate = validatePublishingGates(passingGateInput as any, {});
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /fact-checker approval/i.test(i)));
  });

  it("refuses flagship records on the automated path", () => {
    const gate = validatePublishingGates({ ...passingGateInput, prominence: "flagship" } as any, {
      autoAdmission: { tier: "source_attributed" },
    });
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /standard-prominence/i.test(i)));
  });

  it("refuses community-attributed records that carry human-approved claims", () => {
    const gate = validatePublishingGates(
      { ...passingGateInput, claims: [{ kind: "official_record", review_status: "approved", hasSource: true }] } as any,
      { autoAdmission: { tier: "community_attributed" } }
    );
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /human-approved claims/i.test(i)));
  });

  it("still hard-fails quarantined records on the automated path", () => {
    const gate = validatePublishingGates({ ...passingGateInput, quarantineReason: "below admission threshold" } as any, {
      autoAdmission: { tier: "source_attributed" },
    });
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /quarantine/i.test(i)));
  });

  it("still hard-fails records outside the India extent on the automated path", () => {
    const gate = validatePublishingGates({ ...passingGateInput, latitude: 51.5, longitude: -0.1 } as any, {
      autoAdmission: { tier: "source_attributed" },
    });
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /sovereign India/i.test(i)));
  });

  it("still requires cited claims on the automated path", () => {
    const gate = validatePublishingGates(
      { ...passingGateInput, claims: [{ kind: "inscription", review_status: "draft", hasSource: false }] } as any,
      { autoAdmission: { tier: "source_attributed" } }
    );
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /citation or explicit oral-tradition/i.test(i)));
  });

  it("allows community-attributed records with only machine-draft claims", () => {
    const gate = validatePublishingGates(
      { ...passingGateInput, claims: [{ kind: "official_record", review_status: "draft", hasSource: true }] } as any,
      { autoAdmission: { tier: "community_attributed" } }
    );
    assert.equal(gate.passed, true, gate.blockingIssues.join("; "));
  });

  it("community pin path waives content gates for records with no traditions, settings, or claims", () => {
    const gate = validatePublishingGates(
      { ...passingGateInput, traditionsCount: 0, settingsCount: 0, admissibleSourceCount: 0 } as any,
      { autoAdmission: { tier: "community_attributed" } }
    );
    assert.equal(gate.passed, true, gate.blockingIssues.join("; "));
  });

  it("content gates still apply to source-attributed records", () => {
    const gate = validatePublishingGates(
      { ...passingGateInput, traditionsCount: 0 } as any,
      { autoAdmission: { tier: "source_attributed" } }
    );
    assert.equal(gate.passed, false);
    assert.ok(gate.blockingIssues.some((i) => /religious tradition/i.test(i)));
  });
});

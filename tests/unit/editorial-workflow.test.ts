import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canTransition,
  assertCanTransition,
  listAllowedTransitions,
  validatePublishingGates,
  canPublish,
  type PublishingGateInput,
} from "../../src/lib/editorial/workflow";
import {
  listConnectors,
  getConnector,
  isLicenseAllowed,
  connectorHealth,
  validateConnector,
  checkAll,
} from "../../src/lib/ingest/registry";
import type { Connector } from "../../src/lib/ingest/connector";

function validGovernedInput(overrides: Partial<PublishingGateInput> = {}): PublishingGateInput {
  return {
    id: "0199e0d2-0000-7000-8000-000000000001",
    slug: "test-kshetra",
    state_id: "state-1",
    district_id: "dist-1",
    name_en: "Sri Mallikarjuna Swamy Temple",
    summary_en: "Ancient hill shrine documented in 14th-century inscriptions.",
    latitude: 16.0734,
    longitude: 78.8687,
    traditions: ["shiva"],
    settings: ["hill"],
    admissibleSourceCount: 1,
    factCheckApproved: true,
    prominence: "standard",
    ...overrides,
  };
}

describe("Editorial workflow role transitions", () => {
  it("enforces role permissions across states", () => {
    assert.equal(canTransition("researcher", "draft", "ready_for_editorial_review"), true);
    assert.equal(canTransition("researcher", "ready_to_publish", "published"), false);
    assert.equal(canTransition("publisher", "ready_to_publish", "published"), true);
    assert.equal(canTransition("administrator", "archived", "draft"), true);
    assert.equal(canTransition("translator", "draft", "archived"), false);
  });

  it("lists allowed transitions and throws cleanly on disallowed assertCanTransition", () => {
    assert.deepEqual(listAllowedTransitions("researcher", "draft"), [
      "needs_sources",
      "ready_for_editorial_review",
    ]);
    assert.ok(listAllowedTransitions("administrator", "ready_to_publish").includes("published"));
    assert.doesNotThrow(() => assertCanTransition("editor", "ready_for_editorial_review", "in_editorial_review"));
    assert.throws(
      () => assertCanTransition("translator", "ready_to_publish", "published"),
      /not permitted for role 'translator'/
    );
  });
});

describe("Governed publishing gates & canPublish", () => {
  it("passes a complete standard governed record", () => {
    const res = canPublish("publisher", "ready_to_publish", validGovernedInput());
    assert.equal(res.passed, true);
    assert.deepEqual(res.blockingIssues, []);
  });

  it("blocks disallowed role or state in canPublish", () => {
    const res = canPublish("editor", "ready_to_publish", validGovernedInput());
    assert.equal(res.passed, false);
    assert.match(res.blockingIssues[0], /cannot publish/);
  });

  it("rejects missing required fields, duplicate slugs, and invalid coordinates", () => {
    const res = validatePublishingGates({
      slugUnique: false,
      coordinatesValid: false,
      latitude: Number.NaN,
      longitude: 78.0,
      hasUnresolvedBlockingCorrection: true,
    });
    assert.equal(res.passed, false);
    assert.ok(res.blockingIssues.some((x) => /Stable identity/.test(x)));
    assert.ok(res.blockingIssues.some((x) => /Canonical slug must be unique/.test(x)));
    assert.ok(res.blockingIssues.some((x) => /sovereign India extent/.test(x)));
    assert.ok(res.blockingIssues.some((x) => /district\/state boundary/.test(x)));
    assert.ok(res.blockingIssues.some((x) => /Unresolved blocking correction/.test(x)));
  });

  it("validates claim evidence classes, citations, and oral-tradition provenance", () => {
    const res = validatePublishingGates(
      validGovernedInput({
        claims: [
          { kind: null },
          { kind: "inscription", hasSource: false, sourceCount: 0 },
          { kind: "oral_tradition", hasProvenance: false },
          { kind: "oral_tradition", hasProvenance: true },
        ],
      })
    );
    assert.equal(res.passed, false);
    assert.equal(res.blockingIssues.length, 4);
    assert.ok(res.blockingIssues.some((x) => /must have an evidence class/.test(x)));
    assert.ok(res.blockingIssues.some((x) => /Claim #2 requires a citation/i.test(x)));
    assert.ok(res.blockingIssues.some((x) => /Claim #3 requires provenance/i.test(x)));
  });

  it("enforces flagship image metadata, separation of duties, and material change reopening", () => {
    const missingMedia = validatePublishingGates(
      validGovernedInput({ prominence: "flagship", hasPrimaryImage: false })
    );
    assert.equal(missingMedia.passed, false);
    assert.ok(missingMedia.blockingIssues.some((x) => /Flagship records require a primary image/.test(x)));

    const badMediaAndSod = validatePublishingGates(
      validGovernedInput({
        prominence: "flagship",
        hasPrimaryImage: true,
        primaryMedia: {
          alt_text_en: "",
          rights_holder: "",
          license: "",
          expires_at: "2020-01-01T00:00:00.000Z",
          moderation_status: "pending",
        },
        authorId: "user-1",
        publisherId: "user-1",
        lastHistoricalChangeAt: "2026-09-02T00:00:00.000Z",
        lastFactCheckAt: "2026-09-01T00:00:00.000Z",
      }),
      { isMaterialHistoricalChange: true }
    );
    assert.equal(badMediaAndSod.passed, false);
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /alt text/.test(x)));
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /rights holder and license/.test(x)));
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /rights have expired/.test(x)));
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /moderation-approved/.test(x)));
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /separation of duties/.test(x)));
    assert.ok(badMediaAndSod.blockingIssues.some((x) => /reopening fact-check/.test(x)));

    const nullMedia = validatePublishingGates(
      validGovernedInput({ hasPrimaryImage: true, primaryMedia: null })
    );
    assert.equal(nullMedia.passed, false);
    assert.ok(nullMedia.blockingIssues.some((x) => /Primary image rights metadata/.test(x)));
  });
});

describe("Ingest connector registry & health validation", () => {
  it("lists, looks up, checks licenses, and validates registered connectors", () => {
    const all = listConnectors();
    assert.ok(all.length >= 6);
    const osm = getConnector("osm");
    assert.ok(osm);
    assert.equal(isLicenseAllowed(osm, "ODbL-1.0"), true);
    assert.equal(isLicenseAllowed(osm, "PROPRIETARY"), false);

    const health = connectorHealth();
    const ap = health.find((h) => h.id === "ap-endowments");
    assert.equal(ap?.status, "rejected");
    assert.ok(ap?.rejectedReason);

    const summary = checkAll();
    assert.equal(summary.ok, true);
    assert.deepEqual(summary.errors, []);
  });

  it("reports validation errors for malformed connector definitions", () => {
    const bad = {
      id: "Invalid ID",
      schedule: { cron: "* *", jitterMs: -1 },
      sourceQuality: "Z",
      licenseAllowlist: "not-an-array",
      shard: { perState: false, maxPerTick: 500, ratePerSecond: 20 },
      fetch: null,
      normalize: null,
      externalId: null,
    } as unknown as Connector;
    const errs = validateConnector(bad);
    assert.ok(errs.length >= 8);
  });
});

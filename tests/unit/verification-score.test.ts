import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeVerificationScore,
  isAuthoritativeUrl,
  hostnameFromUrl,
  SCORE_WEIGHTS,
  DISPUTED_CONTRADICTION_MINIMUM,
} from "../../src/lib/verification/score";

const base = {
  evidenceTier: "community_attributed" as const,
  hasTraditions: false,
  hasSettings: false,
  hasCitedClaims: false,
  hasTeluguName: false,
  hasPrimaryImage: false,
  hasSchedule: false,
  authoritativeCount: 0,
  plainCitationCount: 0,
  contradictionCount: 0,
  noteCount: 0,
};

describe("computeVerificationScore", () => {
  it("starts community records low and governed records high", () => {
    assert.equal(computeVerificationScore(base).score, SCORE_WEIGHTS.tierBase.community_attributed);
    assert.equal(
      computeVerificationScore({ ...base, evidenceTier: "governed" }).score,
      SCORE_WEIGHTS.tierBase.governed
    );
  });

  it("raises the score for citations, capped at the authoritative ceiling", () => {
    const few = computeVerificationScore({ ...base, authoritativeCount: 2 });
    assert.equal(few.score, SCORE_WEIGHTS.tierBase.community_attributed + 2 * SCORE_WEIGHTS.authoritativeCitation);
    const many = computeVerificationScore({ ...base, authoritativeCount: 100 });
    assert.equal(many.score, SCORE_WEIGHTS.tierBase.community_attributed + SCORE_WEIGHTS.authoritativeCap);
  });

  it("lowers the score for contradictions without going below zero", () => {
    const one = computeVerificationScore({ ...base, contradictionCount: 1 });
    assert.equal(one.score, SCORE_WEIGHTS.tierBase.community_attributed + SCORE_WEIGHTS.contradiction);
    const crushed = computeVerificationScore({ ...base, contradictionCount: 50 });
    assert.equal(crushed.score, 0);
  });

  it("marks a record disputed at the contradiction threshold regardless of score", () => {
    const disputed = computeVerificationScore({
      ...base,
      evidenceTier: "governed",
      contradictionCount: DISPUTED_CONTRADICTION_MINIMUM,
    });
    assert.equal(disputed.status, "disputed");
  });

  it("categorizes status by thresholds", () => {
    assert.equal(computeVerificationScore({ ...base, evidenceTier: "governed" }).status, "verified");
    assert.equal(computeVerificationScore(base).status, "needs_verification");
    const mid = computeVerificationScore({ ...base, authoritativeCount: 3 });
    assert.equal(mid.status, "in_progress");
  });

  it("adds content bonuses up to the cap", () => {
    const full = computeVerificationScore({
      ...base,
      hasTraditions: true,
      hasSettings: true,
      hasCitedClaims: true,
      hasTeluguName: true,
      hasPrimaryImage: true,
      hasSchedule: true,
    });
    assert.equal(full.contentScore, SCORE_WEIGHTS.contentCap);
  });

  it("counts notes only up to their small cap", () => {
    const many = computeVerificationScore({ ...base, noteCount: 100 });
    assert.equal(many.score, SCORE_WEIGHTS.tierBase.community_attributed + SCORE_WEIGHTS.noteCap);
  });
});

describe("authority classification", () => {
  it("recognizes authoritative government and wikidata domains", () => {
    assert.equal(isAuthoritativeUrl("https://asi.nic.in/foo"), true);
    assert.equal(isAuthoritativeUrl("https://aptemples.gov.in/foo"), true);
    assert.equal(isAuthoritativeUrl("https://www.wikidata.org/wiki/Q123"), true);
    assert.equal(isAuthoritativeUrl("https://evil.example/gov.in"), false);
    assert.equal(isAuthoritativeUrl("https://notgov.in/"), false);
    assert.equal(isAuthoritativeUrl(null), false);
    assert.equal(isAuthoritativeUrl("not-a-url"), false);
  });

  it("extracts hostnames safely", () => {
    assert.equal(hostnameFromUrl("https://Example.COM/path"), "example.com");
    assert.equal(hostnameFromUrl("garbage"), null);
  });
});

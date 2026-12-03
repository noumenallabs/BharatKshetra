// Evidence tier derivation — the single definition shared by ingest
// (import-process), the tier backfill sweep, and the auto-admission publisher.
//
// Tiers describe how a record's public content is backed, never that it was
// human-verified:
//   source_attributed    — antiquity/authority evidence (inscriptions, statutory
//                          protection, canonical circuits) or a Level-A source;
//                          publishes with citations
//   community_attributed — crowd-sourced record without admission evidence;
//                          publishes as a labeled map-pin record (name +
//                          location only, no factual history content). This
//                          includes quarantined intake: quarantine only means
//                          "below admission threshold", and quarantined temple
//                          rows are placeable by construction (real coordinates
//                          + a human-given name — see isPlaceableForQuarantine),
//                          so they tier as community pins whose QA is the
//                          post-publish corrections loop, not pre-publish review
//   governed             — the human editorial track (default; rejected intake
//                          never becomes a row)

import type { AdmissionEvaluationResult } from "./admission-evaluator";

export type EvidenceTier = "source_attributed" | "community_attributed" | "governed";

export interface EvidenceTierInput {
  evaluation: Pick<AdmissionEvaluationResult, "admitted" | "track" | "confidence" | "matchedCriteria">;
  sourceQuality: string; // connector/source quality level "A".."D"
  quarantined: boolean;
}

export interface EvidenceTierResult {
  tier: EvidenceTier;
  reason: string;
  confidence: number;
}

export function deriveEvidenceTier(input: EvidenceTierInput): EvidenceTierResult {
  const { evaluation, sourceQuality, quarantined } = input;

  // Placeable-but-unevidenced intake: publishable as a labeled community pin.
  if (quarantined || !evaluation.admitted) {
    return {
      tier: "community_attributed",
      reason: quarantined
        ? "community_attributed: below admission threshold — placeable crowd-sourced record, name and location only"
        : "community_attributed: single crowd-sourced evidence",
      confidence: evaluation.confidence,
    };
  }

  const criteria = evaluation.matchedCriteria;
  const authoritySignals: string[] = [];
  if (sourceQuality === "A") authoritySignals.push("level-A source");
  if (criteria.inscriptionsVerified) authoritySignals.push("verified inscription evidence");
  if (criteria.statutoryProtection) authoritySignals.push("statutory heritage protection");
  if (criteria.classicalCircuit) authoritySignals.push("canonical sacred circuit membership");
  if (criteria.dynasticPatronage) authoritySignals.push("historic dynastic patronage");

  if (authoritySignals.length > 0 || (evaluation.track === "heritage_track_a" && evaluation.confidence >= 0.85)) {
    if (authoritySignals.length === 0) authoritySignals.push("heritage track with high admission confidence");
    return {
      tier: "source_attributed",
      reason: `source_attributed: ${authoritySignals.join(", ")}`,
      confidence: evaluation.confidence,
    };
  }

  return {
    tier: "community_attributed",
    reason: `community_attributed: single crowd-sourced evidence via ${evaluation.track ?? "unknown"} track admission`,
    confidence: evaluation.confidence,
  };
}

/**
 * Verification score — a persisted 0–100 metric describing how well a record's
 * public content is independently corroborated. It is deliberately separate
 * from the publishing-gate score (review-score.ts): the gate score asks "can
 * this publish", the verification score asks "how much do we trust what's
 * published".
 *
 * The score is DETERMINISTIC: recomputed from DB content + verification-event
 * aggregates. Agents never write the score — they submit findings (citations,
 * contradictions, notes) and the score moves. Any weight change here must be
 * reflected by re-running recomputeVerificationScore for all rows (see
 * scripts/verification-stats.ts --recompute).
 */

export type EvidenceTier = "source_attributed" | "community_attributed" | "governed";

export type VerificationStatus =
  | "needs_verification"
  | "in_progress"
  | "well_sourced"
  | "verified"
  | "disputed";

// Domain allowlist for authoritative citations. Everything else counts as a
// plain citation at lower weight. Keep lowercase; match against hostname suffix.
export const AUTHORITATIVE_DOMAIN_SUFFIXES = [
  "gov.in",
  "nic.in",
  "asi.nic.in",
  "wikidata.org",
];

export const SCORE_WEIGHTS = {
  tierBase: {
    governed: 85,
    source_attributed: 65,
    community_attributed: 25,
  } as Record<EvidenceTier, number>,
  content: {
    traditions: 5,
    settings: 5,
    citedClaims: 5,
    teluguName: 5,
    primaryImage: 5,
    schedule: 5,
  },
  contentCap: 30,
  authoritativeCitation: 8,
  authoritativeCap: 40,
  plainCitation: 3,
  plainCap: 15,
  contradiction: -15,
  contradictionCap: -45,
  note: 1,
  noteCap: 5,
};

export const STATUS_THRESHOLDS = {
  verified: 85,
  wellSourced: 65,
  inProgress: 40,
};

export const DISPUTED_CONTRADICTION_MINIMUM = 2;

export interface VerificationScoreInput {
  evidenceTier: EvidenceTier;
  hasTraditions: boolean;
  hasSettings: boolean;
  hasCitedClaims: boolean;
  hasTeluguName: boolean;
  hasPrimaryImage: boolean;
  hasSchedule: boolean;
  authoritativeCount: number;
  plainCitationCount: number;
  contradictionCount: number;
  noteCount: number;
}

export interface VerificationScoreResult {
  score: number;
  status: VerificationStatus;
  contentScore: number;
  citationScore: number;
  contradictionPenalty: number;
}

function cap(value: number, magnitude: number): number {
  return Math.max(-magnitude, Math.min(magnitude, value));
}

export function hostnameFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isAuthoritativeUrl(url: string | null | undefined): boolean {
  const host = hostnameFromUrl(url);
  if (!host) return false;
  return AUTHORITATIVE_DOMAIN_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export function computeVerificationScore(input: VerificationScoreInput): VerificationScoreResult {
  const w = SCORE_WEIGHTS;

  const contentRaw =
    (input.hasTraditions ? w.content.traditions : 0) +
    (input.hasSettings ? w.content.settings : 0) +
    (input.hasCitedClaims ? w.content.citedClaims : 0) +
    (input.hasTeluguName ? w.content.teluguName : 0) +
    (input.hasPrimaryImage ? w.content.primaryImage : 0) +
    (input.hasSchedule ? w.content.schedule : 0);
  const contentScore = cap(contentRaw, w.contentCap);

  const citationScore =
    cap(input.authoritativeCount * w.authoritativeCitation, w.authoritativeCap) +
    cap(input.plainCitationCount * w.plainCitation, w.plainCap);

  const contradictionPenalty = cap(
    input.contradictionCount * w.contradiction,
    Math.abs(w.contradictionCap)
  );

  const raw =
    w.tierBase[input.evidenceTier] +
    contentScore +
    Math.max(citationScore, 0) +
    contradictionPenalty +
    cap(input.noteCount * w.note, w.noteCap);
  const score = Math.max(0, Math.min(100, Math.round(raw)));

  const disputed = input.contradictionCount >= DISPUTED_CONTRADICTION_MINIMUM;
  const status: VerificationStatus = disputed
    ? "disputed"
    : score >= STATUS_THRESHOLDS.verified
      ? "verified"
      : score >= STATUS_THRESHOLDS.wellSourced
        ? "well_sourced"
        : score >= STATUS_THRESHOLDS.inProgress
          ? "in_progress"
          : "needs_verification";

  return { score, status, contentScore, citationScore, contradictionPenalty };
}

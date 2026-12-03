/**
 * Bharat Kshetra Hierarchical Spatial-Phonetic Entity Matcher
 *
 * Implements Stage 3 of Kshetragyāna Engine:
 *  - Spheroidal distance bounding (250m geodesic radius)
 *  - Indic Sound Matrix invariant key matching
 *  - Sub-Shrine Topology Guard: Prevents collapsing distinct sanctums
 *    (e.g. Srirangam Ranganayaki Thayar Sannidhi into Ranganathaswamy Temple)
 *    and routes them to parent-child sub-shrine hierarchy.
 */

import { generateIndicSoundMatrixKey, indicPhoneticMatch } from "./indic-phonetics";

export interface MatchCandidate {
  name: string;
  latitude: number;
  longitude: number;
  primaryDeity?: string | null;
  shrineTypeHint?: "standalone" | "complex_root" | "sub_shrine" | "sacred_compound_feature";
}

export interface ExistingEntity {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  primaryDeity?: string | null;
  shrineType?: "standalone" | "complex_root" | "sub_shrine" | "sacred_compound_feature";
  parentTempleId?: string | null;
}

export interface EntityResolutionResult {
  action: "merge_cluster" | "link_sub_shrine" | "create_new_entity";
  matchedEntityId?: string;
  parentTempleId?: string;
  shrineType: "standalone" | "complex_root" | "sub_shrine" | "sacred_compound_feature";
  confidence: number;
  distanceMeters: number;
  phoneticSimilarity: number;
  reasons: string[];
}

const SUB_SHRINE_MARKERS = [
  "sannidhi", "sannidhanam", "thayar", "amman", "alayam", "kovil",
  "shrine", "gopuram", "pushkarini", "kalyana mandapam", "parivara",
  "upalaya", "sub-shrine", "sub shrine", "sanctum"
];

// Generic tokens carry no identity: "Hanuman Temple" x339 all normalize to
// "hanuman". They are stripped so duplicate detection compares distinctive
// tokens only.
const GENERIC_NAME_TOKENS = new Set([
  "sri", "shri", "shree", "sree", "arulmigu", "sree",
  "temple", "mandir", "mandiram", "mandira", "kovil", "koil", "alayam", "alaya",
  "devasthanam", "devalaya", "devasthan", "gudi", "ksetra", "kshetra",
  "sannidhi", "sannidhanam", "swamy", "swami", "the", "of", "at", "in",
]);

/** Auto-merge radius for name-identical same-district pairs (meters). */
export const COARSE_MERGE_DISTANCE_METERS = 500;
/** Above this, a name-identical pair is a coordinate conflict, not a merge. */
export const COARSE_CONFLICT_DISTANCE_METERS = 2000;
/** Single-token generic names (e.g. "hanuman") only pair within this radius. */
export const GENERIC_NAME_PAIR_DISTANCE_METERS = 2000;

/**
 * Normalizes a temple name to distinctive tokens: lowercase, punctuation
 * folded, generic religious/building tokens removed.
 */
export function normalizeTempleNameForMatch(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0 && !GENERIC_NAME_TOKENS.has(t));
}

export interface CoarseDuplicateResult {
  matchedEntityId: string;
  distanceMeters: number;
  confidence: number;
  /** "merge" (auto-safe) or "review" (human list) or "conflict" (far-apart flag). */
  tier: "merge" | "review" | "conflict";
  reasons: string[];
}

/**
 * District-wide second-chance duplicate detection for coarse geotags
 * (article-level or village-centroid coordinates that miss the 250m local
 * tier). Pure function over same-district entities; the caller decides the
 * tier action. Returns null when there is no name-identical candidate.
 */
export function findCoarseDuplicate(
  candidate: MatchCandidate,
  districtEntities: ExistingEntity[]
): CoarseDuplicateResult | null {
  const candTokens = normalizeTempleNameForMatch(candidate.name);
  if (candTokens.length === 0) return null;
  const candKey = candTokens.join(" ");
  const candSingle = candTokens.length === 1;

  // Subset rule: the smaller token set must be fully contained in the larger
  // ("Palnadu Kotappakonda Trikoteswara" matches "Kotappakonda Trikoteswara"),
  // with at least 2 shared distinctive tokens so pairs sharing one common
  // word cannot match. Single-token names require exact equality.
  const tokenSubset = (a: string[], b: string[]): boolean => {
    const [small, large] = a.length <= b.length ? [a, b] : [b, a];
    if (small.length < 2) return small.length === 1 && large.length === 1 && small[0] === large[0];
    const largeSet = new Set(large);
    return small.every((t) => largeSet.has(t));
  };

  // Narrower than the local-tier marker list: "amman"/"alayam"/"kovil" are
  // ordinary standalone name parts, not sub-shrine evidence at district scale.
  const coarseSubMarker = (n: string) => {
    const lower = n.toLowerCase();
    return ["sannidhi", "sannidhanam", "thayar", "gopuram", "pushkarini", "kalyana mandapam", "parivara", "upalaya", "sub-shrine", "sub shrine", "sanctum"].some((m) => lower.includes(m));
  };

  let best: { entity: ExistingEntity; distance: number } | null = null;
  for (const entity of districtEntities) {
    if (entity.shrineType === "sub_shrine") continue;
    if (coarseSubMarker(candidate.name) || coarseSubMarker(entity.name)) continue;
    const entTokens = normalizeTempleNameForMatch(entity.name);
    if (entTokens.length === 0 || !tokenSubset(candTokens, entTokens)) continue;
    const distance = calculateGeodesicDistanceMeters(
      candidate.latitude,
      candidate.longitude,
      entity.latitude,
      entity.longitude
    );
    // Single-token generic names pair only when close: statewide there are
    // hundreds of genuinely distinct "Hanuman Temple" shrines.
    if (candSingle && distance > GENERIC_NAME_PAIR_DISTANCE_METERS) continue;
    if (!best || distance < best.distance) best = { entity, distance };
  }
  if (!best) return null;

  const name = best.entity.name;
  // Single-token generic names never auto-merge: two neighboring villages can
  // each have a "Ramalayam" 400m apart. They cap at human review.
  // Two-token pairs (e.g. "sai baba") merge only within the tight local-style
  // radius: such pairings are common enough to occur twice in one neighborhood.
  const sharedCount = Math.min(candTokens.length, normalizeTempleNameForMatch(name).length);
  const mergeRadius = sharedCount >= 3 ? COARSE_MERGE_DISTANCE_METERS : CLUSTER_DISTANCE_THRESHOLD_METERS;
  if (best.distance <= mergeRadius && !candSingle) {
    return {
      matchedEntityId: best.entity.id,
      distanceMeters: best.distance,
      confidence: 0.8,
      tier: "merge",
      reasons: [
        `Name-identical ("${candKey}") same-district pair ${best.distance}m apart (${name}); auto-merge safe`,
      ],
    };
  }
  if (best.distance <= COARSE_CONFLICT_DISTANCE_METERS) {
    return {
      matchedEntityId: best.entity.id,
      distanceMeters: best.distance,
      confidence: 0.6,
      tier: "review",
      reasons: [
        `Name-identical ("${candKey}") same-district pair ${best.distance}m apart (${name}); needs human merge review`,
      ],
    };
  }
  return {
    matchedEntityId: best.entity.id,
    distanceMeters: best.distance,
    confidence: 0.5,
    tier: "conflict",
    reasons: [
      `Name-identical ("${candKey}") but ${(best.distance / 1000).toFixed(1)}km apart (${name}); coordinate conflict, not a merge`,
    ],
  };
}

// Earth's mean radius in meters (WGS84 spherical approximation)
const EARTH_RADIUS_METERS = 6371008.8;
const CLUSTER_DISTANCE_THRESHOLD_METERS = 250;

/**
 * Calculates geodesic great-circle distance between two points in meters.
 */
export function calculateGeodesicDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(EARTH_RADIUS_METERS * c * 10) / 10;
}

/**
 * Detects if the candidate name contains explicit sub-shrine markers.
 */
export function hasSubShrineMarker(name: string): boolean {
  const lower = name.toLowerCase();
  return SUB_SHRINE_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Checks if candidate is a consort or parivara deity relative to the root deity.
 */
export function isConsortOrParivaraDeity(
  candidateName: string,
  candidateDeity: string | undefined | null,
  rootName: string,
  rootDeity: string | undefined | null
): boolean {
  const cName = (candidateName + " " + (candidateDeity ?? "")).toLowerCase();
  const rName = (rootName + " " + (rootDeity ?? "")).toLowerCase();

  // Vaishnava pairing: Vishnu root with Lakshmi/Thayar/Andal/Garuda/Anjaneya sub-shrine
  const isVaishnavaRoot =
    rName.includes("ranganatha") ||
    rName.includes("venkateswara") ||
    rName.includes("vishnu") ||
    rName.includes("narasimha") ||
    rName.includes("perumal") ||
    rName.includes("govinda");

  const isVaishnavaSub =
    cName.includes("thayar") ||
    cName.includes("ranganayaki") ||
    cName.includes("padmavathi") ||
    cName.includes("alamelu") ||
    cName.includes("andal") ||
    cName.includes("garuda") ||
    cName.includes("anjaneya") ||
    cName.includes("lakshmi");

  if (isVaishnavaRoot && isVaishnavaSub && !rName.includes(cName)) {
    return true;
  }

  // Shaiva pairing: Shiva root with Parvati/Amman/Murugan/Ganesha/Bhairava/Navagraha sub-shrine
  const isShaivaRoot =
    rName.includes("shiva") ||
    rName.includes("siva") ||
    rName.includes("iswara") ||
    rName.includes("eswara") ||
    rName.includes("linga") ||
    rName.includes("nataraja") ||
    rName.includes("mallikarjuna");

  const isShaivaSub =
    cName.includes("amman") ||
    cName.includes("parvati") ||
    cName.includes("sivakami") ||
    cName.includes("bhramaramba") ||
    cName.includes("murugan") ||
    cName.includes("subrahmanya") ||
    cName.includes("ganesha") ||
    cName.includes("vinayaka") ||
    cName.includes("bhairava") ||
    cName.includes("navagraha") ||
    cName.includes("dakshinamurthy");

  if (isShaivaRoot && isShaivaSub && !rName.includes(cName)) {
    return true;
  }

  return false;
}

/**
 * Matches a candidate record against an array of existing nearby entities.
 */
export function matchEntity(
  candidate: MatchCandidate,
  nearbyEntities: ExistingEntity[]
): EntityResolutionResult {
  if (!nearbyEntities || nearbyEntities.length === 0) {
    return {
      action: "create_new_entity",
      shrineType: candidate.shrineTypeHint ?? "standalone",
      confidence: 1.0,
      distanceMeters: Infinity,
      phoneticSimilarity: 0,
      reasons: ["No nearby shrines found within spatial threshold; creating new entity"],
    };
  }

  // Sort nearby entities by ascending geodesic distance
  const candidatesWithDistance = nearbyEntities
    .map((entity) => {
      const distance = calculateGeodesicDistanceMeters(
        candidate.latitude,
        candidate.longitude,
        entity.latitude,
        entity.longitude
      );
      const phonetic = indicPhoneticMatch(candidate.name, entity.name);
      return {
        entity,
        distance,
        phonetic,
      };
    })
    .sort((a, b) => a.distance - b.distance);

  const nearest = candidatesWithDistance[0];

  // ── 1. If beyond spatial threshold (>250m), create new entity ─────────────
  if (nearest.distance > CLUSTER_DISTANCE_THRESHOLD_METERS) {
    return {
      action: "create_new_entity",
      shrineType: candidate.shrineTypeHint ?? "standalone",
      confidence: 1.0,
      distanceMeters: nearest.distance,
      phoneticSimilarity: nearest.phonetic.confidence,
      reasons: [
        `Nearest existing shrine (${nearest.entity.name}) is ${nearest.distance}m away (> 250m threshold); creating new entity`,
      ],
    };
  }

  // ── 2. Candidate is within 250m: Check Sub-Shrine Topology Guard ──────────
  const candidateHasSubMarker =
    hasSubShrineMarker(candidate.name) ||
    candidate.shrineTypeHint === "sub_shrine";

  const isConsortPair = isConsortOrParivaraDeity(
    candidate.name,
    candidate.primaryDeity,
    nearest.entity.name,
    nearest.entity.primaryDeity
  );

  if (candidateHasSubMarker || isConsortPair) {
    // Determine parent root ID: if nearest is already a sub-shrine with a parent, link to root parent
    const parentId = nearest.entity.parentTempleId ?? nearest.entity.id;
    return {
      action: "link_sub_shrine",
      matchedEntityId: nearest.entity.id,
      parentTempleId: parentId,
      shrineType: "sub_shrine",
      confidence: 0.96,
      distanceMeters: nearest.distance,
      phoneticSimilarity: nearest.phonetic.confidence,
      reasons: [
        `Located ${nearest.distance}m from ${nearest.entity.name} with sub-shrine / consort characteristics (${candidate.name}); linking as sub_shrine rather than merging`,
      ],
    };
  }

  // ── 3. Candidate is within 250m and matches phonetically: Merge Cluster ────
  if (nearest.phonetic.matches || nearest.phonetic.confidence >= 0.8) {
    return {
      action: "merge_cluster",
      matchedEntityId: nearest.entity.id,
      shrineType: nearest.entity.shrineType ?? "standalone",
      confidence: nearest.phonetic.confidence,
      distanceMeters: nearest.distance,
      phoneticSimilarity: nearest.phonetic.confidence,
      reasons: [
        `Within ${nearest.distance}m of ${nearest.entity.name} with matching Indic phonetic key (${nearest.phonetic.keyA}); merging into entity cluster`,
      ],
    };
  }

  // ── 4. Within 250m but different distinct temple without sub-shrine link ──
  return {
    action: "create_new_entity",
    shrineType: "standalone",
    confidence: 0.85,
    distanceMeters: nearest.distance,
    phoneticSimilarity: nearest.phonetic.confidence,
    reasons: [
      `Within ${nearest.distance}m of ${nearest.entity.name} but names are phonetically distinct without sub-shrine markers; creating new distinct entity`,
    ],
  };
}

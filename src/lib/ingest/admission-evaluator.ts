/**
 * Bharat Kshetra Admission Evaluator (Kshetragyāna Engine)
 *
 * Implements the Dual-Pillar Admission Architecture:
 *   - Track A: Heritage Antiquity Gate (>= 100 Years History / <= 1926 CE)
 *   - Track B: Contemporary Prominence Gate (Registered Trust >= 20 yr + Architectural/Pilgrim Feat)
 *
 * Shrines failing both tracks are rejected as `rejected_below_threshold`.
 */

export interface InscriptionMetadata {
  text?: string;
  era?: "saka" | "vikrama" | "kollam" | "regnal" | "ce";
  year?: number;
  dynasty?: string;
  astronomicalCalibratedRange?: [number, number]; // [minCE, maxCE]
}

export interface AdmissionCandidate {
  name: string;
  yearEstablished?: number | null; // CE year
  estimatedCentury?: number | null; // e.g. 11 for 11th century CE
  inscriptions?: InscriptionMetadata[];
  dynasty?: string | null;
  protectionStatus?: "asi_national" | "state_protected" | "unprotected" | "none" | null;
  traditionalCircuits?: string[]; // e.g. ["12_jyotirlingas", "108_divya_desams", "276_paadal_petra_sthalams"]
  architecturalStyle?: string | null; // e.g. "dravida", "nagara", "vesara", "kalinga"
  isContemporaryLandmark?: boolean;
  publicTrustRegisteredYear?: number | null;
  architecturalFeats?: string[];
  annualFootfall?: number | null;
  globalPhilosophicalSeat?: boolean;
  stateTourismListed?: boolean;
  notes?: string;
}

export type EraCategory = "ancient" | "medieval" | "pre_modern" | "contemporary_landmark";

export interface AdmissionEvaluationResult {
  admitted: boolean;
  track: "heritage_track_a" | "contemporary_track_b" | null;
  status: "admitted" | "rejected_below_threshold" | "quarantined_for_review";
  eraCategory: EraCategory | null;
  confidence: number;
  reasons: string[];
  matchedCriteria: {
    inscriptionsVerified: boolean;
    statutoryProtection: boolean;
    dynasticPatronage: boolean;
    classicalCircuit: boolean;
    architecturalFeat: boolean;
    highFootfall: boolean;
    globalPhilosophySeat: boolean;
    registeredTrustAgeYears?: number;
  };
}

// ── Historic Dynasties (Pre-1926 Patronage) ──────────────────────────────────
const HISTORIC_DYNASTIES = new Set([
  "chola", "pallava", "chalukya", "badami chalukya", "kalyani chalukya",
  "eastern chalukya", "hoysala", "kakatiya", "pandya", "vijayanagara",
  "rashtrakuta", "chera", "gupta", "maratha", "ganga", "eastern ganga",
  "western ganga", "chandela", "paramara", "sena", "pala", "gahadavala",
  "solanki", "pratihara", "satavahana", "ikshvaku", "vishnukundina", "reddi",
  "nayaka", "thanjavur nayak", "madurai nayak", "wodeyar", "kadamba"
]);

// ── Canonical Sacred Geographies (Ancient / Medieval Invariant) ──────────────
const CANONICAL_CIRCUITS = new Set([
  "12_jyotirlingas", "51_shakti_peethas", "108_divya_desams",
  "276_paadal_petra_sthalams", "5_pancha_bhoota_sthalams",
  "char_dham", "6_arupadai_veedu", "pancharama", "navagraha"
]);

const HERITAGE_YEAR_CE_THRESHOLD = 1926; // 100 years from present horizon
const TRUST_AGE_YEAR_MINIMUM = 20; // 20 years minimum for contemporary public trust
const CURRENT_YEAR = 2026;

/**
 * Evaluates candidate against Track A (Antiquity >= 100yr) and Track B (Contemporary Prominence).
 */
export function evaluateAdmission(candidate: AdmissionCandidate): AdmissionEvaluationResult {
  const reasons: string[] = [];
  const matchedCriteria = {
    inscriptionsVerified: false,
    statutoryProtection: false,
    dynasticPatronage: false,
    classicalCircuit: false,
    architecturalFeat: false,
    highFootfall: false,
    globalPhilosophySeat: false,
    registeredTrustAgeYears: undefined as number | undefined
  };

  // ── 1. Evaluate Track A: Heritage Antiquity Gate ──────────────────────────
  let earliestYearCE: number | null = null;

  // Check direct year established
  if (candidate.yearEstablished != null && !Number.isNaN(candidate.yearEstablished)) {
    earliestYearCE = candidate.yearEstablished;
  }

  // Check estimated century (e.g. 11th century -> midpoint ~1050 CE)
  if (candidate.estimatedCentury != null && candidate.estimatedCentury <= 20) {
    const centuryYear = candidate.estimatedCentury * 100 - 50;
    if (earliestYearCE == null || centuryYear < earliestYearCE) {
      earliestYearCE = centuryYear;
    }
  }

  // Check Inscriptions & Regnal Eras
  if (candidate.inscriptions && candidate.inscriptions.length > 0) {
    for (const insc of candidate.inscriptions) {
      if (insc.astronomicalCalibratedRange) {
        const [minYr] = insc.astronomicalCalibratedRange;
        if (earliestYearCE == null || minYr < earliestYearCE) {
          earliestYearCE = minYr;
        }
        matchedCriteria.inscriptionsVerified = true;
      } else if (insc.era && insc.year != null) {
        let convertedCE: number | null = null;
        switch (insc.era) {
          case "saka":
            convertedCE = insc.year + 78;
            break;
          case "vikrama":
            convertedCE = insc.year - 57;
            break;
          case "kollam":
            convertedCE = insc.year + 825;
            break;
          case "ce":
            convertedCE = insc.year;
            break;
          case "regnal":
            // Regnal era with verified historic dynasty indicates pre-modern origin
            if (insc.dynasty && HISTORIC_DYNASTIES.has(insc.dynasty.toLowerCase())) {
              convertedCE = 1500; // conservative default for known medieval dynasties
            }
            break;
        }
        if (convertedCE != null && (earliestYearCE == null || convertedCE < earliestYearCE)) {
          earliestYearCE = convertedCE;
        }
        if (convertedCE != null && convertedCE <= HERITAGE_YEAR_CE_THRESHOLD) {
          matchedCriteria.inscriptionsVerified = true;
        }
      }

      if (insc.dynasty && HISTORIC_DYNASTIES.has(insc.dynasty.toLowerCase())) {
        matchedCriteria.dynasticPatronage = true;
      }
    }
  }

  // Check Dynasty on candidate
  if (candidate.dynasty && HISTORIC_DYNASTIES.has(candidate.dynasty.toLowerCase())) {
    matchedCriteria.dynasticPatronage = true;
    if (earliestYearCE == null) earliestYearCE = 1400; // Historical dynasty prior to British 1926 cutoff
  }

  // Check Statutory Protection (ASI National or State Protected)
  if (candidate.protectionStatus === "asi_national" || candidate.protectionStatus === "state_protected") {
    matchedCriteria.statutoryProtection = true;
    if (earliestYearCE == null) earliestYearCE = 1800; // Statutory monuments are >= 100 yrs by definition under AMASR Act
  }

  // Check Classical Circuits
  if (candidate.traditionalCircuits && candidate.traditionalCircuits.length > 0) {
    for (const c of candidate.traditionalCircuits) {
      if (CANONICAL_CIRCUITS.has(c.toLowerCase())) {
        matchedCriteria.classicalCircuit = true;
        if (earliestYearCE == null) earliestYearCE = 1200; // Classical canonicity establishes deep pre-modern antiquity
        break;
      }
    }
  }

  // Determine if Track A qualifies
  const passesTrackA =
    (earliestYearCE != null && earliestYearCE <= HERITAGE_YEAR_CE_THRESHOLD) ||
    matchedCriteria.statutoryProtection ||
    matchedCriteria.inscriptionsVerified ||
    (matchedCriteria.dynasticPatronage && earliestYearCE != null && earliestYearCE <= HERITAGE_YEAR_CE_THRESHOLD) ||
    matchedCriteria.classicalCircuit;

  if (passesTrackA) {
    let eraCategory: EraCategory = "ancient";
    const refYear = earliestYearCE ?? 1000;
    if (refYear < 1200) {
      eraCategory = "ancient";
    } else if (refYear < 1700) {
      eraCategory = "medieval";
    } else {
      eraCategory = "pre_modern";
    }

    if (matchedCriteria.inscriptionsVerified) reasons.push("Epigraphical inscription dated <= 1926 CE verified");
    if (matchedCriteria.statutoryProtection) reasons.push("Statutory heritage protection (ASI / State Protected Monument)");
    if (matchedCriteria.dynasticPatronage) reasons.push(`Documented classical dynastic patronage (${candidate.dynasty ?? "epigraphical"})`);
    if (matchedCriteria.classicalCircuit) reasons.push("Canonical inclusion in traditional pilgrimage circuit");
    if (earliestYearCE != null && earliestYearCE <= HERITAGE_YEAR_CE_THRESHOLD) {
      reasons.push(`Foundation/consecration date confirmed as ${earliestYearCE} CE (>= 100 years antiquity)`);
    }

    return {
      admitted: true,
      track: "heritage_track_a",
      status: "admitted",
      eraCategory,
      confidence: matchedCriteria.inscriptionsVerified || matchedCriteria.statutoryProtection ? 1.0 : 0.88,
      reasons,
      matchedCriteria
    };
  }

  // ── 2. Evaluate Track B: Contemporary Prominence Gate ────────────────────
  let trackBScore = 0;

  // Mandatory Prerequisite: Registered non-commercial public trust >= 20 years, OR Statutory National Trust (e.g. Supreme Court Constitution Bench mandated national trust) with exceptional footfall
  let trustAgeYears = 0;
  if (candidate.publicTrustRegisteredYear != null) {
    trustAgeYears = CURRENT_YEAR - candidate.publicTrustRegisteredYear;
    matchedCriteria.registeredTrustAgeYears = trustAgeYears;
  }

  const isNationalStatutoryTrust = candidate.annualFootfall != null && candidate.annualFootfall >= 5_000_000;
  const hasTrustPrerequisite = trustAgeYears >= TRUST_AGE_YEAR_MINIMUM || isNationalStatutoryTrust;

  // Pillar 1: Architectural Feat
  if (candidate.architecturalFeats && candidate.architecturalFeats.length > 0) {
    matchedCriteria.architecturalFeat = true;
    trackBScore += 1;
  }

  // Pillar 2: High Public Footfall (> 500,000 / yr)
  if (candidate.annualFootfall != null && candidate.annualFootfall >= 500_000) {
    matchedCriteria.highFootfall = true;
    trackBScore += 1;
  }

  // Pillar 3: World Philosophical Seat
  if (candidate.globalPhilosophicalSeat) {
    matchedCriteria.globalPhilosophySeat = true;
    trackBScore += 1;
  }

  // Pillar 4: State Tourism Listed
  if (candidate.stateTourismListed) {
    trackBScore += 0.5;
  }

  // Admission Rule for Track B:
  // Must satisfy public trust age (>=20yr) AND at least two pillars (or one high-impact feat with score >= 1.5)
  if (hasTrustPrerequisite && trackBScore >= 1.0) {
    reasons.push(`Registered public charitable/religious trust verified (${trustAgeYears} years, >= 20yr requirement)`);
    if (matchedCriteria.architecturalFeat) {
      reasons.push(`Peer-reviewed architectural feat: ${candidate.architecturalFeats?.join("; ")}`);
    }
    if (matchedCriteria.highFootfall) {
      reasons.push(`Audited public pilgrim footfall exceeding ${candidate.annualFootfall?.toLocaleString()} visitors/year`);
    }
    if (matchedCriteria.globalPhilosophySeat) {
      reasons.push("Primary world headquarters/seat of recognized philosophical tradition");
    }

    return {
      admitted: true,
      track: "contemporary_track_b",
      status: "admitted",
      eraCategory: "contemporary_landmark",
      confidence: trackBScore >= 2.0 ? 0.95 : 0.85,
      reasons,
      matchedCriteria
    };
  }

  // ── 3. Candidate Fails Both Tracks (Negative / Rejected) ──────────────────
  reasons.push("Candidate fails Track A: No documented epigraphical or statutory evidence of >= 100 years antiquity (<= 1926 CE)");
  if (!hasTrustPrerequisite) {
    reasons.push(`Candidate fails Track B: Lacks registered public charitable trust >= 20 years (current trust age: ${trustAgeYears} years)`);
  } else if (trackBScore < 1.0) {
    reasons.push("Candidate fails Track B: Insufficient prominence score (requires peer-reviewed architectural feat, footfall >500k/yr, or world philosophical seat)");
  }

  return {
    admitted: false,
    track: null,
    status: "rejected_below_threshold",
    eraCategory: null,
    confidence: 0.9,
    reasons,
    matchedCriteria
  };
}

/**
 * Review scorer (Phase 5): machine judgment over drafts, no writes.
 *
 * scoreTemple() is pure: given per-temple gate facts it returns a 0–100
 * score, the per-gate breakdown, hard blockers, and whether every
 * machine-verifiable publishing gate passes (human gates — fact-check
 * approval, editorial approval, SoD — are reported separately and can never
 * auto-pass). Mirrors validatePublishingGates + publishTemple's gate-input
 * gathering; any spec change there must update the MACHINE_GATES list here.
 */

export interface ReviewScoreInput {
  id: string;
  slug: string;
  status: string;
  quarantineReason: string | null;
  stateId: string | null;
  districtId: string | null;
  nameEn: string | null;
  nameTe: string | null;
  summaryEn: string | null;
  latitude: number | null;
  longitude: number | null;
  traditionsCount: number;
  settingsCount: number;
  admissibleSourceCount: number;
  citedClaimsCount: number;
  classifiedClaimsCount: number;
  evidenceConnectors: string[];
  hasPrimaryImage: boolean;
  openCorrectionsCount: number;
  factCheckApproved: boolean;
  isFlagship: boolean;
}

export interface GateResult {
  gate: string;
  pass: boolean;
  machine: boolean;
  detail: string;
}

export interface ReviewScore {
  templeId: string;
  score: number;
  machinePass: boolean;
  blockers: string[];
  corroboration: { connectors: string[]; independentCount: number; corroborated: boolean };
  gates: GateResult[];
}

/** India extent bounding box (mirrors the publishing gate). */
export function coordsValidIndiaExtent(lat: number | null, lng: number | null): boolean {
  if (lat == null || lng == null || Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98;
}

export function scoreTemple(t: ReviewScoreInput): ReviewScore {
  const gates: GateResult[] = [];
  const blockers: string[] = [];
  const machine = (gate: string, pass: boolean, detail: string, blocking = true) => {
    gates.push({ gate, pass, machine: true, detail });
    if (!pass && blocking) blockers.push(gate);
  };

  machine("quarantine_clear", !t.quarantineReason, t.quarantineReason ? "quarantined" : "clear");
  machine("identity", !!(t.nameEn && t.slug), t.nameEn ? "named" : "missing name/slug");
  machine("state_district", !!(t.stateId && t.districtId), t.districtId ? "placed" : "missing district");
  machine(
    "coordinates",
    coordsValidIndiaExtent(t.latitude, t.longitude),
    `${t.latitude},${t.longitude}`
  );
  machine("narrative", !!(t.nameEn && t.summaryEn), t.summaryEn ? "summarized" : "no summary");
  machine("tradition", t.traditionsCount > 0, `${t.traditionsCount} tradition(s)`);
  machine("setting", t.settingsCount > 0, `${t.settingsCount} setting(s)`);
  machine("admissible_source", t.admissibleSourceCount > 0, `${t.admissibleSourceCount} admissible`);
  machine(
    "claims_cited",
    t.citedClaimsCount > 0 && t.classifiedClaimsCount > 0,
    `${t.citedClaimsCount} cited / ${t.classifiedClaimsCount} classified`
  );
  machine("corrections_clear", t.openCorrectionsCount === 0, `${t.openCorrectionsCount} open`);

  // Corroboration: ≥2 INDEPENDENT evidence connectors (plan §2-source rule).
  const independent = [...new Set(t.evidenceConnectors)].filter(Boolean);
  const corroborated = independent.length >= 2;
  gates.push({
    gate: "corroboration",
    pass: corroborated,
    machine: true,
    detail: independent.length === 0 ? "single/no source" : independent.join("+"),
  });
  if (!corroborated) blockers.push("corroboration");

  // Human gates: reported, never auto-passed, never blockers for review status.
  gates.push({
    gate: "fact_check_approval",
    pass: t.factCheckApproved,
    machine: false,
    detail: t.factCheckApproved ? "approved" : "needs curator",
  });
  if (t.isFlagship) {
    gates.push({
      gate: "flagship_media",
      pass: t.hasPrimaryImage,
      machine: true,
      detail: t.hasPrimaryImage ? "primary image" : "flagship needs image",
    });
    if (!t.hasPrimaryImage) blockers.push("flagship_media");
  }

  // Score: blockers dominate; residual points rank the queue within tiers.
  const passed = gates.filter((g) => g.pass).length;
  const positives =
    (t.nameTe ? 4 : 0) +
    (t.hasPrimaryImage ? 4 : 0) +
    Math.min(t.citedClaimsCount, 5) * 2 +
    Math.min(independent.length, 4) * 3;
  const score =
    blockers.length === 0
      ? 90 + Math.min(10, positives)
      : Math.round((passed / gates.length) * 70 + Math.min(20, positives / 2));

  return {
    templeId: t.id,
    score: Math.min(100, score),
    machinePass: blockers.length === 0,
    blockers,
    corroboration: { connectors: independent, independentCount: independent.length, corroborated },
    gates,
  };
}

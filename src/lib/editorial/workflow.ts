import type { AdminRole } from "@/server/auth/roles";

// ---------------------------------------------------------------------------
// Spec 10.2 — Workflow states
// ---------------------------------------------------------------------------

export type TempleWorkflowState =
  | "draft"
  | "needs_sources"
  | "ready_for_editorial_review"
  | "in_editorial_review"
  | "ready_for_fact_check"
  | "in_fact_check"
  | "ready_to_publish"
  | "published"
  | "correction_required"
  | "archived";

export type TranslationState =
  | "not_started"
  | "draft"
  | "in_review"
  | "published"
  | "outdated";

export type VisitState =
  | "unknown"
  | "captured"
  | "verified"
  | "stale"
  | "disputed";

export const TEMPLE_STATES: TempleWorkflowState[] = [
  "draft",
  "needs_sources",
  "ready_for_editorial_review",
  "in_editorial_review",
  "ready_for_fact_check",
  "in_fact_check",
  "ready_to_publish",
  "published",
  "correction_required",
  "archived",
];

// ---------------------------------------------------------------------------
// Allowed transitions with role gates — spec 10.2 + 10.4 + 10.3
// ---------------------------------------------------------------------------
// Each entry lists which roles may perform that edge. Administrator may do any.

export const TEMPLE_TRANSITIONS: Record<
  TempleWorkflowState,
  Array<{ to: TempleWorkflowState; roles: AdminRole[] }>
> = {
  draft: [
    { to: "needs_sources", roles: ["researcher", "editor", "administrator"] },
    { to: "ready_for_editorial_review", roles: ["researcher", "editor", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  needs_sources: [
    { to: "draft", roles: ["researcher", "editor", "administrator"] },
    { to: "ready_for_editorial_review", roles: ["researcher", "editor", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  ready_for_editorial_review: [
    { to: "in_editorial_review", roles: ["editor", "administrator"] },
    { to: "draft", roles: ["editor", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  in_editorial_review: [
    { to: "ready_for_fact_check", roles: ["editor", "administrator"] },
    { to: "draft", roles: ["editor", "administrator"] }, // needs_changes back to draft
    { to: "needs_sources", roles: ["editor", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  ready_for_fact_check: [
    { to: "in_fact_check", roles: ["fact_checker", "administrator"] },
    { to: "draft", roles: ["fact_checker", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  in_fact_check: [
    { to: "ready_to_publish", roles: ["fact_checker", "administrator"] },
    { to: "draft", roles: ["fact_checker", "administrator"] },
    { to: "needs_sources", roles: ["fact_checker", "administrator"] },
    { to: "correction_required", roles: ["fact_checker", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  ready_to_publish: [
    { to: "published", roles: ["publisher", "administrator"] },
    { to: "in_fact_check", roles: ["publisher", "administrator"] }, // reopen fact-check on material history change
    { to: "draft", roles: ["publisher", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  published: [
    { to: "correction_required", roles: ["editor", "fact_checker", "publisher", "administrator"] },
    { to: "archived", roles: ["publisher", "administrator"] }, // unpublish -> archived, reason required
    { to: "draft", roles: ["publisher", "administrator"] }, // restore-as-new-draft creates new draft, not direct transition
  ],
  correction_required: [
    { to: "draft", roles: ["researcher", "editor", "fact_checker", "administrator"] },
    { to: "ready_for_fact_check", roles: ["editor", "administrator"] }, // if fix is translation/visit only, may skip to fact-check
    { to: "archived", roles: ["publisher", "administrator"] },
  ],
  archived: [
    { to: "draft", roles: ["publisher", "administrator"] }, // restore
  ],
};

export function canTransition(
  role: AdminRole,
  from: TempleWorkflowState,
  to: TempleWorkflowState
): boolean {
  if (role === "administrator") return TEMPLE_TRANSITIONS[from]?.some((e) => e.to === to) ?? false;
  const edges = TEMPLE_TRANSITIONS[from] ?? [];
  return edges.some((e) => e.to === to && e.roles.includes(role));
}

export function assertCanTransition(
  role: AdminRole,
  from: TempleWorkflowState,
  to: TempleWorkflowState
): void {
  if (!canTransition(role, from, to)) {
    throw new Error(
      `Transition '${from}' -> '${to}' not permitted for role '${role}'. Allowed: ${listAllowedTransitions(role, from).join(", ") || "none"}`
    );
  }
}

export function listAllowedTransitions(
  role: AdminRole,
  from: TempleWorkflowState
): TempleWorkflowState[] {
  if (role === "administrator") return (TEMPLE_TRANSITIONS[from] ?? []).map((e) => e.to);
  const edges = TEMPLE_TRANSITIONS[from] ?? [];
  return edges.filter((e) => e.roles.includes(role)).map((e) => e.to);
}

// ---------------------------------------------------------------------------
// Publishing gates — spec 10.3
// ---------------------------------------------------------------------------

export interface PublishingGateInput {
  id?: string;
  slug?: string;
  canonical_slug?: string;
  state_id?: string;
  district_id?: string;
  name_en?: string;
  nameTe?: string | null;
  summary_en?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  point_accuracy?: string | null;
  prominence?: "flagship" | "standard";
  traditions?: string[] | null;
  settings?: string[] | null;
  traditionsCount?: number;
  settingsCount?: number;
  sourceCount?: number;
  admissibleSourceCount?: number;
  claims?: Array<{
    kind?: string | null;
    confidence?: string | null;
    review_status?: string | null;
    sourceCount?: number;
    hasSource?: boolean;
    isOralTradition?: boolean;
    hasProvenance?: boolean;
  }>;
  primaryMedia?: {
    moderation_status?: string | null;
    rights_holder?: string | null;
    license?: string | null;
    alt_text_en?: string | null;
    expires_at?: string | null;
  } | null;
  hasPrimaryImage?: boolean;
  factCheckApproved?: boolean;
  factCheckReviewedAt?: string | null;
  factCheckReviewedBy?: string | null;
  editorialApproved?: boolean;
  hasUnresolvedBlockingCorrection?: boolean;
  slugUnique?: boolean;
  coordinatesValid?: boolean;
  authorId?: string | null;
  publisherId?: string | null;
  lastHistoricalChangeAt?: string | null;
  lastFactCheckAt?: string | null;
  /** Non-null while ingest quarantine is uncleared — always blocks publication. */
  quarantineReason?: string | null;
}

export interface PublishingGateResult {
  passed: boolean;
  blockingIssues: string[];
}

export function validatePublishingGates(
  input: PublishingGateInput,
  options: {
    authorId?: string;
    publisherId?: string;
    factCheckApproved?: boolean;
    isMaterialHistoricalChange?: boolean;
    /**
     * Automated admission path (system actor). Substitutes the machine gates
     * (scoreTemple machinePass) for the human fact-check approval and skips
     * separation of duties. Only records whose claims are all machine-attributed
     * (cited but not human-approved) may pass; flagship prominence is refused.
     */
    autoAdmission?: { tier: "source_attributed" | "community_attributed" };
  } = {}
): PublishingGateResult {
  const issues: string[] = [];
  const autoAdmission = options.autoAdmission;
  const communityPin = autoAdmission?.tier === "community_attributed";

  // ingest quarantine uncleared — curation must resolve the evidence gap first
  if (input.quarantineReason && input.quarantineReason.trim()) {
    issues.push(`Ingest quarantine uncleared: ${input.quarantineReason.trim().slice(0, 300)}`);
  }

  // stable identity exists
  if (!input.id && !input.slug && !input.canonical_slug) {
    issues.push("Stable identity (id/slug) is required");
  }

  // state and district are valid
  if (!input.state_id) issues.push("Valid state is required");
  if (!input.district_id) issues.push("Valid district is required");

  // canonical slug is unique
  if (input.slugUnique === false) issues.push("Canonical slug must be unique within the state");

  // coordinates are present and map validation passes (Sovereign India extent 6.0-37.5°N, 68.0-97.5°E)
  const lat = input.latitude;
  const lng = input.longitude;
  if (lat == null || lng == null || Number.isNaN(lat) || Number.isNaN(lng)) {
    issues.push("Valid geographic coordinates within sovereign India extent are required");
  } else if (lat < 6.0 || lat > 37.5 || lng < 68.0 || lng > 97.5) {
    issues.push("Valid geographic coordinates within sovereign India extent are required");
  }
  if (input.coordinatesValid === false) {
    issues.push("Coordinates must fall within the assigned district/state boundary");
  }

  // English name and summary exist
  const nameEn = (input.name_en || "").trim();
  if (!nameEn) issues.push("Primary English name is required");
  const summaryEn = (input.summary_en || "").trim();
  if (!summaryEn) issues.push("English summary is required");

  // primary deity/tradition is assigned — content gates are waived for
  // community-attributed pin records, whose public surface is name + location
  // only (no traditions, claims, or visit facts are rendered)
  const tradCount = input.traditionsCount ?? input.traditions?.length ?? 0;
  if (tradCount < 1 && !communityPin) issues.push("At least one religious tradition must be assigned");

  // at least one setting is assigned
  const settingCount = input.settingsCount ?? input.settings?.length ?? 0;
  if (settingCount < 1 && !communityPin) issues.push("At least one geographical setting must be assigned");

  // at least one admissible source exists (Level D alone cannot support publication)
  const admissible = input.admissibleSourceCount ?? input.sourceCount ?? 0;
  if (admissible < 1 && !communityPin) issues.push("At least one admissible source (Level A/B/C) is required — Level D alone cannot support publication");

  // every historical claim has an evidence class
  const claims = input.claims ?? [];
  for (let i = 0; i < claims.length; i++) {
    const c = claims[i];
    if (!c.kind) issues.push(`Historical claim #${i + 1} must have an evidence class (official_record/inscription/scholarly_interpretation/institutional_publication/oral_tradition/unverified_local_account)`);
    // every factual claim has a citation or explicit oral-tradition classification
    const isOral = c.kind === "oral_tradition" || c.isOralTradition;
    if (!isOral && !(c.hasSource || (c.sourceCount ?? 0) > 0)) {
      issues.push(`Factual claim #${i + 1} requires a citation or explicit oral-tradition classification`);
    }
    if (isOral && !c.hasProvenance) {
      issues.push(`Oral-tradition claim #${i + 1} requires provenance (institution, interview, or publication)`);
    }
    // approved non-oral claim needs at least one admissible source is covered globally; per-claim confidence already validated
  }

  // primary image has rights metadata and alt text, and not expired
  if (input.hasPrimaryImage) {
    const m = input.primaryMedia;
    if (!m) {
      issues.push("Primary image rights metadata and alt text are required");
    } else {
      if (!m.alt_text_en || m.alt_text_en.trim().length === 0) issues.push("Primary image alt text is required");
      if (!m.rights_holder || !m.license) issues.push("Primary image rights holder and license are required");
      if (m.expires_at && new Date(m.expires_at).getTime() < Date.now()) {
        issues.push("Primary image rights have expired");
      }
      if (m.moderation_status && m.moderation_status !== "approved") {
        issues.push("Primary image must be moderation-approved");
      }
    }
  } else {
    // Primary image is not strictly mandatory for standard? Spec says require for publication if media exists
    // But spec 10.3 says "primary image has rights metadata and alt text" — if no image, source-status footer must still generate
    // We allow no primary image for standard, but flagship requires one
    if (input.prominence === "flagship" && !input.hasPrimaryImage) {
      issues.push("Flagship records require a primary image with rights metadata and alt text");
    }
  }

  // source-status footer can be generated => at least one source and claims classified

  // fact-checker approval exists — waived on the automated admission path,
  // where every machine gate must pass instead and the tier constrains what
  // the public may see
  const factApproved = options.factCheckApproved ?? input.factCheckApproved ?? false;
  if (!factApproved && !autoAdmission) issues.push("Fact-checker approval is required before publishing");

  // Automated admission constraints
  if (autoAdmission) {
    if (input.prominence === "flagship") {
      issues.push("Automated admission only supports standard-prominence records");
    }
    if (autoAdmission.tier === "community_attributed") {
      const approvedClaims = claims.filter((c: any) => c.review_status === "approved");
      if (approvedClaims.length > 0) {
        issues.push(
          `Community-attributed records must not publish human-approved claims (${approvedClaims.length} approved) — demote or route to the governed track`
        );
      }
    }
  }

  // no unresolved blocking correction exists
  if (input.hasUnresolvedBlockingCorrection) {
    issues.push("Unresolved blocking correction exists — resolve or reject before publishing");
  }

  // Separation of duties for flagship (10.4) — waived on automated admission
  // (system actor; flagship is refused there entirely, see above)
  if (input.prominence === "flagship" && !autoAdmission) {
    const author = options.authorId || input.authorId;
    const publisher = options.publisherId || input.publisherId;
    if (author && publisher && author === publisher) {
      issues.push("Flagship records require separation of duties: publisher cannot be the draft author");
    }
  }

  // Reopening fact-check after material historical changes (10.4)
  if (
    options.isMaterialHistoricalChange &&
    input.lastHistoricalChangeAt &&
    input.lastFactCheckAt &&
    new Date(input.lastHistoricalChangeAt).getTime() > new Date(input.lastFactCheckAt).getTime()
  ) {
    issues.push("Material historical-claim changes after fact-check require reopening fact-check status before publishing");
  }

  return { passed: issues.length === 0, blockingIssues: issues };
}

// Convenience: check whether transition + gates both pass for ready_to_publish -> published
export function canPublish(
  role: AdminRole,
  from: TempleWorkflowState,
  input: PublishingGateInput,
  options: { authorId?: string; publisherId?: string; factCheckApproved?: boolean } = {}
): PublishingGateResult {
  const transitionOk = canTransition(role, from, "published");
  if (!transitionOk) {
    return { passed: false, blockingIssues: [`Role '${role}' cannot publish from '${from}'`] };
  }
  return validatePublishingGates(input, options);
}

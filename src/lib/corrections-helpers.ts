export const CORRECTION_CATEGORIES = [
  "sthala_purana",
  "epigraphy",
  "logistics",
  "architecture",
  "coordinates",
  "missing_temple",
  "other",
] as const;

export type CorrectionCategory = (typeof CORRECTION_CATEGORIES)[number];

export const CORRECTION_CATEGORY_LABELS: Record<CorrectionCategory, string> = {
  sthala_purana: "Sthala Purana & Origin Lore",
  epigraphy: "Epigraphy & Inscriptions (Rulers, Dates, Dynasties)",
  logistics: "Darshan Timings, Sevas & Transport Logistics",
  architecture: "Architectural Highlights & Style",
  coordinates: "Coordinates & Locality Boundary",
  missing_temple: "Missing Temple Proposal",
  other: "Other Historical or Administrative Details",
};

export const CORRECTION_CATEGORY_LABELS_TE: Record<CorrectionCategory, string> =
  {
    sthala_purana: "స్థల పురాణం & మూల చరిత్ర",
    epigraphy: "శాసనాలు & చారిత్రక ఆధారాలు",
    logistics: "దర్శన సమయాలు, సేవలు & ప్రయాణ వివరాలు",
    architecture: "శిల్పకళ & ఆలయ నిర్మాణ శైలి",
    coordinates: "భౌగోళిక కోఆర్డినేట్లు & ప్రాంత సరిహద్దులు",
    missing_temple: "లేని ఆలయ ప్రతిపాదన",
    other: "ఇతర చారిత్రక లేదా పరిపాలనా వివరాలు",
  };

export type CorrectionStatus =
  "pending" | "in_review" | "approved" | "rejected";

const STATUS_MAP: Record<string, CorrectionStatus> = {
  new: "pending",
  triaged: "in_review",
  needs_source: "pending",
  accepted: "approved",
  rejected: "rejected",
  duplicate: "rejected",
  applied: "approved",
  closed: "approved",
  pending: "pending",
  approved: "approved",
  in_review: "in_review",
};

export function normalizeCorrectionStatus(
  status?: string | null,
): CorrectionStatus {
  if (!status) return "pending";
  return STATUS_MAP[status.trim().toLowerCase()] ?? "pending";
}

const CORRECTION_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidCorrectionId(value?: string | null): boolean {
  if (!value) return false;
  return CORRECTION_UUID_RE.test(value.trim());
}

export function formatShortReferenceId(id: string): string {
  const trimmed = id.trim();
  if (trimmed.length <= 16) return trimmed;
  return `${trimmed.slice(0, 8)}...${trimmed.slice(-4)}`;
}

export interface RecentSubmissionItem {
  id: string;
  templeName: string;
  category: CorrectionCategory;
  submittedAt: string;
}

export const RECENT_SUBMISSIONS_STORAGE_NAME = "bk:recent-submissions";
export const MAX_RECENT_SUBMISSIONS = 20;

export function loadRecentSubmissions(
  storage: StorageLike | null | undefined,
): RecentSubmissionItem[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_SUBMISSIONS_STORAGE_NAME);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: RecentSubmissionItem[] = [];
    const seen = new Set<string>();
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === "string" ? rec.id.trim() : "";
      const templeName =
        typeof rec.templeName === "string" ? rec.templeName.trim() : "";
      const submittedAt =
        typeof rec.submittedAt === "string" ? rec.submittedAt.trim() : "";
      if (!id || !templeName || !submittedAt || seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        templeName,
        category: parseCorrectionCategory(
          typeof rec.category === "string" ? rec.category : null,
          "other",
        ),
        submittedAt,
      });
      if (items.length >= MAX_RECENT_SUBMISSIONS) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function saveRecentSubmission(
  storage: StorageLike | null | undefined,
  item: RecentSubmissionItem,
): RecentSubmissionItem[] {
  const sanitized: RecentSubmissionItem = {
    id: item.id.trim(),
    templeName: item.templeName.trim(),
    category: parseCorrectionCategory(item.category, "other"),
    submittedAt: item.submittedAt.trim() || new Date().toISOString(),
  };
  if (!sanitized.id || !sanitized.templeName) {
    return loadRecentSubmissions(storage);
  }
  const existing = loadRecentSubmissions(storage).filter(
    (entry) => entry.id !== sanitized.id,
  );
  const next = [sanitized, ...existing].slice(0, MAX_RECENT_SUBMISSIONS);
  if (storage) {
    try {
      storage.setItem(RECENT_SUBMISSIONS_STORAGE_NAME, JSON.stringify(next));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }
  return next;
}

export function clearRecentSubmissions(
  storage: StorageLike | null | undefined,
): void {
  if (!storage) return;
  try {
    storage.removeItem(RECENT_SUBMISSIONS_STORAGE_NAME);
  } catch {
    // Ignore storage errors.
  }
}

export interface MissingTemplePhotoReference {
  url: string;
  license?: string;
  credit?: string;
}

export interface MissingTempleDetails {
  state: string;
  district: string;
  latitude?: number;
  longitude?: number;
  primaryDeity?: string;
  photoReference?: MissingTemplePhotoReference;
}

export function formatMissingTempleProposedChanges(
  summary: string,
  details?: MissingTempleDetails,
): string {
  const trimmedSummary = summary.trim();
  if (!details) return trimmedSummary;

  const lines: string[] = [];
  if (details.state.trim()) {
    lines.push(`State: ${details.state.trim()}`);
  }
  if (details.district.trim()) {
    lines.push(`District: ${details.district.trim()}`);
  }
  if (
    typeof details.latitude === "number" &&
    typeof details.longitude === "number"
  ) {
    lines.push(`Coordinates: ${details.latitude}, ${details.longitude}`);
  }
  if (details.primaryDeity?.trim()) {
    lines.push(`Primary Deity: ${details.primaryDeity.trim()}`);
  }
  if (details.photoReference?.url?.trim()) {
    const license = details.photoReference.license?.trim() || "CC BY-SA 4.0";
    const credit = details.photoReference.credit?.trim() || "";
    const meta = credit ? ` (${license}; Credit: ${credit})` : ` (${license})`;
    lines.push(`Photo Reference: ${details.photoReference.url.trim()}${meta}`);
  }

  if (lines.length === 0) return trimmedSummary;
  const header = lines.join("\n");
  if (trimmedSummary.includes(header)) return trimmedSummary;
  return `${header}\n\n${trimmedSummary}`;
}

export interface CorrectionDraft {
  templeId: string;
  templeName: string;
  templeSlug?: string;
  templeStateSlug?: string;
  submittedBy: string;
  email: string;
  category: CorrectionCategory;
  proposedChanges: string;
  sourceReferences: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const VALID_CATEGORIES = new Set<string>(CORRECTION_CATEGORIES);

export function parseCorrectionCategory(
  value?: string | null,
  fallback: CorrectionCategory = "sthala_purana",
): CorrectionCategory {
  if (value && VALID_CATEGORIES.has(value)) {
    return value as CorrectionCategory;
  }
  return fallback;
}

export function buildCorrectionHref(params: {
  templeId: string;
  templeSlug: string;
  category?: CorrectionCategory;
}): string {
  const search = new URLSearchParams();
  search.set("templeId", params.templeId);
  search.set("temple", params.templeSlug);
  if (params.category) {
    search.set("category", params.category);
  }
  return `/corrections?${search.toString()}`;
}

export function getCorrectionDraftKey(scope?: string | null): string {
  const normalized = (scope || "").trim();
  return `bk:correction-draft:${normalized || "general"}`;
}

export function loadCorrectionDraft(
  storage: StorageLike | null | undefined,
  key: string,
): Partial<CorrectionDraft> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    const draft: Partial<CorrectionDraft> = {};
    if (typeof parsed.templeId === "string") draft.templeId = parsed.templeId;
    if (typeof parsed.templeName === "string")
      draft.templeName = parsed.templeName;
    if (typeof parsed.templeSlug === "string")
      draft.templeSlug = parsed.templeSlug;
    if (typeof parsed.templeStateSlug === "string")
      draft.templeStateSlug = parsed.templeStateSlug;
    if (typeof parsed.submittedBy === "string")
      draft.submittedBy = parsed.submittedBy;
    if (typeof parsed.email === "string") draft.email = parsed.email;
    if (
      typeof parsed.category === "string" &&
      VALID_CATEGORIES.has(parsed.category)
    ) {
      draft.category = parsed.category as CorrectionCategory;
    }
    if (typeof parsed.proposedChanges === "string")
      draft.proposedChanges = parsed.proposedChanges;
    if (typeof parsed.sourceReferences === "string")
      draft.sourceReferences = parsed.sourceReferences;
    return draft;
  } catch {
    return null;
  }
}

export function saveCorrectionDraft(
  storage: StorageLike | null | undefined,
  key: string,
  draft: CorrectionDraft,
): void {
  if (!storage) return;
  try {
    // Explicitly pick only form fields; never persist spam challenge tokens.
    const sanitized: CorrectionDraft = {
      templeId: draft.templeId,
      templeName: draft.templeName,
      templeSlug: draft.templeSlug,
      templeStateSlug: draft.templeStateSlug,
      submittedBy: draft.submittedBy,
      email: draft.email,
      category: parseCorrectionCategory(draft.category),
      proposedChanges: draft.proposedChanges,
      sourceReferences: draft.sourceReferences,
    };
    storage.setItem(key, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearCorrectionDraft(
  storage: StorageLike | null | undefined,
  key: string,
): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors.
  }
}

export function parseRetryAfterSeconds(
  headerValue: string | null | undefined,
  nowMs: number = Date.now(),
  fallbackSec: number = 60,
): number {
  if (!headerValue) return fallbackSec;
  const trimmed = headerValue.trim();
  if (!trimmed) return fallbackSec;

  if (/^\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallbackSec;
  }

  const targetMs = Date.parse(trimmed);
  if (!Number.isNaN(targetMs)) {
    const diffSec = Math.ceil((targetMs - nowMs) / 1000);
    return diffSec > 0 ? diffSec : 1;
  }

  return fallbackSec;
}

export function formatWaitDuration(seconds: number): string {
  const safe = Math.max(1, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) {
    return secs === 1 ? "1 second" : `${secs} seconds`;
  }
  const minLabel = mins === 1 ? "1 minute" : `${mins} minutes`;
  if (secs === 0) return minLabel;
  const secLabel = secs === 1 ? "1 second" : `${secs} seconds`;
  return `${minLabel} ${secLabel}`;
}

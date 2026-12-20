export const CORRECTION_CATEGORIES = [
  "sthala_purana",
  "epigraphy",
  "logistics",
  "architecture",
  "coordinates",
  "other",
] as const;

export type CorrectionCategory = (typeof CORRECTION_CATEGORIES)[number];

export const CORRECTION_CATEGORY_LABELS: Record<CorrectionCategory, string> = {
  sthala_purana: "Sthala Purana & Origin Lore",
  epigraphy: "Epigraphy & Inscriptions (Rulers, Dates, Dynasties)",
  logistics: "Darshan Timings, Sevas & Transport Logistics",
  architecture: "Architectural Highlights & Style",
  coordinates: "Coordinates & Locality Boundary",
  other: "Other Historical or Administrative Details",
};

export type TempleEditorTab =
  "general" | "purana" | "architecture" | "epigraphy" | "logistics" | "media";

export const VALID_TEMPLE_EDITOR_TABS = new Set<TempleEditorTab>([
  "general",
  "purana",
  "architecture",
  "epigraphy",
  "logistics",
  "media",
]);

export const CORRECTION_CATEGORY_TO_EDITOR_TAB: Record<
  CorrectionCategory,
  TempleEditorTab
> = {
  sthala_purana: "purana",
  epigraphy: "epigraphy",
  architecture: "architecture",
  logistics: "logistics",
  coordinates: "media",
  other: "general",
};

export function getCorrectionEditorTab(
  category: string | null | undefined,
): TempleEditorTab {
  const parsed = parseCorrectionCategory(category, "other");
  return CORRECTION_CATEGORY_TO_EDITOR_TAB[parsed];
}

export function isAutoAppliedCorrectionCategory(
  category: string | null | undefined,
): boolean {
  return category === "sthala_purana";
}

export function buildCorrectionEditorHref(params: {
  templeId: string;
  category: string | null | undefined;
  correctionId: string;
}): string {
  const tab = getCorrectionEditorTab(params.category);
  const search = new URLSearchParams();
  search.set("tab", tab);
  search.set("correctionId", params.correctionId);
  return `/admin/temples/${encodeURIComponent(params.templeId)}?${search.toString()}`;
}

export function parseTempleEditorTab(
  value?: string | null,
  fallback: TempleEditorTab = "general",
): TempleEditorTab {
  if (value && VALID_TEMPLE_EDITOR_TABS.has(value as TempleEditorTab)) {
    return value as TempleEditorTab;
  }
  return fallback;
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

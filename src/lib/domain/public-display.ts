import type { GlyphName } from "@/components/glyphs/glyph";

export type PublicLocale = "en" | "te";

export interface FacilityRecord {
  slug?: string | null;
  name?: string | null;
  name_en?: string | null;
  nameEn?: string | null;
  name_te?: string | null;
  nameTe?: string | null;
}

export type FacilityInput = FacilityRecord | string | null | undefined;

const KNOWN_FACILITY_LABELS: Record<string, { en: string; te: string }> = {
  step_free_approach: { en: "Step-free approach", te: "మెట్లు లేని దారి" },
  annadanam: { en: "Annadanam", te: "అన్నదానం" },
  accommodation: { en: "Accommodation", te: "వసతి" },
  major_festival: { en: "Major festival", te: "పెద్ద ఉత్సవం" },
};

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Formats a raw facility slug (e.g. "step_free_approach" or "drinking_water")
 * into a human-readable fallback label when no localized display name is present.
 */
export function formatFacilitySlugFallback(
  slug: string,
  locale: PublicLocale = "en",
): string {
  const cleaned = cleanString(slug);
  if (!cleaned) return "";

  const normalizedKey = cleaned.toLowerCase().replace(/[-\s]+/g, "_");
  const known = KNOWN_FACILITY_LABELS[normalizedKey];
  if (known) {
    return locale === "te" ? known.te : known.en;
  }

  const words = cleaned.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!words) return "";
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

/**
 * Resolves a temple facility to its localized display name first, falling back
 * to a readable formatted label only when name fields are missing.
 */
export function formatFacilityLabel(
  facility: FacilityInput,
  locale: PublicLocale = "en",
): string {
  if (!facility) return "";

  if (typeof facility === "string") {
    const trimmed = cleanString(facility);
    if (!trimmed) return "";
    if (/^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i.test(trimmed)) {
      return formatFacilitySlugFallback(trimmed, locale);
    }
    return trimmed;
  }

  const preferredName =
    locale === "te"
      ? (cleanString(facility.name) ??
        cleanString(facility.name_te) ??
        cleanString(facility.nameTe) ??
        cleanString(facility.name_en) ??
        cleanString(facility.nameEn))
      : (cleanString(facility.name) ??
        cleanString(facility.name_en) ??
        cleanString(facility.nameEn) ??
        cleanString(facility.name_te) ??
        cleanString(facility.nameTe));

  if (preferredName) {
    return preferredName;
  }

  const slug = cleanString(facility.slug);
  return slug ? formatFacilitySlugFallback(slug, locale) : "";
}

/**
 * Maps an array of facility records or strings to readable, non-empty labels.
 */
export function mapFacilitiesToLabels(
  facilities: unknown,
  locale: PublicLocale = "en",
): string[] {
  if (!Array.isArray(facilities)) return [];
  const seen = new Set<string>();
  const labels: string[] = [];

  for (const item of facilities) {
    const label = formatFacilityLabel(item as FacilityInput, locale);
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }

  return labels;
}

export interface EvidenceLaneDefinition {
  readonly key: "inscription" | "scholarship" | "tradition";
  readonly label: string;
  readonly labelTe: string;
  readonly glyph: GlyphName;
  readonly color: string;
  readonly kinds: readonly string[];
}

/** Evidence lanes, kept distinct. Claim kinds map to exactly one lane; nothing is blended. */
export const EVIDENCE_LANES: readonly EvidenceLaneDefinition[] = [
  {
    key: "inscription",
    label: "Inscription & official record",
    labelTe: "శాసనం & అధికారిక రికార్డు",
    glyph: "inscription",
    color: "var(--color-ev-inscription)",
    kinds: ["official_record", "inscription"],
  },
  {
    key: "scholarship",
    label: "Scholarly interpretation",
    labelTe: "విద్వాంసుల వివరణ",
    glyph: "scholarship",
    color: "var(--color-ev-scholarship)",
    kinds: ["scholarly_interpretation"],
  },
  {
    key: "tradition",
    label: "Oral tradition",
    labelTe: "మౌఖిక సంప్రదాయం",
    glyph: "tradition",
    color: "var(--color-ev-tradition)",
    kinds: ["oral_tradition"],
  },
] as const;

export function getEvidenceLane(kind: string): EvidenceLaneDefinition {
  const normalized = cleanString(kind)?.toLowerCase() ?? "";
  for (const lane of EVIDENCE_LANES) {
    if (lane.kinds.includes(normalized)) {
      return lane;
    }
  }
  return EVIDENCE_LANES[0];
}

export function getEvidenceLaneLabel(
  kind: string,
  locale: PublicLocale = "en",
): string {
  const lane = getEvidenceLane(kind);
  return locale === "te" ? lane.labelTe : lane.label;
}

export function getHistoryProvenanceCopy(locale: PublicLocale): string {
  return locale === "te"
    ? "ఈ ఆలయానికి ప్రచురించబడిన చారిత్రక రికార్డులు శాసనాలు మరియు అధికారిక ఆధారాలు, విద్వాంసుల వివరణలు, మరియు మౌఖిక సంప్రదాయాలను వేర్వేరుగా చూపుతాయి."
    : "Published records for this temple keep inscriptions and official records, scholarly interpretation, and oral tradition in separate lanes.";
}

export class TempleFetchError extends Error {
  readonly status: number;

  constructor(status: number, message = `HTTP ${status}`) {
    super(message);
    this.name = "TempleFetchError";
    this.status = status;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export async function fetchTempleRecord(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown> {
  const response = await fetchImpl(url, {
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    throw new TempleFetchError(response.status);
  }
  return response.json();
}

export interface TempleDrawerErrorCopy {
  ariaLabel: string;
  title: string;
  body: string;
  retryLabel: string;
  closeLabel: string;
}

export function getTempleDrawerErrorCopy(
  error: unknown,
  locale: PublicLocale,
): TempleDrawerErrorCopy {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? (error as { status?: unknown }).status
      : undefined;
  const isNotFound =
    (error instanceof TempleFetchError && error.status === 404) ||
    status === 404;

  if (isNotFound) {
    return locale === "te"
      ? {
          ariaLabel: "ఆలయ రికార్డు అందుబాటులో లేదు",
          title: "ఆలయ రికార్డు అందుబాటులో లేదు",
          body: "ఈ ఆలయ వివరాలు ప్రస్తుతం పబ్లిక్ అట్లాస్‌లో అందుబాటులో లేవు. మీరు మళ్లీ ప్రయత్నించవచ్చు లేదా ఇతర ఆలయాలను చూడటానికి ఈ ప్యానెల్‌ను మూసివేయవచ్చు.",
          retryLabel: "మళ్లీ ప్రయత్నించండి",
          closeLabel: "మూసివేయి",
        }
      : {
          ariaLabel: "Temple record not available",
          title: "Temple record not available",
          body: "Details for this temple are not currently available in the public atlas. You can try again or close this panel to continue exploring.",
          retryLabel: "Try again",
          closeLabel: "Close",
        };
  }

  return locale === "te"
    ? {
        ariaLabel: "ఆలయ వివరాలు లోడ్ కాలేదు",
        title: "ఆలయ వివరాలు లోడ్ కాలేదు",
        body: "ఈ ఆలయ రికార్డును లోడ్ చేయడంలో సమస్య ఏర్పడింది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
        retryLabel: "మళ్లీ ప్రయత్నించండి",
        closeLabel: "మూసివేయి",
      }
    : {
        ariaLabel: "Could not load temple details",
        title: "Could not load temple details",
        body: "Something went wrong while loading this temple record. Please try again in a moment.",
        retryLabel: "Try again",
        closeLabel: "Close",
      };
}

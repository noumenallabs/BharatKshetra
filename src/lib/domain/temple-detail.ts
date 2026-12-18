export interface TempleClaimSource {
  id: string;
  title: string;
  author?: string | null;
  qualityLevel?: string | null;
  url?: string | null;
}

export interface TempleHistoryClaim {
  id?: string;
  kind:
    | "official_record"
    | "inscription"
    | "scholarly_interpretation"
    | "oral_tradition"
    | string;
  label: string;
  text: string;
  periodLabel?: string | null;
  confidence: "high" | "medium" | "low" | string;
  disputed?: boolean;
  disputeNote?: string | null;
  sources?: TempleClaimSource[];
}

// Local TempleDetail view-model (decoupled from mock fixtures — DB is authority)
export interface TempleDetail {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string | null;
  stateSlug?: string;
  stateName?: string;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: "Hill" | "River" | "Coast" | "Town" | "Forest";
  settingIcon: "mountain" | "waves" | "building-2" | "trees";
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities: string[];
  features: string[];
  history: TempleHistoryClaim[];
  visit: {
    morning?: string;
    evening?: string;
    bestWindow?: string;
    etiquette?: string;
    accessibility?: string;
    transport?: string;
  };
  sourceStatus: string;
  evidenceTier: "source_attributed" | "community_attributed" | "governed";
}

const CLAIM_KIND_LABELS: Record<string, string> = {
  official_record: "Official record",
  inscription: "Inscription",
  scholarly_interpretation: "Scholarly note",
  oral_tradition: "Oral tradition",
};

function cleanText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function humanizeSlug(slug: string): string {
  return slug
    .trim()
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function formatFacilityName(facility: any): string | null {
  if (typeof facility === "string") {
    const trimmed = cleanText(facility);
    if (!trimmed) return null;
    return trimmed.includes("_") ? humanizeSlug(trimmed) : trimmed;
  }
  const localized =
    cleanText(facility?.name) ||
    cleanText(facility?.nameEn) ||
    cleanText(facility?.name_en);
  if (localized) return localized;
  const slug = cleanText(facility?.slug);
  return slug ? humanizeSlug(slug) : null;
}

function mapClaimSources(rawSources: unknown): TempleClaimSource[] {
  if (!Array.isArray(rawSources)) return [];
  const mapped: TempleClaimSource[] = [];
  for (const s of rawSources) {
    const title = cleanText((s as any)?.title);
    if (!title) continue;
    mapped.push({
      id: cleanText((s as any)?.id) || title,
      title,
      author: cleanText((s as any)?.author),
      qualityLevel: cleanText(
        (s as any)?.qualityLevel ?? (s as any)?.quality_level,
      ),
      url: cleanText((s as any)?.url),
    });
  }
  return mapped;
}

function countUniqueSources(claims: readonly TempleHistoryClaim[]): number {
  const seen = new Set<string>();
  for (const claim of claims) {
    for (const src of claim.sources ?? []) {
      const key =
        src.id && src.id !== src.title
          ? `id:${src.id}`
          : `ref:${src.title.toLowerCase()}|${(src.author ?? "").toLowerCase()}|${(src.url ?? "").toLowerCase()}`;
      seen.add(key);
    }
  }
  return seen.size;
}

export function mapPublishedToDetail(published: any): TempleDetail {
  const name = published?.name?.primary || published?.name_en || "Unknown Temple";
  const nameTe = published?.name?.local || published?.name_te || null;
  const districtName = published?.district?.name || published?.districtName || "India";
  const districtSlug = published?.district?.slug || published?.districtSlug || "unknown";
  const districtNameTe = published?.district?.localName || published?.districtNameTe || null;

  const lat = typeof published?.location?.latitude === "number" ? published.location.latitude : published?.latitude;
  const lng = typeof published?.location?.longitude === "number" ? published.location.longitude : published?.longitude;

  const overview = published?.overview?.summary || published?.overview || published?.summary_en || "";
  const overviewTe = published?.overview?.summaryTe || published?.summary_te || null;

  const specialities: string[] = (published?.specialities || published?.temple_specialities || [])
    .map((s: any) => (typeof s === "string" ? s : s.text))
    .filter(Boolean);

  const claims: TempleHistoryClaim[] = (published?.claims || []).map(
    (c: any) => {
      const kind = cleanText(c.kind) || "official_record";
      const periodLabel = cleanText(c.periodLabel ?? c.period_label);
      const explicitLabel = cleanText(c.label);
      const label =
        explicitLabel ||
        periodLabel ||
        CLAIM_KIND_LABELS[kind] ||
        "Historical record";
      return {
        id: cleanText(c.id) || undefined,
        kind,
        label,
        text: c.text,
        periodLabel,
        confidence: cleanText(c.confidence) || "low",
        disputed: Boolean(c.disputed),
        disputeNote: cleanText(c.disputeNote ?? c.dispute_note),
        sources: mapClaimSources(c.sources),
      };
    },
  );

  const schedule = published?.schedule || published?.temple_schedules || null;
  const scheduleStatus: string | null = schedule?.verification_status || published?.scheduleStatus || null;
  const isStale = scheduleStatus === "stale";
  const isUnknown = !schedule || scheduleStatus === "unknown" || !schedule?.verified_at;

  const facilities = published?.facilities || published?.temple_facilities || [];
  const hasStepFree = facilities.some(
    (f: any) => f.slug === "step_free_approach" && (f.status === "available" || f.status === "limited")
  );
  const features: string[] = Array.from(
    new Set<string>(
      (facilities as unknown[])
        .map((f) => formatFacilityName(f))
        .filter((item): item is string => Boolean(item)),
    ),
  );

  const evidenceTier: TempleDetail["evidenceTier"] = published?.evidenceTier || "governed";

  // Honesty rule (docs/editorial/content-admission.md): never synthesize default darshan timings.
  const visit =
    evidenceTier === "community_attributed" || isUnknown
      ? {
          morning: undefined,
          evening: undefined,
          bestWindow: undefined,
          etiquette: undefined,
          accessibility: hasStepFree ? "Step-free approach available at main prakara entrance." : undefined,
          transport: published?.location?.addressLine ? `Address: ${published.location.addressLine}` : undefined,
        }
      : {
          morning: isStale
            ? `Timings last verified ${schedule?.verified_at ? new Date(schedule.verified_at).toLocaleDateString() : "previously"} — confirm locally before visiting.`
            : schedule?.notes_en || undefined,
          evening: undefined,
          bestWindow: schedule?.best_window || undefined,
          etiquette: schedule?.etiquette || undefined,
          accessibility: hasStepFree ? "Step-free approach available at main prakara entrance." : undefined,
          transport: published?.location?.addressLine
            ? `Address: ${published.location.addressLine}`
            : undefined,
        };

  const citedSourceCount = countUniqueSources(claims);
  const sourceStatus =
    evidenceTier === "community_attributed"
      ? "Community-submitted location — not yet editorially reviewed"
      : evidenceTier === "source_attributed"
        ? citedSourceCount > 0
          ? `Based on ${citedSourceCount} cited ${citedSourceCount === 1 ? "source" : "sources"} — editorial review ongoing`
          : claims.length > 0
            ? `Based on ${claims.length} recorded ${claims.length === 1 ? "claim" : "claims"} — editorial review ongoing`
            : "Initial record compiled — editorial review ongoing"
        : citedSourceCount > 0
          ? `Based on ${citedSourceCount} cited ${citedSourceCount === 1 ? "source" : "sources"}`
          : claims.length > 0
            ? `Based on ${claims.length} documented ${claims.length === 1 ? "record" : "records"}`
            : "Historical documentation in progress";

  return {
    id: published?.id,
    slug: published?.slug || published?.canonical_slug,
    stateSlug: published?.state?.slug || published?.stateSlug || undefined,
    stateName: published?.state?.name || published?.stateName || undefined,
    name,
    nameTe,
    locality: published?.locality?.en || published?.locality_en || districtName,
    localityTe: published?.locality?.te || published?.locality_te || null,
    districtName,
    districtSlug,
    districtNameTe,
    deity:
      published?.tradition ||
      (published?.traditions?.[0]?.name as string) ||
      published?.primaryDeity ||
      "Hindu Sacred Kshetram",
    deityTe: published?.traditionTe || (published?.traditions?.[0]?.nameTe as string) || undefined,
    setting: ((published?.settings?.[0]?.name as string) ||
      published?.setting ||
      "Town") as unknown as TempleDetail["setting"],
    settingIcon: ((published?.settings?.[0]?.icon as string) ||
      published?.settingIcon ||
      "building-2") as TempleDetail["settingIcon"],
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    overview:
      overview ||
      "Sthala purana and architectural overview are actively being compiled from regional epigraphical gazetteers.",
    overviewTe,
    specialities,
    features,
    history: claims,
    visit,
    sourceStatus,
    evidenceTier,
  };
}

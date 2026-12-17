// Local TempleDetail view-model (decoupled from mock fixtures — DB is authority)
import { mapFacilitiesToLabels } from "./public-display";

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
  history: Array<{
    kind: "official_record" | "inscription" | "scholarly_interpretation" | "oral_tradition";
    label: string;
    text: string;
    periodLabel?: string | null;
    confidence: "high" | "medium" | "low";
  }>;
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

  const claims = (published?.claims || []).map((c: any) => ({
    kind: c.kind || "record",
    label: c.periodLabel || c.period_label || c.kind || "Record",
    text: c.text,
    periodLabel: c.periodLabel || c.period_label || null,
    confidence: c.confidence || "low",
  }));

  const schedule = published?.schedule || published?.temple_schedules || null;
  const scheduleStatus: string | null = schedule?.verification_status || published?.scheduleStatus || null;
  const isStale = scheduleStatus === "stale";
  const isUnknown = !schedule || scheduleStatus === "unknown" || !schedule?.verified_at;

  const facilities = published?.facilities || published?.temple_facilities || [];
  const hasStepFree = facilities.some(
    (f: any) => f.slug === "step_free_approach" && (f.status === "available" || f.status === "limited")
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

  const sourceStatus =
    evidenceTier === "community_attributed"
      ? "Community-sourced record — not yet verified; help improve it"
      : evidenceTier === "source_attributed"
        ? `Source-attributed — ${claims.length} machine-collected citation(s), verification ongoing`
        : claims.length > 0
          ? `Documented — ${claims.length} verified epigraphical/historical record(s)`
          : "Archival and epigraphical documentation in progress";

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
    features: mapFacilitiesToLabels(facilities),
    history: claims,
    visit,
    sourceStatus,
    evidenceTier,
  };
}

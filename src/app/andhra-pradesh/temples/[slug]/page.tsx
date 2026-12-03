import { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { getTempleCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalTempleView } from "./temple-view";

export const revalidate = 300;

// Local TempleDetail view-model (decoupled from mock fixtures — DB is authority)
export interface TempleDetail {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string | null;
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

interface TemplePageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ locale?: string }>;
}

function mapPublishedToDetail(published: any): TempleDetail {
  const name = published?.name?.primary || published?.name_en || "Unknown Temple";
  const nameTe = published?.name?.local || published?.name_te || null;
  const districtName = published?.district?.name || published?.districtName || "Andhra Pradesh";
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
  const hasStepFree = facilities.some((f: any) => f.slug === "step_free_approach" && (f.status === "available" || f.status === "limited"));

  // Evidence tier: how this record's public content is backed. Legacy snapshots
  // predate the field and default to "governed" (human editorial track).
  const evidenceTier: TempleDetail["evidenceTier"] = published?.evidenceTier || "governed";

  // Honesty rule: machine-attributed records never synthesize visit facts.
  // Governed records with unknown schedules keep their curated copy.
  const visit =
    evidenceTier === "community_attributed"
      ? {
          morning: undefined,
          evening: undefined,
          bestWindow: undefined,
          etiquette: undefined,
          accessibility: undefined,
          transport: published?.location?.addressLine ? `Address: ${published.location.addressLine}` : undefined,
        }
      : {
          morning: isUnknown
            ? "Daily morning darshan typically opens at dawn (6:00 AM – 12:30 PM). Check with temple deasthanam for special festival days."
            : isStale
              ? `Timings verified historically — last reviewed ${schedule?.verified_at ? new Date(schedule.verified_at).toLocaleDateString() : "recently"}`
              : schedule?.notes_en || "Consult temple deasthanam for auspicious festival timings",
          evening: isUnknown ? "Evening darshan typically resumes from 4:00 PM to 8:30 PM." : isStale ? "Evening darshan follows customary regional temple hours." : "",
          bestWindow: "October through March (pleasant pilgrimage season across Andhra Pradesh)",
          etiquette: "Traditional Indian attire recommended. Photography inside the inner sanctum is strictly prohibited.",
          accessibility: hasStepFree ? "Step-free approach available at main prakara entrance." : "Assisted wheelchair access may be available via main temple gates.",
          transport: published?.location?.addressLine
            ? `Address: ${published.location.addressLine}`
            : `Located in ${published?.locality?.en || districtName} district. Well-connected by Andhra Pradesh State Road Transport (APSRTC) and nearest railhead.`,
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
    name,
    nameTe,
    locality: published?.locality?.en || published?.locality_en || districtName,
    localityTe: published?.locality?.te || published?.locality_te || null,
    districtName,
    districtSlug,
    districtNameTe,
    deity: published?.tradition || (published?.traditions?.[0]?.name as string) || published?.primaryDeity || "Hindu Sacred Kshetram",
    deityTe: published?.traditionTe || (published?.traditions?.[0]?.nameTe as string) || undefined,
    setting: ((published?.settings?.[0]?.name as string) || published?.setting || "Town") as unknown as TempleDetail["setting"],
    settingIcon: ((published?.settings?.[0]?.icon as string) || published?.settingIcon || "building-2") as TempleDetail["settingIcon"],
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    overview: overview || "Sthala purana and architectural overview are actively being compiled from regional epigraphical gazetteers.",
    overviewTe,
    specialities,
    features: facilities.map((f: any) => f.slug).filter(Boolean),
    history: claims,
    visit,
    sourceStatus,
    evidenceTier,
  };
}

export async function generateStaticParams() {
  try {
    const result = await publicCatalogService.listTemples("andhra-pradesh", { limit: 100 });
    return result.items.map((t) => ({ slug: t.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }: TemplePageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const locale = sp.locale === "te" ? "te" : "en";

  try {
    const published = await getTempleCached("andhra-pradesh", slug, locale as any);
    if (!published) {
      return { title: "Temple Not Found — Bharat Kshetra" };
    }
    const temple = published as any;
    const primary = temple?.name?.primary || temple?.name_en || slug;
    const districtName = temple?.district?.name || "";
    const overview = temple?.overview?.summary || temple?.summary_en || "";
    const nameTe = temple?.name?.local || "";
    return {
      title: districtName
        ? `${primary}${nameTe ? ` (${nameTe})` : ""} — ${districtName} | Bharat Kshetra`
        : `${primary} | Bharat Kshetra`,
      description: temple.summary?.[locale] ?? temple.summary?.en ?? overview.slice(0, 160),
    };
  } catch {
    return { title: "Temple Not Found — Bharat Kshetra" };
  }
}

export default async function TempleCanonicalPage({ params, searchParams }: TemplePageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const locale = sp.locale === "te" ? "te" : "en";

  let published: Awaited<ReturnType<typeof getTempleCached>>;
  try {
    published = await getTempleCached("andhra-pradesh", slug, locale as any);
  } catch (err) {
    throw err;
  }

  if (!published) {
    notFound();
  }

  const detail = mapPublishedToDetail(published);
  return <CanonicalTempleView temple={detail} />;
}

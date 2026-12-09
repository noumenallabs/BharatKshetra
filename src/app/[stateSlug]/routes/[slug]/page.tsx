import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRouteCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalRouteView } from "@/app/andhra-pradesh/routes/[slug]/route-view";

export const revalidate = 300;

interface StateRoutePageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
}

function mapPublishedRouteToView(
  detail: NonNullable<Awaited<ReturnType<typeof getRouteCached>>>,
  stateSlug: string
) {
  return {
    id: detail.id,
    slug: detail.slug,
    stateSlug,
    title: {
      en: detail.title?.en || detail.slug,
      te: detail.title?.te || "",
    },
    description: detail.summary?.en || detail.summary?.te || "",
    descriptionTe: detail.summary?.te || undefined,
    theme: detail.theme,
    geographicSpan: detail.geographicSpan,
    waypoints: detail.stops.map((s: any) => ({
      templeId: s.templeId,
      templeSlug: s.templeSlug,
      templeName: s.name,
      order: s.stopOrder,
      recommendedStay: s.note?.en || s.note?.te || "Visit — timing not yet verified",
      coordinates:
        typeof s.location?.latitude === "number" && typeof s.location?.longitude === "number"
          ? { lat: s.location.latitude, lng: s.location.longitude }
          : undefined,
      notes: s.note?.en || s.note?.te || undefined,
    })),
    totalDistanceKm: 0,
    estimatedDays: detail.suggestedDuration
      ? Number(String(detail.suggestedDuration).match(/\d+/)?.[0] || 1)
      : detail.stops.length > 0
      ? Math.max(1, Math.ceil(detail.stops.length / 2))
      : 0,
    transportAdvice: detail.transportCaveat || undefined,
    status: "published" as const,
  };
}

export async function generateMetadata({ params }: StateRoutePageProps): Promise<Metadata> {
  const { stateSlug, slug } = await params;
  try {
    const route = await getRouteCached(stateSlug, slug);
    if (!route) return { title: "Route Not Found — Bharat Kshetra" };
    const title = route.title?.en
      ? `${route.title.en}${route.title.te ? ` (${route.title.te})` : ""} — Bharat Kshetra Curated Sacred Routes`
      : "Sacred Route — Bharat Kshetra";
    const desc = route.summary?.en || route.summary?.te || "";
    return { title, description: desc.slice(0, 160) };
  } catch {
    return { title: "Route Not Found — Bharat Kshetra" };
  }
}

export default async function StateRouteDetailPage({ params }: StateRoutePageProps) {
  const { stateSlug, slug } = await params;
  let routeDetail: Awaited<ReturnType<typeof getRouteCached>>;
  try {
    routeDetail = await getRouteCached(stateSlug, slug);
  } catch {
    notFound();
  }
  if (!routeDetail) notFound();
  const viewModel = mapPublishedRouteToView(routeDetail, stateSlug);
  return <CanonicalRouteView route={viewModel} stateSlug={stateSlug} />;
}

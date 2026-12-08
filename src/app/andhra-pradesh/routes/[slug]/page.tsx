import { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { getRouteCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalRouteView } from "./route-view";

export const revalidate = 300;

interface RoutePageProps {
  params: Promise<{ slug: string }>;
}

function mapPublishedRouteToView(detail: NonNullable<Awaited<ReturnType<typeof publicCatalogService.getRoute>>>): any {
  // Map DB PublicRouteDetail shape to PilgrimageRoute view-model expected by CanonicalRouteView.
  // Honest empty for unknown distance/duration — view guards 0.
  return {
    id: detail.id,
    slug: detail.slug,
    title: detail.title,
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
      coordinates: typeof s.location?.latitude === "number" && typeof s.location?.longitude === "number"
        ? { lat: s.location.latitude, lng: s.location.longitude }
        : undefined,
      notes: s.note?.en || s.note?.te || undefined,
    })),
    // DB does not store totalDistanceKm; honest 0 — view renders fallback text
    totalDistanceKm: 0,
    estimatedDays: detail.suggestedDuration ? Number(String(detail.suggestedDuration).match(/\d+/)?.[0] || 1) : detail.stops.length > 0 ? Math.max(1, Math.ceil(detail.stops.length / 2)) : 0,
    transportAdvice: detail.transportCaveat || undefined,
    status: "published",
  };
}

export async function generateStaticParams() {
  try {
    const routes = await publicCatalogService.listRoutes("andhra-pradesh");
    return routes.map((r) => ({ slug: r.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: RoutePageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const route = await getRouteCached("andhra-pradesh", slug);
    if (!route) return { title: "Route Not Found — Bharat Kshetra" };
    const title = route.title?.en ? `${route.title.en}${route.title.te ? ` (${route.title.te})` : ""} — Bharat Kshetra Curated Sacred Routes` : "Sacred Route — Bharat Kshetra";
    const desc = route.summary?.en || route.summary?.te || "";
    return { title, description: desc.slice(0, 160) };
  } catch {
    return { title: "Route Not Found — Bharat Kshetra" };
  }
}

export default async function RouteDetailPage({ params }: RoutePageProps) {
  const { slug } = await params;
  let routeDetail: Awaited<ReturnType<typeof getRouteCached>>;
  try {
    routeDetail = await getRouteCached("andhra-pradesh", slug);
  } catch {
    notFound();
  }
  if (!routeDetail) notFound();
  const viewModel = mapPublishedRouteToView(routeDetail);
  return <CanonicalRouteView route={viewModel} />;
}

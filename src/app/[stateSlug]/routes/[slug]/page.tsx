import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getRouteCached, listRouteStatesBySlugCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalRouteView } from "@/components/circuits/route-view";
import { mapPublishedRouteToView } from "@/components/circuits/route-view-model";

export const revalidate = 300;

interface StateRoutePageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
}

// Circuits live at /circuits/[slug] (spec 4.1). This address stays only for a slug that two states
// share, where /circuits/[slug] has to ask which one.
async function sharesSlug(slug: string): Promise<boolean> {
  const matches = await listRouteStatesBySlugCached(slug).catch(() => []);
  return matches.length > 1;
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
  if (!(await sharesSlug(slug))) permanentRedirect(`/circuits/${slug}`);
  const viewModel = mapPublishedRouteToView(routeDetail, stateSlug);
  return <CanonicalRouteView route={viewModel} stateSlug={stateSlug} />;
}

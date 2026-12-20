import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getTempleCached,
  listNearbyTemplesCached,
} from "@/lib/services/public-catalog-service.cached";
import { CanonicalTempleView } from "@/components/temple/temple-view";
import { mapPublishedToDetail } from "@/lib/domain/temple-detail";
import {
  DEFAULT_NEARBY_LIMIT,
  type NearbyTemple,
} from "@/lib/domain/nearby-temples";

export const revalidate = 300;

interface DynamicTemplePageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: DynamicTemplePageProps): Promise<Metadata> {
  const { stateSlug, slug } = await params;

  try {
    const published = await getTempleCached(stateSlug, slug, "en");
    if (!published) {
      return { title: "Temple Not Found — Bharat Kshetra" };
    }
    const temple = published as any;
    const primary = temple?.name?.primary || temple?.name_en || slug;
    const districtName = temple?.district?.name || "";
    const overview = temple?.overview?.summary || temple?.summary_en || "";
    const nameLocal = temple?.name?.local || "";
    return {
      title: districtName
        ? `${primary}${nameLocal ? ` (${nameLocal})` : ""} — ${districtName} | Bharat Kshetra`
        : `${primary} | Bharat Kshetra`,
      description: temple.summary?.en ?? overview.slice(0, 160),
    };
  } catch {
    return { title: "Temple Not Found — Bharat Kshetra" };
  }
}

export default async function StateTempleCanonicalPage({
  params,
}: DynamicTemplePageProps) {
  const { stateSlug, slug } = await params;

  const published = await getTempleCached(stateSlug, slug, "en");
  if (!published) {
    notFound();
  }

  const detail = mapPublishedToDetail(published);
  let nearbyTemples: NearbyTemple[] = [];
  if (
    typeof detail.lat === "number" &&
    Number.isFinite(detail.lat) &&
    typeof detail.lng === "number" &&
    Number.isFinite(detail.lng)
  ) {
    try {
      nearbyTemples = await listNearbyTemplesCached(
        detail.id,
        detail.lat,
        detail.lng,
        DEFAULT_NEARBY_LIMIT,
      );
    } catch {
      nearbyTemples = [];
    }
  }

  return (
    <CanonicalTempleView
      temple={detail}
      stateSlug={stateSlug}
      nearbyTemples={nearbyTemples}
    />
  );
}

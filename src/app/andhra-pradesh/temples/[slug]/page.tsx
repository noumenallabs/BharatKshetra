import { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { getTempleCached } from "@/lib/services/public-catalog-service.cached";
import { CanonicalTempleView } from "./temple-view";

import { mapPublishedToDetail, type TempleDetail } from "@/lib/domain/temple-detail";

export type { TempleDetail };

export const revalidate = 300;

interface TemplePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const result = await publicCatalogService.listTemples("andhra-pradesh", { limit: 100 });
    return result.items.map((t) => ({ slug: t.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: TemplePageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const published = await getTempleCached("andhra-pradesh", slug, "en");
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
      description: temple.summary?.en ?? overview.slice(0, 160),
    };
  } catch {
    return { title: "Temple Not Found — Bharat Kshetra" };
  }
}

export default async function TempleCanonicalPage({ params }: TemplePageProps) {
  const { slug } = await params;

  const published = await getTempleCached("andhra-pradesh", slug, "en");
  if (!published) {
    notFound();
  }

  const detail = mapPublishedToDetail(published);
  return <CanonicalTempleView temple={detail} stateSlug="andhra-pradesh" stateName="Andhra Pradesh" />;
}

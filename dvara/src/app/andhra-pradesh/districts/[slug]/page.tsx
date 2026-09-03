import { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import {
  getDistrictCached,
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";

export const revalidate = 300;

interface DistrictPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ locale?: string }>;
}

export async function generateStaticParams() {
  try {
    const districts = await publicCatalogService.listDistricts("andhra-pradesh");
    return districts.map((d) => ({ slug: d.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }: DistrictPageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const locale = sp.locale === "te" ? "te" : "en";
  try {
    const district = await getDistrictCached("andhra-pradesh", slug);
    if (!district) return { title: "District Not Found — Dvara" };
    const name = locale === "te" && district.name.te ? district.name.te : district.name.en;
    const local = district.name.te ? ` (${district.name.te})` : "";
    return {
      title: `${name}${local} — Dvara Living Atlas`,
      description: `Explore ${name} district — ${district.publishedTempleCount} published temples mapped in Dvara.`,
    };
  } catch {
    return { title: "District Not Found — Dvara" };
  }
}

export default async function DistrictDetailPage({ params, searchParams }: DistrictPageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const locale = sp.locale === "te" ? "te" : "en";

  let district: Awaited<ReturnType<typeof getDistrictCached>>;
  let state: Awaited<ReturnType<typeof getStateCached>>;
  let districts: Awaited<ReturnType<typeof listDistrictsCached>>;
  try {
    [district, state, districts] = await Promise.all([
      getDistrictCached("andhra-pradesh", slug),
      getStateCached("andhra-pradesh"),
      listDistrictsCached("andhra-pradesh"),
    ]);
  } catch {
    notFound();
  }

  if (!district) notFound();

  // DB is sole authority; honest empty when no districts (no mock fallback).
  // listDistrictsCached already returns the flat DistrictWithCount UI shape.
  return (
    <AtlasShell
      stateName={state?.name.en || "Andhra Pradesh"}
      stateNameTe={state?.name.te || "ఆంధ్ర ప్రదేశ్"}
      districtCount={state?.districtCount ?? 0}
      templeCount={state?.publishedTempleCount ?? 0}
      districts={districts}
      initialDistrictSlug={slug}
    />
  );
}

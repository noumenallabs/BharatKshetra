import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import {
  getDistrictCached,
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";
import { describeView, parseAtlasState } from "@/lib/atlas/url-state";

export const revalidate = 300;

interface StateDistrictPageProps {
  params: Promise<{ stateSlug: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: StateDistrictPageProps): Promise<Metadata> {
  const { stateSlug, slug } = await params;
  const urlState = parseAtlasState(await searchParams);
  try {
    const district = await getDistrictCached(stateSlug, slug);
    if (!district) return { title: "District Not Found — Bharat Kshetra" };
    const name = district.name.en;
    const local = district.name.te ? ` (${district.name.te})` : "";
    const view = describeView(urlState, `${name} district`);
    return {
      title: view
        ? `${view} — Bharat Kshetra`
        : `${name}${local} — Bharat Kshetra`,
      description: `Explore ${name} district — ${district.publishedTempleCount} published temples mapped in Bharat Kshetra.`,
    };
  } catch {
    return { title: "District Not Found — Bharat Kshetra" };
  }
}

export default async function StateDistrictDetailPage({
  params,
  searchParams,
}: StateDistrictPageProps) {
  const { stateSlug, slug } = await params;
  const urlState = parseAtlasState(await searchParams);

  let district: Awaited<ReturnType<typeof getDistrictCached>>;
  let state: Awaited<ReturnType<typeof getStateCached>>;
  let districts: Awaited<ReturnType<typeof listDistrictsCached>>;
  try {
    [district, state, districts] = await Promise.all([
      getDistrictCached(stateSlug, slug),
      getStateCached(stateSlug),
      listDistrictsCached(stateSlug),
    ]);
  } catch {
    notFound();
  }

  if (!district) notFound();

  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-text-muted">Loading atlas…</div>
      }
    >
      <AtlasShell
        stateName={state?.name.en || stateSlug}
        stateNameTe={state?.name.te || ""}
        stateSlug={stateSlug}
        districtCount={state?.districtCount ?? 0}
        templeCount={state?.publishedTempleCount ?? 0}
        districts={districts}
        initialDistrictSlug={slug}
        initialUrlState={urlState}
      />
    </Suspense>
  );
}

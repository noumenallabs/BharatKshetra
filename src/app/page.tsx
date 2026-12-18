import { AtlasShell } from "@/components/atlas/atlas-shell";
import { getStateCached, listDistrictsCached } from "@/lib/services/public-catalog-service.cached";
import type { DistrictWithCount } from "@/lib/queries/public";
import type { Metadata } from "next";
import { describeView, parseAtlasState } from "@/lib/atlas/url-state";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The title follows the filters in the address, so a shared view reads right in a preview (spec 4.2).
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const title = describeView(parseAtlasState(await searchParams), "India");
  return title ? { title: `${title} — Bharat Kshetra` } : {};
}

// P0 server-cache: ISR 5min
export const revalidate = 300;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const urlState = parseAtlasState(await searchParams);
  // Authority: PostgreSQL published catalog only — no mock fallback, no localhost self-fetch.
  let districtCount = 0;
  let templeCount = 0;
  let districts: DistrictWithCount[] = [];
  let dbAvailable = true;
  const [stateRes, districtsRes] = await Promise.allSettled([
    getStateCached("all"),
    listDistrictsCached("all"),
  ]);

  if (stateRes.status === "rejected" || districtsRes.status === "rejected") {
    dbAvailable = false;
  }

  if (stateRes.status === "fulfilled" && stateRes.value) {
    districtCount = stateRes.value.districtCount ?? 0;
    templeCount = stateRes.value.publishedTempleCount ?? 0;
  }

  if (districtsRes.status === "fulfilled" && districtsRes.value.length > 0) {
    districts = districtsRes.value;
  }

  return (
    <AtlasShell
      stateName="All India"
      stateNameTe="అఖిల భారత"
      stateSlug="all"
      districtCount={districtCount}
      templeCount={templeCount}
      districts={districts}
      dbAvailable={dbAvailable}
      initialUrlState={urlState}
    />
  );
}

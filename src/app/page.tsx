import { AtlasShell } from "@/components/atlas/atlas-shell";
import { ALL_INDIA_NAME_TE } from "@/lib/atlas/india-states";
import {
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";
import type { Metadata } from "next";
import { describeView, parseAtlasState } from "@/lib/atlas/url-state";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The title follows the filters in the address, so a shared view reads right in a preview (spec 4.2).
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const title = describeView(parseAtlasState(await searchParams), "India");
  return title ? { title: `${title} — Bharat Kshetra` } : {};
}

// P0 server-cache: ISR 5min
export const revalidate = 300;

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const urlState = parseAtlasState(await searchParams);
  // Authority: PostgreSQL published catalog only — no mock fallback, no localhost self-fetch.
  let districtCount = 0;
  let templeCount = 0;
  let districts: DistrictSummaryRow[] = [];
  let dbAvailable = true;
  try {
    const [allIndiaState, liveDistricts] = await Promise.all([
      getStateCached("all").catch(() => null),
      listDistrictsCached("all").catch(() => []),
    ]);
    if (allIndiaState) {
      districtCount = allIndiaState.districtCount ?? 0;
      templeCount = allIndiaState.publishedTempleCount ?? 0;
    }
    if (liveDistricts.length > 0) {
      districts = liveDistricts;
    }
  } catch {
    dbAvailable = false;
  }

  return (
    <AtlasShell
      stateName="All India"
      stateNameTe={ALL_INDIA_NAME_TE}
      stateSlug="all"
      districtCount={districtCount}
      templeCount={templeCount}
      districts={districts}
      initialUrlState={urlState}
    />
  );
}

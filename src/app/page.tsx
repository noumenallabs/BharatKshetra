import { Suspense } from "react";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import { getStateCached, listDistrictsCached } from "@/lib/services/public-catalog-service.cached";
import type { DistrictWithCount } from "@/lib/queries/public";

// P0 server-cache: ISR 5min
export const revalidate = 300;

export default async function HomePage() {
  // Authority: PostgreSQL published catalog only — no mock fallback, no localhost self-fetch.
  let districtCount = 0;
  let templeCount = 0;
  let districts: DistrictWithCount[] = [];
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
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center", color: "var(--color-soft-stone)" }}>Loading atlas…</div>}>
      <AtlasShell
        stateName="All India"
        stateNameTe="అఖిల భారత"
        stateSlug="all"
        districtCount={districtCount}
        templeCount={templeCount}
        districts={districts}
      />
    </Suspense>
  );
}

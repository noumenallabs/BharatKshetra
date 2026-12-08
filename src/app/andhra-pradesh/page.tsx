import { Suspense } from "react";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import {
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";
import type { DistrictWithCount } from "@/lib/queries/public";

export const revalidate = 300;

export default async function StateAtlasPage() {
  // Authority: PostgreSQL published catalog only — no mock fallback (P0-01).
  // Honest empty when DB has no published rows; never hard-code 26/78.
  let districtCount = 0;
  let templeCount = 0;
  let districts: DistrictWithCount[] = [];
  let dbAvailable = true;
  try {
    const [state, liveDistricts] = await Promise.all([
      getStateCached("andhra-pradesh").catch(() => null),
      listDistrictsCached("andhra-pradesh").catch(() => []),
    ]);
    if (state) {
      districtCount = state.districtCount ?? 0;
      templeCount = state.publishedTempleCount ?? 0;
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
        stateName="Andhra Pradesh"
        stateNameTe="ఆంధ్రప్రదేశ్"
        stateSlug="andhra-pradesh"
        districtCount={districtCount}
        templeCount={templeCount}
        districts={districts}
      />
    </Suspense>
  );
}

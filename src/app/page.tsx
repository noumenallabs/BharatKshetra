import { Suspense } from "react";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import { publicCatalogService } from "@/lib/services/public-catalog-service";
import { listDistrictsCached } from "@/lib/services/public-catalog-service.cached";
import type { DistrictWithCount } from "@/lib/queries/public";
import { v7 as createUuidV7 } from "uuid";

// P0 server-cache: ISR 5min, enables fetch `next.tags` / `revalidateTag` on-demand (server-cache + server-parallel-fetching)
export const revalidate = 300;

export default async function HomePage() {
  // Authority: PostgreSQL published catalog only — no mock fallback (P0-01, 36-state readiness).
  // Home is Bharatakshetras (36 states/UTs); AP is pilot. Empty state is honest when DB has no published rows.
  let districtCount = 0;
  let templeCount = 0;
  let districts: DistrictWithCount[] = [];
  let indiaNote: { states: number; active: number } | null = null;
  let dbAvailable = true;
  try {
    // P0 async-parallel: start all independent I/O before awaiting — eliminates waterfall (was: await Promise.all then sequential DB query)
    const statesFetchPromise = fetch(`${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/v1/states`, {
      headers: { "x-request-id": createUuidV7() },
      // P0 server-cache: cached fetch with revalidate + tag for revalidateTag("states")
      next: { revalidate: 300, tags: ["states"] },
    } as any)
      .then((r) => r.json())
      .catch(() => null);

    const dbStatesPromise = (async () => {
      try {
        const { getDb } = await import("@/lib/db");
        const rows = await getDb().selectFrom("states").select(["id", "status"]).execute().catch(() => [] as any[]);
        if (rows?.length) return { states: rows.length, active: rows.filter((r: any) => r.status === "active").length };
        return null;
      } catch {
        return null;
      }
    })();

    const [allIndiaState, liveDistricts, allStatesRes, dbStatesNote] = await Promise.all([
      publicCatalogService.getState("all").catch(() => null),
      listDistrictsCached("all").catch(() => []),
      statesFetchPromise,
      dbStatesPromise,
    ]);
    if (allIndiaState) {
      districtCount = allIndiaState.districtCount ?? 0;
      templeCount = allIndiaState.publishedTempleCount ?? 0;
    }
    if (liveDistricts.length > 0) {
      districts = liveDistricts;
    }
    // 36-state readiness: DB note preferred (authoritative, bypasses fetch cache), then API fallback — no sequential waterfall
    if (dbStatesNote) {
      indiaNote = dbStatesNote;
    } else if (allStatesRes?.data) {
      indiaNote = { states: allStatesRes.data.length, active: allStatesRes.data.filter((s: any) => s.status === "active").length };
    }
  } catch {
    dbAvailable = false;
  }

  const isEmpty = districts.length === 0 && templeCount === 0;

  return (
    <>
      {indiaNote && (
        <div style={{ background: "var(--color-pale-sandalwood)", borderBottom: "1px solid var(--color-light-sandalwood)", padding: "6px 16px", textAlign: "center", fontSize: 12, color: "var(--color-soft-stone)", maxWidth: "100%", overflowX: "clip", overflowWrap: "break-word", lineHeight: 1.4 }}>
          <span>Bharat Kshetra · Living Atlas of Sacred India · <strong>Pan-India Sacred Shrines</strong> ({templeCount} documented kshetras across {districtCount} districts)</span>
        </div>
      )}
      {!dbAvailable || isEmpty ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--color-soft-stone)", maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ color: "var(--color-black-stone)", fontSize: 18, marginBottom: 8 }}>Catalog Under Preparation</h2>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>Temple records and regional geometries for this state are currently undergoing historical and epigraphical verification. Documented records will appear here once verified.</p>
        </div>
      ) : null}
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
    </>
  );
}

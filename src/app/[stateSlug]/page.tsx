import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import {
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";
import type { DistrictWithCount } from "@/lib/queries/public";

export const revalidate = 300;

interface StatePageProps {
  params: Promise<{ stateSlug: string }>;
}

export default async function DynamicStateAtlasPage({ params }: StatePageProps) {
  const { stateSlug } = await params;

  if (stateSlug === "all" || stateSlug === "pan-india") {
    redirect("/");
  }

  let state = null;
  let districts: DistrictWithCount[] = [];
  let dbAvailable = true;

  try {
    const [fetchedState, liveDistricts] = await Promise.all([
      getStateCached(stateSlug).catch(() => null),
      listDistrictsCached(stateSlug).catch(() => []),
    ]);

    state = fetchedState;
    districts = liveDistricts;
  } catch {
    dbAvailable = false;
  }

  if (!state && dbAvailable) {
    // Check if it's a valid state in the system
    const { getDb } = await import("@/lib/db");
    const dbState = await getDb()
      .selectFrom("states")
      .select(["id", "name_en", "name_te", "slug"])
      .where("slug", "=", stateSlug)
      .executeTakeFirst()
      .catch(() => null);

    if (!dbState) {
      notFound();
    }

    state = {
      id: dbState.id,
      code: stateSlug.toUpperCase().slice(0, 2),
      slug: dbState.slug,
      name: { en: dbState.name_en, te: dbState.name_te },
      countryCode: "IN" as const,
      districtCount: 0,
      publishedTempleCount: 0,
      boundaryVersionId: "soi-india-v1",
      status: "active" as const,
    };
  }

  const districtCount = state?.districtCount ?? districts.length;
  const templeCount = state?.publishedTempleCount ?? 0;
  const isEmpty = districts.length === 0 && templeCount === 0;

  return (
    <>
      {(!dbAvailable || isEmpty) && (
        <div style={{ padding: 40, textAlign: "center", color: "var(--color-soft-stone)", maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ color: "var(--color-black-stone)", fontSize: 18, marginBottom: 8 }}>Coverage under preparation</h2>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>
            Authoritative kshetras and regional geometries for {state?.name?.en ?? stateSlug} are undergoing verification. Verified sanctuaries will appear dynamically once admitted.
          </p>
        </div>
      )}
      <Suspense fallback={<div style={{ padding: 40, textAlign: "center", color: "var(--color-soft-stone)" }}>Loading atlas…</div>}>
        <AtlasShell
          stateName={state?.name?.en ?? stateSlug}
          stateNameTe={state?.name?.te ?? null}
          stateSlug={state?.slug ?? stateSlug}
          districtCount={districtCount}
          templeCount={templeCount}
          districts={districts}
        />
      </Suspense>
    </>
  );
}

import { notFound, redirect } from "next/navigation";
import { AtlasShell } from "@/components/atlas/atlas-shell";
import {
  getStateCached,
  listDistrictsCached,
} from "@/lib/services/public-catalog-service.cached";
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";
import type { Metadata } from "next";
import { describeView, parseAtlasState } from "@/lib/atlas/url-state";

export const revalidate = 300;

interface StatePageProps {
  params: Promise<{ stateSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params, searchParams }: StatePageProps): Promise<Metadata> {
  const { stateSlug } = await params;
  const state = await getStateCached(stateSlug).catch(() => null);
  const name = state?.name?.en ?? null;
  const title = describeView(parseAtlasState(await searchParams), name);
  if (title) return { title: `${title} — Bharat Kshetra` };
  return name ? { title: `${name} — Bharat Kshetra` } : {};
}

export default async function DynamicStateAtlasPage({ params, searchParams }: StatePageProps) {
  const { stateSlug } = await params;
  const urlState = parseAtlasState(await searchParams);

  if (stateSlug === "all" || stateSlug === "pan-india") {
    redirect("/");
  }

  let state = null;
  let districts: DistrictSummaryRow[] = [];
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
  return (
    <AtlasShell
      stateName={state?.name?.en ?? stateSlug}
      stateNameTe={state?.name?.te ?? null}
      stateSlug={state?.slug ?? stateSlug}
      districtCount={districtCount}
      templeCount={templeCount}
      districts={districts}
      initialUrlState={urlState}
    />
  );
}

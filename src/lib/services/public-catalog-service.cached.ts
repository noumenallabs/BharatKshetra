import { cache } from "react";
import { unstable_cache } from "next/cache";
import { publicCatalogService } from "./public-catalog-service";
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";

// React.cache dedupes per-request (generateMetadata + Page double-call)
// unstable_cache cross-request LRU with revalidate 300 + tags
export const getTempleCached = cache(
  unstable_cache(
    (state: string, slug: string, locale: "en" | "te") =>
      publicCatalogService.getTemple(state, slug, locale as any),
    ["getTemple"],
    { revalidate: 300, tags: ["temples"] },
  ),
);

export const getDistrictCached = cache(
  unstable_cache(
    (state: string, slug: string) =>
      publicCatalogService.getDistrict(state, slug),
    ["getDistrict"],
    { revalidate: 300, tags: ["districts"] },
  ),
);

export const getStateCached = cache(
  unstable_cache(
    (slug: string = "all") => publicCatalogService.getState(slug),
    ["getState"],
    { revalidate: 300, tags: ["states"] },
  ),
);

export const listDistrictsCached = cache(
  unstable_cache(
    // UI contract is DistrictSummaryRow (flat, repository shape) — map the
    // nested API wire shape ({name:{en,te}, centroid:{...}}) to it so pages
    // can pass rows straight to AtlasShell without `as any` bridges.
    async (state: string = "all"): Promise<DistrictSummaryRow[]> => {
      const rows = await publicCatalogService.listDistricts(state);
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        slug: r.slug,
        nameEn: r.name.en,
        nameTe: r.name.te ?? null,
        centroidLat: r.centroid.latitude,
        centroidLng: r.centroid.longitude,
        displayOrder: 0,
        templeCount: r.templeCount,
        hasMatch: r.hasMatch,
        stateSlug: r.stateSlug ?? null,
      }));
    },
    ["listDistricts"],
    { revalidate: 300, tags: ["districts"] },
  ),
);

export const listTemplesCached = cache(
  unstable_cache(
    (state: string = "all", params: Record<string, unknown> = {}) =>
      publicCatalogService.listTemples(state, params as any),
    ["listTemples"],
    { revalidate: 300, tags: ["temples"] },
  ),
);

export const listNearbyTemplesCached = cache(
  unstable_cache(
    (
      excludeTempleId: string,
      lat: number,
      lng: number,
      limit: number = 6,
      radiusMeters: number = 150_000,
    ) =>
      publicCatalogService.listNearbyTemples({
        excludeTempleId,
        lat,
        lng,
        limit,
        radiusMeters,
      }),
    ["listNearbyTemples"],
    { revalidate: 300, tags: ["temples"] },
  ),
);

export const listRouteStatesBySlugCached = cache(
  unstable_cache(
    (slug: string) => publicCatalogService.listRouteStatesBySlug(slug),
    ["listRouteStatesBySlug"],
    { revalidate: 300, tags: ["routes"] },
  ),
);

export const getRouteCached = cache(
  unstable_cache(
    (state: string, slug: string) => publicCatalogService.getRoute(state, slug),
    ["getRoute"],
    { revalidate: 300, tags: ["routes"] },
  ),
);

export const listRoutesCached = cache(
  unstable_cache(
    (state: string = "all") => publicCatalogService.listRoutes(state),
    ["listRoutes"],
    { revalidate: 300, tags: ["routes"] },
  ),
);

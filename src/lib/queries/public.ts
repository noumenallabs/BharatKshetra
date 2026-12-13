import { publicCatalogService, type PublicCorrectionInput, type PublicTempleQueryParams } from "@/lib/services/public-catalog-service";
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";
import type { Filters, Locale } from "@/lib/domain/schemas";

export type DistrictWithCount = DistrictSummaryRow;

// ── State ────────────────────────────────────────────────────────────────────

export async function getStateBySlug(slug: string = "andhra-pradesh") {
  return await publicCatalogService.getStateBySlug(slug);
}

export async function getStateWithCounts(stateSlugOrId: string = "andhra-pradesh") {
  return await publicCatalogService.getStateWithCounts(stateSlugOrId);
}

// ── Districts ────────────────────────────────────────────────────────────────

export async function getDistrictsForState(
  stateIdOrSlug: string = "andhra-pradesh",
  filters?: Filters
): Promise<DistrictWithCount[]> {
  return (await publicCatalogService.listDistricts(stateIdOrSlug,filters)).map(row=>({
    id:row.id,code:row.code,slug:row.slug,nameEn:row.name.en,nameTe:row.name.te,
    centroidLat:row.centroid.latitude,centroidLng:row.centroid.longitude,displayOrder:0,
    templeCount:row.templeCount,hasMatch:row.hasMatch,
  }));
}

export async function getDistrictBySlug(stateIdOrSlug:string,districtSlug:string) {
  return publicCatalogService.getDistrict(stateIdOrSlug,districtSlug);
}

// ── Temples ──────────────────────────────────────────────────────────────────

export async function getPublishedTemples(options: PublicTempleQueryParams = {}) {
  const stateSlug = options.stateSlug || "andhra-pradesh";
  return await publicCatalogService.listTemples(stateSlug, options);
}

export async function getTempleBySlug(
  stateIdOrSlug: string = "andhra-pradesh",
  slug: string,
  locale: Locale = "en"
) {
  return await publicCatalogService.getTemple(stateIdOrSlug, slug, locale);
}

// ── Search ───────────────────────────────────────────────────────────────────

export async function searchPlaces(
  stateIdOrSlug: string = "andhra-pradesh",
  query: string,
  locale: Locale = "en",
  limit = 8
) {
  return await publicCatalogService.search(query, locale, { limit, stateSlug: stateIdOrSlug });
}

// ── Routes ───────────────────────────────────────────────────────────────────

export async function getPublishedRoutes(stateIdOrSlug: string = "andhra-pradesh") {
  return await publicCatalogService.listRoutes(stateIdOrSlug);
}

export async function getRouteBySlug(stateIdOrSlug: string = "andhra-pradesh", routeSlug: string) {
  return await publicCatalogService.getRoute(stateIdOrSlug, routeSlug);
}

// ── Saved Temples ────────────────────────────────────────────────────────────

export async function getSavedTemples(templeIds: string[]) {
  return await publicCatalogService.getSavedTemples(templeIds);
}

// ── Corrections ──────────────────────────────────────────────────────────────

export async function submitCorrection(data: PublicCorrectionInput) {
  return await publicCatalogService.submitCorrection(data);
}
import type { getRouteCached } from "@/lib/services/public-catalog-service.cached";

/** Maps a published route to the view model CanonicalRouteView expects. */
export function mapPublishedRouteToView(
  detail: NonNullable<Awaited<ReturnType<typeof getRouteCached>>>,
  stateSlug: string,
) {
  return {
    id: detail.id,
    slug: detail.slug,
    stateSlug,
    title: {
      en: detail.title?.en || detail.slug,
      te: detail.title?.te || "",
    },
    description: detail.summary?.en || detail.summary?.te || "",
    descriptionTe: detail.summary?.te || undefined,
    theme: detail.theme,
    geographicSpan: detail.geographicSpan,
    waypoints: detail.stops.map((s: any) => ({
      templeId: s.templeId,
      templeSlug: s.templeSlug,
      templeName: {
        en: s.name?.en ?? s.name?.primary ?? s.templeSlug,
        te: s.name?.te ?? s.name?.local ?? "",
      },
      order: s.stopOrder,
      recommendedStay:
        s.note?.en || s.note?.te || "Visit — timing not yet verified",
      coordinates:
        typeof s.location?.latitude === "number" &&
        typeof s.location?.longitude === "number"
          ? { lat: s.location.latitude, lng: s.location.longitude }
          : undefined,
      notes: s.note?.en || s.note?.te || undefined,
    })),
    totalDistanceKm: 0,
    estimatedDays: detail.suggestedDuration
      ? Number(String(detail.suggestedDuration).match(/\d+/)?.[0] || 1)
      : detail.stops.length > 0
        ? Math.max(1, Math.ceil(detail.stops.length / 2))
        : 0,
    transportAdvice: detail.transportCaveat || undefined,
    status: "published" as const,
  };
}

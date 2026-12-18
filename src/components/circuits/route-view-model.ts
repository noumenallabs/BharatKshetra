import type { getRouteCached } from "@/lib/services/public-catalog-service.cached";
import { haversineKm } from "@/lib/geo/distance";
import type { Coordinates, PilgrimageRoute, RouteWaypoint } from "@/types";

/** Maps a published route to the view model CanonicalRouteView expects. */
export function mapPublishedRouteToView(
  detail: NonNullable<Awaited<ReturnType<typeof getRouteCached>>>,
  stateSlug: string,
): PilgrimageRoute {
  const waypoints: RouteWaypoint[] = detail.stops.map((s) => {
    const noteText = s.note?.en?.trim() || s.note?.te?.trim() || undefined;
    const hasCoords =
      typeof s.location?.latitude === "number" &&
      typeof s.location?.longitude === "number" &&
      Number.isFinite(s.location.latitude) &&
      Number.isFinite(s.location.longitude);

    return {
      templeId: s.templeId,
      templeSlug: s.templeSlug,
      templeName: {
        en: s.name.primary,
        te: s.name.local ?? "",
      },
      order: s.stopOrder,
      coordinates: hasCoords
        ? { lat: s.location.latitude, lng: s.location.longitude }
        : undefined,
      notes: noteText,
    };
  });

  const coordStops = waypoints
    .map((wp) => wp.coordinates)
    .filter((c): c is Coordinates => c !== undefined);

  let totalDistanceKm: number | undefined;
  if (coordStops.length >= 2) {
    let sumKm = 0;
    for (let i = 1; i < coordStops.length; i += 1) {
      sumKm += haversineKm(coordStops[i - 1], coordStops[i]);
    }
    totalDistanceKm = Math.round(sumKm);
  }

  const suggestedDuration = detail.suggestedDuration?.trim() || undefined;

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
    waypoints,
    totalDistanceKm,
    suggestedDuration,
    transportAdvice: detail.transportCaveat || undefined,
    status: "published" as const,
  };
}

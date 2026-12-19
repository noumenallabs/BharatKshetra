import type { getRouteCached } from "@/lib/services/public-catalog-service.cached";
import { totalPathDistanceKm } from "@/lib/geo/distance";
import type { PilgrimageRoute, RouteWaypoint } from "@/types";

/** Maps a published route to the view model CanonicalRouteView expects. */
export function mapPublishedRouteToView(
  detail: NonNullable<Awaited<ReturnType<typeof getRouteCached>>>,
  stateSlug: string,
): PilgrimageRoute {
  const waypoints: RouteWaypoint[] = detail.stops.map((s) => {
    const rawStop = s as typeof s & {
      recommendedStay?: string | null;
      name: {
        primary?: string;
        local?: string | null;
        en?: string;
        te?: string | null;
      };
    };
    const coordinates =
      typeof s.location?.latitude === "number" &&
      Number.isFinite(s.location.latitude) &&
      typeof s.location?.longitude === "number" &&
      Number.isFinite(s.location.longitude)
        ? { lat: s.location.latitude, lng: s.location.longitude }
        : undefined;

    const noteText = s.note?.en?.trim() || s.note?.te?.trim() || undefined;
    const timingText =
      typeof rawStop.recommendedStay === "string" &&
      rawStop.recommendedStay.trim()
        ? rawStop.recommendedStay.trim()
        : undefined;

    return {
      templeId: s.templeId,
      templeSlug: s.templeSlug,
      templeName: {
        en: rawStop.name?.en || rawStop.name?.primary || s.templeSlug || "",
        te: rawStop.name?.te || rawStop.name?.local || "",
      },
      order: s.stopOrder,
      ...(timingText ? { recommendedStay: timingText } : {}),
      coordinates,
      notes: noteText,
    };
  });

  const validCoordCount = waypoints.filter(
    (wp) => wp.coordinates !== undefined,
  ).length;
  const rawDistanceKm = totalPathDistanceKm(
    waypoints.map((wp) => wp.coordinates),
  );
  const totalDistanceKm =
    validCoordCount >= 2 ? Math.round(rawDistanceKm) : undefined;

  const suggestedDuration = detail.suggestedDuration?.trim() || undefined;

  return {
    id: detail.id,
    slug: detail.slug,
    stateSlug,
    title: {
      en: detail.title.en,
      te: detail.title.te ?? detail.title.en,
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

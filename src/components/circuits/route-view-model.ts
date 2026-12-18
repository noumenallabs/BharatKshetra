import type { getRouteCached } from "@/lib/services/public-catalog-service.cached";
import { totalPathDistanceKm } from "@/lib/geo/distance";

/** Maps a published route to the view model CanonicalRouteView expects. */
export function mapPublishedRouteToView(
  detail: NonNullable<Awaited<ReturnType<typeof getRouteCached>>>,
  stateSlug: string,
) {
  const waypoints = detail.stops.map((s: any) => {
    const coordinates =
      typeof s.location?.latitude === "number" &&
      Number.isFinite(s.location.latitude) &&
      typeof s.location?.longitude === "number" &&
      Number.isFinite(s.location.longitude)
        ? { lat: s.location.latitude, lng: s.location.longitude }
        : undefined;

    const noteText =
      (typeof s.note?.en === "string" && s.note.en.trim()) ||
      (typeof s.note?.te === "string" && s.note.te.trim()) ||
      undefined;

    const timingText =
      typeof s.recommendedStay === "string" ? s.recommendedStay.trim() : "";

    return {
      templeId: s.templeId,
      templeSlug: s.templeSlug,
      templeName: {
        en: s.name?.en || s.name?.primary || s.templeSlug || "",
        te: s.name?.te || s.name?.local || "",
      },
      order: s.stopOrder,
      recommendedStay: timingText,
      coordinates,
      notes: noteText,
    };
  });

  const rawDistanceKm = totalPathDistanceKm(
    waypoints.map((wp) => wp.coordinates),
  );
  const totalDistanceKm =
    rawDistanceKm > 0 ? Math.max(1, Math.round(rawDistanceKm)) : 0;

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
    estimatedDays: detail.suggestedDuration
      ? Number(String(detail.suggestedDuration).match(/\d+/)?.[0] || 1)
      : detail.stops.length > 0
        ? Math.max(1, Math.ceil(detail.stops.length / 2))
        : 0,
    transportAdvice: detail.transportCaveat || undefined,
    status: "published" as const,
  };
}

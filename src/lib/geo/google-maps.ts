/**
 * Keyless Google Maps universal URL builders for single-stop and multi-stop
 * turn-by-turn directions, following:
 * https://developers.google.com/maps/documentation/urls/get-started
 */

export const MAX_GOOGLE_MAPS_WAYPOINTS = 9;
export const MAX_STOPS_PER_LEG = MAX_GOOGLE_MAPS_WAYPOINTS + 2; // origin + 9 waypoints + destination

const MAPS_DIR_BASE = "https://www.google.com/maps/dir/?api=1";

export interface NavigationStop {
  lat?: number | null;
  lng?: number | null;
  /** Fallback search query (e.g. temple name and district) when coordinates are unavailable. */
  query?: string | null;
  /** Optional 1-based stop number from the parent itinerary (defaults to 1-based array index). */
  stopNumber?: number;
}

export interface NavigationLeg {
  /** 1-based leg index (1, 2, ...). */
  legNumber: number;
  /** 1-based stop number of the leg origin. */
  startStopNumber: number;
  /** 1-based stop number of the leg destination. */
  endStopNumber: number;
  /** Keyless Google Maps /maps/dir/?api=1 URL for this leg. */
  url: string;
  /** Total stops in this leg (2..11). */
  stopCount: number;
  /** Intermediate waypoints in this leg (0..9). */
  waypointCount: number;
}

function hasValidCoordinates(
  stop: NavigationStop,
): stop is NavigationStop & { lat: number; lng: number } {
  return (
    typeof stop.lat === "number" &&
    Number.isFinite(stop.lat) &&
    Math.abs(stop.lat) <= 90 &&
    typeof stop.lng === "number" &&
    Number.isFinite(stop.lng) &&
    Math.abs(stop.lng) <= 180
  );
}

/**
 * Formats a stop as a Google Maps URL location parameter:
 * `lat,lng` when valid coordinates exist, otherwise an encoded query string.
 */
export function formatGoogleMapsStop(stop: NavigationStop): string | null {
  if (hasValidCoordinates(stop)) {
    return `${stop.lat},${stop.lng}`;
  }
  const trimmed = typeof stop.query === "string" ? stop.query.trim() : "";
  if (trimmed.length > 0) {
    return encodeURIComponent(trimmed);
  }
  return null;
}

/**
 * Builds a single-stop turn-by-turn Google Maps directions link (`/maps/dir/?api=1&destination=...`).
 * Returns `null` if the stop has neither valid coordinates nor a non-empty fallback query.
 */
export function buildSingleStopDirectionsUrl(
  stop: NavigationStop,
): string | null {
  const destination = formatGoogleMapsStop(stop);
  if (!destination) return null;
  return `${MAPS_DIR_BASE}&destination=${destination}`;
}

/**
 * Builds sequential multi-stop Google Maps directions legs (`/maps/dir/?api=1&origin=...&destination=...&waypoints=...`).
 *
 * Routes with more than 11 usable stops are split into overlapping legs where the
 * destination of leg N becomes the origin of leg N+1, guaranteeing at most 9
 * intermediate waypoints per leg so no shrine is dropped.
 *
 * Returns an empty array when fewer than two stops have usable coordinates or queries.
 */
export function buildMultiStopDirectionsLegs(
  stops: ReadonlyArray<NavigationStop>,
): NavigationLeg[] {
  const usable: Array<{ param: string; stopNumber: number }> = [];
  stops.forEach((stop, idx) => {
    const param = formatGoogleMapsStop(stop);
    if (param) {
      usable.push({
        param,
        stopNumber:
          typeof stop.stopNumber === "number" &&
          Number.isFinite(stop.stopNumber)
            ? stop.stopNumber
            : idx + 1,
      });
    }
  });

  if (usable.length < 2) return [];

  const legs: NavigationLeg[] = [];
  let startIdx = 0;

  while (startIdx < usable.length - 1) {
    const endIdx = Math.min(
      startIdx + MAX_STOPS_PER_LEG - 1,
      usable.length - 1,
    );
    const slice = usable.slice(startIdx, endIdx + 1);
    const origin = slice[0];
    const destination = slice[slice.length - 1];
    const intermediates = slice.slice(1, -1);

    let url = `${MAPS_DIR_BASE}&origin=${origin.param}&destination=${destination.param}`;
    if (intermediates.length > 0) {
      url += `&waypoints=${intermediates.map((s) => s.param).join("|")}`;
    }

    legs.push({
      legNumber: legs.length + 1,
      startStopNumber: origin.stopNumber,
      endStopNumber: destination.stopNumber,
      url,
      stopCount: slice.length,
      waypointCount: intermediates.length,
    });

    if (endIdx === usable.length - 1) break;
    startIdx = endIdx;
  }

  return legs;
}

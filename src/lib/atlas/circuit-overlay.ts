import type { BoundsTuple } from "./map-sync";

export interface AtlasCircuitStop {
  id: string;
  order: number;
  templeId: string;
  templeSlug: string;
  nameEn: string;
  nameTe: string | null;
  lat: number;
  lng: number;
  noteEn: string | null;
  noteTe: string | null;
}

export interface AtlasCircuitOverlay {
  id: string;
  slug: string;
  titleEn: string;
  titleTe: string | null;
  summaryEn: string | null;
  summaryTe: string | null;
  theme: string | null;
  totalStopCount: number;
  stops: AtlasCircuitStop[];
}

export type CircuitOverlayState =
  | { status: "idle" }
  | { status: "loading"; slug: string }
  | { status: "ready"; slug: string; circuit: AtlasCircuitOverlay }
  | {
      status: "error";
      slug: string;
      errorKind: "not-found" | "network";
      message: string;
    };

export interface CircuitRouteGeoJson {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    properties: Record<string, never>;
    geometry: {
      type: "LineString";
      coordinates: Array<[number, number]>;
    };
  }>;
}

export interface CircuitBannerCopy {
  eyebrow: string;
  title: string;
  subtitle: string | null;
  notice: string | null;
  viewCircuitLabel: string;
  retryLabel: string;
  closeLabel: string;
  showRetry: boolean;
  showCircuitLink: boolean;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Parse the response body of `GET /api/v1/routes/{routeSlug}` into a normalized
 * overlay model with ordered geocoded stops.
 */
export function parseCircuitOverlayPayload(
  payload: unknown,
  fallbackSlug: string,
): AtlasCircuitOverlay | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as Record<string, unknown>;
  const data =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : raw;

  const slug = toNonEmptyString(data.slug) ?? fallbackSlug;
  const id = toNonEmptyString(data.id) ?? slug;

  const titleObj =
    data.title && typeof data.title === "object"
      ? (data.title as Record<string, unknown>)
      : null;
  const titleEn =
    toNonEmptyString(titleObj?.en) ??
    toNonEmptyString(data.titleEn) ??
    toNonEmptyString(data.title_en) ??
    slug;
  const titleTe =
    toNonEmptyString(titleObj?.te) ??
    toNonEmptyString(data.titleTe) ??
    toNonEmptyString(data.title_te);

  const summaryObj =
    data.summary && typeof data.summary === "object"
      ? (data.summary as Record<string, unknown>)
      : null;
  const summaryEn =
    toNonEmptyString(summaryObj?.en) ??
    toNonEmptyString(data.summaryEn) ??
    toNonEmptyString(data.summary_en);
  const summaryTe =
    toNonEmptyString(summaryObj?.te) ??
    toNonEmptyString(data.summaryTe) ??
    toNonEmptyString(data.summary_te);

  const rawStops = Array.isArray(data.stops) ? data.stops : [];
  const sortedRawStops = rawStops
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const aOrder =
        toFiniteNumber((a.item as Record<string, unknown> | null)?.stopOrder) ??
        a.idx + 1;
      const bOrder =
        toFiniteNumber((b.item as Record<string, unknown> | null)?.stopOrder) ??
        b.idx + 1;
      return aOrder - bOrder;
    });

  const mappedStops: AtlasCircuitStop[] = [];
  for (const { item, idx } of sortedRawStops) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    const loc =
      s.location && typeof s.location === "object"
        ? (s.location as Record<string, unknown>)
        : null;
    const lat = toFiniteNumber(loc?.latitude ?? s.latitude ?? s.lat);
    const lng = toFiniteNumber(loc?.longitude ?? s.longitude ?? s.lng);
    if (
      lat === null ||
      lng === null ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      continue;
    }

    const nameObj =
      s.name && typeof s.name === "object"
        ? (s.name as Record<string, unknown>)
        : null;
    const templeSlug =
      toNonEmptyString(s.templeSlug) ??
      toNonEmptyString(s.temple_slug) ??
      toNonEmptyString(s.templeId) ??
      toNonEmptyString(s.id);
    if (!templeSlug) continue;

    const templeId = toNonEmptyString(s.templeId) ?? templeSlug;
    const stopId = toNonEmptyString(s.id) ?? `${slug}-stop-${idx + 1}`;
    const order = toFiniteNumber(s.stopOrder) ?? idx + 1;
    const nameEn =
      toNonEmptyString(nameObj?.primary) ??
      toNonEmptyString(s.templeNameEn) ??
      templeSlug;
    const nameTe =
      toNonEmptyString(nameObj?.local) ?? toNonEmptyString(s.templeNameTe);

    const noteObj =
      s.note && typeof s.note === "object"
        ? (s.note as Record<string, unknown>)
        : null;
    const noteEn = toNonEmptyString(noteObj?.en) ?? toNonEmptyString(s.noteEn);
    const noteTe = toNonEmptyString(noteObj?.te) ?? toNonEmptyString(s.noteTe);

    mappedStops.push({
      id: stopId,
      order,
      templeId,
      templeSlug,
      nameEn,
      nameTe,
      lat,
      lng,
      noteEn,
      noteTe,
    });
  }

  return {
    id,
    slug,
    titleEn,
    titleTe,
    summaryEn,
    summaryTe,
    theme: toNonEmptyString(data.theme),
    totalStopCount: rawStops.length,
    stops: mappedStops,
  };
}

/** Build the GeoJSON FeatureCollection for the straight-line circuit route polyline. */
export function buildCircuitRouteGeoJson(
  stops: ReadonlyArray<Pick<AtlasCircuitStop, "lng" | "lat">>,
): CircuitRouteGeoJson {
  return {
    type: "FeatureCollection",
    features:
      stops.length >= 2
        ? [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: stops.map((s) => [s.lng, s.lat]),
              },
            },
          ]
        : [],
  };
}

/** Compute geographic bounds covering all mapped circuit stops (returns null when < 2 stops). */
export function computeCircuitBounds(
  stops: ReadonlyArray<Pick<AtlasCircuitStop, "lng" | "lat">>,
): BoundsTuple | null {
  if (stops.length < 2) return null;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const s of stops) {
    if (!Number.isFinite(s.lng) || !Number.isFinite(s.lat)) continue;
    if (s.lng < minLng) minLng = s.lng;
    if (s.lng > maxLng) maxLng = s.lng;
    if (s.lat < minLat) minLat = s.lat;
    if (s.lat > maxLat) maxLat = s.lat;
  }
  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

/** Stable key identifying the active circuit and its stop coordinates. */
export function buildCircuitKey(circuit: AtlasCircuitOverlay | null): string {
  if (!circuit) return "";
  const stopsKey = circuit.stops
    .map((s) => `${s.order}:${s.templeSlug}:${s.lat},${s.lng}`)
    .join("|");
  return `${circuit.slug}::${stopsKey}`;
}

/**
 * Decide whether AtlasMap should fit camera bounds to the loaded circuit.
 * Skips fitting when an explicit `@lat,lng,zoomz` camera parameter is active,
 * when no mapped stops exist, or when this circuit key was already fitted.
 */
export function shouldFitCircuitBounds(options: {
  hasExplicitCamera: boolean;
  stopsCount: number;
  lastFittedCircuitKey: string | null;
  nextCircuitKey: string;
}): boolean {
  if (options.hasExplicitCamera) return false;
  if (options.stopsCount <= 0) return false;
  if (!options.nextCircuitKey) return false;
  return options.lastFittedCircuitKey !== options.nextCircuitKey;
}

/** Shorten stop labels consistently with CircuitRouteMap. */
export function formatStopShortName(name: string, maxLength = 22): string {
  if (name.length <= maxLength) return name;
  return `${name.slice(0, Math.max(1, maxLength - 2))}…`;
}

/** Localized English and Telugu banner copy for all circuit overlay states. */
export function getCircuitBannerCopy(
  locale: "en" | "te",
  state: CircuitOverlayState,
  mapFallbackMode: boolean,
): CircuitBannerCopy | null {
  if (state.status === "idle") return null;
  const te = locale === "te";

  if (state.status === "loading") {
    return {
      eyebrow: te ? "యాత్రా పథం" : "Pilgrimage circuit",
      title: te ? "యాత్రా పథాన్ని లోడ్ చేస్తోంది…" : "Loading circuit…",
      subtitle: state.slug,
      notice: null,
      viewCircuitLabel: te ? "పథం చూడండి" : "View circuit",
      retryLabel: te ? "మళ్ళీ ప్రయత్నించండి" : "Retry",
      closeLabel: te ? "యాత్రా పథాన్ని మూసివేయండి" : "Close circuit overlay",
      showRetry: false,
      showCircuitLink: false,
    };
  }

  if (state.status === "error") {
    const isNotFound = state.errorKind === "not-found";
    return {
      eyebrow: te ? "యాత్రా పథం" : "Pilgrimage circuit",
      title: isNotFound
        ? te
          ? "యాత్రా పథం కనుగొనబడలేదు"
          : "Circuit not found"
        : te
          ? "యాత్రా పథాన్ని లోడ్ చేయలేకపోయింది"
          : "Could not load circuit",
      subtitle: null,
      notice: isNotFound
        ? te
          ? `“${state.slug}” పథం అందుబాటులో లేదు. మీరు మ్యాప్ అన్వేషణ కొనసాగించవచ్చు.`
          : `No published circuit matched “${state.slug}”. You can dismiss this banner and continue exploring Atlas.`
        : te
          ? "ఈ యాత్రా పథం వివరాలు పొందడంలో సమస్య ఎదురైంది. దయచేసి మళ్ళీ ప్రయత్నించండి."
          : "We couldn’t load the stops for this circuit right now. Try again or open the circuit page.",
      viewCircuitLabel: te ? "పథం చూడండి" : "View circuit",
      retryLabel: te ? "మళ్ళీ ప్రయత్నించండి" : "Retry",
      closeLabel: te ? "యాత్రా పథాన్ని మూసివేయండి" : "Close circuit overlay",
      showRetry: !isNotFound,
      showCircuitLink: !isNotFound,
    };
  }

  const { circuit } = state;
  const mappedCount = circuit.stops.length;
  const totalCount = Math.max(circuit.totalStopCount, mappedCount);
  const title = te && circuit.titleTe ? circuit.titleTe : circuit.titleEn;

  let subtitle: string;
  if (mappedCount === 0) {
    subtitle = te
      ? `${totalCount} క్షేత్రాల్లో 0 మ్యాప్ చేయబడ్డాయి`
      : `0 of ${totalCount} stops mapped`;
  } else if (mappedCount === totalCount) {
    subtitle = te
      ? `${mappedCount} మ్యాప్ చేసిన క్షేత్రాలు`
      : `${mappedCount} mapped ${mappedCount === 1 ? "stop" : "stops"}`;
  } else {
    subtitle = te
      ? `${totalCount} లో ${mappedCount} క్షేత్రాలు మ్యాప్ చేయబడ్డాయి`
      : `${mappedCount} of ${totalCount} stops mapped`;
  }

  let notice: string | null = null;
  if (mapFallbackMode) {
    notice = te
      ? "ఈ బ్రౌజర్‌లో WebGL అందుబాటులో లేనందున పథం రేఖను చూపలేము. పూర్తి వివరాల కోసం పథం పేజీని తెరవండి."
      : "Interactive map overlay requires WebGL. Open the circuit page to view all stops and directions.";
  } else if (mappedCount === 0) {
    notice = te
      ? "ఈ పథంలోని క్షేత్రాలకు ధృవీకరించిన కోఆర్డినేట్లు ఇంకా అందుబాటులో లేవు."
      : "Verified map coordinates are not yet available for the stops on this circuit.";
  }

  return {
    eyebrow: te ? "యాత్రా పథం" : "Pilgrimage circuit",
    title,
    subtitle,
    notice,
    viewCircuitLabel: te ? "పథం చూడండి" : "View circuit",
    retryLabel: te ? "మళ్ళీ ప్రయత్నించండి" : "Retry",
    closeLabel: te ? "యాత్రా పథాన్ని మూసివేయండి" : "Close circuit overlay",
    showRetry: false,
    showCircuitLink: true,
  };
}

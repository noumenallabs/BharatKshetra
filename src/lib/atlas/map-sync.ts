export type LngLatTuple = [number, number];
export type BoundsTuple = [LngLatTuple, LngLatTuple];

export interface SyncPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface DistrictBoundsLike {
  centroidLng?: number | null;
  centroidLat?: number | null;
}

export const ALL_INDIA_OVERVIEW_BOUNDS: BoundsTuple = [
  [68.0, 6.5],
  [97.5, 37.2],
];

export const ANDHRA_PRADESH_OVERVIEW_BOUNDS: BoundsTuple = [
  [76.7, 12.6],
  [84.8, 19.2],
];

/** Extract a valid `[lng, lat]` tuple from an explore temple or detail record. */
export function extractTempleCoords(
  temple: { lng?: number | null; lat?: number | null } | null | undefined,
): LngLatTuple | null {
  if (!temple) return null;
  const { lng, lat } = temple;
  if (
    typeof lng !== "number" ||
    typeof lat !== "number" ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat)
  ) {
    return null;
  }
  return [lng, lat];
}

/** Canonical identifier emitted by ExploreSheet hover/selection handlers to match vector tile keys. */
export function getExploreTempleKey(temple: {
  slug?: string | null;
  id: string;
}): string {
  return temple.slug || temple.id;
}

/**
 * Resolve coordinates for `selectedTemple` in priority order:
 * 1. Active district temple list
 * 2. Cached coordinates from prior pin clicks / resolutions
 * 3. External fallback coordinates (ExploreSheet selection or resolved detail)
 */
export function resolveSelectionCoords(
  selectedTemple: string,
  districtTemples: ReadonlyArray<{ id: string; lng: number; lat: number }>,
  cachedCoords: ReadonlyMap<string, LngLatTuple>,
  fallbackCoords?: LngLatTuple | null,
): LngLatTuple | null {
  const fromList = districtTemples.find((t) => t.id === selectedTemple);
  if (fromList) {
    return [fromList.lng, fromList.lat];
  }
  const fromCache = cachedCoords.get(selectedTemple);
  if (fromCache) {
    return fromCache;
  }
  if (
    fallbackCoords &&
    Number.isFinite(fallbackCoords[0]) &&
    Number.isFinite(fallbackCoords[1])
  ) {
    return fallbackCoords;
  }
  return null;
}

/** True when a projected point is already within the middle 60% of the padded viewport. */
export function isPointInSafeViewport(
  point: { x: number; y: number },
  width: number,
  height: number,
  padding: SyncPadding,
): boolean {
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  return (
    point.x >= padding.left + innerW * 0.2 &&
    point.x <= padding.left + innerW * 0.8 &&
    point.y >= padding.top + innerH * 0.2 &&
    point.y <= padding.top + innerH * 0.8
  );
}

/** Resolve active hover key, keeping canvas pointer hover ahead of list hover. */
export function resolveActiveHoverKey(
  pointerHoveredKey: string | null,
  listHoveredKey: string | null | undefined,
): string | null {
  return pointerHoveredKey || listHoveredKey || null;
}

/** MapLibre filter expression for the `temples-mvt-hover` highlight ring layer. */
export function buildMvtHoverFilter(hoverKey: string | null): unknown[] {
  if (!hoverKey) {
    return ["boolean", false];
  }
  return [
    "==",
    ["to-string", ["coalesce", ["get", "canonical_slug"], ["get", "id"]]],
    hoverKey,
  ];
}

export interface UnclusteredHoverPaint {
  circleRadius: unknown[];
  circleStrokeWidth: unknown[] | number;
  circleStrokeColor: unknown[];
}

/** MapLibre paint expressions for `temples-unclustered` when a temple pin is hovered. */
export function buildUnclusteredHoverPaint(
  hoverKey: string | null,
  colors: { selected: string; ink: string; inkMuted: string },
): UnclusteredHoverPaint {
  if (!hoverKey) {
    return {
      circleRadius: ["case", ["boolean", ["get", "selected"], false], 7, 6],
      circleStrokeWidth: 1.5,
      circleStrokeColor: [
        "case",
        ["boolean", ["get", "selected"], false],
        colors.selected,
        ["==", ["get", "point_accuracy"], "precise"],
        colors.ink,
        colors.inkMuted,
      ],
    };
  }

  const isHovered = [
    "==",
    ["to-string", ["coalesce", ["get", "canonical_slug"], ["get", "id"]]],
    hoverKey,
  ];

  return {
    circleRadius: [
      "case",
      ["boolean", ["get", "selected"], false],
      7,
      isHovered,
      9,
      6,
    ],
    circleStrokeWidth: ["case", isHovered, 2.5, 1.5],
    circleStrokeColor: [
      "case",
      ["boolean", ["get", "selected"], false],
      colors.selected,
      isHovered,
      colors.ink,
      ["==", ["get", "point_accuracy"], "precise"],
      colors.ink,
      colors.inkMuted,
    ],
  };
}

/** Resolve overview bounds for Reset view (cached overview bounds → pan-India / state bounds → district centroids). */
export function resolveOverviewBounds(
  cachedOverviewBounds: BoundsTuple | null,
  stateSlug: string | undefined,
  districts: ReadonlyArray<DistrictBoundsLike>,
): BoundsTuple | null {
  if (cachedOverviewBounds) {
    return cachedOverviewBounds;
  }
  const isAllIndia =
    !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
  if (isAllIndia) {
    return ALL_INDIA_OVERVIEW_BOUNDS;
  }
  if (stateSlug === "andhra-pradesh") {
    return ANDHRA_PRADESH_OVERVIEW_BOUNDS;
  }
  const lngs = districts
    .map((d) => d.centroidLng)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  const lats = districts
    .map((d) => d.centroidLat)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (lngs.length === 0 || lats.length === 0) {
    return null;
  }
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const padLng = Math.max(0.6, (maxLng - minLng) * 0.2);
  const padLat = Math.max(0.6, (maxLat - minLat) * 0.2);
  return [
    [minLng - padLng, minLat - padLat],
    [maxLng + padLng, maxLat + padLat],
  ];
}

/**
 * Temple-mark zoom bands (spec section 5.3): dots far out, the temple mark
 * for major shrines from MARK_MAJOR_MINZOOM, and for every temple from
 * MARK_ALL_MINZOOM. Names follow the same steps.
 */
export const MARK_MAJOR_MINZOOM = 8;
export const MARK_ALL_MINZOOM = 11;
export const MARK_ALL_NAMES_MINZOOM = 12;

/** Fixed per-layer filters for the MVT temple layers; runtime filters are added to these. */
export const MVT_LAYER_BASE_FILTERS: Readonly<
  Record<string, unknown[] | null>
> = {
  "temples-mvt-dots": null,
  "temples-mvt-labels": ["!=", ["get", "prominence"], "flagship"],
  "temples-mvt-labels-major": ["==", ["get", "prominence"], "flagship"],
  "temples-mvt-marks-major": ["==", ["get", "prominence"], "flagship"],
  "temples-mvt-marks": ["!=", ["get", "prominence"], "flagship"],
};

/** AND-combines MapLibre filter expressions, dropping empty parts. */
export function composeMapFilter(
  ...parts: Array<unknown[] | null | undefined>
): unknown[] | null {
  const present = parts.filter((p): p is unknown[] => Array.isArray(p));
  if (present.length === 0) return null;
  if (present.length === 1) return present[0];
  return ["all", ...present];
}

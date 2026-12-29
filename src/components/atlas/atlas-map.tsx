"use client";

import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import useSWR from "swr";
import "maplibre-gl/dist/maplibre-gl.css";
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";
import type { MapCamera } from "@/lib/atlas/url-state";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Glyph } from "@/components/glyphs/glyph";
import { IndiaSurveyMap, type SurveyPin } from "./india-survey-map";
import { createTemplePinElement } from "./temple-pin";
import {
  drawTempleMarkImage,
  templeMarkAnchorOffset,
} from "@/components/glyphs/temple-mark";
import { SACRED_RIVERS } from "@/lib/geo/sacred-rivers";
import {
  buildOutsideMask,
  withinIndiaFilter,
} from "@/lib/atlas/outside-mask";
import {
  buildRiverTemplesGeoJson,
  computeRiverBounds,
  type RiverFollow,
} from "@/lib/atlas/river-follow";
import styles from "./map-controls.module.css";
import layoutStyles from "./atlas-layout.module.css";
import overlayStyles from "./atlas-overlays.module.css";
import { mapPalette, palette } from "@/lib/design/tokens";
import {
  buildDistrictTemplesUrl,
  buildTileQueryString,
  matchesFacilityFilter,
} from "@/lib/atlas/tile-filters";
import {
  MARK_ALL_MINZOOM,
  MARK_ALL_NAMES_MINZOOM,
  MARK_MAJOR_MINZOOM,
  MVT_LAYER_BASE_FILTERS,
  buildMvtHoverFilter,
  buildUnclusteredHoverPaint,
  composeMapFilter,
  isPointInSafeViewport,
  resolveActiveHoverKey,
  resolveOverviewBounds,
  resolveSelectionCoords,
} from "@/lib/atlas/map-sync";
import {
  buildCircuitKey,
  buildCircuitRouteGeoJson,
  computeCircuitBounds,
  formatStopShortName,
  shouldFitCircuitBounds,
  type AtlasCircuitOverlay,
} from "@/lib/atlas/circuit-overlay";

/** Camera area covered by UI (sheet/panel), CSS px. The map centres content in the rest. */
export interface MapPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Current camera, reported after load and on moveend (debounced 200ms). */
export interface MapViewport {
  /** minLng, minLat, maxLng, maxLat (clamped to valid ranges) */
  bbox: [number, number, number, number];
  /** lng, lat */
  center: [number, number];
  zoom: number;
  /** Degrees; 0 is north up. */
  bearing: number;
  /** True once the reader has moved the camera by hand (or the page opened on a camera from the URL). */
  userMoved: boolean;
}

/** A device location fix while the user has asked to be tracked. */
export interface UserLocation {
  lat: number;
  lng: number;
  /** metres */
  accuracy: number;
  heading?: number | null;
  timestamp: number;
}

type LocateMode = "idle" | "requesting" | "following" | "detached";

type GeoFeature = {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: { type: "Polygon" | "Point"; coordinates: unknown };
};
type GeoCollection = { type: "FeatureCollection"; features: GeoFeature[] };

// Pan limit. It clamps the whole viewport, panels included, so it leaves room for
// the camera to lift India clear of the sheet and dock without being pushed back.
const INDIA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [40, -10],
  [120, 48],
];
const USER_LOCATION_EMPTY: GeoCollection = {
  type: "FeatureCollection",
  features: [],
};
const LOCATE_DENIED_MESSAGE =
  "Location permission denied — enable it in your browser settings to see temples near you.";
const LOCATE_UNAVAILABLE_MESSAGE =
  "Your location is unavailable right now. Try again in a moment.";
const LOCATE_INSECURE_MESSAGE =
  "Location needs a secure (https) connection on this device.";
const PIN_LAYERS = [
  "temples-mvt-dots",
  "temples-mvt-marks-major",
  "temples-mvt-marks",
  "temples-mvt-selected",
  "temples-river-dots",
  "temples-river-marks",
  "temples-unclustered",
  "temples-cluster",
];
/** CSS width of the temple mark image at icon-size 1 (major shrines). */
const TEMPLE_MARK_CSS_WIDTH = 28;

/**
 * True for every pin layer whose features carry the temple tile properties: the live PostGIS
 * tiles, and a followed river's temples, which copy them.
 */
function isMvtPinLayer(id: unknown): boolean {
  return (
    typeof id === "string" &&
    (id.startsWith("temples-mvt-") || id.startsWith("temples-river-"))
  );
}

/** Live tile layers hidden while a river is followed; the selected mark stays. */
const MVT_LAYERS_HIDDEN_ON_RIVER = [
  "temples-mvt-dots",
  "temples-mvt-hover",
  "temples-mvt-marks",
  "temples-mvt-marks-major",
  "temples-mvt-hover-mark",
  "temples-mvt-labels",
];

/** The sacred rivers, drawn and tappable (spec 5.17). Static, from the repo. */
const SACRED_RIVERS_GEOJSON = {
  type: "FeatureCollection" as const,
  features: SACRED_RIVERS.map((r, i) => ({
    type: "Feature" as const,
    id: i,
    properties: { slug: r.slug, name: r.nameEn },
    geometry: { type: "LineString" as const, coordinates: r.coordinates },
  })),
};

const RIVER_FIT_MARGIN_PX = 32;

function canHoverRivers(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches
  );
}

/** Sets every MVT temple layer's filter: its own band filter, plus the district pin exclusion. */
function applyMvtTempleFilters(
  map: any,
  notPinned: unknown[] | null,
  selectedTemple: string | null | undefined,
) {
  for (const [layerId, base] of Object.entries(MVT_LAYER_BASE_FILTERS)) {
    try {
      if (map.getLayer(layerId)) {
        map.setFilter(layerId, composeMapFilter(base, notPinned));
      }
    } catch {}
  }
  try {
    if (map.getLayer("temples-mvt-selected")) {
      map.setFilter(
        "temples-mvt-selected",
        composeMapFilter(
          buildMvtHoverFilter(selectedTemple ?? null),
          notPinned,
        ),
      );
    }
  } catch {}
}
const PIN_PICK_RADIUS = 14;
const CIRCUIT_ROUTE_SOURCE_ID = "atlas-circuit-route-line";
const CIRCUIT_ROUTE_LAYER_ID = "atlas-circuit-route-line-layer";
const CIRCUIT_FIT_MARGIN_Y_PX = 48;
const CIRCUIT_FIT_MARGIN_X_DESKTOP_PX = 84;
const CIRCUIT_FIT_MARGIN_X_MOBILE_PX = 64;

function applyCircuitStopMarkerStyle(
  btn: HTMLButtonElement,
  isSelected: boolean,
) {
  const badge = btn.querySelector<HTMLSpanElement>("[data-marker-badge]");
  if (!badge) return;
  badge.style.width = isSelected ? "30px" : "26px";
  badge.style.height = isSelected ? "30px" : "26px";
  badge.style.boxShadow = isSelected
    ? "0 0 0 6px rgba(164, 35, 58, 0.24), 0 2px 6px rgba(36, 32, 27, 0.28)"
    : "0 2px 5px rgba(36, 32, 27, 0.22)";
  btn.style.zIndex = isSelected ? "20" : "10";
  btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
}

function defaultMapPadding(): MapPadding {
  const mobile = typeof window !== "undefined" && window.innerWidth <= 899;
  return mobile
    ? { top: 56, right: 12, bottom: 118, left: 12 }
    : { top: 64, right: 40, bottom: 150, left: 340 };
}

/** Animation duration, forced to 0 when the user prefers reduced motion. */
function motionMs(ms: number): number {
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return 0;
  }
  return ms;
}

/** Polygon ring approximating a radius in metres around a lng/lat point. */
function circleRing(
  lng: number,
  lat: number,
  radiusM: number,
  steps = 64,
): [number, number][] {
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    ring.push([lng + dLng * Math.cos(t), lat + dLat * Math.sin(t)]);
  }
  return ring;
}

/** 60-degree sector pointing along `headingDeg` (0 = north, clockwise). */
function headingWedge(
  lng: number,
  lat: number,
  headingDeg: number,
  radiusM: number,
): [number, number][] {
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  const ring: [number, number][] = [[lng, lat]];
  for (let i = -30; i <= 30; i += 5) {
    const t = ((headingDeg + i) * Math.PI) / 180;
    ring.push([lng + dLng * Math.sin(t), lat + dLat * Math.cos(t)]);
  }
  ring.push([lng, lat]);
  return ring;
}

function userLocationFeatures(loc: UserLocation): GeoCollection {
  const radius = Math.max(loc.accuracy, 0);
  const features: GeoFeature[] = [
    {
      type: "Feature",
      properties: { kind: "accuracy" },
      geometry: {
        type: "Polygon",
        coordinates: [circleRing(loc.lng, loc.lat, radius)],
      },
    },
    {
      type: "Feature",
      properties: { kind: "dot" },
      geometry: { type: "Point", coordinates: [loc.lng, loc.lat] },
    },
  ];
  if (typeof loc.heading === "number" && Number.isFinite(loc.heading)) {
    features.push({
      type: "Feature",
      properties: { kind: "heading" },
      geometry: {
        type: "Polygon",
        coordinates: [
          headingWedge(
            loc.lng,
            loc.lat,
            loc.heading,
            Math.max(loc.accuracy * 1.2, 30),
          ),
        ],
      },
    });
  }
  return { type: "FeatureCollection", features };
}

/** Nearest temple pin under a box around the pointer (touch-friendly). */
function pickNearestPin(map: any, point: { x: number; y: number }): any | null {
  const { x, y } = point;
  const hits: any[] = map.queryRenderedFeatures(
    [
      [x - PIN_PICK_RADIUS, y - PIN_PICK_RADIUS],
      [x + PIN_PICK_RADIUS, y + PIN_PICK_RADIUS],
    ],
    // MapLibre returns nothing at all when any listed layer is missing, and the mark layers
    // exist only where the browser can draw them, so query the ones that are there.
    { layers: PIN_LAYERS.filter((id) => map.getLayer(id)) },
  );
  let best: any = null;
  let bestD = Infinity;
  for (const f of hits) {
    const c = f.geometry?.coordinates;
    if (!Array.isArray(c)) continue;
    const p = map.project(c as [number, number]);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

// First locate fix frames the user with the temples around them (~150 km across),
// keeping the current zoom if the user is already closer in.
const LOCATE_MIN_ZOOM = 9;

const fetcher = (url: string) =>
  fetch(url, { headers: { accept: "application/json" } }).then((r) =>
    r.ok ? r.json() : null,
  );
// P0 bundle-dynamic-imports: maplibre-gl + pmtiles are code-split via dynamic import() (see load effect below)
// Static import removed to keep ~300KB out of initial bundle; loaded lazily on AtlasMap mount
// Fallback data source: public-catalog-service provides DistrictList when WebGL/map fails
// NOTE: districts prop is server-fetched via public-catalog-service:listDistricts / getDistricts
// and passed to this client component. Client fallback DistrictList renders that data without re-importing pg.

// All India, widened so the far south and Ladakh sit inside the frame.
const ALL_INDIA_BOUNDS: [[number, number], [number, number]] = [
  [68.0, 6.5],
  [97.5, 37.2],
];

// MapLibre paint cannot read CSS variables: colours come from src/lib/design/tokens.ts.
const CHORO_COLORS = mapPalette.choropleth;

function getChoroplethColor(count: number, maxCount: number): string {
  if (maxCount === 0) return CHORO_COLORS[0];
  const ratio = count / maxCount;
  if (ratio <= 0.2) return CHORO_COLORS[0];
  if (ratio <= 0.4) return CHORO_COLORS[1];
  if (ratio <= 0.6) return CHORO_COLORS[2];
  if (ratio <= 0.8) return CHORO_COLORS[3];
  return CHORO_COLORS[4];
}

function buildCountMap(
  districts: DistrictSummaryRow[],
): Record<string, { count: number; nameEn: string; nameTe: string | null }> {
  const result: Record<
    string,
    { count: number; nameEn: string; nameTe: string | null }
  > = {};
  for (const d of districts) {
    result[d.slug] = {
      count: d.templeCount,
      nameEn: d.nameEn,
      nameTe: d.nameTe,
    };
  }
  return result;
}

function matchesTraditionFilter(
  t: { deity: string; traditionSlug?: string | null },
  filterTraditions: string[],
): boolean {
  if (filterTraditions.length === 0) return true;
  const deityLow = t.deity.toLowerCase();
  const slugLow = (t.traditionSlug || "").toLowerCase();
  return filterTraditions.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugLow === filterVal || deityLow === filterVal) return true;
    if (
      filterVal === "shiva" &&
      (deityLow.includes("shaiv") ||
        deityLow.includes("shiva") ||
        slugLow.includes("shiva"))
    )
      return true;
    if (
      filterVal === "vishnu" &&
      (deityLow.includes("vaish") ||
        deityLow.includes("vishnu") ||
        slugLow.includes("vishnu"))
    )
      return true;
    if (
      filterVal === "shakti" &&
      (deityLow.includes("shakt") ||
        deityLow.includes("devi") ||
        slugLow.includes("shakti"))
    )
      return true;
    if (
      filterVal === "narasimha" &&
      (deityLow.includes("narasimha") || slugLow.includes("narasimha"))
    )
      return true;
    if (
      filterVal === "rama" &&
      (deityLow.includes("rama") || slugLow.includes("rama"))
    )
      return true;
    if (
      filterVal === "sun" &&
      (deityLow.includes("saur") ||
        deityLow.includes("sun") ||
        slugLow.includes("sun"))
    )
      return true;
    return deityLow.includes(filterVal) || slugLow.includes(filterVal);
  });
}

function matchesSettingFilter(
  t: { setting: string; settingSlugs?: string[] },
  filterSettings: string[],
): boolean {
  if (filterSettings.length === 0) return true;
  const settingLow = t.setting.toLowerCase();
  const slugs = (t.settingSlugs || []).map((s) => s.toLowerCase());
  return filterSettings.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugs.includes(filterVal) || settingLow === filterVal) return true;
    if (
      filterVal === "hill" &&
      (settingLow.includes("hill") ||
        settingLow.includes("mountain") ||
        slugs.includes("hill"))
    )
      return true;
    if (
      filterVal === "river" &&
      (settingLow.includes("river") ||
        settingLow.includes("water") ||
        slugs.includes("river"))
    )
      return true;
    if (
      filterVal === "coast" &&
      (settingLow.includes("coast") ||
        settingLow.includes("beach") ||
        slugs.includes("coast"))
    )
      return true;
    if (
      filterVal === "town" &&
      (settingLow.includes("town") ||
        settingLow.includes("city") ||
        slugs.includes("town"))
    )
      return true;
    if (
      filterVal === "forest" &&
      (settingLow.includes("forest") ||
        settingLow.includes("tree") ||
        slugs.includes("forest"))
    )
      return true;
    return settingLow.includes(filterVal);
  });
}

interface AtlasMapProps {
  districts: DistrictSummaryRow[];
  selectedDistrict: string | null;
  selectedTemple: string | null;
  /** Optional `[lng, lat]` fallback for the selected temple (e.g. ExploreSheet selection or deep link). */
  selectedTempleCoords?: [number, number] | null;
  /** Temple slug or id currently hovered in ExploreSheet. */
  hoveredTemple?: string | null;
  onDistrictSelect: (districtSlug: string) => void;
  onTempleSelect: (templeId: string) => void;
  onResetView?: () => void;
  filters: { tradition: string[]; setting: string[]; facility: string[] };
  stateSlug?: string;
  /** Fired after load and on moveend (debounced 200ms). */
  onViewportChange?: (v: MapViewport) => void;
  /** Fired on each location fix; null when tracking stops or fails. */
  onUserLocation?: (loc: UserLocation | null) => void;
  /** Area covered by UI (sheet/panel). The map centres content in the remaining area. */
  padding?: MapPadding;
  /** Camera from the page address (`@lat,lng,zoomz`). When set, the map opens there instead of fitting the area. */
  initialCamera?: MapCamera | null;
  /** Bumped by the Near me tab to start (or recentre) location tracking. */
  locateRequest?: number;
  /** Active pilgrimage circuit to render as a route line and numbered stop markers. */
  activeCircuit?: AtlasCircuitOverlay | null;
  /** Keep the explicit URL camera instead of fitting bounds when the active circuit loads. */
  preserveCameraOnCircuitLoad?: boolean;
  /** Notifies parent when the map enters or leaves WebGL/error fallback mode. */
  onMapFallbackChange?: (fallback: boolean) => void;
  /** Followed sacred river once loaded: only its temples are drawn (spec 5.17). */
  activeRiver?: RiverFollow | null;
  /** Followed river slug, set as soon as it is chosen (before its temples load). */
  followedRiverSlug?: string | null;
  /** Tap on a sacred river line. */
  onRiverSelect?: (riverSlug: string) => void;
}

function DistrictList({
  districts,
  selectedDistrict,
  stateSlug,
  onDistrictSelect,
  onPreload,
}: {
  districts: DistrictSummaryRow[];
  selectedDistrict?: string | null;
  stateSlug: string;
  onDistrictSelect: (slug: string) => void;
  onPreload?: (slug: string) => void;
}) {
  // Fallback DistrictList rendered when map cannot mount - data originates from public-catalog-service:listDistricts
  // This list is keyboard accessible: Enter/Space selects districts, aria-label per item, role list/listitem
  // Survey-map pins mirror districtSurveyPins in atlas-shell.tsx (keep in step).
  const pins: SurveyPin[] = districts.flatMap((d) => {
    if (d.templeCount <= 0 || !d.centroidLat || !d.centroidLng) return [];
    return [
      {
        id: d.slug,
        lat: d.centroidLat,
        lng: d.centroidLng,
        label: `${d.nameEn} — ${d.templeCount} temples`,
        token: String(d.templeCount),
        href: (() => {
          const st = d.stateSlug ?? stateSlug;
          return st && st !== "all" && st !== "pan-india"
            ? `/${st}/districts/${d.slug}`
            : undefined;
        })(),
        selected: selectedDistrict ? d.slug === selectedDistrict : undefined,
      },
    ];
  });

  return (
    <div className={`district-fallback ${layoutStyles.districtFallback}`}>
      <p
        role="status"
        aria-live="polite"
        className={layoutStyles.districtFallbackStatus}
      >
        Interactive map unavailable — showing the survey map and district list.
      </p>
      <div className={layoutStyles.districtFallbackMapCard}>
        <IndiaSurveyMap
          variant="full"
          title="Districts with published temples"
          cluster={30}
          labels
          pins={pins}
        />
      </div>
      <div
        role="list"
        aria-label="Districts list fallback from public-catalog-service"
        className={layoutStyles.districtFallbackListCard}
      >
        {districts.length === 0 ? (
          <p aria-live="polite" className={layoutStyles.districtFallbackEmpty}>
            No districts available. Please try again later.
          </p>
        ) : (
          districts.map((d) => (
            <div
              key={d.id}
              role="listitem"
              className={layoutStyles.districtFallbackRowWrap}
            >
              <button
                type="button"
                tabIndex={0}
                className={`district-fallback-item ${layoutStyles.districtFallbackItem}${selectedDistrict === d.slug ? ` ${layoutStyles.districtFallbackItemSelected}` : ""}`}
                onMouseEnter={() => onPreload?.(d.slug)}
                onFocus={() => onPreload?.(d.slug)}
                onClick={() => onDistrictSelect(d.slug)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onDistrictSelect(d.slug);
                  }
                }}
                aria-label={`${d.nameEn}${d.nameTe ? ` (${d.nameTe})` : ""} district with ${d.templeCount} published temples`}
              >
                <span className={layoutStyles.districtFallbackItemText}>
                  <span className={layoutStyles.districtFallbackItemName}>
                    {d.nameEn}
                  </span>
                  {d.nameTe && (
                    <span className={layoutStyles.districtFallbackItemNative}>
                      {d.nameTe}
                    </span>
                  )}
                </span>
                <span className={layoutStyles.districtFallbackItemCount}>
                  {`${d.templeCount.toLocaleString()} ${d.templeCount === 1 ? "temple" : "temples"}`}
                </span>
              </button>
            </div>
          ))
        )}
      </div>
      <noscript>
        <p>
          JavaScript is disabled — district list is available from
          public-catalog-service without the interactive map.
        </p>
      </noscript>
    </div>
  );
}

export function AtlasMap({
  districts,
  selectedDistrict,
  selectedTemple,
  selectedTempleCoords = null,
  hoveredTemple = null,
  onDistrictSelect,
  onTempleSelect,
  onResetView,
  filters,
  stateSlug = "all",
  onViewportChange,
  onUserLocation,
  padding,
  initialCamera = null,
  locateRequest = 0,
  activeCircuit = null,
  preserveCameraOnCircuitLoad = false,
  onMapFallbackChange,
  activeRiver = null,
  followedRiverSlug = null,
  onRiverSelect,
}: AtlasMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circuitMarkersRef = useRef<
    Map<string, { marker: any; btn: HTMLButtonElement }>
  >(new Map());
  // P0 bundle: dynamically loaded maplibre instance (code-split)
  const [maplibregl, setMaplibregl] = useState<any>(null);
  const initializedRef = useRef(false);
  const onDistrictSelectRef = useRef(onDistrictSelect);
  const onTempleSelectRef = useRef(onTempleSelect);
  const onViewportChangeRef = useRef(onViewportChange);
  const onUserLocationRef = useRef(onUserLocation);
  const onMapFallbackChangeRef = useRef(onMapFallbackChange);
  const onRiverSelectRef = useRef(onRiverSelect);
  const followedRiverSlugRef = useRef(followedRiverSlug);
  const lastFittedRiverRef = useRef<string | null>(null);
  // The river in the page address on load: a shared link with a camera keeps that camera.
  const initialRiverRef = useRef<string | null>(followedRiverSlug);
  const activeCircuitRef = useRef<AtlasCircuitOverlay | null>(activeCircuit);
  const preserveCameraOnCircuitLoadRef = useRef(preserveCameraOnCircuitLoad);
  const lastFittedCircuitKeyRef = useRef<string | null>(null);

  // Padding (sheet/panel coverage). Read through a ref by every camera move.
  const resolvedPadding = padding ?? defaultMapPadding();
  const padTop = resolvedPadding.top;
  const padRight = resolvedPadding.right;
  const padBottom = resolvedPadding.bottom;
  const padLeft = resolvedPadding.left;
  const paddingRef = useRef<MapPadding>({
    top: padTop,
    right: padRight,
    bottom: padBottom,
    left: padLeft,
  });
  const viewportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Locate-me state. Refs mirror state for use inside map and geolocation listeners.
  const [locateMode, setLocateMode] = useState<LocateMode>("idle");
  // Overview framing: the state/country bounds the map opened on, and whether the
  // user has moved the camera by hand since. While untouched, padding changes
  // (sheet snaps, panel, bottom strips) refit those bounds into the visible area.
  const overviewBoundsRef = useRef<[[number, number], [number, number]] | null>(
    null,
  );
  const userMovedRef = useRef(false);
  const locateModeRef = useRef<LocateMode>("idle");
  const selectedDistrictRef = useRef(selectedDistrict);
  const selectedTempleRef = useRef(selectedTemple);
  const pointerHoveredPinRef = useRef<string | null>(null);
  // Hides MVT temples that the district view draws as HTML pins; combined with each layer's own filter.
  const notPinnedFilterRef = useRef<unknown[] | null>(null);
  const hoveredTempleRef = useRef<string | null>(hoveredTemple);
  useEffect(() => {
    selectedDistrictRef.current = selectedDistrict;
    selectedTempleRef.current = selectedTemple;
  }, [selectedDistrict, selectedTemple]);

  const applyHoverHighlight = useCallback((map: any) => {
    const activeKey = resolveActiveHoverKey(pointerHoveredPinRef.current, hoveredTempleRef.current);
    try {
      if (map.getLayer("temples-mvt-hover")) {
        map.setFilter("temples-mvt-hover", buildMvtHoverFilter(activeKey));
      }
      if (map.getLayer("temples-mvt-hover-mark")) {
        map.setFilter("temples-mvt-hover-mark", buildMvtHoverFilter(activeKey));
      }
    } catch {}
    try {
      if (map.getLayer("temples-unclustered")) {
        const paint = buildUnclusteredHoverPaint(activeKey, {
          selected: mapPalette.selected,
          ink: palette.ink,
          inkMuted: palette.inkMuted,
        });
        map.setPaintProperty("temples-unclustered", "circle-radius", paint.circleRadius);
        map.setPaintProperty("temples-unclustered", "circle-stroke-width", paint.circleStrokeWidth);
        map.setPaintProperty("temples-unclustered", "circle-stroke-color", paint.circleStrokeColor);
      }
    } catch {}
    for (const marker of markersRef.current) {
      const el = marker.getElement?.() as HTMLElement | undefined;
      if (!el) continue;
      const id = el.dataset.templeId;
      el.classList.toggle("is-hovered", Boolean(activeKey && id === activeKey));
    }
  }, []);
  const [locateMessage, setLocateMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastFixRef = useRef<UserLocation | null>(null);
  const compassIconRef = useRef<HTMLSpanElement>(null);
  const [compassVisible, setCompassVisible] = useState(false);

  // Selection camera + fat-finger pin coordinates
  const templeCoordsRef = useRef<Map<string, [number, number]>>(new Map());
  const prevSelectedTempleRef = useRef<string | null>(null);
  // A temple selected by the page address on load keeps the overview framing; one the reader picks
  // later is flown to even when it is already somewhere in view.
  const initialSelectedTempleRef = useRef<string | null>(selectedTemple ?? null);
  // The flight to a picked temple, while it is in the air. On phones picking a temple also resizes
  // the sheet, and that padding change would otherwise cancel the flight and leave the map behind.
  const selectionFlightRef = useRef<{
    center: [number, number];
    zoom: number;
  } | null>(null);
  // A pin click already sets its district; skip the district fly so the temple stays in frame.
  const skipDistrictFlyRef = useRef<string | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [focusedDistrict, setFocusedDistrict] = useState<string | null>(null);
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);
  const lastMvtStateRef = useRef<string>(stateSlug);
  const lastMvtQueryRef = useRef<string>(
    buildTileQueryString({
      stateSlug,
      tradition: filters.tradition,
      setting: filters.setting,
      facility: filters.facility,
    }),
  );
  const prevSelectedDistrictRef = useRef<string | null>(selectedDistrict);
  const prevStateSlugRef = useRef<string>(stateSlug);
  // Overview mode renders live PostGIS MVT vector dots; only fetch district JSON when a district is selected.
  const templeApiUrl = useMemo(
    () => (selectedDistrict ? buildDistrictTemplesUrl(selectedDistrict, filters, 100) : null),
    [selectedDistrict, filters],
  );

  const { data: districtTemplesData } = useSWR(templeApiUrl, fetcher, {
    dedupingInterval: 30000,
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  const districtTemples = useMemo(() => {
    if (!districtTemplesData) return [];
    const raw: any[] =
      districtTemplesData.items || districtTemplesData.data || [];
    // single-pass map + filter + dedupe (js-combine-iterations)
    const seen = new Set<string>();
    const deduped: Array<{
      id: string;
      name: string;
      lng: number;
      lat: number;
      deity: string;
      traditionSlug?: string | null;
      setting: string;
      settingSlugs?: string[];
      settingIcon: "mountain" | "waves" | "building-2" | "trees";
      features: string[];
      locality: string;
      districtSlug?: string;
    }> = [];
    for (const t of raw) {
      const lat =
        (t as any).location?.latitude ?? (t as any).lat ?? (t as any).latitude;
      const lng =
        (t as any).location?.longitude ??
        (t as any).lng ??
        (t as any).longitude;
      if (typeof lat !== "number" || typeof lng !== "number") continue;
      const settings: string[] = Array.isArray((t as any).settings)
        ? (t as any).settings
        : (t as any).setting
          ? [(t as any).setting]
          : [];
      const firstSetting = settings[0] || "Town";
      let icon: "mountain" | "waves" | "building-2" | "trees" = "building-2";
      const low = String(firstSetting).toLowerCase();
      if (low.includes("hill") || low.includes("mountain")) icon = "mountain";
      else if (
        low.includes("river") ||
        low.includes("coast") ||
        low.includes("water")
      )
        icon = "waves";
      else if (low.includes("forest") || low.includes("tree")) icon = "trees";
      const mapped = {
        id: String(
          (t as any).slug ||
            (t as any).canonicalSlug ||
            (t as any).canonical_slug ||
            (t as any).id,
        ),
        name:
          (t as any).name?.primary ||
          (t as any).name_en ||
          (t as any).nameEn ||
          (t as any).slug ||
          String((t as any).id),
        lng: Number(lng),
        lat: Number(lat),
        deity: String((t as any).tradition || (t as any).deity || "Unknown"),
        traditionSlug: (t as any).traditionSlug || null,
        setting: String(firstSetting),
        settingSlugs: Array.isArray((t as any).settingSlugs)
          ? (t as any).settingSlugs
          : [],
        settingIcon: icon,
        features: Array.isArray((t as any).features) ? (t as any).features : [],
        locality: String((t as any).locality || (t as any).locality_en || ""),
        districtSlug:
          (t as any).districtSlug || (t as any).district?.slug || undefined,
      };
      if (seen.has(mapped.id)) continue;
      seen.add(mapped.id);
      deduped.push(mapped);
    }
    return deduped;
  }, [districtTemplesData]);

  const preloadDistrict = useCallback((slug: string) => {
    fetch(buildDistrictTemplesUrl(slug, filtersRef.current, 100), {
      headers: { accept: "application/json" },
    }).catch(() => {});
  }, []);

  // P0 bundle-dynamic-imports: defer maplibre-gl import until after first paint so SSR shell hydrates cleanly
  useEffect(() => {
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const rafId = requestAnimationFrame(() => {
      timerId = setTimeout(() => {
        if (cancelled) return;
        import("maplibre-gl")
          .then((mod: any) => {
            if (cancelled) return;
            const instance = mod.default ?? mod;
            try {
              const supported =
                typeof (instance as { supported?: () => boolean })
                  .supported === "function"
                  ? (instance as { supported: () => boolean }).supported()
                  : true;
              if (!supported) {
                setWebglSupported(false);
                setFallbackMode(true);
                setMapError(
                  "WebGL not supported — falling back to DistrictList from public-catalog-service",
                );
                return;
              }
            } catch {
              setWebglSupported(false);
              setFallbackMode(true);
              setMapError("WebGL probe failed — fallback to DistrictList");
              return;
            }
            setMaplibregl(instance);
            // register pmtiles protocol with the loaded instance
            import("@/lib/tiles/pmtiles-protocol")
              .then(({ registerPMTilesProtocol }) => {
                try {
                  registerPMTilesProtocol(instance);
                } catch {}
              })
              .catch(() => {});
          })
          .catch(() => {
            if (!cancelled) {
              setFallbackMode(true);
              setMapError("Failed to load map engine");
            }
          });
      }, 0);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, []);

  // Keep toast auto-dismiss
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    onDistrictSelectRef.current = onDistrictSelect;
    onTempleSelectRef.current = onTempleSelect;
    onViewportChangeRef.current = onViewportChange;
    onUserLocationRef.current = onUserLocation;
    onMapFallbackChangeRef.current = onMapFallbackChange;
    onRiverSelectRef.current = onRiverSelect;
    followedRiverSlugRef.current = followedRiverSlug;
  });

  useEffect(() => {
    activeCircuitRef.current = activeCircuit;
    preserveCameraOnCircuitLoadRef.current = preserveCameraOnCircuitLoad;
  }, [activeCircuit, preserveCameraOnCircuitLoad]);

  useEffect(() => {
    onMapFallbackChangeRef.current?.(
      fallbackMode || !webglSupported || Boolean(mapError),
    );
  }, [fallbackMode, webglSupported, mapError]);

  const syncCircuitRouteLayer = useCallback(
    (map: any, circuit: AtlasCircuitOverlay | null) => {
      if (!map) return;
      if (!circuit || circuit.stops.length === 0) {
        try {
          if (map.getLayer(CIRCUIT_ROUTE_LAYER_ID)) {
            map.removeLayer(CIRCUIT_ROUTE_LAYER_ID);
          }
        } catch {}
        try {
          if (map.getSource(CIRCUIT_ROUTE_SOURCE_ID)) {
            map.removeSource(CIRCUIT_ROUTE_SOURCE_ID);
          }
        } catch {}
        return;
      }
      const geojson = buildCircuitRouteGeoJson(circuit.stops);
      try {
        if (!map.getSource(CIRCUIT_ROUTE_SOURCE_ID)) {
          map.addSource(CIRCUIT_ROUTE_SOURCE_ID, {
            type: "geojson",
            data: geojson,
          });
        } else {
          const src = map.getSource(CIRCUIT_ROUTE_SOURCE_ID);
          src?.setData?.(geojson);
        }
        if (!map.getLayer(CIRCUIT_ROUTE_LAYER_ID)) {
          map.addLayer({
            id: CIRCUIT_ROUTE_LAYER_ID,
            type: "line",
            source: CIRCUIT_ROUTE_SOURCE_ID,
            layout: {
              "line-cap": "round",
              "line-join": "round",
            },
            paint: {
              "line-color": mapPalette.route,
              "line-width": 2.5,
              "line-opacity": 0.9,
            },
          });
        }
      } catch {
        // Style may still be transitioning; style.load will re-invoke this safely.
      }
    },
    [],
  );

  // Frames a followed river whole, inside the area the sheet and panel leave clear.
  const fitRiverCamera = useCallback(
    (map: any, riverSlug: string, durationMs: number) => {
      const river = SACRED_RIVERS.find((r) => r.slug === riverSlug);
      const bounds = river ? computeRiverBounds(river.coordinates) : null;
      if (!map || !bounds) return;
      const p = paddingRef.current;
      try {
        map.fitBounds(bounds, {
          padding: {
            top: p.top + RIVER_FIT_MARGIN_PX,
            right: p.right + RIVER_FIT_MARGIN_PX,
            bottom: p.bottom + RIVER_FIT_MARGIN_PX,
            left: p.left + RIVER_FIT_MARGIN_PX,
          },
          maxZoom: 9,
          duration: durationMs,
        });
      } catch {}
    },
    [],
  );

  const fitCircuitCamera = useCallback(
    (map: any, circuit: AtlasCircuitOverlay, durationMs: number) => {
      if (!map || circuit.stops.length === 0) return;
      const p = paddingRef.current;
      const bounds = computeCircuitBounds(circuit.stops);
      try {
        if (bounds) {
          const marginX =
            typeof window !== "undefined" && window.innerWidth <= 899
              ? CIRCUIT_FIT_MARGIN_X_MOBILE_PX
              : CIRCUIT_FIT_MARGIN_X_DESKTOP_PX;
          map.fitBounds(bounds, {
            padding: {
              top: p.top + CIRCUIT_FIT_MARGIN_Y_PX,
              right: p.right + marginX,
              bottom: p.bottom + CIRCUIT_FIT_MARGIN_Y_PX,
              left: p.left + marginX,
            },
            maxZoom: 12,
            duration: durationMs,
          });
        } else {
          const first = circuit.stops[0];
          map.easeTo({
            center: [first.lng, first.lat],
            zoom: 11,
            padding: p,
            duration: durationMs,
          });
        }
      } catch {}
    },
    [],
  );

  const setLocate = useCallback((mode: LocateMode) => {
    locateModeRef.current = mode;
    setLocateMode(mode);
  }, []);

  // Viewport reporting: debounced 200ms, bbox clamped to valid ranges
  const emitViewport = useCallback(() => {
    const map = mapRef.current;
    const cb = onViewportChangeRef.current;
    if (!map || !cb) return;
    try {
      const b = map.getBounds();
      const c = map.getCenter();
      const clampLng = (n: number) => Math.min(180, Math.max(-180, n));
      const clampLat = (n: number) => Math.min(90, Math.max(-90, n));
      cb({
        bbox: [
          clampLng(b.getWest()),
          clampLat(b.getSouth()),
          clampLng(b.getEast()),
          clampLat(b.getNorth()),
        ],
        center: [clampLng(c.lng), clampLat(c.lat)],
        zoom: map.getZoom(),
        bearing: typeof map.getBearing === "function" ? map.getBearing() : 0,
        userMoved: userMovedRef.current,
      });
    } catch {
      // map destroyed mid-callback — nothing to report
    }
  }, []);

  const scheduleViewportEmit = useCallback(() => {
    if (viewportTimerRef.current) clearTimeout(viewportTimerRef.current);
    viewportTimerRef.current = setTimeout(() => {
      viewportTimerRef.current = null;
      emitViewport();
    }, 200);
  }, [emitViewport]);

  useEffect(() => {
    return () => {
      if (viewportTimerRef.current) clearTimeout(viewportTimerRef.current);
    };
  }, []);

  const flyToSelection = useCallback(
    (map: any, flight: { center: [number, number]; zoom: number }) => {
      map.flyTo({
        ...flight,
        duration: motionMs(600),
        padding: paddingRef.current,
      });
      // Set after flyTo: starting a flight ends the previous one, whose moveend clears the ref.
      selectionFlightRef.current = flight;
      map.once("moveend", () => {
        selectionFlightRef.current = null;
      });
    },
    [],
  );

  // Padding changes ease the camera so content re-centres in the visible area
  useEffect(() => {
    paddingRef.current = {
      top: padTop,
      right: padRight,
      bottom: padBottom,
      left: padLeft,
    };
    const map = mapRef.current;
    if (!map || !mapReady) return;
    try {
      const flight = selectionFlightRef.current;
      if (flight) {
        flyToSelection(map, flight);
        return;
      }
      const currentCircuit = activeCircuitRef.current;
      const untouchedCircuit =
        currentCircuit &&
        currentCircuit.stops.length > 0 &&
        !preserveCameraOnCircuitLoadRef.current &&
        !userMovedRef.current &&
        !selectedDistrictRef.current &&
        !selectedTempleRef.current &&
        locateModeRef.current === "idle";
      if (untouchedCircuit) {
        fitCircuitCamera(map, currentCircuit, motionMs(250));
        return;
      }
      const followedRiver = followedRiverSlugRef.current;
      if (
        followedRiver &&
        !userMovedRef.current &&
        !selectedTempleRef.current &&
        locateModeRef.current === "idle"
      ) {
        fitRiverCamera(map, followedRiver, motionMs(250));
        return;
      }
      const bounds = overviewBoundsRef.current;
      const untouchedOverview =
        bounds &&
        !userMovedRef.current &&
        !selectedDistrictRef.current &&
        !selectedTempleRef.current &&
        locateModeRef.current === "idle";
      if (untouchedOverview) {
        map.fitBounds(bounds, {
          padding: paddingRef.current,
          duration: motionMs(250),
        });
      } else {
        map.easeTo({ padding: paddingRef.current, duration: motionMs(250) });
      }
    } catch {}
  }, [
    padTop,
    padRight,
    padBottom,
    padLeft,
    mapReady,
    fitCircuitCamera,
    fitRiverCamera,
    flyToSelection,
  ]);

  // Locate me: watch position, follow while active, detach on user gesture
  const showLocateMessage = useCallback((msg: string) => {
    setLocateMessage(msg);
  }, []);

  useEffect(() => {
    if (!locateMessage) return;
    const t = setTimeout(() => setLocateMessage(null), 4000);
    return () => clearTimeout(t);
  }, [locateMessage]);

  const stopLocate = useCallback(() => {
    if (
      watchIdRef.current != null &&
      typeof navigator !== "undefined" &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    lastFixRef.current = null;
    setLocate("idle");
    const map = mapRef.current;
    const src = map?.getSource?.("user-location") as any;
    src?.setData?.(USER_LOCATION_EMPTY);
    onUserLocationRef.current?.(null);
  }, [setLocate]);

  const flyToFix = useCallback(
    (map: any, loc: UserLocation, minZoom: number) => {
      const p = paddingRef.current;
      map.flyTo({
        center: [loc.lng, loc.lat],
        zoom: Math.max(map.getZoom(), minZoom),
        duration: motionMs(600),
        padding: p,
      });
    },
    [],
  );

  const startLocate = useCallback(() => {
    if (
      typeof window === "undefined" ||
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      showLocateMessage(LOCATE_UNAVAILABLE_MESSAGE);
      return;
    }
    if (!window.isSecureContext) {
      showLocateMessage(LOCATE_INSECURE_MESSAGE);
      return;
    }
    if (watchIdRef.current != null) return;
    setLocate("requesting");

    const onFix = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy, heading } = pos.coords;
      const loc: UserLocation = {
        lat: latitude,
        lng: longitude,
        accuracy: Number.isFinite(accuracy) ? accuracy : 0,
        heading:
          typeof heading === "number" && Number.isFinite(heading)
            ? heading
            : null,
        timestamp: pos.timestamp,
      };
      lastFixRef.current = loc;
      const map = mapRef.current;
      const src = map?.getSource?.("user-location") as any;
      src?.setData?.(userLocationFeatures(loc));
      onUserLocationRef.current?.(loc);
      if (!map) return;
      const mode = locateModeRef.current;
      if (mode === "requesting") {
        flyToFix(map, loc, LOCATE_MIN_ZOOM);
        setLocate("following");
      } else if (mode === "following") {
        map.easeTo({
          center: [loc.lng, loc.lat],
          duration: motionMs(300),
          padding: paddingRef.current,
        });
      }
    };

    const onError = (err: GeolocationPositionError) => {
      if (err.code === 1) showLocateMessage(LOCATE_DENIED_MESSAGE);
      else showLocateMessage(LOCATE_UNAVAILABLE_MESSAGE);
      stopLocate();
    };

    watchIdRef.current = navigator.geolocation.watchPosition(onFix, onError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 15000,
    });
  }, [flyToFix, setLocate, showLocateMessage, stopLocate]);

  // Locate button: idle -> requesting -> following; following -> stop; detached -> recentre
  const handleLocateTap = useCallback(() => {
    const mode = locateModeRef.current;
    if (mode === "idle") {
      startLocate();
    } else if (mode === "detached") {
      const map = mapRef.current;
      const fix = lastFixRef.current;
      setLocate("following");
      if (map && fix) flyToFix(map, fix, LOCATE_MIN_ZOOM);
    } else {
      // following or requesting: stop tracking
      stopLocate();
    }
  }, [flyToFix, setLocate, startLocate, stopLocate]);

  // Near me tab: each bump starts tracking, or recentres on the last fix.
  const lastLocateRequestRef = useRef(locateRequest);
  useEffect(() => {
    if (locateRequest === lastLocateRequestRef.current) return;
    lastLocateRequestRef.current = locateRequest;
    const mode = locateModeRef.current;
    if (mode === "idle") {
      startLocate();
    } else {
      const map = mapRef.current;
      const fix = lastFixRef.current;
      setLocate("following");
      if (map && fix) flyToFix(map, fix, LOCATE_MIN_ZOOM);
    }
  }, [locateRequest, flyToFix, setLocate, startLocate]);

  // Stop watching on unmount
  useEffect(() => {
    return () => {
      if (
        watchIdRef.current != null &&
        typeof navigator !== "undefined" &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
    };
  }, []);

  // Branch 7: empty districts guard — fallback to list with message
  useEffect(() => {
    if (!districts || districts.length === 0) {
      // Empty districts is a failure branch; we keep map but also ensure DistrictList can render empty state
      // Log for observability; don't force fallback if map can still render base geometry
      console.warn(
        "AtlasMap: empty districts — rendering fallback DistrictList context",
      );
    }
  }, [districts]);

  // PMTiles protocol registered in dynamic load effect above

  // Initialize Map — happy path 65-217 preserved below with added failure branches
  useEffect(() => {
    if (!maplibregl) return;
    // Failure branch: WebGL probe failed, skip mount entirely
    if (!webglSupported) {
      return;
    }
    // Failure branch: already in fallback mode due to prior error
    if (fallbackMode) {
      return;
    }
    if (!mapContainer.current || initializedRef.current) return;
    initializedRef.current = true;
    let initCancelled = false;

    try {
      // Positron is OpenFreeMap's raster-free vector basemap (eliminates ~1.2 MB of ne2sr PNGs + 119 KB sprite sheet)
      const defaultVectorStyle =
        "https://tiles.openfreemap.org/styles/positron";
      const basemapStyle: any = process.env.NEXT_PUBLIC_BASEMAP_STYLE
        ? process.env.NEXT_PUBLIC_BASEMAP_STYLE
        : defaultVectorStyle;
      const isAllIndia =
        !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
      const defaultCenter: [number, number] = isAllIndia
        ? [78.96, 22.5]
        : [80.5, 15.8];
      const defaultZoom = isAllIndia ? 4.6 : 5.5;
      const initialPadding = { ...paddingRef.current };

      let initialBounds: [[number, number], [number, number]] | undefined;
      if (!selectedDistrict) {
        if (isAllIndia) {
          initialBounds = ALL_INDIA_BOUNDS;
        } else if (stateSlug === "andhra-pradesh") {
          initialBounds = [
            [76.7, 12.6],
            [84.8, 19.2],
          ];
        } else if (districts && districts.length > 0) {
          const lngs = districts.map((d) => d.centroidLng).filter(Boolean);
          const lats = districts.map((d) => d.centroidLat).filter(Boolean);
          if (lngs.length > 0 && lats.length > 0) {
            const minLng = Math.min(...lngs);
            const maxLng = Math.max(...lngs);
            const minLat = Math.min(...lats);
            const maxLat = Math.max(...lats);
            const padLng = Math.max(0.6, (maxLng - minLng) * 0.2);
            const padLat = Math.max(0.6, (maxLat - minLat) * 0.2);
            initialBounds = [
              [minLng - padLng, minLat - padLat],
              [maxLng + padLng, maxLat + padLat],
            ];
          }
        }
      }

      overviewBoundsRef.current = initialBounds ?? null;
      // A camera from the address is the reader's own framing: keep it, and don't fly to a selected place.
      userMovedRef.current = Boolean(initialCamera);
      if (initialCamera) prevSelectedTempleRef.current = selectedTemple;

      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: basemapStyle,
        ...(initialCamera
          ? {
              center: [initialCamera.lng, initialCamera.lat] as [
                number,
                number,
              ],
              zoom: initialCamera.zoom,
              bearing: initialCamera.bearing ?? 0,
            }
          : initialBounds
            ? {
                bounds: initialBounds,
                fitBoundsOptions: { padding: initialPadding },
              }
            : { center: defaultCenter, zoom: defaultZoom }),
        // Low enough for all of India to fit a phone's width (the old 3.5 cut off Gujarat).
        minZoom: 2.8,
        maxZoom: 16,
        maxPitch: 0,
        touchPitch: false,
        maxBounds: INDIA_MAX_BOUNDS,
        renderWorldCopies: false,
        attributionControl: { compact: true },
        doubleClickZoom: false,
        maxTileCacheSize: 50,
        fadeDuration: 0,
        transformRequest: (url: string, _resourceType?: string) => {
          if (url.startsWith("pmtiles://")) return { url, headers: {} as any };
          return { url };
        },
      });

      // Branch 3: map.on(error) — style/pmtile fetch must NOT hide map; only fatal canvas/worker falls back
      const onError = (e: unknown) => {
        const err = e as {
          error?: { message?: string; status?: number };
          status?: number;
          message?: string;
        };
        const msg =
          err?.error?.message || err?.message || String(e) || "Map error";
        const status = err?.error?.status || err?.status;
        // Non-fatal: style tiles or PMTiles 404/429/range — keep warm style + DistrictList available via toast, don't hide map
        if (
          msg.includes("Failed to fetch") &&
          (msg.includes("carto") ||
            msg.includes("openstreetmap") ||
            msg.includes("openfreemap") ||
            msg.includes("liberty") ||
            msg.includes("pmtiles") ||
            msg.includes("PMTiles") ||
            msg.includes("Range") ||
            msg.includes("404") ||
            msg.includes("429") ||
            msg.toLowerCase().includes("rate limit"))
        ) {
          console.warn(
            "AtlasMap style/tiles/pmtile fetch failed — keeping local warm style, not DistrictList",
            msg,
          );
          if (msg.includes("openfreemap") || msg.includes("liberty")) {
            try {
              map.setStyle({
                version: 8,
                name: "Bharat Kshetra",
                sources: {},
                layers: [
                  {
                    id: "background",
                    type: "background",
                    paint: { "background-color": mapPalette.land },
                  },
                ],
              } as any);
            } catch {}
          }
          if (msg.includes("pmtiles") || msg.includes("PMTiles")) {
            console.warn(
              "PMTiles tile fetch failed (likely 404 or CORS) — GeoJSON districts remain visible",
            );
          }
          if (msg.includes("429") || msg.toLowerCase().includes("rate limit"))
            showToast(
              "Map data rate limited (429). Retrying — showing cached view.",
            );
          if (status === 404 || msg.includes("404"))
            showToast(
              "Map tiles unavailable (404) — showing cached districts.",
            );
          return;
        }
        if (
          status === 429 ||
          status === 404 ||
          msg.includes("429") ||
          msg.includes("404") ||
          msg.toLowerCase().includes("rate limit") ||
          msg.toLowerCase().includes("too many requests")
        ) {
          const is404 = status === 404 || msg.includes("404");
          showToast(
            is404
              ? "Map tiles unavailable — district list remains available."
              : "Too many requests — map tiles rate limited (429). Please wait a moment and try again.",
          );
          console.warn(
            is404 ? "AtlasMap 404 tile not found:" : "AtlasMap 429 rate limit:",
            msg,
          );
          // 404/429 on tiles is non-fatal — keep map, don't fallback to list-only mode
          if (msg.toLowerCase().includes("pmtiles") || msg.includes("404"))
            return;
        }
        console.error(
          "AtlasMap map.on(error) — falling back to DistrictList:",
          msg,
          e,
        );
        setMapError(msg);
        setFallbackMode(true);
        showToast("Map failed to load — showing district list fallback.");
      };
      const onStyleData = () => {
        // Style loaded successfully; clear prior transient errors
        if (mapError && !fallbackMode) {
          setMapError(null);
        }
      };
      const onStyleLoad = () => {
        if (activeCircuitRef.current) {
          syncCircuitRouteLayer(map, activeCircuitRef.current);
        }
      };
      map.on("error", onError);
      map.on("styledata", onStyleData);
      map.on("style.load", onStyleLoad);

      // Keep India/AP center responsive: initial view is state-wide, district focus handled after load
      const initialSelectedDistrict = selectedDistrict;
      map.on("load", () => {
        lastMvtStateRef.current = stateSlug;
        const maxCount = Math.max(...districts.map((d) => d.templeCount), 1);
        const countMap = buildCountMap(districts);

        map.addSource("districts", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
          promoteId: "id",
        });

        // Lazy-load AP district polygon GeoJSON only on Andhra Pradesh route
        if (stateSlug === "andhra-pradesh") {
          import("@/lib/data/ap-districts")
            .then(({ default: apDistrictsGeoJSON }) => {
              if (!mapRef.current || mapRef.current !== map) return;
              const features = apDistrictsGeoJSON.features.map((f: any) => {
                const props = f.properties as Record<string, unknown>;
                const slug = (props.id as string) || (props.slug as string);
                const info = countMap[slug];
                const count = info?.count ?? 0;
                return {
                  ...f,
                  id: slug,
                  properties: {
                    ...props,
                    id: slug,
                    templeCount: count,
                    color: getChoroplethColor(count, maxCount),
                    selected: false,
                    opacity: 0.45,
                    nameEn: info?.nameEn ?? (props.nameEn as string),
                    nameTe: info?.nameTe ?? (props.nameTe as string | null),
                  },
                };
              });
              const distSource = map.getSource("districts") as any;
              if (distSource?.setData) {
                distSource.setData({ type: "FeatureCollection", features });
              }
            })
            .catch(() => {});
        }

        // Phase 3: Temple markers → clustered vector symbols (native cluster, not HTML per temple)
        map.addSource("temples", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
          cluster: true,
          clusterRadius: 50,
          clusterMaxZoom: 14,
        });

        // Live PostGIS Mapbox Vector Tile (MVT) source serving all 33,000+ published temples pan-India
        const tileOrigin =
          typeof window !== "undefined" ? window.location.origin : "";
        const activeFilters = filtersRef.current;
        const initialMvtQuery = buildTileQueryString({
          stateSlug,
          tradition: activeFilters.tradition,
          setting: activeFilters.setting,
          facility: activeFilters.facility,
        });
        lastMvtQueryRef.current = initialMvtQuery;
        map.addSource("temples-mvt", {
          type: "vector",
          tiles: [`${tileOrigin}/api/v1/tiles/{z}/{x}/{y}${initialMvtQuery}`],
          minzoom: 3,
          maxzoom: 16,
        });

        // Official Survey of India (SOI) external sovereign territory polygon & boundary
        map.addSource("soi-polygon", {
          type: "geojson",
          data: "/tiles/india-soi-polygon.geojson",
        });

        map.addSource("soi-boundary", {
          type: "geojson",
          data: "/tiles/india-soi-boundary.geojson",
        });

        // Everything outside India is washed to paper, so the country reads as the subject of
        // the page and neighbouring capitals stop competing with Indian towns.
        fetch("/tiles/india-soi-polygon.geojson")
          .then((r) => (r.ok ? r.json() : null))
          .then((india) => {
            const mask = buildOutsideMask(india);
            if (!mask || map.getSource("soi-outside")) return;
            map.addSource("soi-outside", { type: "geojson", data: mask });
            map.addLayer(
              {
                id: "soi-outside-mask",
                type: "fill",
                source: "soi-outside",
                // Strong at country zoom; gone by state zoom, where it would also hide the sea.
                paint: {
                  "fill-color": palette.paper,
                  "fill-opacity": [
                    "interpolate",
                    ["linear"],
                    ["zoom"],
                    5.4,
                    0.82,
                    6.4,
                    0,
                  ],
                },
              },
              map.getLayer("soi-polygon-fill") ? "soi-polygon-fill" : undefined,
            );
            // Place names (towns, villages, points of interest) only inside India.
            const indiaFeature = india?.features?.[0];
            if (!indiaFeature) return;
            for (const layer of map.getStyle()?.layers || []) {
              const sourceLayer = layer["source-layer"];
              if (
                layer.type !== "symbol" ||
                !["place", "poi", "aerodrome_label"].includes(sourceLayer)
              ) {
                continue;
              }
              try {
                map.setFilter(
                  layer.id,
                  withinIndiaFilter(layer.filter, indiaFeature),
                );
              } catch {}
            }
          })
          .catch(() => {});

        // Warm cultural sovereign tint for the entire legal territory of India
        map.addLayer({
          id: "soi-polygon-fill",
          type: "fill",
          source: "soi-polygon",
          paint: {
            "fill-color": mapPalette.sovereignTint,
            "fill-opacity": 0.12,
          },
        });

        // Survey of India official sovereign boundary (J&K, Ladakh, Arunachal Pradesh solid sovereign border)
        map.addLayer({
          id: "soi-boundary-glow",
          type: "line",
          source: "soi-boundary",
          paint: {
            "line-color": palette.inkMuted,
            "line-width": 4.5,
            "line-opacity": 0,
            "line-blur": 2.5,
          },
        });

        map.addLayer({
          id: "soi-boundary-stroke",
          type: "line",
          source: "soi-boundary",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": palette.ink,
            "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 8, 1.8],
            "line-opacity": 0.75,
          },
        });

        const apOverlayVisibility =
          stateSlug === "andhra-pradesh" ? "visible" : "none";

        map.addLayer({
          id: "district-fill",
          type: "fill",
          source: "districts",
          layout: { visibility: apOverlayVisibility },
          paint: {
            "fill-color": ["get", "color"],
            // Fades as the reader zooms in, so it does not tint rivers and streets.
            "fill-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              6,
              ["case", ["boolean", ["feature-state", "hover"], false], 0.55, 0.4],
              8.5,
              ["case", ["boolean", ["feature-state", "hover"], false], 0.2, 0.1],
            ],
          },
        });

        map.addLayer({
          id: "district-stroke",
          type: "line",
          source: "districts",
          layout: {
            visibility: apOverlayVisibility,
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": palette.inkMuted,
            "line-width": 1.2,
            "line-opacity": 0.65,
          },
        });

        map.addLayer({
          id: "district-hover",
          type: "line",
          source: "districts",
          layout: { visibility: apOverlayVisibility },
          paint: {
            "line-color": mapPalette.selected,
            "line-width": 2.5,
            "line-opacity": 0,
          },
          filter: ["==", ["get", "id"], ""],
        });

        // District labels — only shown on Andhra Pradesh where AP GeoJSON polygons exist
        try {
          map.addLayer({
            id: "district-label",
            type: "symbol",
            source: "districts",
            layout: {
              visibility: apOverlayVisibility,
              "text-field": [
                "format",
                ["get", "nameEn"],
                { "font-scale": 0.95 },
                " · ",
                { "font-scale": 0.85, "text-color": palette.inkMuted },
                ["to-string", ["get", "templeCount"]],
                // Brass, not kumkum: kumkum is kept for the one selected thing (spec 2.2).
                { "font-scale": 0.95, "text-color": palette.brass },
              ],
              "text-size": 10.5,
              "text-allow-overlap": false,
              "text-ignore-placement": false,
              "text-font": ["Noto Sans Regular"],
              "text-max-width": 8,
              "text-line-height": 1.15,
              "text-padding": 3,
              "text-letter-spacing": 0.03,
            },
            paint: {
              "text-color": palette.ink,
              "text-halo-color": palette.paperRaised,
              "text-halo-width": 2.0,
              "text-halo-blur": 0.5,
            },
          });
        } catch {
          // Local warm style has no glyphs — labels will be hidden, not fatal; fallback DistrictList remains
        }

        // Sacred rivers (spec 5.17): drawn a little stronger than other rivers, with a wide
        // invisible line on top so a tap anywhere near the river follows it.
        try {
          map.addSource("sacred-rivers", {
            type: "geojson",
            data: SACRED_RIVERS_GEOJSON,
          });
          const followed = followedRiverSlugRef.current ?? "";
          map.addLayer({
            id: "sacred-rivers-line",
            type: "line",
            source: "sacred-rivers",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": palette.river,
              "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.2, 10, 2.4],
              // Natural Earth's lines are drawn for country scale; close in they drift off the
              // basemap's own water, so they fade out there.
              "line-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.9, 11, 0],
            },
          });
          map.addLayer({
            id: "sacred-rivers-follow-halo",
            type: "line",
            source: "sacred-rivers",
            filter: ["==", ["get", "slug"], followed],
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": palette.paperRaised,
              "line-width": ["interpolate", ["linear"], ["zoom"], 4, 6, 10, 9],
              "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 1, 12, 0],
            },
          });
          map.addLayer({
            id: "sacred-rivers-follow",
            type: "line",
            source: "sacred-rivers",
            filter: ["==", ["get", "slug"], followed],
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": palette.waterLabel,
              "line-width": ["interpolate", ["linear"], ["zoom"], 4, 3, 10, 4.5],
              "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 1, 12, 0.35],
            },
          });
          map.addLayer({
            id: "sacred-rivers-hit",
            type: "line",
            source: "sacred-rivers",
            maxzoom: 11,
            paint: { "line-color": palette.river, "line-width": 18, "line-opacity": 0 },
          });
          if (canHoverRivers()) {
            map.on("mouseenter", "sacred-rivers-hit", () => {
              map.getCanvas().style.cursor = "pointer";
            });
            map.on("mouseleave", "sacred-rivers-hit", () => {
              map.getCanvas().style.cursor = "";
            });
          }
        } catch {}

        // The one temple mark (spec section 6), drawn once into the map's image set. Without a
        // 2D canvas the map keeps dots at every zoom.
        const registerTempleMark = (
          name: string,
          color: string,
          strokeScale: number,
        ): boolean => {
          try {
            if (map.hasImage?.(name)) return true;
            const image = drawTempleMarkImage({
              color,
              halo: palette.paperRaised,
              cssWidth: TEMPLE_MARK_CSS_WIDTH,
              pixelRatio: 2,
              strokeScale,
            });
            if (!image) return false;
            map.addImage(name, image, { pixelRatio: 2 });
            return true;
          } catch {
            return false;
          }
        };
        const marksReady =
          registerTempleMark("temple-mark", palette.ink, 1) &&
          registerTempleMark("temple-mark-strong", palette.ink, 1.35) &&
          registerTempleMark("temple-mark-selected", mapPalette.selected, 1.3);
        const markLayout = (size: number | unknown[], image = "temple-mark") => ({
          "icon-image": image,
          "icon-size": size,
          "icon-anchor": "bottom",
          "icon-offset": [0, templeMarkAnchorOffset(TEMPLE_MARK_CSS_WIDTH)],
          "icon-allow-overlap": true,
          "icon-padding": 0,
        });

        // Live Pan-India PostGIS MVT temple pins (all published shrines rendered on GPU).
        // Dots far out; the temple mark takes over for major shrines at MARK_MAJOR_MINZOOM and
        // for every temple at MARK_ALL_MINZOOM.
        // Under the district names, which the dots would otherwise cover.
        const dotsBeforeId = map.getLayer("district-label")
          ? "district-label"
          : undefined;
        map.addLayer({
          id: "temples-mvt-dots",
          ...(marksReady ? { maxzoom: MARK_ALL_MINZOOM } : {}),
          type: "circle",
          source: "temples-mvt",
          "source-layer": "temples",
          paint: {
            // Small solid dots: major shrines in ink with a paper halo, the rest lighter. An
            // unchecked location is not marked here, because nearly every location is unchecked;
            // the temple's own panel says so.
            "circle-color": [
              "match",
              ["get", "prominence"],
              "flagship",
              mapPalette.prominence.flagship,
              mapPalette.prominence.standard,
            ],
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              4,
              [
                "match",
                ["get", "prominence"],
                "flagship",
                2.6,
                "standard",
                1.6,
                1.4,
              ],
              8,
              [
                "match",
                ["get", "prominence"],
                "flagship",
                4.5,
                "standard",
                2.8,
                2.3,
              ],
              12,
              ["match", ["get", "prominence"], "flagship", 6, "standard", 4, 3.4],
            ],
            // Where the temple mark is drawn, it replaces the major shrines' dots.
            "circle-opacity": [
              "step",
              ["zoom"],
              ["match", ["get", "prominence"], "flagship", 0.95, 0.65],
              MARK_MAJOR_MINZOOM,
              [
                "match",
                ["get", "prominence"],
                "flagship",
                marksReady ? 0 : 0.95,
                0.7,
              ],
            ],
            "circle-stroke-color": palette.paperRaised,
            "circle-stroke-width": [
              "match",
              ["get", "prominence"],
              "flagship",
              1,
              0,
            ],
            "circle-stroke-opacity": [
              "step",
              ["zoom"],
              1,
              MARK_MAJOR_MINZOOM,
              marksReady ? 0 : 1,
            ],
          },
        }, dotsBeforeId);

        // Hover halo: a larger ring for the pin under the pointer (desktop). Filter-driven, so it
        // does not depend on MVT feature ids being present.
        map.addLayer({
          id: "temples-mvt-hover",
          ...(marksReady ? { maxzoom: MARK_ALL_MINZOOM } : {}),
          type: "circle",
          source: "temples-mvt",
          "source-layer": "temples",
          filter: ["boolean", false],
          paint: {
            "circle-color": palette.paperRaised,
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              4,
              5.5,
              8,
              7.5,
              12,
              10,
            ],
            "circle-stroke-color": palette.ink,
            "circle-stroke-width": 2,
          },
        });

        // MapLibre places the upper layers first. From the top: major marks, major names, other
        // marks, other names. So a name never covers a mark that matters more; it moves to
        // another side of its own mark, or is dropped.
        const addTempleNames = (
          id: "temples-mvt-labels" | "temples-mvt-labels-major",
          layout: Record<string, unknown>,
          minzoom: number,
        ) => {
          try {
            map.addLayer({
              id,
              type: "symbol",
              source: "temples-mvt",
              "source-layer": "temples",
              minzoom,
              filter: marksReady ? MVT_LAYER_BASE_FILTERS[id] : ["all"],
              layout: {
                "text-field": ["get", "name_en"],
                "text-font": ["Noto Sans Regular"],
                "text-max-width": 10,
                ...layout,
              },
              paint: {
                "text-color": palette.ink,
                "text-halo-color": palette.paperRaised,
                "text-halo-width": 1.6,
              },
            });
          } catch {
            // Non-fatal if basemap style lacks glyphs
          }
        };

        if (marksReady) {
          addTempleNames(
            "temples-mvt-labels",
            {
              "text-size": 10.5,
              "text-padding": 1,
              "text-justify": "auto",
              "text-variable-anchor-offset": [
                "left",
                [1.4, -0.9],
                "right",
                [-1.4, -0.9],
                "top",
                [0, 0.4],
              ],
            },
            MARK_ALL_NAMES_MINZOOM,
          );
          map.addLayer({
            id: "temples-mvt-marks",
            type: "symbol",
            source: "temples-mvt",
            "source-layer": "temples",
            minzoom: MARK_ALL_MINZOOM,
            filter: MVT_LAYER_BASE_FILTERS["temples-mvt-marks"],
            layout: markLayout(0.8),
          });
          addTempleNames(
            "temples-mvt-labels-major",
            {
              "text-size": 12,
              "text-padding": 1,
              "text-justify": "auto",
              "text-variable-anchor-offset": [
                "left",
                [1.4, -0.9],
                "right",
                [-1.4, -0.9],
                "top",
                [0, 0.4],
                "bottom",
                [0, -2.6],
              ],
            },
            MARK_MAJOR_MINZOOM,
          );
          map.addLayer({
            id: "temples-mvt-marks-major",
            type: "symbol",
            source: "temples-mvt",
            "source-layer": "temples",
            minzoom: MARK_MAJOR_MINZOOM,
            filter: MVT_LAYER_BASE_FILTERS["temples-mvt-marks-major"],
            layout: markLayout(1),
          });
          // Hover at mark zooms: the same mark, drawn heavier. Filter-driven like the ring.
          map.addLayer({
            id: "temples-mvt-hover-mark",
            type: "symbol",
            source: "temples-mvt",
            "source-layer": "temples",
            minzoom: MARK_ALL_MINZOOM,
            filter: ["boolean", false],
            layout: markLayout(1, "temple-mark-strong"),
          });
        } else {
          addTempleNames(
            "temples-mvt-labels",
            {
              "text-size": 10.5,
              "text-offset": [0, 1.15],
              "text-anchor": "top",
            },
            10,
          );
        }

        // A followed river's temples (spec 5.17). The live tiles thin temples out at country
        // zoom, so the river draws its own list: every temple on it, at every zoom.
        try {
          map.addSource("river-temples", {
            type: "geojson",
            data: buildRiverTemplesGeoJson([]),
          });
          map.addLayer({
            id: "temples-river-dots",
            type: "circle",
            source: "river-temples",
            ...(marksReady ? { maxzoom: MARK_ALL_MINZOOM } : {}),
            ...(marksReady
              ? { filter: ["!=", ["get", "prominence"], "flagship"] }
              : {}),
            paint: {
              "circle-radius": [
                "interpolate",
                ["linear"],
                ["zoom"],
                4,
                ["match", ["get", "prominence"], "flagship", 4, "standard", 3, 2.2],
                10,
                ["match", ["get", "prominence"], "flagship", 6, "standard", 4.5, 3.5],
              ],
              "circle-color": palette.paperRaised,
              "circle-stroke-color": [
                "match",
                ["get", "prominence"],
                "flagship",
                mapPalette.prominence.flagship,
                "standard",
                mapPalette.prominence.standard,
                mapPalette.prominence.other,
              ],
              "circle-stroke-width": 1.5,
            },
          });
          if (marksReady) {
            map.addLayer({
              id: "temples-river-marks",
              type: "symbol",
              source: "river-temples",
              filter: [
                "any",
                ["==", ["get", "prominence"], "flagship"],
                [">=", ["zoom"], MARK_ALL_MINZOOM],
              ],
              layout: markLayout([
                "match",
                ["get", "prominence"],
                "flagship",
                1,
                0.8,
              ]),
            });
          }
          map.addLayer({
            id: "temples-river-labels",
            type: "symbol",
            source: "river-temples",
            minzoom: 7,
            layout: {
              "text-field": [
                "step",
                ["zoom"],
                ["match", ["get", "prominence"], "flagship", ["get", "name_en"], ""],
                12,
                ["get", "name_en"],
              ],
              "text-size": ["match", ["get", "prominence"], "flagship", 12, 10.5],
              "text-font": ["Noto Sans Regular"],
              "text-anchor": "left",
              "text-offset": [1.1, -0.9],
              "text-max-width": 10,
              "text-optional": true,
            },
            paint: {
              "text-color": mapPalette.label,
              "text-halo-color": mapPalette.labelHalo,
              "text-halo-width": 1.5,
            },
          });
        } catch {}

        // The selected temple: the mark in kumkum, at any zoom, above everything else.
        if (marksReady) {
          map.addLayer({
            id: "temples-mvt-selected",
            type: "symbol",
            source: "temples-mvt",
            "source-layer": "temples",
            filter: composeMapFilter(
              buildMvtHoverFilter(selectedTempleRef.current ?? null),
              notPinnedFilterRef.current,
            ) ?? ["boolean", false],
            layout: markLayout(1.1, "temple-mark-selected"),
          });
        }

        // Temples on top of districts — must be after district layers to be visible
        map.addLayer({
          id: "temples-cluster",
          type: "circle",
          source: "temples",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": palette.ink,
            "circle-radius": [
              "step",
              ["get", "point_count"],
              14,
              10,
              18,
              30,
              22,
            ],
            "circle-stroke-color": palette.ink,
            "circle-stroke-width": 1,
          },
        });

        map.addLayer({
          id: "temples-cluster-count",
          type: "symbol",
          source: "temples",
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-size": 11,
            "text-font": ["Noto Sans Regular"],
          },
          paint: { "text-color": palette.paperRaised },
        });

        // Approximate pins render hollow: the tile carries point_accuracy
        // (precise | approximate | unverified) so machine-placed pins never
        // present with the same confidence as surveyed ones.
        map.addLayer({
          id: "temples-unclustered",
          type: "circle",
          source: "temples",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": [
              "case",
              ["boolean", ["get", "selected"], false],
              mapPalette.selected,
              ["==", ["get", "point_accuracy"], "precise"],
              palette.paperRaised,
              mapPalette.pinApproximate,
            ],
            "circle-radius": [
              "case",
              ["boolean", ["get", "selected"], false],
              7,
              6,
            ],
            "circle-stroke-color": [
              "case",
              ["boolean", ["get", "selected"], false],
              mapPalette.selected,
              ["==", ["get", "point_accuracy"], "precise"],
              palette.ink,
              palette.inkMuted,
            ],
            "circle-stroke-width": 1.5,
          },
        });

        // Pins: one handler picks the nearest pin inside a ±14px box, so fat-finger taps land.
        const selectTempleFromFeature = (feat: any) => {
          const props = feat?.properties as any;
          const isMvt = isMvtPinLayer(feat?.layer?.id);
          const slug = isMvt ? props?.canonical_slug || props?.id : props?.id;
          const distSlug = isMvt ? props?.district_slug : undefined;
          const coords = feat?.geometry?.coordinates;
          if (slug && Array.isArray(coords)) {
            templeCoordsRef.current.set(String(slug), [
              Number(coords[0]),
              Number(coords[1]),
            ]);
          }
          if (distSlug) {
            // The district fly would pull the temple out of frame; the temple camera handles framing.
            skipDistrictFlyRef.current = String(distSlug);
            setTimeout(() => {
              if (skipDistrictFlyRef.current === String(distSlug))
                skipDistrictFlyRef.current = null;
            }, 500);
            onDistrictSelectRef.current(String(distSlug));
          }
          if (slug) onTempleSelectRef.current(String(slug));
        };

        const canHover =
          typeof window !== "undefined" &&
          !!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
        const pinPopup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 10,
        });
        let cursorOnPin = false;
        const clearPinHover = () => {
          pointerHoveredPinRef.current = null;
          applyHoverHighlight(map);
          pinPopup.remove();
          if (cursorOnPin) {
            map.getCanvas().style.cursor = "";
            cursorOnPin = false;
          }
        };
        map.on("mousemove", (e: any) => {
          if (!canHover) return;
          const hit = pickNearestPin(map, e.point);
          if (!hit) {
            clearPinHover();
            return;
          }
          if (!cursorOnPin) {
            map.getCanvas().style.cursor = "pointer";
            cursorOnPin = true;
          }
          if (!isMvtPinLayer(hit.layer?.id)) return;
          const props = hit.properties as any;
          const key = String(props?.canonical_slug || props?.id || "");
          if (!key || key === pointerHoveredPinRef.current) return;
          pointerHoveredPinRef.current = key;
          applyHoverHighlight(map);
          const nameEn = props?.name_en;
          const coords = hit.geometry?.coordinates;
          if (nameEn && Array.isArray(coords)) {
            const el = document.createElement("div");
            el.style.cssText =
              "font-size:12px;font-weight:600;color:var(--color-text-primary);padding:2px 4px;";
            el.textContent = String(nameEn);
            pinPopup
              .setLngLat(coords as [number, number])
              .setDOMContent(el)
              .addTo(map);
          }
        });
        map.getCanvasContainer().addEventListener("mouseleave", clearPinHover);

        // Single click handler: pins first (nearest wins), then district fill.
        map.on("click", (e: any) => {
          const hit = pickNearestPin(map, e.point);
          if (hit) {
            if (hit.layer?.id === "temples-cluster") {
              // Cluster tap: expand, keeping the padded framing
              const clusterId = hit.properties?.cluster_id as
                number | undefined;
              const coords = (hit.geometry as any).coordinates;
              const source = map.getSource("temples") as any;
              if (clusterId != null && source?.getClusterExpansionZoom) {
                const maybePromise = source.getClusterExpansionZoom(clusterId);
                if (maybePromise && typeof maybePromise.then === "function") {
                  maybePromise
                    .then((zoom: number) => {
                      map.easeTo({
                        center: coords,
                        zoom,
                        duration: motionMs(400),
                        padding: paddingRef.current,
                      });
                    })
                    .catch(() => {});
                } else {
                  source.getClusterExpansionZoom(
                    clusterId,
                    (err: any, zoom: number) => {
                      if (err) return;
                      map.easeTo({
                        center: coords,
                        zoom,
                        duration: motionMs(400),
                        padding: paddingRef.current,
                      });
                    },
                  );
                }
              }
              return;
            }
            selectTempleFromFeature(hit);
            return;
          }
          if (map.getLayer("sacred-rivers-hit")) {
            const riverHit = map.queryRenderedFeatures(e.point, {
              layers: ["sacred-rivers-hit"],
            })[0];
            const riverSlug = riverHit?.properties?.slug;
            if (typeof riverSlug === "string" && riverSlug) {
              if (riverSlug !== followedRiverSlugRef.current) {
                onRiverSelectRef.current?.(riverSlug);
              }
              return;
            }
          }
          const clickedFeatures = map.queryRenderedFeatures(e.point, {
            layers: ["district-fill"],
          });
          if (clickedFeatures.length > 0) {
            const slug =
              (clickedFeatures[0].properties?.id as string) ||
              (clickedFeatures[0].properties?.slug as string);
            if (slug) {
              onDistrictSelectRef.current(slug);
            }
          }
        });

        // User gestures detach location following; programmatic moves carry no originalEvent
        const onUserGesture = (e: any) => {
          if (!e?.originalEvent) return;
          userMovedRef.current = true;
          if (locateModeRef.current === "following") setLocate("detached");
        };
        map.on("movestart", onUserGesture);
        map.on("zoomstart", onUserGesture);
        map.on("rotatestart", onUserGesture);
        map.on("pitchstart", onUserGesture);

        // Compass visibility + rotation, written straight to the DOM to avoid re-rendering per frame
        const syncCompass = () => {
          const bearing = map.getBearing();
          const pitch = map.getPitch();
          if (compassIconRef.current) {
            compassIconRef.current.style.transform = `rotate(${-bearing}deg)`;
          }
          setCompassVisible(Math.abs(bearing) > 0.5 || pitch > 0.5);
        };
        map.on("rotate", syncCompass);
        map.on("pitch", syncCompass);
        map.on("moveend", scheduleViewportEmit);

        let hoveredId: string | null = null;
        map.on("mousemove", "district-fill", (e: any) => {
          const props = e.features?.[0]?.properties;
          const featureId = props?.id as string | undefined;
          const feat = e.features?.[0];
          if (feat && featureId && featureId !== hoveredId) {
            map.getCanvas().style.cursor = "pointer";
            // Clear previous hover feature-state
            if (hoveredId) {
              try {
                map.setFeatureState(
                  { source: "districts", id: hoveredId },
                  { hover: false },
                );
              } catch {}
            }
            hoveredId = featureId;
            // Resilience: hover fill-opacity 0.85 via feature-state, outline via line-opacity
            try {
              map.setFeatureState(
                { source: "districts", id: hoveredId },
                { hover: true },
              );
            } catch {}
            map.setFilter("district-hover", ["==", ["get", "id"], hoveredId]);
            map.setPaintProperty("district-hover", "line-opacity", 1);
          }
        });

        map.on("mouseleave", "district-fill", () => {
          map.getCanvas().style.cursor = "";
          map.setPaintProperty("district-hover", "line-opacity", 0);
          if (hoveredId) {
            try {
              map.setFeatureState(
                { source: "districts", id: hoveredId },
                { hover: false },
              );
            } catch {}
          }
          hoveredId = null;
        });

        // Initial overview bounds are now passed directly to new maplibregl.Map({ bounds }) above,
        // avoiding a duplicate zoom/tile fetch wave during page load.

        // If page loaded with ?district= already (deep link), fly to that district and show its temples after tiles ready
        if (initialSelectedDistrict) {
          const d = districts.find(
            (x) =>
              x.slug === initialSelectedDistrict ||
              x.id === initialSelectedDistrict,
          );
          if (d) {
            setTimeout(() => {
              try {
                map.flyTo({
                  center: [d.centroidLng, d.centroidLat],
                  zoom: 8.8,
                  duration: motionMs(650),
                  padding: paddingRef.current,
                });
                map.setPaintProperty("district-stroke", "line-color", [
                  "case",
                  ["==", ["get", "id"], initialSelectedDistrict],
                  mapPalette.selected,
                  palette.inkMuted,
                ]);
                map.setPaintProperty("district-stroke", "line-width", [
                  "case",
                  ["==", ["get", "id"], initialSelectedDistrict],
                  3,
                  0.8,
                ]);
                map.setPaintProperty("district-stroke", "line-opacity", [
                  "case",
                  ["==", ["get", "id"], initialSelectedDistrict],
                  1,
                  0.4,
                ]);
                // DB temple pins for initial district are populated via districtTemples fetch effect (P0-01) — DB only
              } catch {}
            }, 400);
          }
        }

        // User location (locate me): accuracy disc, heading wedge, dot. Added last so it sits on top.
        map.addSource("user-location", {
          type: "geojson",
          data: USER_LOCATION_EMPTY,
        });
        map.addLayer({
          id: "user-accuracy-fill",
          type: "fill",
          source: "user-location",
          filter: ["==", ["get", "kind"], "accuracy"],
          paint: { "fill-color": palette.waterLabel, "fill-opacity": 0.12 },
        });
        map.addLayer({
          id: "user-accuracy-line",
          type: "line",
          source: "user-location",
          filter: ["==", ["get", "kind"], "accuracy"],
          paint: {
            "line-color": palette.waterLabel,
            "line-opacity": 0.35,
            "line-width": 1,
          },
        });
        map.addLayer({
          id: "user-heading",
          type: "fill",
          source: "user-location",
          filter: ["==", ["get", "kind"], "heading"],
          paint: { "fill-color": palette.waterLabel, "fill-opacity": 0.3 },
        });
        map.addLayer({
          id: "user-dot",
          type: "circle",
          source: "user-location",
          filter: ["==", ["get", "kind"], "dot"],
          paint: {
            "circle-color": palette.waterLabel,
            "circle-radius": 7,
            "circle-stroke-color": palette.paperRaised,
            "circle-stroke-width": 3,
          },
        });
        const lastFix = lastFixRef.current;
        if (lastFix) {
          map
            .getSource("user-location")
            ?.setData?.(userLocationFeatures(lastFix));
        }

        // Sanitize vector basemap for India (works on both Positron and Liberty styles)
        try {
          const styleLayers = map.getStyle()?.layers || [];
          for (const layer of styleLayers) {
            const id = layer.id;
            if (
              id.startsWith("soi-") ||
              id.startsWith("district-") ||
              id.startsWith("temples-") ||
              id.startsWith("user-") ||
              id.startsWith("atlas-circuit-")
            )
              continue;
            if (layer.type === "background") {
              try {
                map.setPaintProperty(id, "background-color", mapPalette.land);
              } catch {}
            }
            if (layer.type === "fill" && id.includes("water")) {
              try {
                map.setPaintProperty(id, "fill-color", palette.sea);
              } catch {}
            }
            // Parks, woods and glaciers as a faint texture, not green and white blotches.
            if (
              layer.type === "fill" &&
              /park|wood|forest|grass|landcover|landuse|wetland|ice|glacier|sand/.test(
                id,
              )
            ) {
              try {
                map.setPaintProperty(id, "fill-opacity", 0.3);
              } catch {}
            }
            // Country names are redundant on an atlas of one country.
            if (layer.type === "symbol" && id.includes("country")) {
              map.setLayoutProperty(id, "visibility", "none");
              continue;
            }
            if (
              id.includes("boundary") ||
              id.includes("disputed") ||
              id.includes("admin")
            ) {
              map.setLayoutProperty(id, "visibility", "none");
              continue;
            }
            if (id.includes("state") && layer.type === "symbol") {
              map.setLayoutProperty(id, "visibility", "none");
              continue;
            }
            if (
              layer.type === "symbol" &&
              (id.includes("label") || id.includes("place"))
            ) {
              map.setLayoutProperty(id, "text-field", [
                "coalesce",
                ["get", "name_en"],
                ["get", "name:latin"],
                ["get", "name"],
              ]);
              // Basemap names in muted ink, so temple names and marks lead.
              try {
                const water = id.includes("water") || id.includes("ocean");
                map.setPaintProperty(
                  id,
                  "text-color",
                  water ? palette.waterLabel : palette.inkMuted,
                );
                map.setPaintProperty(id, "text-halo-color", palette.paper);
                map.setPaintProperty(id, "text-halo-width", 1.2);
              } catch {}
            }
          }
        } catch {}

        syncCompass();
        scheduleViewportEmit();
        setMapReady(true);
      });

      mapRef.current = map;
      if (typeof window !== "undefined") {
        (window as any)._map = map;
      }

      // SPA viewport fit hardening: resize on container/orientation change for 100dvh fit
      let ro: ResizeObserver | null = null;
      try {
        if (typeof ResizeObserver !== "undefined" && mapContainer.current) {
          ro = new ResizeObserver(() => {
            try {
              map.resize();
            } catch {}
          });
          ro.observe(mapContainer.current);
          // also observe map-area parent for grid dvh changes
          const parent = mapContainer.current.parentElement;
          if (parent) ro.observe(parent);
        }
        // window resize/orientation fallback
        const onWinResize = () => {
          try {
            map.resize();
          } catch {}
        };
        window.addEventListener("resize", onWinResize);
        (map as unknown as { _dvaraWinResize?: () => void })._dvaraWinResize =
          onWinResize;
      } catch {}

      const circuitMarkers = circuitMarkersRef.current;

      return () => {
        try {
          ro?.disconnect();
        } catch {}
        try {
          const w = (map as unknown as { _dvaraWinResize?: () => void })
            ._dvaraWinResize;
          if (w) window.removeEventListener("resize", w);
        } catch {}
        try {
          map.off("error", onError);
        } catch {}
        try {
          map.off("styledata", onStyleData);
        } catch {}
        try {
          map.off("style.load", onStyleLoad);
        } catch {}
        circuitMarkers.forEach(({ marker }) => {
          try {
            marker.remove();
          } catch {}
        });
        circuitMarkers.clear();
        try {
          map.remove();
        } catch {}
        mapRef.current = null;
        initializedRef.current = false;
        setMapReady(false);
      };
    } catch (err) {
      // Branch 5: initialization exception — catch worker crash / constructor failure -> fallback + toast, including 429 handling
      const msg = err instanceof Error ? err.message : String(err);
      console.error("MapLibre initialization failed:", err);
      initializedRef.current = false;
      queueMicrotask(() => {
        if (initCancelled) return;
        if (msg.includes("429") || msg.toLowerCase().includes("rate limit")) {
          showToast(
            "Map initialization rate limited (429). Showing district list fallback.",
          );
        } else {
          showToast(
            "Map failed to initialize — showing district list fallback.",
          );
        }
        setMapError(msg);
        setFallbackMode(true);
        setMapReady(false);
      });
      return () => {
        initCancelled = true;
      };
    }
  }, [
    maplibregl,
    webglSupported,
    fallbackMode,
    districts.length,
    mapError,
    showToast,
  ]);

  // Update district visuals and markers when selection or filters change — vector districts: no setData, use feature-state + paint case
  useEffect(() => {
    // Branch 6: if in fallback mode, skip map updates and rely on DistrictList
    if (fallbackMode || !webglSupported || mapError || !mapReady) return;
    const map = mapRef.current;
    if (!map) return;

    // Phase 2: districts are static PMTiles/GeoJSON vector tiles — do NOT call source.setData on every selection.
    // Choropleth color is baked at load (countMap at map.on(load)); selection is handled via paint case below.
    // This eliminates O(n) GeoJSON serialize per filter change (was ~26→700 districts).

    // Clear previous HTML markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (selectedDistrict) {
      // Stroke for selected district
      map.setPaintProperty("district-stroke", "line-color", [
        "case",
        ["==", ["get", "id"], selectedDistrict],
        mapPalette.selected,
        palette.inkMuted,
      ]);
      map.setPaintProperty("district-stroke", "line-width", [
        "case",
        ["==", ["get", "id"], selectedDistrict],
        3,
        0.8,
      ]);
      map.setPaintProperty("district-stroke", "line-opacity", [
        "case",
        ["==", ["get", "id"], selectedDistrict],
        1,
        0.4,
      ]);

      const district = districts.find(
        (d) => d.slug === selectedDistrict || d.id === selectedDistrict,
      );
      // Fly only when the district itself changes (not on every temple, filter or data update)
      const districtChanged =
        prevSelectedDistrictRef.current !== selectedDistrict;
      const skipDistrictFly = skipDistrictFlyRef.current === selectedDistrict;
      if (districtChanged && skipDistrictFly) skipDistrictFlyRef.current = null;
      if (district && districtChanged && !skipDistrictFly) {
        try {
          map.flyTo({
            center: [district.centroidLng, district.centroidLat],
            zoom: 8.8,
            duration: motionMs(650),
            padding: paddingRef.current,
          });
        } catch {
          // flyTo failure (e.g., map destroyed) — no-op, DistrictList remains usable
        }
      }

      // DB-backed temple markers — filtered from districtTemples fetched via /api/v1/temples (P0-01)
      const temples = districtTemples.filter((t) => {
        if (!matchesTraditionFilter(t, filters.tradition)) {
          return false;
        }
        if (!matchesSettingFilter(t, filters.setting)) {
          return false;
        }
        if (!matchesFacilityFilter(t.features, filters.facility)) {
          return false;
        }
        return true;
      });

      // Collect active DB-backed temples to render as icon pin markers (no client mock fallback)
      const activeTemplesToRender = temples;

      // Attach authentic Lucide map pin markers (built via safe DOM APIs)
      for (const t of activeTemplesToRender) {
        const isSelected = t.id === selectedTemple;
        const isHovered = t.id === resolveActiveHoverKey(pointerHoveredPinRef.current, hoveredTempleRef.current);
        const el = createTemplePinElement({
          templeId: t.id,
          name: t.name,
          setting: t.setting,
          settingIcon: t.settingIcon,
          isSelected,
          isHovered,
        });
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (t.districtSlug) onDistrictSelectRef.current(t.districtSlug);
          onTempleSelectRef.current(t.id);
        });
        try {
          const marker = new maplibregl.Marker({
            element: el,
            anchor: "bottom",
          })
            .setLngLat([t.lng, t.lat])
            .addTo(map);
          markersRef.current.push(marker);
        } catch {}
      }

      // The district's temples are drawn as HTML pins above, so hide their vector dots to avoid double pins.
      const pinnedIds = activeTemplesToRender.map((t) => t.id);
      const notPinned = [
        "!",
        [
          "in",
          ["coalesce", ["get", "canonical_slug"], ["to-string", ["get", "id"]]],
          ["literal", pinnedIds],
        ],
      ];
      notPinnedFilterRef.current = notPinned;
      applyMvtTempleFilters(map, notPinned, selectedTemple);
    } else {
      notPinnedFilterRef.current = null;
      applyMvtTempleFilters(map, null, selectedTemple);

      map.setPaintProperty("district-stroke", "line-color", palette.inkMuted);
      map.setPaintProperty("district-stroke", "line-width", 1.2);
      map.setPaintProperty("district-stroke", "line-opacity", 0.65);

      // Only re-fit overview bounds when returning from a district or switching states.
      // Initial mount bounds are already set synchronously in map.on("load") with duration: 0,
      // avoiding a double zoom/tile fetch wave (z=4 -> z=5) during initial page load.
      const shouldRefit =
        prevSelectedDistrictRef.current !== null ||
        prevStateSlugRef.current !== stateSlug;
      if (shouldRefit) {
        const isAllIndia =
          !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
        try {
          if (isAllIndia) {
            map.fitBounds(ALL_INDIA_BOUNDS, {
              padding: paddingRef.current,
              duration: motionMs(400),
            });
          } else if (stateSlug === "andhra-pradesh") {
            map.fitBounds(
              [
                [76.7, 12.6],
                [84.8, 19.2],
              ],
              {
                padding: paddingRef.current,
                duration: motionMs(400),
              },
            );
          } else if (districts.length > 0) {
            const lngs = districts
              .map((d) => d.centroidLng)
              .filter((n) => typeof n === "number");
            const lats = districts
              .map((d) => d.centroidLat)
              .filter((n) => typeof n === "number");
            if (lngs.length > 0 && lats.length > 0) {
              const minLng = Math.min(...lngs) - 0.5;
              const maxLng = Math.max(...lngs) + 0.5;
              const minLat = Math.min(...lats) - 0.5;
              const maxLat = Math.max(...lats) + 0.5;
              map.fitBounds(
                [
                  [minLng, minLat],
                  [maxLng, maxLat],
                ],
                {
                  padding: paddingRef.current,
                  duration: motionMs(400),
                },
              );
            }
          }
        } catch {}
      }
    }
    prevSelectedDistrictRef.current = selectedDistrict;
    prevStateSlugRef.current = stateSlug;
  }, [
    selectedDistrict,
    selectedTemple,
    districts,
    filters,
    fallbackMode,
    webglSupported,
    mapError,
    showToast,
    districtTemples,
    maplibregl,
    mapReady,
    stateSlug,
  ]);

  // Render or clear the active pilgrimage circuit overlay (route polyline + numbered stop markers).
  const activeCircuitKey = useMemo(
    () => buildCircuitKey(activeCircuit),
    [activeCircuit],
  );
  useEffect(() => {
    const activeMarkers = circuitMarkersRef.current;
    if (!mapReady || fallbackMode || !webglSupported || mapError || !maplibregl) {
      return;
    }
    const map = mapRef.current;
    if (!map) return;

    // Clear existing circuit stop markers before re-rendering or removing.
    activeMarkers.forEach(({ marker }) => {
      try {
        marker.remove();
      } catch {}
    });
    activeMarkers.clear();

    if (!activeCircuit || activeCircuit.stops.length === 0) {
      syncCircuitRouteLayer(map, null);
      if (!activeCircuit) {
        lastFittedCircuitKeyRef.current = null;
      }
      return;
    }

    syncCircuitRouteLayer(map, activeCircuit);

    for (const stop of activeCircuit.stops) {
      templeCoordsRef.current.set(stop.templeSlug, [stop.lng, stop.lat]);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", `Stop ${stop.order}: ${stop.nameEn}`);
      btn.setAttribute("data-circuit-stop-marker", String(stop.order));
      btn.setAttribute("data-temple-slug", stop.templeSlug);
      btn.style.display = "flex";
      btn.style.flexDirection = "column";
      btn.style.alignItems = "center";
      btn.style.gap = "4px";
      btn.style.background = "transparent";
      btn.style.border = "none";
      btn.style.padding = "0";
      btn.style.cursor = "pointer";

      const badge = document.createElement("span");
      badge.setAttribute("data-marker-badge", "true");
      badge.textContent = String(stop.order);
      badge.style.display = "flex";
      badge.style.alignItems = "center";
      badge.style.justifyContent = "center";
      badge.style.borderRadius = "9999px";
      badge.style.background = palette.kumkum;
      badge.style.color = "var(--color-surface)";
      badge.style.border = `2px solid ${palette.paperRaised}`;
      badge.style.fontSize = "12px";
      badge.style.fontWeight = "700";
      badge.style.fontVariantNumeric = "tabular-nums";
      badge.style.transition = "width 0.15s ease, height 0.15s ease";

      const label = document.createElement("span");
      label.textContent = formatStopShortName(stop.nameEn);
      label.style.background = "rgba(251, 248, 241, 0.92)";
      label.style.color = palette.ink;
      label.style.border = `1px solid ${palette.hairline}`;
      label.style.borderRadius = "4px";
      label.style.padding = "1px 6px";
      label.style.fontSize = "10.5px";
      label.style.fontWeight = "600";
      label.style.whiteSpace = "nowrap";
      label.style.pointerEvents = "none";

      btn.appendChild(badge);
      btn.appendChild(label);
      applyCircuitStopMarkerStyle(
        btn,
        selectedTempleRef.current === stop.templeSlug,
      );

      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        templeCoordsRef.current.set(stop.templeSlug, [stop.lng, stop.lat]);
        onTempleSelectRef.current(stop.templeSlug);
      });

      try {
        const marker = new maplibregl.Marker({
          element: btn,
          anchor: "top",
          offset: [0, -13],
        })
          .setLngLat([stop.lng, stop.lat])
          .addTo(map);
        activeMarkers.set(stop.templeSlug, { marker, btn });
      } catch {}
    }

    if (
      shouldFitCircuitBounds({
        hasExplicitCamera: preserveCameraOnCircuitLoad,
        stopsCount: activeCircuit.stops.length,
        lastFittedCircuitKey: lastFittedCircuitKeyRef.current,
        nextCircuitKey: activeCircuitKey,
      })
    ) {
      lastFittedCircuitKeyRef.current = activeCircuitKey;
      fitCircuitCamera(map, activeCircuit, motionMs(400));
    }
  }, [
    activeCircuit,
    activeCircuitKey,
    preserveCameraOnCircuitLoad,
    mapReady,
    maplibregl,
    fallbackMode,
    webglSupported,
    mapError,
    syncCircuitRouteLayer,
    fitCircuitCamera,
  ]);

  // Keep selected stop highlight in sync without rebuilding circuit markers.
  useEffect(() => {
    circuitMarkersRef.current.forEach(({ btn }, slug) => {
      applyCircuitStopMarkerStyle(btn, selectedTemple === slug);
    });
  }, [selectedTemple]);

  // Sync list hover from ExploreSheet into MVT hover halo, unclustered pins, and district markers.
  useEffect(() => {
    hoveredTempleRef.current = hoveredTemple ?? null;
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    const map = mapRef.current;
    if (!map) return;
    applyHoverHighlight(map);
  }, [hoveredTemple, mapReady, fallbackMode, webglSupported, mapError, applyHoverHighlight]);

  // Follow a river (spec 5.17): show the followed line, draw only its temples, and frame it.
  useEffect(() => {
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    const map = mapRef.current;
    if (!map) return;
    const following = Boolean(followedRiverSlug);
    try {
      const followFilter = ["==", ["get", "slug"], followedRiverSlug ?? ""];
      for (const id of ["sacred-rivers-follow-halo", "sacred-rivers-follow"]) {
        if (map.getLayer(id)) map.setFilter(id, followFilter);
      }
      for (const id of MVT_LAYERS_HIDDEN_ON_RIVER) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", following ? "none" : "visible");
        }
      }
      const source = map.getSource("river-temples");
      source?.setData?.(
        buildRiverTemplesGeoJson(
          following && activeRiver?.river.slug === followedRiverSlug
            ? activeRiver.temples
            : [],
        ),
      );
    } catch {}

    if (!following) {
      lastFittedRiverRef.current = null;
      return;
    }
    const river = SACRED_RIVERS.find((r) => r.slug === followedRiverSlug);
    if (!river || lastFittedRiverRef.current === river.slug) return;
    lastFittedRiverRef.current = river.slug;
    const fromAddress = initialRiverRef.current === river.slug;
    initialRiverRef.current = null;
    if (fromAddress && initialCamera) return;
    // A new river is a fresh frame: later sheet and panel changes refit it until the reader moves.
    userMovedRef.current = false;
    fitRiverCamera(map, river.slug, motionMs(600));
    // initialCamera only matters for the first fit; it is read, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    followedRiverSlug,
    activeRiver,
    mapReady,
    fallbackMode,
    webglSupported,
    mapError,
    fitRiverCamera,
  ]);

  // The selected temple's kumkum mark follows the selection.
  useEffect(() => {
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    const map = mapRef.current;
    if (!map) return;
    applyMvtTempleFilters(map, notPinnedFilterRef.current, selectedTemple);
  }, [selectedTemple, mapReady, fallbackMode, webglSupported, mapError]);

  // Selection camera: fly to a newly selected temple at >= z12.5, padded. Skip the fly when the
  // temple is already in the middle 60% of the visible area; the selected ring is paint-driven either way.
  useEffect(() => {
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    const map = mapRef.current;
    if (!map) return;
    if (!selectedTemple) {
      prevSelectedTempleRef.current = null;
      return;
    }
    if (prevSelectedTempleRef.current === selectedTemple) return;
    const coords = resolveSelectionCoords(
      selectedTemple,
      districtTemples,
      templeCoordsRef.current,
      selectedTempleCoords
    );
    // Coordinates not known yet (district or detail data still loading): retried when they arrive
    if (!coords) return;
    templeCoordsRef.current.set(selectedTemple, coords);
    prevSelectedTempleRef.current = selectedTemple;

    const p = paddingRef.current;
    const container = map.getContainer() as HTMLElement;
    const w = container.clientWidth;
    const h = container.clientHeight;
    const pt = map.project(coords);
    // Only skip when the reader is already looking at the temple up close. At state or India zoom
    // every temple is "in view", and picking one from the list must still take the map there.
    const pickedByReader = selectedTemple !== initialSelectedTempleRef.current;
    if (
      isPointInSafeViewport(pt, w, h, p) &&
      (!pickedByReader || map.getZoom() >= 11)
    )
      return;

    try {
      flyToSelection(map, {
        center: coords,
        zoom: Math.max(map.getZoom(), 12.5),
      });
    } catch {
      // map destroyed mid-flight — nothing to frame
    }
  }, [
    selectedTemple,
    selectedTempleCoords,
    districtTemples,
    mapReady,
    fallbackMode,
    webglSupported,
    mapError,
    flyToSelection,
  ]);

  // Keep live PostGIS MVT vector tiles synchronized when stateSlug or filters change,
  // and keep AP district polygon visibility synchronized when stateSlug changes.
  useEffect(() => {
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    const map = mapRef.current;
    if (!map) return;
    const nextMvtQuery = buildTileQueryString({
      stateSlug,
      tradition: filters.tradition,
      setting: filters.setting,
      facility: filters.facility,
    });
    if (lastMvtQueryRef.current !== nextMvtQuery) {
      lastMvtQueryRef.current = nextMvtQuery;
      const mvtSource = map.getSource("temples-mvt") as any;
      if (mvtSource && typeof mvtSource.setTiles === "function") {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        try {
          mvtSource.setTiles([`${origin}/api/v1/tiles/{z}/{x}/{y}${nextMvtQuery}`]);
        } catch {}
      }
    }

    if (lastMvtStateRef.current !== stateSlug) {
      lastMvtStateRef.current = stateSlug;
      const apVis = stateSlug === "andhra-pradesh" ? "visible" : "none";
      ["district-fill", "district-stroke", "district-hover", "district-label"].forEach((layerId) => {
        try {
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, "visibility", apVis);
          }
        } catch {}
      });
    }
  }, [stateSlug, filters, mapReady, fallbackMode, webglSupported, mapError]);

  const stepZoom = useCallback((delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      zoom: map.getZoom() + delta,
      duration: motionMs(300),
      padding: paddingRef.current,
    });
  }, []);

  const handleZoomIn = useCallback(() => stepZoom(1), [stepZoom]);
  const handleZoomOut = useCallback(() => stepZoom(-1), [stepZoom]);

  const handleReset = useCallback(() => {
    userMovedRef.current = false;
    prevSelectedTempleRef.current = null;
    onResetView?.();
    const map = mapRef.current;
    if (!map) return;
    const bounds = resolveOverviewBounds(
      overviewBoundsRef.current,
      stateSlug,
      districts,
    );
    try {
      if (bounds) {
        map.fitBounds(bounds, {
          duration: motionMs(400),
          padding: paddingRef.current,
          bearing: 0,
          pitch: 0,
        });
      } else {
        map.easeTo({
          center: [80.5, 15.8],
          zoom: 6.0,
          bearing: 0,
          pitch: 0,
          duration: motionMs(400),
          padding: paddingRef.current,
        });
      }
    } catch {}
  }, [onResetView, stateSlug, districts]);

  // Compass: reset bearing and pitch to north-up
  const handleCompass = useCallback(() => {
    mapRef.current?.easeTo({
      bearing: 0,
      pitch: 0,
      duration: motionMs(300),
      padding: paddingRef.current,
    });
  }, []);

  // Keyboard handler for districts — Enter/Space selects focused district (a11y)
  const handleMapKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Branch: keyboard Enter/Space select districts when map container focused
      const targetSlug =
        focusedDistrict || selectedDistrict || districts[0]?.slug;
      if (
        (e.key === "Enter" || e.key === " " || e.key === "Spacebar") &&
        targetSlug
      ) {
        e.preventDefault();
        onDistrictSelect(targetSlug);
      }
      // Arrow navigation could cycle districts; simplified focus management
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = districts.findIndex((d) => d.slug === focusedDistrict);
        const next =
          districts[Math.min(idx + 1, districts.length - 1)] || districts[0];
        if (next) setFocusedDistrict(next.slug);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = districts.findIndex((d) => d.slug === focusedDistrict);
        const prev = districts[Math.max(idx - 1, 0)] || districts[0];
        if (prev) setFocusedDistrict(prev.slug);
      }
    },
    [focusedDistrict, selectedDistrict, districts, onDistrictSelect],
  );

  const locateLabel =
    locateMode === "following"
      ? "Stop following my location"
      : locateMode === "detached"
        ? "Recentre on my location"
        : locateMode === "requesting"
          ? "Finding your location (tap to cancel)"
          : "Show my location";

  // The compass mounts only when rotated: apply the current bearing on mount
  useEffect(() => {
    if (!compassVisible) return;
    const map = mapRef.current;
    const el = compassIconRef.current;
    if (map && el) el.style.transform = `rotate(${-map.getBearing()}deg)`;
  }, [compassVisible]);

  // Show loading while maplibre chunk loads (bundle-dynamic-imports)
  if (!maplibregl && !fallbackMode && !mapError && webglSupported) {
    return (
      <div className={layoutStyles.mapEngineLoading}>Loading map engine…</div>
    );
  }

  const stateLabel =
    !stateSlug || stateSlug === "all" || stateSlug === "pan-india"
      ? "India"
      : stateSlug
          .split("-")
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
          .join(" ");

  // Render fallback DistrictList when WebGL unsupported, map error, or explicit fallback
  if (fallbackMode || !webglSupported || mapError) {
    return (
      <div
        className={layoutStyles.mapFallbackRoot}
        role="application"
        aria-label={`${stateLabel} sacred geography, explore by district — list fallback`}
      >
        <DistrictList
          districts={districts}
          selectedDistrict={selectedDistrict}
          stateSlug={stateSlug}
          onDistrictSelect={onDistrictSelect}
          onPreload={preloadDistrict}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={layoutStyles.mapToastBottom}
          >
            {toastMessage}
          </div>
        )}
        <div
          className={overlayStyles.mapTools}
          aria-label="Map controls fallback"
        >
          <button
            className={overlayStyles.mapTool}
            type="button"
            title="Reset view"
            aria-label={`Return to ${stateLabel} overview`}
            onClick={handleReset}
          >
            <RotateCcw size={18} />
          </button>
        </div>
        {/* 429 handling toast also shown above */}
        {mapError && (
          <p role="alert" className={layoutStyles.mapErrorBanner}>
            {mapError.includes("429") || mapError.includes("rate")
              ? "Rate limited (429) — district list remains available."
              : mapError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={layoutStyles.mapContainerRoot}
      role="application"
      aria-label={`${stateLabel} sacred geography, explore by district`}
      tabIndex={0}
      onKeyDown={handleMapKeyDown}
      onFocus={() => {
        if (!focusedDistrict && districts.length > 0)
          setFocusedDistrict(districts[0].slug);
      }}
      aria-describedby="atlas-map-instructions"
    >
      <p
        id="atlas-map-instructions"
        className={`sr-only ${layoutStyles.srOnlyHidden}`}
      >
        {`Interactive map of ${stateLabel} districts. Use Tab to focus districts, Enter or Space to select a district, arrow keys to navigate. If map fails, a district list fallback from public-catalog-service is available.`}
      </p>
      <div
        ref={mapContainer}
        className={layoutStyles.mapSvg}
        role="presentation"
        aria-hidden="true"
      />

      {/* Keyboard-accessible district list for screen readers, hidden visually but reachable via roving focus */}
      <div
        role="list"
        aria-label="Districts — keyboard navigation"
        className={layoutStyles.srOnlyHidden}
      >
        {districts.map((d) => (
          <div key={`sr-${d.id}`} role="listitem">
            <button
              type="button"
              aria-label={`${d.nameEn} district, ${d.templeCount} temples, press Enter or Space to select`}
              tabIndex={-1}
              onClick={() => onDistrictSelect(d.slug)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" ||
                  e.key === " " ||
                  e.key === "Spacebar"
                ) {
                  e.preventDefault();
                  onDistrictSelect(d.slug);
                }
              }}
            >
              {d.nameEn}
            </button>
          </div>
        ))}
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={layoutStyles.mapToastTop}
        >
          {toastMessage}
        </div>
      )}

      <div
        className={`${overlayStyles.mapTools} ${styles.root}`}
        role="group"
        aria-label="Map controls"
      >
        {compassVisible && (
          <button
            type="button"
            className={styles.control}
            title="Reset north"
            aria-label="Reset map to north"
            onClick={handleCompass}
          >
            <span
              ref={compassIconRef}
              className={styles.compassIcon}
              aria-hidden="true"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              >
                <path d="M12 3 17 14H7z" fill="currentColor" />
                <path d="M12 21 7 10h10z" />
              </svg>
            </span>
          </button>
        )}
        <button
          type="button"
          className={styles.control}
          title="Zoom in"
          aria-label="Zoom in"
          onClick={handleZoomIn}
        >
          <ZoomIn size={18} />
        </button>
        <button
          type="button"
          className={styles.control}
          title="Zoom out"
          aria-label="Zoom out"
          onClick={handleZoomOut}
        >
          <ZoomOut size={18} />
        </button>
        <button
          type="button"
          className={styles.control}
          title="Reset view"
          aria-label={`Return to ${stateLabel} overview`}
          onClick={handleReset}
        >
          <RotateCcw size={18} />
        </button>
        <button
          type="button"
          className={`${styles.control} ${
            locateMode === "requesting"
              ? styles.requesting
              : locateMode === "following"
                ? styles.following
                : locateMode === "detached"
                  ? styles.detached
                  : ""
          }`}
          title={locateLabel}
          aria-label={locateLabel}
          aria-pressed={locateMode === "following"}
          aria-busy={locateMode === "requesting"}
          onClick={handleLocateTap}
        >
          <Glyph name="locate" size={20} strokeWidth={1.6} />
        </button>
        {locateMessage && (
          <p role="status" aria-live="polite" className={styles.status}>
            {locateMessage}
          </p>
        )}
      </div>

      {/* Hidden table fallback for choropleth a11y when map present but JS-off or screen reader */}
      <table className={layoutStyles.srOnlyHidden} aria-hidden="true">
        <caption>
          Sacred geography by district — from public-catalog-service
          DistrictList
        </caption>
        <thead>
          <tr>
            <th>District</th>
            <th>Temples</th>
          </tr>
        </thead>
        <tbody>
          {districts.map((d) => (
            <tr key={`table-${d.id}`}>
              <td>{d.nameEn}</td>
              <td>{d.templeCount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <noscript>
        <div className={layoutStyles.noscriptNotice}>
          JavaScript is disabled — showing district list from
          public-catalog-service. Districts:{" "}
          {districts.map((d) => d.nameEn).join(", ")}.
        </div>
      </noscript>
    </div>
  );
}

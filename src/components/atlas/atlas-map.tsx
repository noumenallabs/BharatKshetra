"use client";

import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import useSWR from "swr";
import "maplibre-gl/dist/maplibre-gl.css";
import type { DistrictWithCount } from "@/lib/queries/public";
import { ZoomIn, ZoomOut, LocateFixed } from "lucide-react";
import { mapPalette, palette } from "@/lib/design/tokens";

function getSettingPinIconSvg(settingIcon: string): string {
  switch (settingIcon) {
    case "mountain":
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>';
    case "waves":
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>';
    case "trees":
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/></svg>';
    case "building-2":
    default:
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18"/><line x1="10" x2="10" y1="18"/><line x1="14" x2="14" y1="18"/><line x1="18" x2="18" y1="18"/><polygon points="12 2 20 7 4 7"/></svg>';
  }
}

const fetcher = (url: string) =>
  fetch(url, { headers: { accept: "application/json" } }).then((r) =>
    r.ok ? r.json() : null
  );
// P0 bundle-dynamic-imports: maplibre-gl + pmtiles are code-split via dynamic import() (see load effect below)
// Static import removed to keep ~300KB out of initial bundle; loaded lazily on AtlasMap mount
// Fallback data source: public-catalog-service provides DistrictList when WebGL/map fails
// NOTE: districts prop is server-fetched via public-catalog-service:listDistricts / getDistricts
// and passed to this client component. Client fallback DistrictList renders that data without re-importing pg.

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
  districts: DistrictWithCount[]
): Record<string, { count: number; nameEn: string; nameTe: string | null }> {
  const result: Record<string, { count: number; nameEn: string; nameTe: string | null }> = {};
  for (const d of districts) {
    result[d.slug] = { count: d.templeCount, nameEn: d.nameEn, nameTe: d.nameTe };
  }
  return result;
}

type MapPadding = { top: number; bottom: number; left: number; right: number };

const OVERLAY_GAP = 24;

/**
 * Padding that keeps a fitted view clear of the panels drawn over the map
 * (title card, stats dock, route band, district rail, temple drawer, zoom
 * tools). Measured from the DOM so it follows the real layout at every width
 * instead of guessing numbers per breakpoint.
 */
function measureOverlayPadding(container: HTMLElement | null, fallback: MapPadding): MapPadding {
  const area = container?.closest(".map-area") as HTMLElement | null;
  if (!area) return fallback;
  const box = area.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return fallback;
  const pad: MapPadding = { top: OVERLAY_GAP, bottom: OVERLAY_GAP, left: OVERLAY_GAP, right: OVERLAY_GAP };
  const shown = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };

  area.querySelectorAll(".map-dock, .route-band, .rail").forEach((el) => {
    const r = shown(el);
    if (r) pad.bottom = Math.max(pad.bottom, box.bottom - r.top + OVERLAY_GAP);
  });

  // A card in a corner can be cleared from the side or from the top: reserve whichever costs less map.
  area.querySelectorAll(".map-title, .focus-head").forEach((el) => {
    const r = shown(el);
    if (!r) return;
    const fromLeft = r.right - box.left + OVERLAY_GAP;
    const fromTop = r.bottom - box.top + OVERLAY_GAP;
    if (fromLeft / box.width <= fromTop / box.height) pad.left = Math.max(pad.left, fromLeft);
    else pad.top = Math.max(pad.top, fromTop);
  });

  area.querySelectorAll(".map-tools").forEach((el) => {
    const r = shown(el);
    if (r && r.top - box.top < box.height / 2) pad.right = Math.max(pad.right, box.right - r.left + 8);
  });

  // The drawer slides in with a transform, so read its laid-out size rather than its current rect.
  const drawer = area.querySelector(".drawer.open") as HTMLElement | null;
  if (drawer && drawer.offsetWidth > 0) {
    if (drawer.offsetWidth < box.width * 0.6) {
      const right = parseFloat(getComputedStyle(drawer).right) || 0;
      pad.right = Math.max(pad.right, drawer.offsetWidth + right + OVERLAY_GAP);
    } else {
      // Phone layout: the drawer is a bottom sheet.
      pad.bottom = Math.max(pad.bottom, drawer.offsetHeight + OVERLAY_GAP);
    }
  }

  // Always leave at least 30% of each axis for the map itself.
  const fit = (a: number, b: number, size: number): [number, number] => {
    const max = size * 0.7;
    if (a + b <= max) return [a, b];
    const k = max / (a + b);
    return [Math.round(a * k), Math.round(b * k)];
  };
  [pad.left, pad.right] = fit(pad.left, pad.right, box.width);
  [pad.top, pad.bottom] = fit(pad.top, pad.bottom, box.height);
  return pad;
}

const ALL_INDIA_BOUNDS: [[number, number], [number, number]] = [
  [68.0, 6.5],
  [97.5, 37.2],
];
const AP_BOUNDS: [[number, number], [number, number]] = [
  [76.7, 12.6],
  [84.8, 19.2],
];

function matchesTraditionFilter(t: { deity: string; traditionSlug?: string | null }, filterTraditions: string[]): boolean {
  if (filterTraditions.length === 0) return true;
  const deityLow = t.deity.toLowerCase();
  const slugLow = (t.traditionSlug || "").toLowerCase();
  return filterTraditions.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugLow === filterVal || deityLow === filterVal) return true;
    if (filterVal === "shiva" && (deityLow.includes("shaiv") || deityLow.includes("shiva") || slugLow.includes("shiva"))) return true;
    if (filterVal === "vishnu" && (deityLow.includes("vaish") || deityLow.includes("vishnu") || slugLow.includes("vishnu"))) return true;
    if (filterVal === "shakti" && (deityLow.includes("shakt") || deityLow.includes("devi") || slugLow.includes("shakti"))) return true;
    if (filterVal === "narasimha" && (deityLow.includes("narasimha") || slugLow.includes("narasimha"))) return true;
    if (filterVal === "rama" && (deityLow.includes("rama") || slugLow.includes("rama"))) return true;
    if (filterVal === "sun" && (deityLow.includes("saur") || deityLow.includes("sun") || slugLow.includes("sun"))) return true;
    return deityLow.includes(filterVal) || slugLow.includes(filterVal);
  });
}

function matchesSettingFilter(t: { setting: string; settingSlugs?: string[] }, filterSettings: string[]): boolean {
  if (filterSettings.length === 0) return true;
  const settingLow = t.setting.toLowerCase();
  const slugs = (t.settingSlugs || []).map((s) => s.toLowerCase());
  return filterSettings.some((f) => {
    const filterVal = f.toLowerCase();
    if (slugs.includes(filterVal) || settingLow === filterVal) return true;
    if (filterVal === "hill" && (settingLow.includes("hill") || settingLow.includes("mountain") || slugs.includes("hill"))) return true;
    if (filterVal === "river" && (settingLow.includes("river") || settingLow.includes("water") || slugs.includes("river"))) return true;
    if (filterVal === "coast" && (settingLow.includes("coast") || settingLow.includes("beach") || slugs.includes("coast"))) return true;
    if (filterVal === "town" && (settingLow.includes("town") || settingLow.includes("city") || slugs.includes("town"))) return true;
    if (filterVal === "forest" && (settingLow.includes("forest") || settingLow.includes("tree") || slugs.includes("forest"))) return true;
    return settingLow.includes(filterVal);
  });
}

interface AtlasMapProps {
  districts: DistrictWithCount[];
  selectedDistrict: string | null;
  selectedTemple: string | null;
  onDistrictSelect: (districtSlug: string) => void;
  onTempleSelect: (templeId: string) => void;
  onResetView?: () => void;
  filters: { tradition: string[]; setting: string[]; facility: string[] };
  stateSlug?: string;
}

function DistrictList({
  districts,
  onDistrictSelect,
  onPreload,
}: {
  districts: DistrictWithCount[];
  onDistrictSelect: (slug: string) => void;
  onPreload?: (slug: string) => void;
}) {
  // Fallback DistrictList rendered when map cannot mount - data originates from public-catalog-service:listDistricts
  // This list is keyboard accessible: Enter/Space selects districts, aria-label per item, role list/listitem
  return (
    <div
      role="list"
      aria-label="Districts list fallback from public-catalog-service"
      className="district-fallback"
      style={{
        padding: 16,
        overflowY: "auto",
        height: "100%",
        background: "var(--color-canvas)",
      }}
    >
      <p
        role="status"
        aria-live="polite"
        style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 8 }}
      >
        Map unavailable — showing districts list. Select a district with Enter or Space.
      </p>
      <div style={{ display: "grid", gap: 8 }}>
        {districts.length === 0 ? (
          <p aria-live="polite" style={{ fontSize: 13, color: "var(--color-text-primary)" }}>
            No districts available. Please try again later.
          </p>
        ) : (
          districts.map((d) => (
            <div key={d.id} role="listitem">
              <button
                type="button"
                tabIndex={0}
                className="district-fallback-item"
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
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 6,
                  border: "1px solid var(--color-border)",
                  background: "var(--color-surface)",
                  color: "var(--color-text-primary)",
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                  minHeight: 44,
                }}
              >
                <span>
                  <strong>{d.nameEn}</strong>
                  {d.nameTe && (
                    <span style={{ marginLeft: 6, color: "var(--color-text-muted)", fontSize: 12 }}>
                      {d.nameTe}
                    </span>
                  )}
                </span>
                <span
                  style={{
                    background: "var(--color-text-primary)",
                    color: "var(--color-surface)",
                    borderRadius: 12,
                    padding: "2px 8px",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {d.templeCount}
                </span>
              </button>
            </div>
          ))
        )}
      </div>
      <noscript>
        <p>JavaScript is disabled — district list is available from public-catalog-service without the interactive map.</p>
      </noscript>
    </div>
  );
}

export function AtlasMap({
  districts,
  selectedDistrict,
  selectedTemple,
  onDistrictSelect,
  onTempleSelect,
  onResetView,
  filters,
  stateSlug = "all",
}: AtlasMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  // P0 bundle: dynamically loaded maplibre instance (code-split)
  const [maplibregl, setMaplibregl] = useState<any>(null);
  const initializedRef = useRef(false);
  const onDistrictSelectRef = useRef(onDistrictSelect);
  const onTempleSelectRef = useRef(onTempleSelect);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [focusedDistrict, setFocusedDistrict] = useState<string | null>(null);
  const lastMvtStateRef = useRef<string>(stateSlug);
  const prevSelectedDistrictRef = useRef<string | null>(selectedDistrict);
  const prevStateSlugRef = useRef<string>(stateSlug);
  const prevSelectedTempleRef = useRef<string | null>(null);
  // Coordinates of the pin the visitor just clicked, so the camera can stay on it.
  const clickedTempleRef = useRef<{ id: string; lng: number; lat: number } | null>(null);
  // A temple selected before its coordinates were known (deep link); focus it once they arrive.
  const pendingTempleFocusRef = useRef<string | null>(null);
  // Overview mode renders live PostGIS MVT vector dots; only fetch district JSON when a district is selected.
  const templeApiUrl = selectedDistrict
    ? `/api/v1/temples?district=${encodeURIComponent(selectedDistrict)}&limit=100`
    : null;

  const { data: districtTemplesData } = useSWR(
    templeApiUrl,
    fetcher,
    { dedupingInterval: 30000, keepPreviousData: true, revalidateOnFocus: false }
  );

  const districtTemples = useMemo(() => {
    if (!districtTemplesData) return [];
    const raw: any[] = districtTemplesData.items || districtTemplesData.data || [];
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
      const lat = (t as any).location?.latitude ?? (t as any).lat ?? (t as any).latitude;
      const lng = (t as any).location?.longitude ?? (t as any).lng ?? (t as any).longitude;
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
      else if (low.includes("river") || low.includes("coast") || low.includes("water"))
        icon = "waves";
      else if (low.includes("forest") || low.includes("tree")) icon = "trees";
      const mapped = {
        id: String((t as any).slug || (t as any).canonicalSlug || (t as any).canonical_slug || (t as any).id),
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
        settingSlugs: Array.isArray((t as any).settingSlugs) ? (t as any).settingSlugs : [],
        settingIcon: icon,
        features: Array.isArray((t as any).features) ? (t as any).features : [],
        locality: String((t as any).locality || (t as any).locality_en || ""),
        districtSlug: (t as any).districtSlug || (t as any).district?.slug || undefined,
      };
      if (seen.has(mapped.id)) continue;
      seen.add(mapped.id);
      deduped.push(mapped);
    }
    return deduped;
  }, [districtTemplesData]);

  const preloadDistrict = useCallback((slug: string) => {
    fetch(`/api/v1/temples?district=${encodeURIComponent(slug)}&limit=100`, {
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
  });

  // Branch 1: WebGL probe before mount — maplibregl.supported() check (after dynamic load)
  useEffect(() => {
    if (!maplibregl) return;
    try {
      const supported =
        typeof (maplibregl as unknown as { supported?: () => boolean }).supported === "function"
          ? (maplibregl as unknown as { supported: () => boolean }).supported()
          : true;
      if (!supported) {
        setWebglSupported(false);
        setFallbackMode(true);
        setMapError("WebGL not supported — falling back to DistrictList from public-catalog-service");
      }
    } catch {
      setWebglSupported(false);
      setFallbackMode(true);
      setMapError("WebGL probe failed — fallback to DistrictList");
    }
  }, [maplibregl]);

  // Branch 7: empty districts guard — fallback to list with message
  useEffect(() => {
    if (!districts || districts.length === 0) {
      // Empty districts is a failure branch; we keep map but also ensure DistrictList can render empty state
      // Log for observability; don't force fallback if map can still render base geometry
      console.warn("AtlasMap: empty districts — rendering fallback DistrictList context");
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

    // Additional WebGL guard before construction — ensures maplibregl.supported() before mount
    if (
      typeof (maplibregl as unknown as { supported?: () => boolean }).supported === "function" &&
      !(maplibregl as unknown as { supported: () => boolean }).supported()
    ) {
      setWebglSupported(false);
      setFallbackMode(true);
      setMapError("WebGL not supported at mount time");
      initializedRef.current = false;
      return;
    }

    try {
      // Positron is OpenFreeMap's raster-free vector basemap (eliminates ~1.2 MB of ne2sr PNGs + 119 KB sprite sheet)
      const defaultVectorStyle = "https://tiles.openfreemap.org/styles/positron";
      const basemapStyle: any = process.env.NEXT_PUBLIC_BASEMAP_STYLE
        ? process.env.NEXT_PUBLIC_BASEMAP_STYLE
        : defaultVectorStyle;
      const isAllIndia = !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
      const isMobileInit = typeof window !== "undefined" && window.innerWidth <= 767;
      const defaultCenter: [number, number] = isAllIndia ? [78.96, 22.5] : [80.5, 15.8];
      const defaultZoom = isAllIndia ? 4.6 : 5.5;
      const initialPadding = measureOverlayPadding(
        mapContainer.current,
        isMobileInit
          ? { top: 56, bottom: 150, left: 12, right: 12 }
          : { top: 64, bottom: 190, left: 340, right: 88 },
      );

      let initialBounds: [[number, number], [number, number]] | undefined;
      if (!selectedDistrict) {
        if (isAllIndia) {
          initialBounds = ALL_INDIA_BOUNDS;
        } else if (stateSlug === "andhra-pradesh") {
          initialBounds = AP_BOUNDS;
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

      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: basemapStyle,
        ...(initialBounds
          ? { bounds: initialBounds, fitBoundsOptions: { padding: initialPadding } }
          : { center: defaultCenter, zoom: defaultZoom }),
        minZoom: 3.5,
        maxZoom: 16,
        attributionControl: false,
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
        const err = e as { error?: { message?: string; status?: number }; status?: number; message?: string };
        const msg = err?.error?.message || err?.message || String(e) || "Map error";
        const status = err?.error?.status || err?.status;
        // Non-fatal: style tiles or PMTiles 404/429/range — keep warm style + DistrictList available via toast, don't hide map
        if (msg.includes("Failed to fetch") && (msg.includes("carto") || msg.includes("openstreetmap") || msg.includes("openfreemap") || msg.includes("liberty") || msg.includes("pmtiles") || msg.includes("PMTiles") || msg.includes("Range") || msg.includes("404") || msg.includes("429") || msg.toLowerCase().includes("rate limit"))) {
          console.warn("AtlasMap style/tiles/pmtile fetch failed — keeping local warm style, not DistrictList", msg);
          if (msg.includes("openfreemap") || msg.includes("liberty")) {
            try { map.setStyle({ version: 8, name: "Bharat Kshetra", sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": mapPalette.land } }] } as any); } catch {}
          }
          if (msg.includes("pmtiles") || msg.includes("PMTiles")) {
            console.warn("PMTiles tile fetch failed (likely 404 or CORS) — GeoJSON districts remain visible");
          }
          if (msg.includes("429") || msg.toLowerCase().includes("rate limit")) showToast("Map data rate limited (429). Retrying — showing cached view.");
          if (status === 404 || msg.includes("404")) showToast("Map tiles unavailable (404) — showing cached districts.");
          return;
        }
        if (status === 429 || status === 404 || msg.includes("429") || msg.includes("404") || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("too many requests")) {
          const is404 = status === 404 || msg.includes("404");
          showToast(is404 ? "Map tiles unavailable — district list remains available." : "Too many requests — map tiles rate limited (429). Please wait a moment and try again.");
          console.warn(is404 ? "AtlasMap 404 tile not found:" : "AtlasMap 429 rate limit:", msg);
          // 404/429 on tiles is non-fatal — keep map, don't fallback to list-only mode
          if (msg.toLowerCase().includes("pmtiles") || msg.includes("404")) return;
        }
        console.error("AtlasMap map.on(error) — falling back to DistrictList:", msg, e);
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
      map.on("error", onError);
      map.on("styledata", onStyleData);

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
        const tileOrigin = typeof window !== "undefined" ? window.location.origin : "";
        const mvtStateParam =
          stateSlug && stateSlug !== "all" && stateSlug !== "pan-india"
            ? `?state=${encodeURIComponent(stateSlug)}`
            : "";
        map.addSource("temples-mvt", {
          type: "vector",
          tiles: [`${tileOrigin}/api/v1/tiles/{z}/{x}/{y}${mvtStateParam}`],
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
            "line-color": mapPalette.boundaryGlow,
            "line-width": 4.5,
            "line-opacity": 0.45,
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
            "line-color": mapPalette.boundary,
            "line-width": 2.8,
            "line-opacity": 0.95,
          },
        });

        const apOverlayVisibility = stateSlug === "andhra-pradesh" ? "visible" : "none";

        map.addLayer({
          id: "district-fill",
          type: "fill",
          source: "districts",
          layout: { visibility: apOverlayVisibility },
          paint: {
            "fill-color": ["get", "color"],
            "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.72, 0.55],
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
            "line-color": mapPalette.districtStroke,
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
            "line-color": mapPalette.label,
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
                { "font-scale": 0.85, "text-color": mapPalette.labelMuted },
                ["to-string", ["get", "templeCount"]],
                { "font-scale": 0.95, "text-color": mapPalette.label }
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
              "text-color": mapPalette.label,
              "text-halo-color": mapPalette.labelHalo,
              "text-halo-width": 2.0,
              "text-halo-blur": 0.5,
            },
          });
        } catch {
          // Local warm style has no glyphs — labels will be hidden, not fatal; fallback DistrictList remains
        }

        // Live Pan-India PostGIS MVT temple pins (all published shrines rendered on GPU)
        map.addLayer({
          id: "temples-mvt-dots",
          type: "circle",
          source: "temples-mvt",
          "source-layer": "temples",
          paint: {
            "circle-color": [
              "match",
              ["get", "prominence"],
              "flagship",
              mapPalette.prominence.flagship,
              "standard",
              mapPalette.prominence.standard,
              mapPalette.prominence.other,
            ],
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              4,
              ["match", ["get", "prominence"], "flagship", 3.5, "standard", 2.2, 1.6],
              8,
              ["match", ["get", "prominence"], "flagship", 5.5, "standard", 3.8, 2.6],
              12,
              ["match", ["get", "prominence"], "flagship", 7.5, "standard", 5.5, 4.2],
            ],
            "circle-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              4,
              0.78,
              9,
              0.92,
            ],
            "circle-stroke-color": mapPalette.pin,
            "circle-stroke-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              4,
              0.5,
              10,
              1.2,
            ],
          },
        });

        try {
          map.addLayer({
            id: "temples-mvt-labels",
            type: "symbol",
            source: "temples-mvt",
            "source-layer": "temples",
            minzoom: 10,
            layout: {
              "text-field": ["get", "name_en"],
              "text-size": 10.5,
              "text-font": ["Noto Sans Regular"],
              "text-offset": [0, 1.15],
              "text-anchor": "top",
              "text-max-width": 10,
            },
            paint: {
              "text-color": mapPalette.label,
              "text-halo-color": mapPalette.labelHalo,
              "text-halo-width": 1.6,
            },
          });
        } catch {
          // Non-fatal if basemap style lacks glyphs
        }

        // Temples on top of districts — must be after district layers to be visible
        map.addLayer({
          id: "temples-cluster",
          type: "circle",
          source: "temples",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": mapPalette.cluster,
            "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 30, 22],
            "circle-stroke-color": mapPalette.pin,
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
          paint: { "text-color": mapPalette.clusterText },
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
              mapPalette.pin,
              mapPalette.pinApproximate,
            ],
            "circle-radius": ["case", ["boolean", ["get", "selected"], false], 7, 6],
            "circle-stroke-color": [
              "case",
              ["boolean", ["get", "selected"], false],
              mapPalette.selected,
              ["==", ["get", "point_accuracy"], "precise"],
              mapPalette.pinStroke,
              mapPalette.pinApproximateStroke,
            ],
            "circle-stroke-width": 1.5,
          },
        });

        const mvtPopup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 10,
        });

        // Click handler on live MVT temple pins
        map.on("click", "temples-mvt-dots", (e: any) => {
          const feat = e.features?.[0];
          const props = feat?.properties as any;
          const slug = props?.canonical_slug || props?.id;
          const distSlug = props?.district_slug;
          const coords = feat?.geometry?.coordinates;
          mvtPopup.remove();
          if (slug && Array.isArray(coords)) {
            clickedTempleRef.current = { id: String(slug), lng: Number(coords[0]), lat: Number(coords[1]) };
          }
          if (distSlug) onDistrictSelectRef.current(String(distSlug));
          if (slug) onTempleSelectRef.current(String(slug));
        });
        map.on("movestart", () => mvtPopup.remove());
        map.on("mouseenter", "temples-mvt-dots", (e: any) => {
          map.getCanvas().style.cursor = "pointer";
          const feat = e.features?.[0];
          const nameEn = feat?.properties?.name_en;
          const coords = feat?.geometry?.coordinates;
          if (nameEn && Array.isArray(coords)) {
            mvtPopup
              .setLngLat(coords as [number, number])
              .setHTML(`<div style="font-size:12px;font-weight:600;color:${palette.ink};padding:2px 4px;">${String(nameEn)}</div>`)
              .addTo(map);
          }
        });
        map.on("mouseleave", "temples-mvt-dots", () => {
          map.getCanvas().style.cursor = "";
          mvtPopup.remove();
        });

        // Click handler on map
        map.on("click", (e: any) => {
          const templeHits = map.queryRenderedFeatures(e.point, {
            layers: ["temples-mvt-dots"],
          });
          if (templeHits.length > 0) return;
          const clickedFeatures = map.queryRenderedFeatures(e.point, {
            layers: ["district-fill"],
          });
          if (clickedFeatures.length > 0) {
            const slug = (clickedFeatures[0].properties?.id as string) || (clickedFeatures[0].properties?.slug as string);
            if (slug) {
              onDistrictSelectRef.current(slug);
            }
          }
        });

        // Phase 3: cluster click expands
        map.on("click", "temples-cluster", (e: any) => {
          const features = map.queryRenderedFeatures(e.point, { layers: ["temples-cluster"] });
          const clusterId = features[0]?.properties?.cluster_id as number | undefined;
          const source = map.getSource("temples") as any;
          if (clusterId != null && source?.getClusterExpansionZoom) {
            const maybePromise = source.getClusterExpansionZoom(clusterId);
            if (maybePromise && typeof maybePromise.then === "function") {
              maybePromise.then((zoom: number) => {
                const coords = (features[0].geometry as any).coordinates;
                map.easeTo({ center: coords, zoom, duration: 400 });
              }).catch(()=>{});
            } else {
              source.getClusterExpansionZoom(clusterId, (err: any, zoom: number) => {
                if (err) return;
                const coords = (features[0].geometry as any).coordinates;
                map.easeTo({ center: coords, zoom, duration: 400 });
              });
            }
          }
        });

        // Phase 3: unclustered temple click selects
        map.on("click", "temples-unclustered", (e: any) => {
          const props = e.features?.[0]?.properties as any;
          const id = props?.id as string | undefined;
          if (id) onTempleSelectRef.current(id);
        });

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
                map.setFeatureState({ source: "districts", id: hoveredId }, { hover: false });
              } catch {}
            }
            hoveredId = featureId;
            // Resilience: hover fill-opacity 0.85 via feature-state, outline via line-opacity
            try {
              map.setFeatureState({ source: "districts", id: hoveredId }, { hover: true });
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
              map.setFeatureState({ source: "districts", id: hoveredId }, { hover: false });
            } catch {}
          }
          hoveredId = null;
        });

        // Initial overview bounds are now passed directly to new maplibregl.Map({ bounds }) above,
        // avoiding a duplicate zoom/tile fetch wave during page load.

        // If page loaded with ?district= already (deep link), fly to that district and show its temples after tiles ready
        if (initialSelectedDistrict) {
          const d = districts.find((x) => x.slug === initialSelectedDistrict || x.id === initialSelectedDistrict);
          if (d) {
            setTimeout(() => {
              try {
                map.flyTo({
                  center: [d.centroidLng, d.centroidLat],
                  zoom: 8.8,
                  duration: 650,
                  padding: measureOverlayPadding(mapContainer.current, { top: 68, bottom: 88, left: 16, right: 16 }),
                });
                map.setPaintProperty("district-stroke", "line-color", [
                  "case",
                  ["==", ["get", "id"], initialSelectedDistrict],
                  mapPalette.selected,
                  mapPalette.label,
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

        // Sanitize vector basemap for India (works on both Positron and Liberty styles)
        try {
          const styleLayers = map.getStyle()?.layers || [];
          for (const layer of styleLayers) {
            const id = layer.id;
            if (id.startsWith("soi-") || id.startsWith("district-") || id.startsWith("temples-")) continue;
            if (layer.type === "background") {
              try { map.setPaintProperty(id, "background-color", mapPalette.land); } catch {}
            }
            if (id.includes("boundary") || id.includes("disputed") || id.includes("admin")) {
              map.setLayoutProperty(id, "visibility", "none");
              continue;
            }
            if (id.includes("state") && layer.type === "symbol") {
              map.setLayoutProperty(id, "visibility", "none");
              continue;
            }
            if (layer.type === "symbol" && (id.includes("label") || id.includes("place"))) {
              map.setLayoutProperty(id, "text-field", [
                "coalesce",
                ["get", "name_en"],
                ["get", "name:latin"],
                ["get", "name"],
              ]);
            }
          }
        } catch {}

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
          ro = new ResizeObserver(() => { try { map.resize(); } catch {} });
          ro.observe(mapContainer.current);
          // also observe map-area parent for grid dvh changes
          const parent = mapContainer.current.parentElement;
          if (parent) ro.observe(parent);
        }
        // window resize/orientation fallback
        const onWinResize = () => { try { map.resize(); } catch {} };
        window.addEventListener("resize", onWinResize);
        (map as unknown as { _dvaraWinResize?: () => void })._dvaraWinResize = onWinResize;
      } catch {}

      return () => {
        try { ro?.disconnect(); } catch {}
        try {
          const w = (map as unknown as { _dvaraWinResize?: () => void })._dvaraWinResize;
          if (w) window.removeEventListener("resize", w);
        } catch {}
        try { map.off("error", onError); } catch {}
        try { map.off("styledata", onStyleData); } catch {}
        try { map.remove(); } catch {}
        mapRef.current = null;
        initializedRef.current = false;
        setMapReady(false);
      };
    } catch (err) {
      // Branch 5: initialization exception — catch worker crash / constructor failure -> fallback + toast, including 429 handling
      const msg = err instanceof Error ? err.message : String(err);
      console.error("MapLibre initialization failed:", err);
      if (msg.includes("429") || msg.toLowerCase().includes("rate limit")) {
        showToast("Map initialization rate limited (429). Showing district list fallback.");
      } else {
        showToast("Map failed to initialize — showing district list fallback.");
      }
      setMapError(msg);
      setFallbackMode(true);
      initializedRef.current = false;
      setMapReady(false);
    }
  }, [maplibregl, webglSupported, fallbackMode, districts.length, mapError, showToast]); // eslint-disable-line react-hooks/exhaustive-deps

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
        mapPalette.label,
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

      // DB-backed temple markers — filtered from districtTemples fetched via /api/v1/temples (P0-01)
      const temples = districtTemples.filter((t) => {
        if (!matchesTraditionFilter(t, filters.tradition)) {
          return false;
        }
        if (!matchesSettingFilter(t, filters.setting)) {
          return false;
        }
        if (
          filters.facility.length > 0 &&
          t.features.length > 0 &&
          !filters.facility.some((f) => t.features.includes(f))
        ) {
          return false;
        }
        return true;
      });

      // Collect active DB-backed temples to render as icon pin markers (no client mock fallback)
      const activeTemplesToRender = temples;

      // Attach authentic Lucide map pin markers
      for (const t of activeTemplesToRender) {
        const isSelected = t.id === selectedTemple;
        const el = document.createElement("button");
        el.type = "button";
        el.className = `dvara-temple-pin ${isSelected ? "is-selected" : ""}`;
        el.setAttribute("aria-label", `${t.name} (${t.setting} setting)`);
        el.innerHTML = `
          <span class="pin-body">
            <span class="pin-icon">${getSettingPinIconSvg(t.settingIcon)}</span>
          </span>
          <span class="pin-tooltip">${t.name}</span>
        `;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          clickedTempleRef.current = { id: t.id, lng: t.lng, lat: t.lat };
          if (t.districtSlug) onDistrictSelectRef.current(t.districtSlug);
          onTempleSelectRef.current(t.id);
        });
        try {
          const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
            .setLngLat([t.lng, t.lat])
            .addTo(map);
          markersRef.current.push(marker);
        } catch {}
      }

      // The district's temples are drawn as HTML pins above, so hide their vector dots to avoid double pins.
      const pinnedIds = activeTemplesToRender.map((t) => t.id);
      const notPinned = [
        "!",
        ["in", ["coalesce", ["get", "canonical_slug"], ["to-string", ["get", "id"]]], ["literal", pinnedIds]],
      ];
      ["temples-mvt-dots", "temples-mvt-labels"].forEach((layerId) => {
        try {
          if (map.getLayer(layerId)) map.setFilter(layerId, notPinned);
        } catch {}
      });

      // Camera: a newly chosen temple stays in view beside the drawer; otherwise frame the newly chosen district.
      const templeChanged = prevSelectedTempleRef.current !== selectedTemple;
      const districtChanged = prevSelectedDistrictRef.current !== selectedDistrict;
      if (templeChanged) pendingTempleFocusRef.current = selectedTemple;
      let templeTarget: { lng: number; lat: number } | null = null;
      if (selectedTemple && pendingTempleFocusRef.current === selectedTemple) {
        const clicked = clickedTempleRef.current;
        const listed = districtTemples.find((t) => t.id === selectedTemple);
        templeTarget = clicked && clicked.id === selectedTemple ? clicked : listed ?? null;
      }
      const padding = measureOverlayPadding(mapContainer.current, { top: 68, bottom: 88, left: 16, right: 16 });
      try {
        if (templeTarget) {
          pendingTempleFocusRef.current = null;
          map.easeTo({
            center: [templeTarget.lng, templeTarget.lat],
            zoom: Math.max(map.getZoom(), 10),
            duration: 650,
            padding,
          });
        } else if (districtChanged) {
          const district = districts.find((d) => d.slug === selectedDistrict || d.id === selectedDistrict);
          if (district) {
            map.flyTo({
              center: [district.centroidLng, district.centroidLat],
              zoom: 8.8,
              duration: 650,
              padding,
            });
          }
        }
      } catch {
        // Camera failure (e.g., map destroyed) — no-op, DistrictList remains usable
      }
    } else {
      pendingTempleFocusRef.current = null;
      ["temples-mvt-dots", "temples-mvt-labels"].forEach((layerId) => {
        try {
          if (map.getLayer(layerId)) map.setFilter(layerId, null);
        } catch {}
      });

      map.setPaintProperty("district-stroke", "line-color", mapPalette.districtStroke);
      map.setPaintProperty("district-stroke", "line-width", 1.2);
      map.setPaintProperty("district-stroke", "line-opacity", 0.65);

      // Only re-fit overview bounds when returning from a district or switching states.
      // Initial mount bounds are already set synchronously in map.on("load") with duration: 0,
      // avoiding a double zoom/tile fetch wave (z=4 -> z=5) during initial page load.
      const shouldRefit =
        prevSelectedDistrictRef.current !== null || prevStateSlugRef.current !== stateSlug;
      if (shouldRefit) {
        const isMobile = typeof window !== "undefined" && window.innerWidth <= 767;
        const isAllIndia = !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
        const padding = measureOverlayPadding(
          mapContainer.current,
          isMobile ? { top: 56, bottom: 150, left: 12, right: 12 } : { top: 64, bottom: 190, left: 340, right: 88 },
        );
        try {
          if (isAllIndia) {
            map.fitBounds(ALL_INDIA_BOUNDS, { padding, duration: 400 });
          } else if (stateSlug === "andhra-pradesh") {
            map.fitBounds(AP_BOUNDS, { padding, duration: 400 });
          } else if (districts.length > 0) {
            const lngs = districts.map((d) => d.centroidLng).filter((n) => typeof n === "number");
            const lats = districts.map((d) => d.centroidLat).filter((n) => typeof n === "number");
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
                { padding, duration: 400 },
              );
            }
          }
        } catch {}
      }
    }
    prevSelectedDistrictRef.current = selectedDistrict;
    prevSelectedTempleRef.current = selectedTemple;
    prevStateSlugRef.current = stateSlug;
  }, [selectedDistrict, selectedTemple, districts, filters, fallbackMode, webglSupported, mapError, showToast, districtTemples, maplibregl, mapReady, stateSlug]);

  // Keep live PostGIS MVT vector tiles & AP district polygon visibility synchronized only when stateSlug changes
  useEffect(() => {
    if (!mapReady || fallbackMode || !webglSupported || mapError) return;
    if (lastMvtStateRef.current === stateSlug) return;
    lastMvtStateRef.current = stateSlug;
    const map = mapRef.current;
    if (!map) return;
    const mvtSource = map.getSource("temples-mvt") as any;
    if (mvtSource && typeof mvtSource.setTiles === "function") {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const param =
        stateSlug && stateSlug !== "all" && stateSlug !== "pan-india"
          ? `?state=${encodeURIComponent(stateSlug)}`
          : "";
      try {
        mvtSource.setTiles([`${origin}/api/v1/tiles/{z}/{x}/{y}${param}`]);
      } catch {}
    }
    const apVis = stateSlug === "andhra-pradesh" ? "visible" : "none";
    ["district-fill", "district-stroke", "district-hover", "district-label"].forEach((layerId) => {
      try {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", apVis);
        }
      } catch {}
    });
  }, [stateSlug, mapReady, fallbackMode, webglSupported, mapError]);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn({ duration: 300 });
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut({ duration: 300 });
  }, []);

  const handleReset = useCallback(() => {
    if (onResetView) {
      onResetView();
    } else {
      const isAllIndia = !stateSlug || stateSlug === "all" || stateSlug === "pan-india";
      try {
        const padding = measureOverlayPadding(mapContainer.current, { top: 64, bottom: 190, left: 340, right: 88 });
        if (isAllIndia) {
          mapRef.current?.fitBounds(ALL_INDIA_BOUNDS, { padding, duration: 400 });
        } else {
          mapRef.current?.fitBounds(AP_BOUNDS, { padding, duration: 400 });
        }
      } catch {}
    }
  }, [onResetView, stateSlug]);

  // Keyboard handler for districts — Enter/Space selects focused district (a11y)
  const handleMapKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Branch: keyboard Enter/Space select districts when map container focused
      const targetSlug = focusedDistrict || selectedDistrict || districts[0]?.slug;
      if ((e.key === "Enter" || e.key === " " || e.key === "Spacebar") && targetSlug) {
        e.preventDefault();
        onDistrictSelect(targetSlug);
      }
      // Arrow navigation could cycle districts; simplified focus management
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = districts.findIndex((d) => d.slug === focusedDistrict);
        const next = districts[Math.min(idx + 1, districts.length - 1)] || districts[0];
        if (next) setFocusedDistrict(next.slug);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = districts.findIndex((d) => d.slug === focusedDistrict);
        const prev = districts[Math.max(idx - 1, 0)] || districts[0];
        if (prev) setFocusedDistrict(prev.slug);
      }
    },
    [focusedDistrict, selectedDistrict, districts, onDistrictSelect]
  );

  // Show loading while maplibre chunk loads (bundle-dynamic-imports)
  if (!maplibregl && !fallbackMode && !mapError && webglSupported) {
    return (
      <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--color-canvas)", color: "var(--color-text-muted)", fontSize: 13 }}>
        Loading map engine…
      </div>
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
        style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column" }}
        role="application"
        aria-label={`${stateLabel} sacred geography, explore by district — list fallback`}
      >
        <DistrictList districts={districts} onDistrictSelect={onDistrictSelect} onPreload={preloadDistrict} />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            style={{
              position: "absolute",
              bottom: 16,
              left: "50%",
              transform: "translateX(-50%)",
              background: "var(--color-text-primary)",
              color: "var(--color-surface)",
              padding: "8px 12px",
              borderRadius: 4,
              fontSize: 12,
              boxShadow: "0 2px 8px color-mix(in srgb, var(--bk-ink) 20%, transparent)",
              zIndex: 10,
            }}
          >
            {toastMessage}
          </div>
        )}
        <div className="map-tools" aria-label="Map controls fallback">
          <button
            className="map-tool"
            type="button"
            title="Reset view"
            aria-label={`Return to ${stateLabel} overview`}
            onClick={handleReset}
          >
            <LocateFixed size={18} />
          </button>
        </div>
        {/* 429 handling toast also shown above */}
        {mapError && (
          <p role="alert" style={{ padding: "4px 12px", fontSize: 11, color: "var(--color-accent)", background: "var(--color-surface-alt)" }}>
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
      style={{ position: "relative", width: "100%", height: "100%" }}
      role="application"
      aria-label={`${stateLabel} sacred geography, explore by district`}
      tabIndex={0}
      onKeyDown={handleMapKeyDown}
      onFocus={() => {
        if (!focusedDistrict && districts.length > 0) setFocusedDistrict(districts[0].slug);
      }}
      aria-describedby="atlas-map-instructions"
    >
      <p id="atlas-map-instructions" className="sr-only" style={{ position: "absolute", left: -9999, top: "auto", width: 1, height: 1, overflow: "hidden" }}>
        {`Interactive map of ${stateLabel} districts. Use Tab to focus districts, Enter or Space to select a district, arrow keys to navigate. If map fails, a district list fallback from public-catalog-service is available.`}
      </p>
      <div ref={mapContainer} className="map-svg" style={{ width: "100%", height: "100%" }} role="presentation" aria-hidden="true" />

      {/* Keyboard-accessible district list for screen readers, hidden visually but reachable via roving focus */}
      <div
        role="list"
        aria-label="Districts — keyboard navigation"
        style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}
      >
        {districts.map((d) => (
          <div key={`sr-${d.id}`} role="listitem">
            <button
              type="button"
              aria-label={`${d.nameEn} district, ${d.templeCount} temples, press Enter or Space to select`}
              tabIndex={-1}
              onClick={() => onDistrictSelect(d.slug)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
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
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--color-text-primary)",
            color: "var(--color-surface)",
            padding: "8px 12px",
            borderRadius: 4,
            fontSize: 12,
            boxShadow: "0 2px 8px color-mix(in srgb, var(--bk-ink) 20%, transparent)",
            zIndex: 10,
            maxWidth: "90%",
            textAlign: "center",
          }}
        >
          {toastMessage}
        </div>
      )}

      <div className="map-tools" aria-label="Map controls">
        <button
          className="map-tool"
          type="button"
          title="Zoom in"
          aria-label="Zoom in"
          onClick={handleZoomIn}
        >
          <ZoomIn size={18} />
        </button>
        <button
          className="map-tool"
          type="button"
          title="Zoom out"
          aria-label="Zoom out"
          onClick={handleZoomOut}
        >
          <ZoomOut size={18} />
        </button>
        <button
          className="map-tool"
          type="button"
          title="Reset map view"
          aria-label={`Return to ${stateLabel} overview`}
          onClick={handleReset}
        >
          <LocateFixed size={18} />
        </button>
      </div>

      <p className="map-credit">
        <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">
          OpenFreeMap
        </a>{" "}
        <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">
          © OpenMapTiles
        </a>{" "}
        Data from{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          OpenStreetMap
        </a>
      </p>

      {/* Hidden table fallback for choropleth a11y when map present but JS-off or screen reader */}
      <table
        style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}
        aria-hidden="true"
      >
        <caption>Sacred geography by district — from public-catalog-service DistrictList</caption>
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
        <div style={{ padding: 16, background: "var(--color-surface-alt)", color: "var(--color-text-primary)" }}>
          JavaScript is disabled — showing district list from public-catalog-service. Districts: {districts.map((d) => d.nameEn).join(", ")}.
        </div>
      </noscript>
    </div>
  );
}

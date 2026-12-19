"use client";
// Grid shell: .app{display:grid; grid-template-rows:64px 1fr; min-height:100dvh}. On phones the
// header floats over the map (spec 4.3) and the shared bottom tabs replace the old tab bar.

import {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  startTransition,
} from "react";
import { useRouter } from "next/navigation";
import "@/app/atlas.css";
import dynamic from "next/dynamic";
import { SiteHeader, SiteTabs } from "@/components/site/site-header";
import { districtFromPath } from "@/components/site/atlas-paths";
import type { OmniboxHit } from "@/components/site/omnibox";
import { FiltersControl, FilterTokens } from "./filters-control";
import type { AtlasFilters } from "./filters-sheet";
import type { FilterCategory } from "@/lib/atlas/filter-options";
import {
  EMPTY_ATLAS_STATE,
  isHistoryStep,
  parseAtlasState,
  serializeAtlasState,
  type AtlasUrlState,
  type MapCamera,
} from "@/lib/atlas/url-state";
import { useLanguage } from "@/context/LanguageContext";
import {
  ExploreSheet,
  type ExploreSummary,
  type ExploreTemple,
  type SheetSnap,
} from "./explore-sheet";
import { MapDock } from "./map-dock";
import { RouteBand, type SacredRoute } from "./route-band";
import type { DistrictWithCount } from "@/lib/queries/public";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { IndiaSurveyMap, type SurveyPin } from "./india-survey-map";
import type { MapPadding, MapViewport, UserLocation } from "./atlas-map";
import { extractTempleCoords, getExploreTempleKey } from "@/lib/atlas/map-sync";

const FiltersSheet = dynamic(
  () => import("./filters-sheet").then((m) => m.FiltersSheet),
  { ssr: false },
);
const SavedSheet = dynamic(
  () => import("./saved-sheet").then((m) => m.SavedSheet),
  { ssr: false },
);
const TempleDrawer = dynamic(
  () => import("./temple-drawer").then((m) => m.TempleDrawer),
  { ssr: false },
);

// P0 bundle-dynamic-imports: maplibre-gl (~300KB + pmtiles) split to separate chunk, ssr:false keeps it off initial JS
const AtlasMap = dynamic(() => import("./atlas-map").then((m) => m.AtlasMap), {
  ssr: false,
  loading: () => <div className="atlas-map-loading">Loading map…</div>,
});

// Districts carry no state slug, so only state-scoped shells can link to them.
function districtHref(
  stateSlug: string,
  districtSlug: string,
): string | undefined {
  return stateSlug && stateSlug !== "all" && stateSlug !== "pan-india"
    ? `/${stateSlug}/districts/${districtSlug}`
    : undefined;
}

// Survey-map pins for districts that have published temples and a usable centroid.
// Mirrors the mapping in atlas-map.tsx DistrictList.
function districtSurveyPins(
  districts: DistrictWithCount[],
  stateSlug: string,
): SurveyPin[] {
  return districts.flatMap((d) => {
    if (d.templeCount <= 0 || !d.centroidLat || !d.centroidLng) return [];
    return [
      {
        id: d.slug,
        lat: d.centroidLat,
        lng: d.centroidLng,
        label: `${d.nameEn} — ${d.templeCount} temples`,
        token: String(d.templeCount),
        href: districtHref(d.stateSlug ?? stateSlug, d.slug),
      },
    ];
  });
}

// Fallback 36 states & UTs — wired to /api/v1/states when available; AP is live pilot
const FALLBACK_INDIA_STATES: { slug: string; en: string; te?: string }[] = [
  { slug: "all", en: "All India", te: "అఖిల భారత" },
  { slug: "andhra-pradesh", en: "Andhra Pradesh", te: "ఆంధ్ర ప్రదేశ్" },
  { slug: "arunachal-pradesh", en: "Arunachal Pradesh" },
  { slug: "assam", en: "Assam" },
  { slug: "bihar", en: "Bihar" },
  { slug: "chhattisgarh", en: "Chhattisgarh" },
  { slug: "goa", en: "Goa" },
  { slug: "gujarat", en: "Gujarat" },
  { slug: "haryana", en: "Haryana" },
  { slug: "himachal-pradesh", en: "Himachal Pradesh" },
  { slug: "jharkhand", en: "Jharkhand" },
  { slug: "karnataka", en: "Karnataka", te: "కర్ణాటక" },
  { slug: "kerala", en: "Kerala" },
  { slug: "madhya-pradesh", en: "Madhya Pradesh" },
  { slug: "maharashtra", en: "Maharashtra" },
  { slug: "manipur", en: "Manipur" },
  { slug: "meghalaya", en: "Meghalaya" },
  { slug: "mizoram", en: "Mizoram" },
  { slug: "nagaland", en: "Nagaland" },
  { slug: "odisha", en: "Odisha", te: "ఒడిశా" },
  { slug: "punjab", en: "Punjab" },
  { slug: "rajasthan", en: "Rajasthan" },
  { slug: "sikkim", en: "Sikkim" },
  { slug: "tamil-nadu", en: "Tamil Nadu", te: "తమిళనాడు" },
  { slug: "telangana", en: "Telangana", te: "తెలంగాణ" },
  { slug: "tripura", en: "Tripura" },
  { slug: "uttar-pradesh", en: "Uttar Pradesh" },
  { slug: "uttarakhand", en: "Uttarakhand" },
  { slug: "west-bengal", en: "West Bengal" },
  { slug: "andaman-and-nicobar-islands", en: "Andaman & Nicobar Islands" },
  { slug: "chandigarh", en: "Chandigarh" },
  {
    slug: "dadra-and-nagar-haveli-and-daman-and-diu",
    en: "Dadra & Nagar Haveli & Daman & Diu",
  },
  { slug: "delhi", en: "Delhi" },
  { slug: "jammu-and-kashmir", en: "Jammu & Kashmir", te: "జమ్మూ & కాశ్మీర్" },
  { slug: "ladakh", en: "Ladakh" },
  { slug: "lakshadweep", en: "Lakshadweep" },
  { slug: "puducherry", en: "Puducherry" },
];

type StateOption = { slug: string; en: string; te?: string };
let cachedStatesPromise: Promise<StateOption[] | null> | null = null;

function loadIndiaStatesOnce(): Promise<StateOption[] | null> {
  if (cachedStatesPromise) return cachedStatesPromise;
  cachedStatesPromise = fetch("/api/v1/states", {
    headers: { accept: "application/json" },
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j?.data || !Array.isArray(j.data) || j.data.length === 0)
        return null;
      const apiStates: StateOption[] = j.data.map(
        (s: {
          slug: string;
          name?: { en?: string };
          name_en?: string;
          name_te?: string;
        }) => ({
          slug: s.slug,
          en: s.name?.en ?? s.name_en ?? s.slug,
          te: s.name_te,
        }),
      );
      const seen = new Set(["all", ...apiStates.map((x) => x.slug)]);
      return [
        { slug: "all", en: "All India", te: "అఖిల భారత" },
        ...apiStates.filter((s) => s.slug !== "all"),
        ...FALLBACK_INDIA_STATES.filter((f) => !seen.has(f.slug)),
      ];
    })
    .catch(() => null);
  return cachedStatesPromise;
}

// Desktop (>=900px) layout: the explore panel is a 380px left column, and the dock and routes band sit
// in the map area to its right. Mobile renders neither; the explore sheet owns the bottom there.
const DESKTOP_QUERY = "(min-width: 900px)";
function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY);
    const update = () => setDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return desktop;
}

interface AtlasShellProps {
  stateName: string;
  stateNameTe: string | null;
  stateSlug?: string;
  districtCount: number;
  templeCount: number;
  districts: DistrictWithCount[];
  initialDistrictSlug?: string | null;
  /** The view read from the page address on the server (spec 4.2). */
  initialUrlState?: AtlasUrlState;
}

const CAMERA_WRITE_DELAY_MS = 400;

function filtersFromUrl(state: AtlasUrlState): AtlasFilters {
  return {
    tradition: state.traditions,
    setting: state.settings,
    facility: state.facilities,
  };
}

function isRealState(slug: string): boolean {
  return Boolean(slug) && slug !== "all" && slug !== "pan-india";
}

function cameraFromViewport(v: MapViewport | null): MapCamera | null {
  if (!v || !v.userMoved) return null;
  return {
    lng: v.center[0],
    lat: v.center[1],
    zoom: v.zoom,
    bearing: v.bearing,
  };
}

export function AtlasShell({
  stateName,
  stateNameTe,
  stateSlug = "andhra-pradesh",
  districtCount,
  templeCount,
  districts,
  initialDistrictSlug = null,
  initialUrlState = EMPTY_ATLAS_STATE,
}: AtlasShellProps) {
  const router = useRouter();
  const { language: locale } = useLanguage();
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(
    initialDistrictSlug,
  );
  // Selection is by temple slug, which is also the map's feature id and the `p` param.
  const [selectedTemple, setSelectedTemple] = useState<string | null>(
    initialUrlState.place,
  );
  const [selectedTempleCoords, setSelectedTempleCoords] = useState<
    [number, number] | null
  >(null);
  const [hoveredTemple, setHoveredTemple] = useState<string | null>(null);
  const [urlHydrated, setUrlHydrated] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  // Details drawer is separate from selection: selecting shows the sheet card, Details opens the drawer.
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [viewport, setViewport] = useState<MapViewport | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locateRequest, setLocateRequest] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [sheetWidth, setSheetWidth] = useState(0);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("peek");
  const [exploreSummary, setExploreSummary] = useState<ExploreSummary | null>(
    null,
  );
  const { savedTempleIds: savedIds, toggleSave, removeSave } = useSavedPlaces();
  const savedTempleIds = useMemo(() => new Set(savedIds), [savedIds]);
  const [filters, setFilters] = useState<AtlasFilters>(() =>
    filtersFromUrl(initialUrlState),
  );
  // Params this phase reads and writes back unchanged (architecture, era, layers, circuit, view).
  const passThroughRef = useRef(initialUrlState);
  const [initialCamera] = useState<MapCamera | null>(initialUrlState.camera);
  // What the shell last wrote to the address; null means "whatever the address says now".
  const lastWrittenRef = useRef<{ path: string; state: AtlasUrlState } | null>(
    null,
  );
  // The first write tidies the address the page opened on (e.g. ?district=), so it replaces.
  const firstWriteRef = useRef(true);

  const handleToggleSave = useCallback(
    (templeSlug: string) => {
      toggleSave(templeSlug);
    },
    [toggleSave],
  );

  const handleRemoveSave = useCallback(
    (templeSlug: string) => {
      removeSave(templeSlug);
    },
    [removeSave],
  );

  // Read the address on mount and on back/forward. The server already parsed the same params, so
  // this only matters for history steps and for links from before the revamp (?district=).
  useEffect(() => {
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const state = parseAtlasState(params);
      passThroughRef.current = state;
      lastWrittenRef.current = null;
      setSelectedDistrict(
        districtFromPath(window.location.pathname) ||
          params.get("district") ||
          null,
      );
      setSelectedTemple(state.place);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setFilters(filtersFromUrl(state));
      setDetailsOpen(false);
    };
    syncFromLocation();
    if (window.location.hash === "#near-me") {
      setLocateRequest((n) => n + 1);
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    setUrlHydrated(true);
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  // Keep the address in step with the view (spec 4.2). A new place, filter or district is a history
  // step; panning only replaces the entry, 400 ms after the camera settles.
  const camera = cameraFromViewport(viewport);
  const cameraKey = camera
    ? serializeAtlasState({ ...EMPTY_ATLAS_STATE, camera })
    : "";
  useEffect(() => {
    if (!urlHydrated) return;
    const districtState = selectedDistrict
      ? (districts.find((d) => d.slug === selectedDistrict)?.stateSlug ??
        stateSlug)
      : stateSlug;
    const path =
      selectedDistrict && isRealState(districtState)
        ? `/${districtState}/districts/${selectedDistrict}`
        : isRealState(stateSlug)
          ? `/${stateSlug}`
          : "/";
    const next: AtlasUrlState = {
      ...passThroughRef.current,
      camera: camera,
      traditions: filters.tradition,
      settings: filters.setting,
      facilities: filters.facility,
      place: selectedTemple,
    };
    const query = serializeAtlasState(next);
    const url = `${path}${query ? `?${query}` : ""}`;
    const here = `${window.location.pathname}${window.location.search}`;
    const last = lastWrittenRef.current ?? {
      path: window.location.pathname,
      state: parseAtlasState(new URLSearchParams(window.location.search)),
    };
    const step = last.path !== path || isHistoryStep(last.state, next);
    const write = () => {
      lastWrittenRef.current = { path, state: next };
      const first = firstWriteRef.current;
      firstWriteRef.current = false;
      if (url === here) return;
      if (step && !first)
        window.history.pushState(window.history.state, "", url);
      else window.history.replaceState(window.history.state, "", url);
    };
    if (step) {
      write();
      return;
    }
    const timer = window.setTimeout(write, CAMERA_WRITE_DELAY_MS);
    return () => window.clearTimeout(timer);
    // camera is read through cameraKey so a new viewport object with the same camera writes nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    urlHydrated,
    selectedDistrict,
    selectedTemple,
    filters,
    cameraKey,
    stateSlug,
    districts,
  ]);

  const handleDistrictSelect = useCallback((districtSlug: string) => {
    startTransition(() => {
      setSelectedDistrict(districtSlug);
      setSelectedTemple(null);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setDetailsOpen(false);
    });
  }, []);

  // Map pins: select (the sheet shows the card); Details opens the drawer.
  const handleTempleSelect = useCallback((templeId: string) => {
    startTransition(() => {
      setSelectedTemple(templeId);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setDetailsOpen(false);
    });
  }, []);

  // Sheet rows and back: selection only.
  const handleSheetSelect = useCallback((temple: ExploreTemple | null) => {
    startTransition(() => {
      setSelectedTemple(temple ? getExploreTempleKey(temple) : null);
      setSelectedTempleCoords(extractTempleCoords(temple));
      setHoveredTemple(null);
      setDetailsOpen(false);
    });
  }, []);

  const handleSelectedCoords = useCallback(
    (coords: [number, number] | null) => {
      setSelectedTempleCoords((prev) => {
        if (prev === coords) return prev;
        if (prev && coords && prev[0] === coords[0] && prev[1] === coords[1])
          return prev;
        return coords;
      });
    },
    [],
  );

  const handleOpenDetails = useCallback((templeId: string) => {
    startTransition(() => {
      setSelectedTemple(templeId);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setDetailsOpen(true);
    });
  }, []);

  // Saved sheet: the user asked for this temple, so open its details.
  const handleSelectDistrictAndTemple = useCallback(
    (districtSlug: string, templeId: string) => {
      startTransition(() => {
        setSelectedDistrict(districtSlug || null);
        setSelectedTemple(templeId);
        setSelectedTempleCoords(null);
        setHoveredTemple(null);
        setDetailsOpen(true);
      });
    },
    [],
  );

  const handleBackToState = useCallback(() => {
    startTransition(() => {
      setSelectedDistrict(null);
      setSelectedTemple(null);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setDetailsOpen(false);
    });
  }, []);

  const handleCloseDrawer = useCallback(() => {
    startTransition(() => {
      setDetailsOpen(false);
    });
  }, []);

  const handleToggleFilters = useCallback(() => {
    setShowFilters((v) => !v);
    setShowSaved(false);
  }, []);

  const handleToggleSaved = useCallback(() => {
    setShowSaved((v) => !v);
    setShowFilters(false);
  }, []);

  const closeAllSheets = useCallback(() => {
    setShowFilters(false);
    setShowSaved(false);
    setDetailsOpen(false);
  }, []);

  const handleNearMe = useCallback(() => {
    closeAllSheets();
    setLocateRequest((n) => n + 1);
  }, [closeAllSheets]);

  // A temple or district in this atlas stays here; anything in another state opens that atlas.
  const inThisAtlas = useCallback(
    (hitState: string | null) =>
      !isRealState(stateSlug) || hitState === stateSlug,
    [stateSlug],
  );

  const handleShowOnMap = useCallback(
    (hit: OmniboxHit) => {
      if (!inThisAtlas(hit.stateSlug)) {
        if (hit.stateSlug)
          router.push(`/${hit.stateSlug}?p=${encodeURIComponent(hit.slug)}`);
        return;
      }
      startTransition(() => {
        if (hit.districtSlug) setSelectedDistrict(hit.districtSlug);
        setSelectedTemple(hit.slug);
        setSelectedTempleCoords(null);
        setHoveredTemple(null);
        setDetailsOpen(false);
      });
    },
    [inThisAtlas, router],
  );

  const handleFrameDistrict = useCallback(
    (hit: OmniboxHit) => {
      if (
        !inThisAtlas(hit.stateSlug) ||
        !districts.some((d) => d.slug === hit.slug)
      )
        return false;
      handleDistrictSelect(hit.slug);
      return true;
    },
    [inThisAtlas, districts, handleDistrictSelect],
  );

  const activeFilterCount =
    filters.tradition.length + filters.setting.length + filters.facility.length;
  const hasOpenMobileSheet = showFilters || showSaved || detailsOpen;
  // The tabs give way to the explore sheet at full height and while a temple is selected.
  const tabBarHidden = selectedTemple !== null || sheetSnap === "full";
  const isDesktop = useIsDesktop();
  const showTokens = activeFilterCount > 0 && !showFilters && !isDesktop;
  // Desktop state overview: the dock and routes band stack at the bottom of the map area. Measure the
  // stack so the camera centres above it; mobile has no such stack (the sheet's height covers it).
  const showDesktopBottom = isDesktop && !selectedDistrict;
  const bottomStackRef = useRef<HTMLDivElement | null>(null);
  const [bottomStackPx, setBottomStackPx] = useState(0);
  useEffect(() => {
    const el = bottomStackRef.current;
    if (!el) {
      setBottomStackPx(0);
      return;
    }
    const update = () => setBottomStackPx(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showDesktopBottom]);
  const mapPadding = useMemo<MapPadding>(
    // On phones the search bar (and the filter tokens under it) float over the map's top edge.
    // On desktop the filter tokens live inside the left ExploreSheet header.
    () => ({
      top: sheetWidth > 0 ? 0 : showTokens ? 112 : 72,
      right: 0,
      bottom: sheetHeight + bottomStackPx,
      left: sheetWidth,
    }),
    [sheetHeight, sheetWidth, bottomStackPx, showTokens],
  );

  const handleRouteSelect = useCallback(
    (route: SacredRoute) => {
      handleDistrictSelect(route.districtSlug);
      handleTempleSelect(route.firstTempleId);
    },
    [handleDistrictSelect, handleTempleSelect],
  );

  const handleFilterChange = useCallback(
    (category: FilterCategory, value: string) => {
      setFilters((prev) => {
        const current = prev[category];
        const next = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        return { ...prev, [category]: next };
      });
    },
    [],
  );

  const handleClearFilters = useCallback(() => {
    setFilters({ tradition: [], setting: [], facility: [] });
  }, []);

  // A state switch keeps the filters (spec 8.3) and drops the place and camera.
  const handleSelectState = useCallback(
    (slug: string) => {
      setShowFilters(false);
      const query = serializeAtlasState({
        ...EMPTY_ATLAS_STATE,
        traditions: filters.tradition,
        settings: filters.setting,
        facilities: filters.facility,
      });
      const path = slug === "all" ? "/" : `/${slug}`;
      router.push(`${path}${query ? `?${query}` : ""}`);
    },
    [filters, router],
  );

  // Correctly match by slug or ID
  const selectedDistrictData = selectedDistrict
    ? (districts.find(
        (d) => d.slug === selectedDistrict || d.id === selectedDistrict,
      ) ?? null)
    : null;

  // 36-state wiring: deduplicated once per browser session via module-level promise
  const [indiaStates, setIndiaStates] = useState(FALLBACK_INDIA_STATES);
  useEffect(() => {
    let cancelled = false;
    loadIndiaStatesOnce().then((merged) => {
      if (!cancelled && merged) setIndiaStates(merged);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={`atlas-root app ${selectedDistrict ? "is-district" : ""}`}>
      <SiteHeader
        variant="atlas"
        omnibox={{
          onShowOnMap: handleShowOnMap,
          onFrameDistrict: handleFrameDistrict,
          trailing: (
            <FiltersControl
              count={activeFilterCount}
              open={showFilters}
              onToggle={handleToggleFilters}
              locale={locale}
            />
          ),
        }}
        onSavedClick={handleToggleSaved}
        savedOpen={showSaved}
      />

      <div className="map-area">
        {showTokens && (
          <FilterTokens
            className="atlas-tokens"
            filters={filters}
            onRemove={handleFilterChange}
            onClear={handleClearFilters}
            locale={locale}
          />
        )}

        {showFilters && (
          <FiltersSheet
            open={showFilters}
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={handleClearFilters}
            onClose={() => setShowFilters(false)}
            locale={locale}
            stateSlug={stateSlug}
            states={indiaStates}
            onSelectState={handleSelectState}
          />
        )}

        {showSaved && (
          <SavedSheet
            open={showSaved}
            onClose={() => setShowSaved(false)}
            savedTempleIds={savedTempleIds}
            onSelectTemple={handleSelectDistrictAndTemple}
            onRemoveSave={handleRemoveSave}
            locale={locale}
          />
        )}

        {/* No-JS fallback: the survey map and district links are server-rendered. */}
        {!selectedDistrict && (
          <noscript>
            <div className="atlas-noscript">
              <div className="atlas-noscript-map">
                <IndiaSurveyMap
                  variant="full"
                  title="Districts with published temples"
                  cluster={30}
                  labels
                  pins={districtSurveyPins(districts, stateSlug)}
                />
              </div>
              <section
                className="atlas-noscript-list"
                aria-labelledby="atlas-noscript-title"
              >
                <span className="eyebrow">
                  {stateSlug === "all"
                    ? "Bharat Kshetra · Living Sacred Atlas of India"
                    : `Bharat Kshetra · ${stateName} Sacred Geography`}
                </span>
                <h1 id="atlas-noscript-title">
                  {stateSlug === "all"
                    ? "Explore National Sacred Geography"
                    : `Explore ${stateName}`}
                </h1>
                <p>
                  {`${templeCount.toLocaleString()} documented sacred shrines across ${districtCount.toLocaleString()} districts. Pins mark districts with published temples. The list below links to each district.`}
                </p>
                <ul className="atlas-noscript-districts">
                  {districts.map((d) => {
                    const href = districtHref(d.stateSlug ?? stateSlug, d.slug);
                    const inner = (
                      <>
                        <span className="atlas-noscript-name">
                          {d.nameEn}
                          {d.nameTe ? (
                            <span className="atlas-noscript-native">
                              {d.nameTe}
                            </span>
                          ) : null}
                        </span>
                        <span className="atlas-noscript-count">
                          {`${d.templeCount.toLocaleString()} ${d.templeCount === 1 ? "temple" : "temples"}`}
                        </span>
                      </>
                    );
                    return (
                      <li key={d.id}>
                        {href ? (
                          <a href={href}>{inner}</a>
                        ) : (
                          <span className="atlas-noscript-row">{inner}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </noscript>
        )}

        <AtlasMap
          districts={districts}
          selectedDistrict={selectedDistrict}
          selectedTemple={selectedTemple}
          selectedTempleCoords={selectedTempleCoords}
          hoveredTemple={hoveredTemple}
          onDistrictSelect={handleDistrictSelect}
          onTempleSelect={handleTempleSelect}
          onResetView={handleBackToState}
          filters={filters}
          stateSlug={stateSlug}
          onViewportChange={setViewport}
          onUserLocation={setUserLocation}
          padding={mapPadding}
          initialCamera={initialCamera}
          locateRequest={locateRequest}
        />

        <ExploreSheet
          viewport={viewport}
          userLocation={userLocation}
          filters={filters}
          locale={locale}
          stateName={locale === "te" ? stateNameTe || stateName : stateName}
          stateSlug={stateSlug}
          district={
            selectedDistrictData
              ? {
                  slug: selectedDistrictData.slug,
                  nameEn: selectedDistrictData.nameEn,
                  nameTe: selectedDistrictData.nameTe,
                }
              : null
          }
          onBackToState={handleBackToState}
          selectedTempleId={selectedTemple}
          onSelect={handleSheetSelect}
          onSelectedCoords={handleSelectedCoords}
          onHover={setHoveredTemple}
          onOpenDetails={handleOpenDetails}
          onRemoveFilter={handleFilterChange}
          onClearFilters={handleClearFilters}
          onSummaryChange={setExploreSummary}
          onHeightChange={setSheetHeight}
          onWidthChange={setSheetWidth}
          onSnapChange={setSheetSnap}
          tabBarVisible={!tabBarHidden}
          showRoutes={stateSlug === "all" || stateSlug === "andhra-pradesh"}
          onRouteSelect={handleRouteSelect}
        />

        {showDesktopBottom && (
          <div className="map-bottom-desktop" ref={bottomStackRef}>
            <MapDock
              districtCount={
                activeFilterCount > 0 && exploreSummary !== null
                  ? exploreSummary.districtCount
                  : districtCount
              }
              templeCount={
                activeFilterCount > 0 && exploreSummary !== null
                  ? exploreSummary.count
                  : templeCount
              }
              templeCountHasMore={
                activeFilterCount > 0 && exploreSummary !== null
                  ? exploreSummary.hasMore
                  : false
              }
              filtered={activeFilterCount > 0 && exploreSummary !== null}
              locale={locale}
              stateName={stateName}
              stateNameTe={stateNameTe}
              showChoropleth={stateSlug === "andhra-pradesh"}
            />
            <RouteBand
              stateSlug={stateSlug}
              stateName={
                locale === "te" && stateNameTe ? stateNameTe : stateName
              }
              templeCount={templeCount}
              districtCount={districtCount}
              locale={locale}
              onDistrictSelect={handleDistrictSelect}
              onTempleSelect={handleTempleSelect}
            />
          </div>
        )}

        {/* Mobile dimmed backdrop behind active bottom sheet */}
        {hasOpenMobileSheet && (
          <div
            className="mobile-scrim"
            onClick={closeAllSheets}
            aria-hidden="true"
          />
        )}

        {detailsOpen && selectedTemple !== null && (
          <TempleDrawer
            templeId={selectedTemple}
            open={true}
            onClose={handleCloseDrawer}
            locale={locale}
            savedTempleIds={savedTempleIds}
            onToggleSave={handleToggleSave}
          />
        )}
      </div>

      <SiteTabs
        onNearMe={handleNearMe}
        onSavedClick={handleToggleSaved}
        savedOpen={showSaved}
        hidden={tabBarHidden}
      />
    </div>
  );
}

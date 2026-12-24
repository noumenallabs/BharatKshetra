"use client";
// Grid shell: .app{display:grid; grid-template-rows:64px 1fr; min-height:100dvh}. On phones the
// header floats over the map (spec 4.3) and the shared bottom tabs replace the old tab bar.

import {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useSyncExternalStore,
  startTransition,
} from "react";
import { useRouter } from "next/navigation";
import styles from "./atlas-layout.module.css";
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
import type { DistrictSummaryRow } from "@/lib/repositories/geography-repository";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { IndiaSurveyMap, type SurveyPin } from "./india-survey-map";
import type { MapPadding, MapViewport, UserLocation } from "./atlas-map";
import {
  FALLBACK_INDIA_STATES,
  type StateOption as IndiaStateOption,
} from "@/lib/atlas/india-states";
import { extractTempleCoords, getExploreTempleKey } from "@/lib/atlas/map-sync";
import {
  parseCircuitOverlayPayload,
  type CircuitOverlayState,
} from "@/lib/atlas/circuit-overlay";
import { CircuitBanner } from "./circuit-banner";
import {
  parseRiverFollowPayload,
  type RiverFollowState,
} from "@/lib/atlas/river-follow";
import { getSacredRiver } from "@/lib/geo/sacred-rivers";
import { RiverChip } from "./river-chip";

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
  loading: () => <div className={styles.mapLoading}>Loading map…</div>,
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
  districts: DistrictSummaryRow[],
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

type StateOption = IndiaStateOption;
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
        FALLBACK_INDIA_STATES[0],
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
  districts: DistrictSummaryRow[];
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
    openNow: Boolean(state.openNow),
  };
}

const emptySubscribe = () => () => {};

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
  const [activeCircuitSlug, setActiveCircuitSlug] = useState<string | null>(
    initialUrlState.circuit,
  );
  const [circuitOverlayState, setCircuitOverlayState] =
    useState<CircuitOverlayState>(() =>
      initialUrlState.circuit
        ? { status: "loading", slug: initialUrlState.circuit }
        : { status: "idle" },
    );
  const [circuitRetryNonce, setCircuitRetryNonce] = useState(0);
  // Followed sacred river (spec 5.17), by slug; the `r` param.
  const [activeRiverSlug, setActiveRiverSlug] = useState<string | null>(
    initialUrlState.river ?? null,
  );
  const [riverState, setRiverState] = useState<RiverFollowState>(() =>
    initialUrlState.river
      ? { status: "loading", slug: initialUrlState.river }
      : { status: "idle" },
  );
  const [preserveCameraOnCircuitLoad, setPreserveCameraOnCircuitLoad] =
    useState<boolean>(initialUrlState.camera !== null);
  const [mapFallbackMode, setMapFallbackMode] = useState(false);
  const [circuitBannerHeight, setCircuitBannerHeight] = useState(0);
  const [selectedTempleCoords, setSelectedTempleCoords] = useState<
    [number, number] | null
  >(null);
  const [hoveredTemple, setHoveredTemple] = useState<string | null>(null);
  const urlHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [didSyncInitialUrl, setDidSyncInitialUrl] = useState(false);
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
  // Params this phase reads and writes back unchanged (architecture, era, layers, view).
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

  // Reconcile client-only URL state (?district=, #near-me) once post-hydration during render
  // so SSR and initial hydration match, without calling setState synchronously inside useEffect.
  if (urlHydrated && !didSyncInitialUrl) {
    setDidSyncInitialUrl(true);
    const params = new URLSearchParams(window.location.search);
    const state = parseAtlasState(params);
    const nextDistrict =
      districtFromPath(window.location.pathname) ||
      params.get("district") ||
      null;
    if (nextDistrict !== selectedDistrict) {
      setSelectedDistrict(nextDistrict);
    }
    if (state.place !== selectedTemple) {
      setSelectedTemple(state.place);
    }
    if (state.circuit !== activeCircuitSlug) {
      setActiveCircuitSlug(state.circuit);
    }
    if ((state.river ?? null) !== activeRiverSlug) {
      setActiveRiverSlug(state.river ?? null);
    }
    if ((state.camera !== null) !== preserveCameraOnCircuitLoad) {
      setPreserveCameraOnCircuitLoad(state.camera !== null);
    }
    setFilters(filtersFromUrl(state));
    if (window.location.hash === "#near-me") {
      setLocateRequest((n) => n + 1);
    }
  }

  // Sync passThroughRef, tidy #near-me hash, and listen to back/forward history steps.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    passThroughRef.current = parseAtlasState(params);
    lastWrittenRef.current = null;
    if (window.location.hash === "#near-me") {
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    const syncFromLocation = () => {
      const nextParams = new URLSearchParams(window.location.search);
      const state = parseAtlasState(nextParams);
      passThroughRef.current = state;
      lastWrittenRef.current = null;
      setSelectedDistrict(
        districtFromPath(window.location.pathname) ||
          nextParams.get("district") ||
          null,
      );
      setSelectedTemple(state.place);
      setActiveCircuitSlug(state.circuit);
      setActiveRiverSlug(state.river ?? null);
      setPreserveCameraOnCircuitLoad(state.camera !== null);
      setSelectedTempleCoords(null);
      setHoveredTemple(null);
      setFilters(filtersFromUrl(state));
      setDetailsOpen(false);
    };
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  // Fetch active circuit details and ordered stops with abort handling on slug change or unmount.
  useEffect(() => {
    if (!activeCircuitSlug) return;
    const controller = new AbortController();

    fetch(`/api/v1/routes/${encodeURIComponent(activeCircuitSlug)}`, {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 404) {
            setCircuitOverlayState({
              status: "error",
              slug: activeCircuitSlug,
              errorKind: "not-found",
              message: `Sacred route '${activeCircuitSlug}' was not found.`,
            });
            return;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        const json = await res.json();
        if (controller.signal.aborted) return;
        const parsed = parseCircuitOverlayPayload(json, activeCircuitSlug);
        if (!parsed) {
          setCircuitOverlayState({
            status: "error",
            slug: activeCircuitSlug,
            errorKind: "network",
            message: "Invalid circuit payload.",
          });
          return;
        }
        setCircuitOverlayState({
          status: "ready",
          slug: activeCircuitSlug,
          circuit: parsed,
        });
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setCircuitOverlayState({
          status: "error",
          slug: activeCircuitSlug,
          errorKind: "network",
          message: err instanceof Error ? err.message : "Network error",
        });
      });

    return () => {
      controller.abort();
    };
  }, [activeCircuitSlug, circuitRetryNonce]);

  // Fetch the followed river's temples (source to mouth) with the active filters.
  const riverFilterKey = [
    filters.tradition.join(","),
    filters.setting.join(","),
    filters.facility.join(","),
  ].join("|");
  useEffect(() => {
    if (!activeRiverSlug) return;
    const controller = new AbortController();
    const qs = new URLSearchParams();
    for (const v of filters.tradition) qs.append("tradition", v);
    for (const v of filters.setting) qs.append("setting", v);
    for (const v of filters.facility) qs.append("facility", v);
    const query = qs.toString();
    fetch(
      `/api/v1/rivers/${encodeURIComponent(activeRiverSlug)}${query ? `?${query}` : ""}`,
      { headers: { accept: "application/json" }, signal: controller.signal },
    )
      .then(async (res) => {
        if (res.status === 404) {
          setRiverState({
            status: "error",
            slug: activeRiverSlug,
            errorKind: "not-found",
          });
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (controller.signal.aborted) return;
        const follow = parseRiverFollowPayload(json);
        setRiverState(
          follow
            ? { status: "ready", slug: activeRiverSlug, follow }
            : { status: "error", slug: activeRiverSlug, errorKind: "network" },
        );
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setRiverState({
          status: "error",
          slug: activeRiverSlug,
          errorKind: "network",
        });
      });
    return () => controller.abort();
    // filters are read through riverFilterKey so an equal filter object refetches nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRiverSlug, riverFilterKey]);

  const effectiveRiverState = useMemo<RiverFollowState>(() => {
    if (!activeRiverSlug) return { status: "idle" };
    if (riverState.status !== "idle" && riverState.slug === activeRiverSlug) {
      return riverState;
    }
    return { status: "loading", slug: activeRiverSlug };
  }, [activeRiverSlug, riverState]);
  const activeRiver =
    effectiveRiverState.status === "ready" ? effectiveRiverState.follow : null;

  const effectiveCircuitOverlayState = useMemo<CircuitOverlayState>(() => {
    if (!activeCircuitSlug) return { status: "idle" };
    if (
      circuitOverlayState.status !== "idle" &&
      circuitOverlayState.slug === activeCircuitSlug
    ) {
      return circuitOverlayState;
    }
    return { status: "loading", slug: activeCircuitSlug };
  }, [activeCircuitSlug, circuitOverlayState]);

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
      openNow: Boolean(filters.openNow),
      place: selectedTemple,
      circuit: activeCircuitSlug,
      river: activeRiverSlug,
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
    activeCircuitSlug,
    activeRiverSlug,
    filters,
    cameraKey,
    stateSlug,
    districts,
  ]);

  const handleDistrictSelect = useCallback((districtSlug: string) => {
    startTransition(() => {
      // Opening a district leaves the followed river.
      setActiveRiverSlug(null);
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

  // Nearby temple clicked inside TempleDrawer: switch drawer in place & highlight on map.
  const handleSwitchDrawerTemple = useCallback(
    (templeSlug: string, coords?: [number, number] | null) => {
      startTransition(() => {
        setSelectedTemple(templeSlug);
        setSelectedTempleCoords(coords ?? null);
        setHoveredTemple(null);
        setDetailsOpen(true);
      });
    },
    [],
  );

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

  const handleDismissCircuit = useCallback(() => {
    // Ensure dismissing the circuit always pushes a history step so browser Back restores it.
    firstWriteRef.current = false;
    setPreserveCameraOnCircuitLoad(false);
    setActiveCircuitSlug(null);
  }, []);

  // Tap a sacred river: follow it. One overlay at a time, so a circuit or district closes.
  const handleRiverSelect = useCallback((riverSlug: string) => {
    startTransition(() => {
      setActiveCircuitSlug(null);
      setSelectedDistrict(null);
      setSelectedTemple(null);
      setSelectedTempleCoords(null);
      setDetailsOpen(false);
      setActiveRiverSlug(riverSlug);
    });
  }, []);

  const handleStopRiver = useCallback(() => {
    firstWriteRef.current = false;
    setActiveRiverSlug(null);
  }, []);

  const handleRetryCircuit = useCallback(() => {
    if (activeCircuitSlug) {
      setCircuitOverlayState({ status: "loading", slug: activeCircuitSlug });
    }
    setCircuitRetryNonce((n) => n + 1);
  }, [activeCircuitSlug]);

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
    filters.tradition.length +
    filters.setting.length +
    filters.facility.length +
    (filters.openNow ? 1 : 0);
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
    const mql = window.matchMedia(DESKTOP_QUERY);
    mql.addEventListener("change", update);
    return () => {
      ro.disconnect();
      mql.removeEventListener("change", update);
    };
  }, [showDesktopBottom]);
  const mapPadding = useMemo<MapPadding>(
    // On phones the search bar (and the filter tokens under it) float over the map's top edge.
    // On desktop the filter tokens live inside the left ExploreSheet header.
    () => {
      const baseTop = sheetWidth > 0 ? 0 : showTokens ? 112 : 72;
      const bannerTop = circuitBannerHeight > 0 ? circuitBannerHeight + 16 : 0;
      return {
        top: baseTop + bannerTop,
        right: 0,
        bottom: sheetHeight + bottomStackPx,
        left: sheetWidth,
      };
    },
    [sheetHeight, sheetWidth, bottomStackPx, showTokens, circuitBannerHeight],
  );

  const handleRouteSelect = useCallback(
    (route: SacredRoute) => {
      if (route.districtSlug && route.firstTempleId) {
        handleDistrictSelect(route.districtSlug);
        handleTempleSelect(route.firstTempleId);
      } else if (route.slug) {
        router.push(`/circuits/${route.slug}`);
      }
    },
    [handleDistrictSelect, handleTempleSelect, router],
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

  const handleOpenNowChange = useCallback((openNow: boolean) => {
    setFilters((prev) => ({ ...prev, openNow }));
  }, []);

  const handleRemoveOpenNow = useCallback(() => {
    setFilters((prev) => ({ ...prev, openNow: false }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({ tradition: [], setting: [], facility: [], openNow: false });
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
        openNow: Boolean(filters.openNow),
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
    <div className={`atlas-root ${styles.app}`}>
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

      <div className={styles.mapArea}>
        {showTokens && (
          <FilterTokens
            className={styles.atlasTokens}
            filters={filters}
            onRemove={handleFilterChange}
            onRemoveOpenNow={handleRemoveOpenNow}
            onClear={handleClearFilters}
            locale={locale}
          />
        )}

        {activeRiverSlug && (
          <RiverChip
            state={effectiveRiverState}
            pendingName={getSacredRiver(activeRiverSlug)?.nameEn ?? null}
            locale={locale}
            hasFilterTokens={showTokens}
            onDismiss={handleStopRiver}
          />
        )}

        {activeCircuitSlug && (
          <CircuitBanner
            state={effectiveCircuitOverlayState}
            locale={locale}
            mapFallbackMode={mapFallbackMode}
            hasFilterTokens={showTokens}
            onDismiss={handleDismissCircuit}
            onRetry={handleRetryCircuit}
            onHeightChange={setCircuitBannerHeight}
          />
        )}

        {showFilters && (
          <FiltersSheet
            open={showFilters}
            filters={filters}
            onFilterChange={handleFilterChange}
            onOpenNowChange={handleOpenNowChange}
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
            <div className={styles.atlasNoscript}>
              <div className={styles.atlasNoscriptMap}>
                <IndiaSurveyMap
                  variant="full"
                  title="Districts with published temples"
                  cluster={30}
                  labels
                  pins={districtSurveyPins(districts, stateSlug)}
                />
              </div>
              <section
                className={styles.atlasNoscriptList}
                aria-labelledby="atlas-noscript-title"
              >
                <span className={styles.atlasNoscriptEyebrow}>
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
                <ul className={styles.atlasNoscriptDistricts}>
                  {districts.map((d) => {
                    const href = districtHref(d.stateSlug ?? stateSlug, d.slug);
                    const inner = (
                      <>
                        <span className={styles.atlasNoscriptName}>
                          {d.nameEn}
                          {d.nameTe ? (
                            <span className={styles.atlasNoscriptNative}>
                              {d.nameTe}
                            </span>
                          ) : null}
                        </span>
                        <span className={styles.atlasNoscriptCount}>
                          {`${d.templeCount.toLocaleString()} ${d.templeCount === 1 ? "temple" : "temples"}`}
                        </span>
                      </>
                    );
                    return (
                      <li key={d.id}>
                        {href ? (
                          <a href={href}>{inner}</a>
                        ) : (
                          <span className={styles.atlasNoscriptRow}>
                            {inner}
                          </span>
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
          activeCircuit={
            effectiveCircuitOverlayState.status === "ready"
              ? effectiveCircuitOverlayState.circuit
              : null
          }
          preserveCameraOnCircuitLoad={preserveCameraOnCircuitLoad}
          onMapFallbackChange={setMapFallbackMode}
          activeRiver={activeRiver}
          followedRiverSlug={activeRiverSlug}
          onRiverSelect={handleRiverSelect}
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
          onRemoveOpenNow={handleRemoveOpenNow}
          onClearFilters={handleClearFilters}
          onSummaryChange={setExploreSummary}
          onHeightChange={setSheetHeight}
          onWidthChange={setSheetWidth}
          onSnapChange={setSheetSnap}
          tabBarVisible={!tabBarHidden}
          showRoutes={stateSlug === "all" || stateSlug === "andhra-pradesh"}
          onRouteSelect={handleRouteSelect}
          river={activeRiver}
          onStopRiver={handleStopRiver}
        />

        {showDesktopBottom && (
          <div className={styles.mapBottomDesktop} ref={bottomStackRef}>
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
              desktopStacked
            />
            <RouteBand
              stateSlug={stateSlug}
              stateName={
                locale === "te" && stateNameTe ? stateNameTe : stateName
              }
              templeCount={templeCount}
              districtCount={districtCount}
              locale={locale}
              desktopStacked
              onDistrictSelect={handleDistrictSelect}
              onTempleSelect={handleTempleSelect}
            />
          </div>
        )}

        {detailsOpen && selectedTemple !== null && (
          <TempleDrawer
            templeId={selectedTemple}
            open={true}
            onClose={handleCloseDrawer}
            locale={locale}
            savedTempleIds={savedTempleIds}
            onToggleSave={handleToggleSave}
            onSelectTemple={handleSwitchDrawerTemple}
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

"use client";

// Explore sheet: the list/detail panel that always reflects what the map shows.
// Mobile (<900px): bottom sheet with peek / half / full snap points, dragged with pointer events.
// Desktop (>=900px): fixed 380px left panel. Layout is CSS-driven (see "/* Explore sheet */" in atlas.css).

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import useSWR from "swr";
import { Glyph, type GlyphName } from "@/components/glyphs/glyph";
import { TeluguText } from "@/components/ui/telugu-text";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import type { MapViewport, UserLocation } from "./atlas-map";
import { formatDistance, haversineKm } from "@/lib/geo/distance";
import { buildSingleStopDirectionsUrl } from "@/lib/geo/google-maps";
import { useLiveRoutes, type SacredRoute } from "./route-band";
import { fetchTempleRecord } from "@/lib/domain/public-display";
import { extractTempleCoords, getExploreTempleKey } from "@/lib/atlas/map-sync";
import { buildTemplesListUrl } from "@/lib/atlas/tile-filters";
import type { FilterCategory } from "@/lib/atlas/filter-options";
import { FilterTokens } from "./filters-control";
import { LiveStatusPill } from "@/components/visit/live-status-pill";
import { useMinuteClock } from "@/components/visit/use-minute-clock";
import {
  formatVerifiedShortDate,
  isOpenNow,
  type ScheduleExceptionInput,
  type ScheduleWindowInput,
} from "@/lib/visit/freshness";
import { detectLocalLang } from "@/lib/i18n/local-script";
import {
  groupRiverStretches,
  riverSummaryLine,
  type RiverFollow,
} from "@/lib/atlas/river-follow";
import { RiverStrip } from "./river-strip";
import styles from "./explore-sheet.module.css";

export type SheetSnap = "peek" | "half" | "full";

export interface ExploreSchedule {
  timezone: string;
  verificationStatus: "verified" | "stale" | "disputed" | "unknown";
  verifiedAt: string | null;
  expiresAt: string | null;
  weekly: ScheduleWindowInput[];
  exceptions: ScheduleExceptionInput[];
}

export interface ExploreTemple {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
  nameLocalLang: string | null;
  locality: string;
  tradition: string;
  traditionSlug: string | null;
  setting: string | null;
  settingSlugs: string[];
  features: string[];
  districtSlug: string;
  districtName: string;
  districtNameTe: string | null;
  lat: number | null;
  lng: number | null;
  /** Owning state, when known (list items do not carry it; the detail payload does). */
  stateSlug: string | null;
  /** Evidence tier from the detail payload; null until it has loaded. */
  evidenceTier: EvidenceTier | null;
  /** Schedule verification status from list/detail payload. */
  scheduleStatus: "verified" | "stale" | "disputed" | "unknown";
  /** Compact schedule payload for live IST status evaluation. */
  schedule: ExploreSchedule | null;
}

export type EvidenceTier =
  "source_attributed" | "community_attributed" | "governed";

export interface ExploreFilters {
  tradition: string[];
  setting: string[];
  facility: string[];
  openNow?: boolean;
}

export interface ExploreSummary {
  count: number;
  hasMore: boolean;
  districtCount: number;
}

export interface ExploreSheetProps {
  viewport: MapViewport | null;
  userLocation: UserLocation | null;
  filters: ExploreFilters;
  locale: "en" | "te";
  stateName: string;
  /** Current state slug ("all" or "pan-india" when unscoped). */
  stateSlug?: string;
  /** Selected district, if any: shown as context in the sheet header with a way back to the state. */
  district: { slug: string; nameEn: string; nameTe: string | null } | null;
  onBackToState: () => void;
  selectedTempleId: string | null;
  /** Row tap (or back, with null). Selection only; the shell decides whether details open. */
  onSelect: (temple: ExploreTemple | null) => void;
  /** Reports resolved `[lng, lat]` for the active `selectedTempleId` (e.g. `?p=<slug>` deep links). */
  onSelectedCoords?: (coords: [number, number] | null) => void;
  onHover?: (templeId: string | null) => void;
  onOpenDetails: (templeId: string) => void;
  onRemoveFilter?: (category: FilterCategory, value: string) => void;
  onRemoveOpenNow?: () => void;
  onClearFilters?: () => void;
  /** Reports the current list count & distinct district count for the map status dock. */
  onSummaryChange?: (summary: ExploreSummary | null) => void;
  /** Visible height in px the map should keep clear at the bottom (0 on desktop). */
  onHeightChange?: (px: number) => void;
  /** Width in px the map should keep clear at the left (380 on desktop, 0 on mobile). */
  onWidthChange?: (px: number) => void;
  onSnapChange?: (snap: SheetSnap) => void;
  /** Whether the mobile tab bar is on screen; the sheet then sits above it. */
  tabBarVisible?: boolean;
  /** Mobile browse state: show the sacred routes row above the list. Set false outside AP-curated states. */
  showRoutes?: boolean;
  /** Mobile routes row tap: the shell selects the route's district and first temple. */
  onRouteSelect?: (route: SacredRoute) => void;
  /** Followed sacred river (spec 5.17): the list becomes its temples, source to mouth. */
  river?: RiverFollow | null;
  onStopRiver?: () => void;
}

// ── Constants ───────────────────────────────────────────────────────────────

const PEEK_PX = 132;
const HEADER_OFFSET_PX = 72; // floating mobile header above the sheet's full height
const TAB_BAR_PX = 56;
const DESKTOP_WIDTH_PX = 380;
const DESKTOP_QUERY = "(min-width: 900px)";
// The whole-country view fits at about z3.7 on desktop and z3.2 on a phone: list there too (the API
// caps it at LIST_LIMIT). Keep this at the map's minimum zoom, or the phone overview loses its list.
const ZOOM_LIST_MIN = 2.8;
const LIST_LIMIT = 60;
const DRAG_THRESHOLD_PX = 6;
const FLICK_VELOCITY = 0.5; // px per ms
const SNAP_ORDER: SheetSnap[] = ["peek", "half", "full"];

// One-line evidence statement for the selected card. Colours are the evidence tokens.
const EVIDENCE_LINES: Record<
  EvidenceTier,
  { glyph: GlyphName; color: string; textEn: string; textTe: ReactNode }
> = {
  governed: {
    glyph: "scholarship",
    color: "var(--color-ev-scholarship)",
    textEn: "Editorially reviewed",
    textTe: <TeluguText>సంపాదకీయ సమీక్షించబడింది</TeluguText>,
  },
  source_attributed: {
    glyph: "inscription",
    color: "var(--color-ev-inscription)",
    textEn: "Source attributed",
    textTe: <TeluguText>ఆధార సహితం</TeluguText>,
  },
  community_attributed: {
    glyph: "tradition",
    color: "var(--color-ev-tradition)",
    textEn: "Community pin — not yet reviewed",
    textTe: <TeluguText>సమాజ గుర్తు — ఇంకా సమీక్షించబడలేదు</TeluguText>,
  },
};

function snapHeight(snap: SheetSnap, vh: number): number {
  if (snap === "peek") return PEEK_PX;
  if (snap === "half") return Math.round(vh * 0.52);
  return Math.max(vh - HEADER_OFFSET_PX, PEEK_PX + 40);
}

function nearestSnap(h: number, vh: number): SheetSnap {
  let best: SheetSnap = "peek";
  let bestDelta = Number.POSITIVE_INFINITY;
  for (const s of SNAP_ORDER) {
    const delta = Math.abs(snapHeight(s, vh) - h);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = s;
    }
  }
  return best;
}

// ── Data normalisation (list item and detail share the same core fields) ────

type RawTemple = Record<string, any>;

function toCoord(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeTemple(
  raw: RawTemple | null | undefined,
): ExploreTemple | null {
  if (!raw || raw.id === undefined || raw.id === null) return null;
  const loc: RawTemple = raw.location ?? {};
  const traditions: RawTemple[] = Array.isArray(raw.traditions)
    ? raw.traditions
    : [];
  const primaryTrad = traditions.find((x) => x.primary) ?? traditions[0];
  const tradition =
    typeof raw.tradition === "string" && raw.tradition.trim()
      ? raw.tradition.trim()
      : String(primaryTrad?.name ?? "Unknown");
  const settingsArr: unknown[] = Array.isArray(raw.settings)
    ? raw.settings
    : [];
  const settingNames = settingsArr.map((s) =>
    typeof s === "string" ? s : String((s as RawTemple)?.name ?? ""),
  );
  const settingSlugs: string[] = Array.isArray(raw.settingSlugs)
    ? raw.settingSlugs.map(String)
    : settingsArr
        .map((s) =>
          typeof s === "string" ? s : String((s as RawTemple)?.slug ?? ""),
        )
        .filter(Boolean);
  const features: string[] = Array.isArray(raw.features)
    ? raw.features.map((f: unknown) =>
        typeof f === "string" ? f : String((f as RawTemple)?.slug ?? ""),
      )
    : [];
  const name = String(raw.name?.primary ?? raw.name_en ?? raw.slug ?? raw.id);
  const evidenceTier = normalizeTier(raw.evidenceTier ?? raw.evidence_tier);
  const rawSchedule = raw.schedule ?? null;
  const rawSchedStatus = String(
    rawSchedule?.verificationStatus ??
      rawSchedule?.verification_status ??
      raw.scheduleStatus ??
      "unknown",
  ).toLowerCase();
  const scheduleStatus: ExploreTemple["scheduleStatus"] =
    rawSchedStatus === "verified" ||
    rawSchedStatus === "stale" ||
    rawSchedStatus === "disputed"
      ? rawSchedStatus
      : "unknown";
  const weeklyRaw: unknown[] = Array.isArray(rawSchedule?.weekly)
    ? rawSchedule.weekly
    : Array.isArray(rawSchedule?.windows)
      ? rawSchedule.windows
      : [];
  const weekly: ScheduleWindowInput[] = weeklyRaw
    .filter((w): w is RawTemple => Boolean(w && typeof w === "object"))
    .map((w) => ({
      dayOfWeek: Number(w.dayOfWeek ?? w.day_of_week ?? 1),
      opensAt: String(w.opensAt ?? w.opens_at ?? ""),
      closesAt: String(w.closesAt ?? w.closes_at ?? ""),
      label: String(w.label ?? "general"),
    }))
    .filter((w) => Boolean(w.opensAt && w.closesAt));
  const exceptionsRaw: unknown[] = Array.isArray(rawSchedule?.exceptions)
    ? rawSchedule.exceptions
    : [];
  const exceptions: ScheduleExceptionInput[] = exceptionsRaw
    .filter((ex): ex is RawTemple => Boolean(ex && typeof ex === "object"))
    .map((ex) => ({
      startsAt: String(ex.startsAt ?? ex.starts_at ?? ""),
      endsAt: String(ex.endsAt ?? ex.ends_at ?? ""),
      status: String(ex.status ?? "closed"),
    }))
    .filter((ex) => Boolean(ex.startsAt && ex.endsAt));
  const schedule: ExploreSchedule | null =
    evidenceTier !== "community_attributed" && rawSchedule
      ? {
          timezone: String(rawSchedule.timezone ?? "Asia/Kolkata"),
          verificationStatus: scheduleStatus,
          verifiedAt: rawSchedule.verifiedAt ?? rawSchedule.verified_at ?? null,
          expiresAt: rawSchedule.expiresAt ?? rawSchedule.expires_at ?? null,
          weekly,
          exceptions,
        }
      : null;

  const stateSlugVal =
    typeof (raw.state?.slug ?? raw.stateSlug) === "string"
      ? String(raw.state?.slug ?? raw.stateSlug)
      : null;
  const localName: string | null =
    raw.name?.local ?? raw.name_local ?? raw.name_te ?? null;
  const localLang: string | null = localName
    ? (raw.name?.localLang ??
      raw.name_local_lang ??
      detectLocalLang(localName, stateSlugVal))
    : null;

  return {
    id: String(raw.id),
    slug: String(raw.slug ?? raw.id),
    name,
    nameTe: localName,
    nameLocalLang: localLang,
    locality: String(raw.locality?.en ?? raw.locality ?? raw.locality_en ?? ""),
    tradition: tradition.toLowerCase() === "unknown" ? "" : tradition,
    traditionSlug: raw.traditionSlug ?? primaryTrad?.slug ?? null,
    setting: settingNames[0] || null,
    settingSlugs,
    features,
    districtSlug: String(raw.district?.slug ?? ""),
    districtName: String(raw.district?.name ?? raw.districtName ?? ""),
    districtNameTe: raw.district?.localName ?? raw.district?.name_te ?? null,
    lat: toCoord(loc.latitude ?? raw.latitude ?? raw.lat),
    lng: toCoord(loc.longitude ?? raw.longitude ?? raw.lng),
    stateSlug: stateSlugVal,
    evidenceTier,
    scheduleStatus,
    schedule,
  };
}

function normalizeTier(v: unknown): EvidenceTier | null {
  return v === "source_attributed" ||
    v === "community_attributed" ||
    v === "governed"
    ? v
    : null;
}

const fetcher = (url: string) =>
  fetch(url, { headers: { accept: "application/json" } }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

const r3 = (n: number) => n.toFixed(3);

// ── Hooks ───────────────────────────────────────────────────────────────────

// Null until the first client render: the server cannot know the viewport, so the sheet carries
// isPending and lets CSS pick the layout until JS knows (no phone layout flashing on desktop).
function useMediaMatch(query: string): boolean | null {
  const [matches, setMatches] = useState<boolean | null>(null);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function useWindowHeight(): number {
  const [vh, setVh] = useState(0);
  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return vh;
}

// ── Component ───────────────────────────────────────────────────────────────

interface DragState {
  id: number;
  startY: number;
  startH: number;
  startSnap: SheetSnap;
  lastY: number;
  lastT: number;
  velocity: number;
  height: number;
  active: boolean;
}

export function ExploreSheet({
  viewport,
  userLocation,
  filters,
  locale,
  stateName,
  stateSlug,
  district,
  onBackToState,
  selectedTempleId,
  onSelect,
  onSelectedCoords,
  onHover,
  onOpenDetails,
  onRemoveFilter,
  onRemoveOpenNow,
  onClearFilters,
  onSummaryChange,
  onHeightChange,
  onWidthChange,
  onSnapChange,
  tabBarVisible = true,
  showRoutes = false,
  onRouteSelect,
  river = null,
  onStopRiver,
}: ExploreSheetProps) {
  const desktopMatch = useMediaMatch(DESKTOP_QUERY);
  const desktop = desktopMatch === true;
  const layoutPending = desktopMatch === null;
  const vh = useWindowHeight();
  const [snap, setSnap] = useState<SheetSnap>(() =>
    selectedTempleId ? "half" : "peek",
  );
  const [prevSnapTrigger, setPrevSnapTrigger] = useState({
    selectedTempleId,
    desktop,
  });
  if (
    prevSnapTrigger.selectedTempleId !== selectedTempleId ||
    prevSnapTrigger.desktop !== desktop
  ) {
    setPrevSnapTrigger({ selectedTempleId, desktop });
    if (selectedTempleId && !desktop && snap === "peek") {
      setSnap("half");
    }
  }
  const sheetRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<DragState | null>(null);
  const suppressClickUntil = useRef(0);
  const { isSaved: isTempleSaved, toggleSave } = useSavedPlaces();
  const [shareState, setShareState] = useState<{
    templeId: string | null;
    status: "idle" | "copied" | "error";
  }>({ templeId: selectedTempleId, status: "idle" });
  const shareStatus =
    shareState.templeId === selectedTempleId ? shareState.status : "idle";

  // Query key: bbox (3 decimals), zoom gate, locale, state scope, and canonical server-side filters.
  // Near is sent only once the user has located themselves; otherwise the list is ordered by prominence.
  const bboxParam = viewport ? viewport.bbox.map(r3).join(",") : null;
  const nearParam = userLocation
    ? `${r3(userLocation.lat)},${r3(userLocation.lng)}`
    : null;
  const listEnabled =
    !river && Boolean(viewport && viewport.zoom >= ZOOM_LIST_MIN);
  const listKey =
    listEnabled && bboxParam
      ? buildTemplesListUrl({
          bbox: bboxParam,
          limit: LIST_LIMIT,
          locale,
          near: nearParam,
          // "Nearest to you" crosses state lines: once located, the camera can sit outside
          // the page's state, and a state-scoped query would list nothing there.
          stateSlug: nearParam ? undefined : stateSlug,
          tradition: filters.tradition,
          setting: filters.setting,
          facility: filters.facility,
          openNow: filters.openNow,
        })
      : null;

  const {
    data: listRaw,
    error: listError,
    isLoading: listLoading,
    isValidating: listValidating,
    mutate: mutateList,
  } = useSWR(listKey, fetcher, {
    keepPreviousData: true,
    revalidateOnFocus: false,
    dedupingInterval: 2000,
  });

  const listAll = useMemo<ExploreTemple[]>(() => {
    const items: RawTemple[] = river
      ? river.temples.map((t) => t.raw)
      : Array.isArray(listRaw?.items)
        ? listRaw.items
        : [];
    return items
      .map((it) => normalizeTemple(it))
      .filter(
        (t): t is ExploreTemple =>
          t !== null && t.lat !== null && t.lng !== null,
      );
  }, [listRaw, river]);

  // Kilometres from the source, by temple id, while a river is followed.
  const alongKmById = useMemo(
    () => new Map(river ? river.temples.map((t) => [t.id, t.alongKm]) : []),
    [river],
  );

  // Distance is only meaningful once the user has located themselves; the map centre is not an origin.
  const origin = useMemo<{ lat: number; lng: number } | null>(
    () =>
      userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : null,
    [userLocation],
  );

  const distanceOf = useCallback(
    (t: ExploreTemple): number | null => {
      if (!origin || t.lat === null || t.lng === null) return null;
      return haversineKm(origin, { lat: t.lat, lng: t.lng });
    },
    [origin],
  );

  // Re-evaluate cached list items every minute so openNow stays accurate across IST window boundaries.
  const minuteNow = useMinuteClock();

  // Located: nearest first. Not located: keep the server's prominence order (flagship first, then name).
  // Tradition, setting, facility, and openNow filters are applied authoritatively on /api/v1/temples,
  // with client-side minute re-evaluation when openNow is active so cached entries stay accurate.
  const list = useMemo(() => {
    const filtered = filters.openNow
      ? listAll.filter((t) => {
          if (!t.schedule) return false;
          return (
            isOpenNow({
              verificationStatus: t.schedule.verificationStatus,
              expiresAt: t.schedule.expiresAt,
              windows: t.schedule.weekly,
              exceptions: t.schedule.exceptions,
              evidenceTier: t.evidenceTier,
              timezone: t.schedule.timezone,
              now: minuteNow,
            }).state === "open"
          );
        })
      : listAll;
    // A followed river keeps its source-to-mouth order.
    if (!origin || river) return filtered;
    return filtered
      .map((t) => ({ t, d: distanceOf(t) ?? Number.POSITIVE_INFINITY }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.t);
  }, [listAll, distanceOf, origin, filters.openNow, minuteNow, river]);

  // District stretches along a followed river: the list's headings, keyed by first row.
  const stretchSizes = useMemo(
    () =>
      new Map(
        river ? groupRiverStretches(list).map((g) => [g.start, g.count]) : [],
      ),
    [list, river],
  );

  const hasFilters =
    filters.tradition.length +
      filters.setting.length +
      filters.facility.length +
      (filters.openNow ? 1 : 0) >
    0;

  useEffect(() => {
    if (!onSummaryChange) return;
    if (river) {
      onSummaryChange({
        count: list.length,
        hasMore: false,
        districtCount: new Set(list.map((t) => t.districtSlug).filter(Boolean))
          .size,
      });
      return;
    }
    if (!listEnabled || !listRaw) {
      onSummaryChange(null);
      return;
    }
    const distinctDistricts = new Set(
      list.map((t) => t.districtSlug).filter(Boolean),
    );
    onSummaryChange({
      count: list.length,
      hasMore: Boolean(listRaw?.nextCursor),
      districtCount: distinctDistricts.size,
    });
  }, [listEnabled, listRaw, list, onSummaryChange, river]);

  // Selected temple: from the list if present, otherwise fetched by id (e.g. deep link or after panning away).
  // The detail is always fetched for the selected temple: it supplies the state (for the canonical link)
  // and the evidence tier, which list items do not carry.
  const selectedFromList = useMemo(
    () =>
      selectedTempleId
        ? (listAll.find(
            (t) => t.id === selectedTempleId || t.slug === selectedTempleId,
          ) ?? null)
        : null,
    [listAll, selectedTempleId],
  );
  const detailKey = selectedTempleId
    ? `/api/v1/temples/${encodeURIComponent(selectedTempleId)}?locale=${locale}`
    : null;
  const {
    data: detailRaw,
    error: detailError,
    isLoading: detailLoading,
    mutate: mutateDetail,
  } = useSWR(
    detailKey,
    (url: string) => fetchTempleRecord(url) as Promise<any>,
    {
      dedupingInterval: 30000,
      keepPreviousData: true,
    },
  );
  // keepPreviousData can hand back the previous temple's detail; only use it when it is this temple.
  // The URL may carry a slug, so match on either id or slug.
  const selectedDetail = useMemo<ExploreTemple | null>(() => {
    if (!selectedTempleId || !detailRaw) return null;
    const payload: RawTemple = detailRaw.data ?? detailRaw;
    const temple: RawTemple = payload.temple ?? payload;
    if (
      String(temple.id) !== selectedTempleId &&
      String(temple.slug) !== selectedTempleId
    )
      return null;
    return normalizeTemple(temple);
  }, [selectedTempleId, detailRaw]);

  const selected: ExploreTemple | null = useMemo(() => {
    const base = selectedFromList ?? selectedDetail;
    if (!base) return null;
    if (!selectedDetail || base === selectedDetail) return base;
    return {
      ...base,
      stateSlug: selectedDetail.stateSlug ?? base.stateSlug,
      evidenceTier: selectedDetail.evidenceTier ?? base.evidenceTier,
      scheduleStatus:
        selectedDetail.scheduleStatus !== "unknown"
          ? selectedDetail.scheduleStatus
          : base.scheduleStatus,
      schedule: selectedDetail.schedule ?? base.schedule,
    };
  }, [selectedFromList, selectedDetail]);

  const selectedDistance =
    selected && userLocation && selected.lat !== null && selected.lng !== null
      ? haversineKm(
          { lat: userLocation.lat, lng: userLocation.lng },
          { lat: selected.lat, lng: selected.lng },
        )
      : null;

  // Report resolved coordinates for the selected temple so `?p=<slug>` deep links and omnibox hits pan the map.
  useEffect(() => {
    if (!selectedTempleId) return;
    const coords = extractTempleCoords(selected);
    if (coords) onSelectedCoords?.(coords);
  }, [selectedTempleId, selected, onSelectedCoords]);

  // Clear hover highlight when a temple is selected (list unmounts) or when the sheet unmounts.
  useEffect(() => {
    if (selectedTempleId) onHover?.(null);
  }, [selectedTempleId, onHover]);

  useEffect(() => {
    return () => {
      onHover?.(null);
    };
  }, [onHover]);

  // Report layout to the shell so the map keeps the sheet's area clear.
  const visibleHeight = desktop ? 0 : snapHeight(snap, vh || 0);
  useEffect(() => {
    onHeightChange?.(
      desktop ? 0 : visibleHeight + (tabBarVisible ? TAB_BAR_PX : 0),
    );
  }, [desktop, visibleHeight, tabBarVisible, onHeightChange]);
  useEffect(() => {
    onWidthChange?.(desktop ? DESKTOP_WIDTH_PX : 0);
  }, [desktop, onWidthChange]);
  useEffect(() => {
    onSnapChange?.(snap);
  }, [snap, onSnapChange]);

  // ── Mobile drag ───────────────────────────────────────────────────────────

  const fullPx = snapHeight("full", vh || 0);
  const translateFor = (s: SheetSnap) =>
    `translateY(${fullPx - snapHeight(s, vh || 0)}px)`;

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (desktop || vh === 0) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = e.target as HTMLElement;
    if (el.closest("input, select, textarea")) return;
    const onHandle = Boolean(el.closest("[data-handle]"));
    const inHeader = Boolean(el.closest("[data-grabber]"));
    // At full, the list scrolls natively; only the header or handle drags the sheet.
    if (
      snap === "full" &&
      !onHandle &&
      !inHeader &&
      (listRef.current?.scrollTop ?? 0) > 0
    )
      return;
    drag.current = {
      id: e.pointerId,
      startY: e.clientY,
      startH: snapHeight(snap, vh),
      startSnap: snap,
      lastY: e.clientY,
      lastT: e.timeStamp,
      velocity: 0,
      height: snapHeight(snap, vh),
      active: false,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      d.active = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Capture can fail if the pointer already ended; dragging still works without it.
      }
      sheetRef.current?.classList.add(styles.isDragging);
    }
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    d.height = Math.min(fullPx, Math.max(PEEK_PX * 0.5, d.startH - dy));
    if (sheetRef.current)
      sheetRef.current.style.transform = `translateY(${fullPx - d.height}px)`;
  };

  const endDrag = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || e.pointerId !== d.id || !d.active) return;
    sheetRef.current?.classList.remove(styles.isDragging);
    suppressClickUntil.current = performance.now() + 350;
    const startIdx = SNAP_ORDER.indexOf(d.startSnap);
    let target: SheetSnap;
    if (Math.abs(d.velocity) > FLICK_VELOCITY) {
      const next =
        d.velocity < 0
          ? Math.min(startIdx + 1, SNAP_ORDER.length - 1)
          : Math.max(startIdx - 1, 0);
      target = SNAP_ORDER[next];
    } else {
      target = nearestSnap(d.height, vh);
    }
    if (sheetRef.current)
      sheetRef.current.style.transform = translateFor(target);
    setSnap(target);
  };

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (performance.now() < suppressClickUntil.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && !desktop && snap !== "peek") {
      e.stopPropagation();
      setSnap("peek");
    }
  };

  const cycleSnap = () => {
    setSnap((s) => (s === "peek" ? "half" : s === "half" ? "full" : "peek"));
  };

  const sheetStyle =
    desktop || vh === 0
      ? undefined
      : { height: fullPx, transform: translateFor(snap) };

  // ── Actions ───────────────────────────────────────────────────────────────

  const isSaved = selected
    ? isTempleSaved(selected.id) || isTempleSaved(selected.slug)
    : false;

  const handleShare = async (temple: ExploreTemple) => {
    const url = window.location.href;
    const currentId = selectedTempleId;
    const setStatusForCurrent = (status: "copied" | "error") => {
      setShareState({ templeId: currentId, status });
      window.setTimeout(() => {
        setShareState((prev) =>
          prev.templeId === currentId
            ? { templeId: currentId, status: "idle" }
            : prev,
        );
      }, 2600);
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: temple.name, url });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setStatusForCurrent("copied");
      } else {
        setStatusForCurrent("error");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setStatusForCurrent("error");
    }
  };

  // ── Render helpers ────────────────────────────────────────────────────────

  const te = locale === "te";
  const { routes: liveRoutes } = useLiveRoutes();
  const countLabel =
    listEnabled && listKey
      ? `${list.length}${listRaw?.hasMore ? "+" : ""}`
      : null;
  const sortLabel = userLocation ? (
    te ? (
      <TeluguText>మీకు సమీపంలో</TeluguText>
    ) : (
      "Nearest to you"
    )
  ) : te ? (
    <TeluguText>ముఖ్యత క్రమంలో</TeluguText>
  ) : (
    "Most significant first"
  );
  // Reviewed is the normal state and says nothing (gazetteer spec 4); only the exceptions show.
  const evidenceLine =
    selected?.evidenceTier && selected.evidenceTier !== "governed"
      ? EVIDENCE_LINES[selected.evidenceTier]
      : null;
  const isTeluguLocal = (t: ExploreTemple) =>
    Boolean(t.nameTe) && t.nameLocalLang === "te";
  const displayName = (t: ExploreTemple) =>
    te && isTeluguLocal(t) ? t.nameTe! : t.name;
  const displayDistrict = (t: ExploreTemple) =>
    te && t.districtNameTe ? t.districtNameTe : t.districtName;

  const header = (
    <div className={`explore-head ${styles.head}`} data-grabber>
      {!desktop && (
        <button
          type="button"
          lang={te ? "te" : undefined}
          className={styles.handle}
          data-handle
          aria-label={
            snap === "full"
              ? te
                ? "జాబితాను కుదించు"
                : "Collapse list"
              : te
                ? "జాబితాను విస్తరించు"
                : "Expand list"
          }
          aria-expanded={snap === "full"}
          onClick={cycleSnap}
        >
          <span aria-hidden="true" />
        </button>
      )}
      {district && (
        <div className={styles.context}>
          <button
            type="button"
            className={styles.contextBack}
            onClick={onBackToState}
          >
            <Glyph name="back" size={16} />
            <span>{stateName}</span>
          </button>
          <span aria-hidden="true">·</span>
          <span className={styles.contextDistrict}>
            {te && district.nameTe ? (
              <TeluguText>{district.nameTe}</TeluguText>
            ) : (
              district.nameEn
            )}
          </span>
        </div>
      )}
      <div className={styles.titleRow}>
        <h2 lang={te ? "te" : undefined} className={styles.title}>
          {countLabel !== null
            ? te
              ? `దృశ్యంలో ${countLabel} ఆలయాలు`
              : `${countLabel} ${countLabel === "1" ? "temple" : "temples"} in view`
            : te
              ? "దృశ్యంలో ఆలయాలు"
              : "Temples in view"}
        </h2>
        {listValidating && listAll.length > 0 && (
          <span lang={te ? "te" : undefined} className={styles.updating}>
            {te ? "నవీకరిస్తోంది…" : "Updating…"}
          </span>
        )}
      </div>
      <p lang={te ? "te" : undefined} className={styles.sub}>
        {sortLabel}
      </p>
      {hasFilters && onRemoveFilter && onClearFilters && (
        <FilterTokens
          className={styles.filterTokens}
          filters={filters}
          onRemove={onRemoveFilter}
          onRemoveOpenNow={onRemoveOpenNow}
          onClear={onClearFilters}
          locale={locale}
        />
      )}
    </div>
  );

  const riverHeader = river && (
    <div className={`explore-head ${styles.head}`} data-grabber>
      {!desktop && (
        <button
          type="button"
          className={styles.handle}
          data-handle
          aria-label={snap === "full" ? "Collapse list" : "Expand list"}
          aria-expanded={snap === "full"}
          onClick={cycleSnap}
        >
          <span aria-hidden="true" />
        </button>
      )}
      {onStopRiver && (
        <div className={styles.context}>
          <button
            type="button"
            className={styles.contextBack}
            onClick={onStopRiver}
          >
            <Glyph name="back" size={16} />
            <span lang={te ? "te" : undefined}>
              {te ? "దృశ్యంలోని అన్ని ఆలయాలు" : "All temples in view"}
            </span>
          </button>
        </div>
      )}
      <div className={styles.titleRow}>
        <h2 className={`${styles.title} ${styles.riverTitle}`}>
          {river.river.nameEn}
        </h2>
        <span className={styles.updating}>
          {river.temples.length}{" "}
          {river.temples.length === 1 ? "temple" : "temples"}
        </span>
      </div>
      {river.river.nameLocal.length > 0 && (
        <p className={styles.riverLocal}>
          {river.river.nameLocal.map((n, i) => (
            <span key={n}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <span lang={detectLocalLang(n, null) || undefined}>{n}</span>
            </span>
          ))}
        </p>
      )}
      <p className={styles.sub}>{riverSummaryLine(river)}</p>
      <RiverStrip
        lengthKm={river.river.lengthKm}
        temples={river.temples}
        riverName={river.river.nameEn}
        mouthKind={river.river.mouthKind}
      />
    </div>
  );

  const selectedDirectionsUrl = selected
    ? buildSingleStopDirectionsUrl({ lat: selected.lat, lng: selected.lng })
    : null;

  const selectedCard = selected && (
    <div className={styles.card}>
      <div className={styles.cardKicker}>
        <Glyph name="temple" size={18} />
        <span>
          {[selected.tradition, displayDistrict(selected)]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <h2 className={styles.cardName}>{displayName(selected)}</h2>
      {selected.nameTe && !(te && isTeluguLocal(selected)) && (
        <p
          className={styles.cardNative}
          lang={selected.nameLocalLang || undefined}
        >
          {selected.nameTe}
        </p>
      )}
      <div className={styles.cardStatusRow}>
        <LiveStatusPill
          verificationStatus={
            selected.schedule?.verificationStatus ?? selected.scheduleStatus
          }
          expiresAt={selected.schedule?.expiresAt}
          windows={selected.schedule?.weekly}
          exceptions={selected.schedule?.exceptions}
          evidenceTier={selected.evidenceTier}
          timezone={selected.schedule?.timezone}
          locale={locale}
          variant="full"
        />
        {selected.schedule?.verificationStatus === "verified" &&
          selected.schedule.verifiedAt && (
            <span className={styles.cardVerified} lang={te ? "te" : undefined}>
              {formatVerifiedShortDate(selected.schedule.verifiedAt, locale)}
            </span>
          )}
      </div>
      {evidenceLine && (
        <p lang={te ? "te" : undefined} className={styles.cardEvidence}>
          <Glyph
            name={evidenceLine.glyph}
            size={16}
            style={{ color: evidenceLine.color }}
          />
          <span>{te ? evidenceLine.textTe : evidenceLine.textEn}</span>
        </p>
      )}
      {selectedDistance !== null && (
        <p lang={te ? "te" : undefined} className={styles.cardDistance}>
          {formatDistance(selectedDistance)}{" "}
          {te ? "దూరంలో · సరళ రేఖ" : "away · straight line"}
        </p>
      )}
      <div className={styles.actions}>
        {selected.stateSlug ? (
          <a
            lang={te ? "te" : undefined}
            className={`explore-primary ${styles.primary}`}
            href={`/${selected.stateSlug}/temples/${selected.slug}`}
          >
            <span>{te ? "ఆలయం చూడండి" : "View temple"}</span>
          </a>
        ) : (
          <button
            type="button"
            lang={te ? "te" : undefined}
            className={`explore-primary ${styles.primary}`}
            onClick={() => onOpenDetails(selected.slug || selected.id)}
          >
            {te ? "వివరాలు" : "Details"}
          </button>
        )}
        {selected.stateSlug && (
          <button
            type="button"
            lang={te ? "te" : undefined}
            className={styles.secondary}
            onClick={() => onOpenDetails(selected.slug || selected.id)}
          >
            {te ? "వివరాలు" : "Details"}
          </button>
        )}
        {selectedDirectionsUrl && (
          <a
            lang={te ? "te" : undefined}
            className={styles.secondary}
            href={selectedDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Glyph name="route" size={18} />
            <span>{te ? "మార్గం" : "Directions"}</span>
          </a>
        )}
        <button
          type="button"
          lang={te ? "te" : undefined}
          className={`${styles.iconBtn}${isSaved ? ` ${styles.iconBtnSaved}` : ""}`}
          onClick={() => toggleSave(selected.slug || selected.id)}
          aria-label={
            isSaved
              ? te
                ? "దాచినవాటి నుండి తొలగించు"
                : "Remove from saved"
              : te
                ? "దాచు"
                : "Save"
          }
          aria-pressed={isSaved}
        >
          <Glyph
            name="save"
            size={18}
            className={isSaved ? styles.glyphFilled : undefined}
          />
        </button>
        <button
          type="button"
          lang={te ? "te" : undefined}
          className={styles.iconBtn}
          onClick={() => handleShare(selected)}
          aria-label={
            shareStatus === "copied"
              ? te
                ? "లింక్ కాపీ చేయబడింది"
                : "Link copied"
              : te
                ? "పంచుకోండి"
                : "Share"
          }
        >
          <Glyph
            name={shareStatus === "copied" ? "check" : "share"}
            size={18}
          />
        </button>
      </div>
      {shareStatus !== "idle" && (
        <p
          role="status"
          aria-live="polite"
          lang={te ? "te" : undefined}
          style={{
            margin: "8px 0 0",
            fontSize: 12,
            fontWeight: 600,
            color:
              shareStatus === "copied"
                ? "var(--color-status-verified)"
                : "var(--color-accent)",
          }}
        >
          {shareStatus === "copied"
            ? te
              ? "లింక్ క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది"
              : "Link copied to clipboard"
            : te
              ? "లింక్ కాపీ కాలేదు"
              : "Could not copy link"}
        </p>
      )}
      <button
        type="button"
        lang={te ? "te" : undefined}
        className={`${styles.back} ${styles.cardBack}`}
        onClick={() => onSelect(null)}
      >
        <Glyph name="back" size={16} />
        <span>{te ? "దృశ్యంలో అన్ని ఆలయాలు" : "All temples in view"}</span>
      </button>
    </div>
  );

  const riverActive = river !== null;
  const riverEmptyLine = river
    ? hasFilters
      ? `No temples on the ${river.river.nameEn} match these filters.`
      : `No published temples within ${river.river.corridorKm} km of the ${river.river.nameEn} yet.`
    : null;
  const riverName = river ? river.river.nameEn : null;
  let body: ReactNode;
  if (selectedTempleId) {
    if (selectedCard) {
      body = selectedCard;
    } else if (detailError) {
      body = (
        <div lang={te ? "te" : undefined} className={styles.empty}>
          <InlineFeedbackBanner
            variant="error"
            title={
              te ? "ఈ ఆలయాన్ని లోడ్ చేయలేకపోయాము" : "Could not load this temple"
            }
            message={
              te
                ? "మళ్లీ ప్రయత్నించండి లేదా జాబితాకు తిరిగి వెళ్లండి."
                : "Please try again or return to the list of temples in view."
            }
            actionLabel={te ? "మళ్లీ ప్రయత్నించండి" : "Try again"}
            onAction={() => {
              void mutateDetail();
            }}
          />
          <button
            type="button"
            lang={te ? "te" : undefined}
            className={styles.back}
            onClick={() => onSelect(null)}
          >
            <Glyph name="back" size={16} />
            <span>{te ? "దృశ్యంలో అన్ని ఆలయాలు" : "All temples in view"}</span>
          </button>
        </div>
      );
    } else {
      body = (
        <p lang={te ? "te" : undefined} className={styles.empty}>
          {detailLoading || !detailRaw
            ? te
              ? "ఆలయం లోడ్ అవుతోంది…"
              : "Loading temple…"
            : te
              ? "ఆలయం కనుగొనబడలేదు."
              : "Temple not found."}
        </p>
      );
    }
  } else if (!viewport) {
    body = (
      <p lang={te ? "te" : undefined} className={styles.empty}>
        {te ? "పటం లోడ్ అవుతోంది…" : "Loading map…"}
      </p>
    );
  } else if (!listEnabled && !riverActive) {
    body = (
      <div lang={te ? "te" : undefined} className={styles.empty}>
        <p>
          {te
            ? "ఆలయాలను చూడటానికి దగ్గరగా జూమ్ చేయండి."
            : `Zoom in to list temples${stateName ? ` in ${stateName}` : ""}.`}
        </p>
        <p className={styles.emptySub}>
          {te
            ? "పటాన్ని దగ్గరగా జూమ్ చేసిన తర్వాత ఆలయాలు కనిపిస్తాయి."
            : "Temples are listed once the map is zoomed closer."}
        </p>
      </div>
    );
  } else if (riverEmptyLine !== null && list.length === 0) {
    body = <p className={styles.empty}>{riverEmptyLine}</p>;
  } else if (listError && !listRaw && !riverActive) {
    body = (
      <div lang={te ? "te" : undefined} className={styles.empty}>
        <InlineFeedbackBanner
          variant="error"
          title={
            te
              ? "ఈ ప్రాంతంలోని ఆలయాలను లోడ్ చేయలేకపోయాము"
              : "Could not load temples in this area"
          }
          message={
            te
              ? "మళ్లీ ప్రయత్నించండి లేదా పటాన్ని కదిలించండి."
              : "Try again or pan the map to refresh."
          }
          actionLabel={te ? "మళ్లీ ప్రయత్నించండి" : "Try again"}
          onAction={() => {
            void mutateList();
          }}
        />
      </div>
    );
  } else if (!listRaw && listLoading && !riverActive) {
    body = (
      <p lang={te ? "te" : undefined} className={styles.empty}>
        {te ? "ఆలయాలు లోడ్ అవుతున్నాయి…" : "Loading temples…"}
      </p>
    );
  } else if (list.length === 0) {
    body = hasFilters ? (
      <div lang={te ? "te" : undefined} className={styles.empty}>
        <p>
          {te
            ? "ఈ వడపోతలకు సరిపోయే ఆలయాలు లేవు."
            : "No temples match these filters."}
        </p>
        {onClearFilters && (
          <button
            type="button"
            className={styles.back}
            onClick={onClearFilters}
          >
            {te ? "వడపోతలు తొలగించు" : "Clear filters"}
          </button>
        )}
      </div>
    ) : (
      <div lang={te ? "te" : undefined} className={styles.empty}>
        <p>
          {te
            ? "ఈ ప్రాంతంలో ప్రచురించబడిన ఆలయాలు లేవు."
            : "No published temples in this area."}
        </p>
        <p className={styles.emptySub}>
          {te
            ? "మరిన్ని చూడటానికి పటాన్ని కదిలించండి లేదా జూమ్ అవుట్ చేయండి."
            : "Pan or zoom out to see more."}
        </p>
      </div>
    );
  } else {
    body = (
      <ul
        lang={te ? "te" : undefined}
        className={styles.listItems}
        aria-label={
          riverName
            ? `Temples on the ${riverName}, source to mouth`
            : te
              ? "దృశ్యంలో ఆలయాలు"
              : "Temples in view"
        }
        onPointerLeave={() => onHover?.(null)}
      >
        {list.map((t, i) => {
          const d = river ? null : distanceOf(t);
          const alongKm = river ? alongKmById.get(t.id) : undefined;
          const stretch =
            river && (i === 0 || list[i - 1].districtSlug !== t.districtSlug)
              ? stretchSizes.get(i)
              : undefined;
          const selectedRow =
            t.id === selectedTempleId || t.slug === selectedTempleId;
          return (
            <li key={t.id}>
              {stretch !== undefined && (
                <div className={styles.stretch}>
                  <span>{displayDistrict(t)}</span>
                  <span>
                    {stretch} {stretch === 1 ? "temple" : "temples"}
                  </span>
                </div>
              )}
              <button
                type="button"
                className={`${styles.row}${selectedRow ? ` ${styles.rowSelected}` : ""}`}
                aria-current={selectedRow ? "true" : undefined}
                onClick={() => {
                  onHover?.(null);
                  onSelect(t);
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse")
                    onHover?.(getExploreTempleKey(t));
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") onHover?.(null);
                }}
              >
                <span className={styles.rowBody}>
                  <span className={styles.rowName}>{displayName(t)}</span>
                  {t.nameTe && !(te && isTeluguLocal(t)) && (
                    <span
                      className={styles.rowNative}
                      lang={t.nameLocalLang || undefined}
                    >
                      {t.nameTe}
                    </span>
                  )}
                  <span className={styles.rowMeta}>
                    {[t.tradition, t.locality || displayDistrict(t)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className={styles.rowRight}>
                  <LiveStatusPill
                    verificationStatus={
                      t.schedule?.verificationStatus ?? t.scheduleStatus
                    }
                    expiresAt={t.schedule?.expiresAt}
                    windows={t.schedule?.weekly}
                    exceptions={t.schedule?.exceptions}
                    evidenceTier={t.evidenceTier}
                    timezone={t.schedule?.timezone}
                    locale={locale}
                    variant="compact"
                    onlyCautionWhenUnknown
                  />
                  {d !== null && Number.isFinite(d) && (
                    <span className={styles.rowDist}>{formatDistance(d)}</span>
                  )}
                  {alongKm !== undefined && (
                    <span
                      lang={te ? "te" : undefined}
                      className={styles.rowDist}
                      title={
                        te ? undefined : "From the source, along the river"
                      }
                    >
                      {te ? `మూలం నుండి ${alongKm} కి.మీ` : `km ${alongKm}`}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const sheetClass = [
    "explore-sheet",
    styles.exploreSheet,
    desktop ? styles.isDesktop : "",
    layoutPending ? styles.isPending : "",
    !desktop && tabBarVisible ? styles.isAboveTabbar : "",
  ]
    .filter(Boolean)
    .join(" ");

  const listClass = `${styles.list}${!desktop && snap === "full" ? ` ${styles.isScrollable}` : ""}`;

  // Mobile browse state: sacred routes sit above the temple list. Desktop shows them in the map's bottom band.
  const routesRow =
    !desktop &&
    showRoutes &&
    onRouteSelect &&
    !selectedTempleId &&
    !district &&
    !river &&
    liveRoutes.length > 0 ? (
      <section
        className={`explore-routes ${styles.routes}`}
        aria-labelledby="explore-routes-title"
      >
        <h3
          id="explore-routes-title"
          lang={te ? "te" : undefined}
          className={styles.routesTitle}
        >
          {te ? "యాత్రా పథాలు" : "Sacred routes"}
        </h3>
        <div className={styles.routesRow}>
          {liveRoutes.map((route) => (
            <button
              key={route.id}
              type="button"
              className={styles.routeCard}
              onClick={() => onRouteSelect(route)}
            >
              <span className={styles.routeTop}>
                <span>{route.number}</span>
                <Glyph name={route.glyph} size={18} />
              </span>
              <span className={styles.routeTitle}>
                {te && route.titleTe ? (
                  <TeluguText>{route.titleTe}</TeluguText>
                ) : (
                  route.title
                )}
              </span>
              {route.start ? (
                <span className={styles.routeStart}>{route.start}</span>
              ) : null}
            </button>
          ))}
        </div>
      </section>
    ) : null;

  // Mobile: the handle is the keyboard/tap target for snapping. Desktop has no handle.
  const handleOnly = !desktop && (
    <div className={`explore-head ${styles.head}`} data-grabber>
      <button
        type="button"
        className={styles.handle}
        data-handle
        aria-label={snap === "full" ? "Collapse list" : "Expand list"}
        aria-expanded={snap === "full"}
        onClick={cycleSnap}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <section
      ref={sheetRef}
      className={sheetClass}
      aria-label="Temples in view"
      style={sheetStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
    >
      {selected ? handleOnly : (riverHeader ?? header)}
      {routesRow}
      <div
        ref={listRef}
        className={listClass}
        style={
          desktop
            ? undefined
            : { touchAction: snap === "full" ? "pan-y" : "none" }
        }
      >
        {body}
      </div>
    </section>
  );
}

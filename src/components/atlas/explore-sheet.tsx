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
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import type { MapViewport, UserLocation } from "./atlas-map";
import { directionsUrl, formatDistance, haversineKm } from "@/lib/geo/distance";
import { SACRED_ROUTES, type SacredRoute } from "./route-band";

export type SheetSnap = "peek" | "half" | "full";

export interface ExploreTemple {
  id: string;
  slug: string;
  name: string;
  nameTe: string | null;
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
}

export type EvidenceTier =
  "source_attributed" | "community_attributed" | "governed";

export interface ExploreFilters {
  tradition: string[];
  setting: string[];
  facility: string[];
}

export interface ExploreSheetProps {
  viewport: MapViewport | null;
  userLocation: UserLocation | null;
  filters: ExploreFilters;
  locale: "en" | "te";
  stateName: string;
  /** Selected district, if any: shown as context in the sheet header with a way back to the state. */
  district: { slug: string; nameEn: string; nameTe: string | null } | null;
  onBackToState: () => void;
  selectedTempleId: string | null;
  /** Row tap (or back, with null). Selection only; the shell decides whether details open. */
  onSelect: (temple: ExploreTemple | null) => void;
  onHover?: (templeId: string | null) => void;
  onOpenDetails: (templeId: string) => void;
  onClearFilters?: () => void;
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
}

// ── Constants ───────────────────────────────────────────────────────────────

const PEEK_PX = 132;
const HEADER_OFFSET_PX = 72; // floating mobile header above the sheet's full height
const TAB_BAR_PX = 56;
const DESKTOP_WIDTH_PX = 380;
const DESKTOP_QUERY = "(min-width: 900px)";
// The whole-country view fits at about z3.7 on desktop: list there too (the API caps it at LIST_LIMIT).
const ZOOM_LIST_MIN = 3.5;
const LIST_LIMIT = 60;
const DRAG_THRESHOLD_PX = 6;
const FLICK_VELOCITY = 0.5; // px per ms
const SNAP_ORDER: SheetSnap[] = ["peek", "half", "full"];

// One-line evidence statement for the selected card. Colours are the evidence tokens.
const EVIDENCE_LINES: Record<
  EvidenceTier,
  { glyph: GlyphName; color: string; text: string }
> = {
  governed: {
    glyph: "scholarship",
    color: "var(--color-ev-scholarship)",
    text: "Editorially reviewed",
  },
  source_attributed: {
    glyph: "inscription",
    color: "var(--color-ev-inscription)",
    text: "Source attributed",
  },
  community_attributed: {
    glyph: "tradition",
    color: "var(--color-ev-tradition)",
    text: "Community pin — not yet reviewed",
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

// ── Filters (same fuzzy rules the map pins use, atlas-map.tsx) ──────────────

function matchesTradition(t: ExploreTemple, wanted: string[]): boolean {
  if (wanted.length === 0) return true;
  const deityLow = t.tradition.toLowerCase();
  const slugLow = (t.traditionSlug || "").toLowerCase();
  return wanted.some((f) => {
    const v = f.toLowerCase();
    if (slugLow === v || deityLow === v) return true;
    if (
      v === "shiva" &&
      (deityLow.includes("shaiv") ||
        deityLow.includes("shiva") ||
        slugLow.includes("shiva"))
    )
      return true;
    if (
      v === "vishnu" &&
      (deityLow.includes("vaish") ||
        deityLow.includes("vishnu") ||
        slugLow.includes("vishnu"))
    )
      return true;
    if (
      v === "shakti" &&
      (deityLow.includes("shakt") ||
        deityLow.includes("devi") ||
        slugLow.includes("shakti"))
    )
      return true;
    if (
      v === "narasimha" &&
      (deityLow.includes("narasimha") || slugLow.includes("narasimha"))
    )
      return true;
    if (v === "rama" && (deityLow.includes("rama") || slugLow.includes("rama")))
      return true;
    if (
      v === "sun" &&
      (deityLow.includes("saur") ||
        deityLow.includes("sun") ||
        slugLow.includes("sun"))
    )
      return true;
    return deityLow.includes(v) || slugLow.includes(v);
  });
}

function matchesSetting(t: ExploreTemple, wanted: string[]): boolean {
  if (wanted.length === 0) return true;
  const settingLow = (t.setting ?? "").toLowerCase();
  const slugs = t.settingSlugs.map((s) => s.toLowerCase());
  return wanted.some((f) => {
    const v = f.toLowerCase();
    if (slugs.includes(v) || settingLow === v) return true;
    if (
      v === "hill" &&
      (settingLow.includes("hill") ||
        settingLow.includes("mountain") ||
        slugs.includes("hill"))
    )
      return true;
    if (
      v === "river" &&
      (settingLow.includes("river") ||
        settingLow.includes("water") ||
        slugs.includes("river"))
    )
      return true;
    if (
      v === "coast" &&
      (settingLow.includes("coast") ||
        settingLow.includes("beach") ||
        slugs.includes("coast"))
    )
      return true;
    if (
      v === "town" &&
      (settingLow.includes("town") ||
        settingLow.includes("city") ||
        slugs.includes("town"))
    )
      return true;
    if (
      v === "forest" &&
      (settingLow.includes("forest") ||
        settingLow.includes("tree") ||
        slugs.includes("forest"))
    )
      return true;
    return settingLow.includes(v);
  });
}

function matchesFacility(t: ExploreTemple, wanted: string[]): boolean {
  // Honest: a temple with no facility data is kept, never hidden by a facility filter.
  if (wanted.length === 0 || t.features.length === 0) return true;
  return wanted.some((f) => t.features.includes(f));
}

// ── Data normalisation (list item and detail share the same core fields) ────

type RawTemple = Record<string, any>;

function networkGlyphFor(slug: string): GlyphName {
  const s = slug.toLowerCase();
  if (s.includes("jyotirlinga")) return "jyotirlinga";
  if (s.includes("divya")) return "divyadesam";
  if (s.includes("shakti") || s.includes("peetha")) return "shakti";
  return "temple";
}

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
  const canonicalMatch =
    typeof raw.canonicalUrl === "string"
      ? /^\/([^/]+)\/temples\//.exec(raw.canonicalUrl)
      : null;
  const rawStateSlug =
    raw.state?.slug ?? raw.stateSlug ?? canonicalMatch?.[1] ?? null;
  return {
    id: String(raw.id),
    slug: String(raw.slug ?? raw.id),
    name,
    nameTe: raw.name?.local ?? raw.name_te ?? null,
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
    stateSlug:
      typeof rawStateSlug === "string" && rawStateSlug
        ? String(rawStateSlug)
        : null,
    evidenceTier: normalizeTier(raw.evidenceTier ?? raw.evidence_tier),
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

function useMediaMatch(query: string): boolean {
  const [matches, setMatches] = useState(false);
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
  district,
  onBackToState,
  selectedTempleId,
  onSelect,
  onHover,
  onOpenDetails,
  onClearFilters,
  onHeightChange,
  onWidthChange,
  onSnapChange,
  tabBarVisible = true,
  showRoutes = false,
  onRouteSelect,
}: ExploreSheetProps) {
  const desktop = useMediaMatch(DESKTOP_QUERY);
  const vh = useWindowHeight();
  const [snap, setSnap] = useState<SheetSnap>("peek");
  const sheetRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<DragState | null>(null);
  const suppressClickUntil = useRef(0);
  const { isSaved: isTempleSaved, toggleSave } = useSavedPlaces();
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  useEffect(() => {
    setShareStatus("idle");
  }, [selectedTempleId]);

  // Query key: bbox (3 decimals), zoom gate, locale. Near is sent only once the user has located
  // themselves; otherwise the list is ordered by editorial prominence. Filters are applied client-side.
  const bboxParam = viewport ? viewport.bbox.map(r3).join(",") : null;
  const nearParam = userLocation
    ? `${r3(userLocation.lat)},${r3(userLocation.lng)}`
    : null;
  const listEnabled = Boolean(viewport && viewport.zoom >= ZOOM_LIST_MIN);
  const listKey =
    listEnabled && bboxParam
      ? nearParam
        ? `/api/v1/temples?bbox=${bboxParam}&limit=${LIST_LIMIT}&near=${nearParam}&sort=distance&locale=${locale}`
        : `/api/v1/temples?bbox=${bboxParam}&limit=${LIST_LIMIT}&sort=prominence&locale=${locale}`
      : null;

  const {
    data: listRaw,
    error: listError,
    isLoading: listLoading,
    isValidating: listValidating,
  } = useSWR(listKey, fetcher, {
    keepPreviousData: true,
    revalidateOnFocus: false,
    dedupingInterval: 2000,
  });

  const listAll = useMemo<ExploreTemple[]>(() => {
    const items: RawTemple[] = Array.isArray(listRaw?.items)
      ? listRaw.items
      : [];
    return items
      .map((it) => normalizeTemple(it))
      .filter(
        (t): t is ExploreTemple =>
          t !== null && t.lat !== null && t.lng !== null,
      );
  }, [listRaw]);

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

  // Located: nearest first. Not located: keep the server's prominence order (flagship first, then name).
  const list = useMemo(() => {
    const filtered = listAll.filter(
      (t) =>
        matchesTradition(t, filters.tradition) &&
        matchesSetting(t, filters.setting) &&
        matchesFacility(t, filters.facility),
    );
    if (!origin) return filtered;
    return filtered
      .map((t) => ({ t, d: distanceOf(t) ?? Number.POSITIVE_INFINITY }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.t);
  }, [listAll, filters, distanceOf, origin]);

  const hasFilters =
    filters.tradition.length +
      filters.setting.length +
      filters.facility.length >
    0;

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
  } = useSWR(detailKey, fetcher, {
    dedupingInterval: 30000,
    keepPreviousData: true,
  });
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
    };
  }, [selectedFromList, selectedDetail]);

  const selectedDistance =
    selected && userLocation && selected.lat !== null && selected.lng !== null
      ? haversineKm(
          { lat: userLocation.lat, lng: userLocation.lng },
          { lat: selected.lat, lng: selected.lng },
        )
      : null;

  // Mobile: selecting a temple from peek opens the sheet to half so the card is readable.
  useEffect(() => {
    if (!selectedTempleId || desktop) return;
    setSnap((s) => (s === "peek" ? "half" : s));
  }, [selectedTempleId, desktop]);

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
      sheetRef.current?.classList.add("is-dragging");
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
    sheetRef.current?.classList.remove("is-dragging");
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
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: temple.name, url });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(url);
      setShareStatus("copied");
      setTimeout(() => setShareStatus("idle"), 3000);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setShareStatus("error");
      setTimeout(() => setShareStatus("idle"), 3500);
    }
  };

  // ── Render helpers ────────────────────────────────────────────────────────

  const countLabel =
    listEnabled && listKey
      ? `${list.length}${listRaw?.hasMore ? "+" : ""}`
      : null;
  const sortLabel = userLocation ? "Nearest to you" : "Most significant first";
  const evidenceLine = selected?.evidenceTier
    ? EVIDENCE_LINES[selected.evidenceTier]
    : null;
  const displayName = (t: ExploreTemple) =>
    locale === "te" && t.nameTe ? t.nameTe : t.name;
  const displayDistrict = (t: ExploreTemple) =>
    locale === "te" && t.districtNameTe ? t.districtNameTe : t.districtName;

  const header = (
    <div className="explore-head" data-grabber>
      {!desktop && (
        <button
          type="button"
          className="explore-handle"
          data-handle
          aria-label={snap === "full" ? "Collapse list" : "Expand list"}
          aria-expanded={snap === "full"}
          onClick={cycleSnap}
        >
          <span aria-hidden="true" />
        </button>
      )}
      {district && (
        <div className="explore-context">
          <button
            type="button"
            className="explore-context-back"
            onClick={onBackToState}
          >
            <Glyph name="back" size={16} />
            <span>{stateName}</span>
          </button>
          <span aria-hidden="true">·</span>
          <span className="explore-context-district">
            {locale === "te" && district.nameTe
              ? district.nameTe
              : district.nameEn}
          </span>
        </div>
      )}
      <div className="explore-title-row">
        <h2 className="explore-title">
          {countLabel !== null
            ? `${countLabel} ${countLabel === "1" ? "temple" : "temples"} in view`
            : "Temples in view"}
        </h2>
        {listValidating && listAll.length > 0 && (
          <span className="explore-updating">Updating…</span>
        )}
      </div>
      <p className="explore-sub">{sortLabel}</p>
    </div>
  );

  const selectedCard = selected && (
    <div className="explore-card">
      <div className="explore-card-kicker">
        <Glyph name={networkGlyphFor(selected.slug)} size={18} />
        <span>
          {[selected.tradition, displayDistrict(selected)]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <h2 className="explore-card-name">{displayName(selected)}</h2>
      {locale === "en" && selected.nameTe && (
        <p className="explore-card-native" lang="te">
          {selected.nameTe}
        </p>
      )}
      {evidenceLine && (
        <p className="explore-card-evidence">
          <Glyph
            name={evidenceLine.glyph}
            size={16}
            style={{ color: evidenceLine.color }}
          />
          <span>{evidenceLine.text}</span>
        </p>
      )}
      {selectedDistance !== null && (
        <p className="explore-card-distance">
          {formatDistance(selectedDistance)} away · straight line
        </p>
      )}
      <div className="explore-actions">
        {selected.stateSlug ? (
          <a
            className="explore-primary"
            href={`/${selected.stateSlug}/temples/${selected.slug}`}
          >
            <span>{locale === "en" ? "View temple" : "ఆలయం చూడండి"}</span>
          </a>
        ) : (
          <span className="explore-primary is-disabled" aria-disabled="true">
            <span>{locale === "en" ? "View temple" : "ఆలయం చూడండి"}</span>
          </span>
        )}
        <button
          type="button"
          className="explore-secondary"
          onClick={() => onOpenDetails(selected.slug || selected.id)}
        >
          {locale === "en" ? "Details" : "వివరాలు"}
        </button>
        {selected.lat !== null && selected.lng !== null && (
          <a
            className="explore-secondary"
            href={directionsUrl({
              lat: selected.lat,
              lng: selected.lng,
              label: selected.name,
            })}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Glyph name="route" size={18} />
            <span>{locale === "en" ? "Directions" : "మార్గం"}</span>
          </a>
        )}
        <button
          type="button"
          className={`explore-icon${isSaved ? " is-saved" : ""}`}
          onClick={() => toggleSave(selected.slug || selected.id)}
          aria-label={
            isSaved
              ? locale === "en"
                ? "Remove from saved"
                : "దాచిన వాటి నుండి తీసివేయి"
              : locale === "en"
                ? "Save"
                : "దాచు"
          }
          aria-pressed={isSaved}
        >
          <Glyph
            name="save"
            size={18}
            style={{ fill: isSaved ? "currentColor" : "none" }}
          />
        </button>
        <button
          type="button"
          className="explore-icon"
          onClick={() => handleShare(selected)}
          aria-label={
            shareStatus === "copied"
              ? locale === "en"
                ? "Link copied"
                : "లింక్ కాపీ చేయబడింది"
              : locale === "en"
                ? "Share"
                : "పంచుకోండి"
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
          style={{
            margin: "8px 0 0",
            fontSize: 12,
            fontWeight: 600,
            color:
              shareStatus === "copied" ? "#166534" : "var(--color-bk-verm)",
          }}
        >
          {shareStatus === "copied"
            ? locale === "en"
              ? "Link copied to clipboard"
              : "లింక్ క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది"
            : locale === "en"
              ? "Could not copy link"
              : "లింక్ కాపీ కాలేదు"}
        </p>
      )}
      <button
        type="button"
        className="explore-back explore-card-back"
        onClick={() => onSelect(null)}
      >
        <Glyph name="back" size={16} />
        <span>All temples in view</span>
      </button>
    </div>
  );

  let body: ReactNode;
  if (selectedTempleId) {
    if (selectedCard) {
      body = selectedCard;
    } else if (detailError) {
      body = (
        <div className="explore-empty">
          <p>Could not load this temple.</p>
          <button
            type="button"
            className="explore-back"
            onClick={() => onSelect(null)}
          >
            <Glyph name="back" size={16} />
            <span>All temples in view</span>
          </button>
        </div>
      );
    } else {
      body = (
        <p className="explore-empty">
          {detailLoading || !detailRaw
            ? "Loading temple…"
            : "Temple not found."}
        </p>
      );
    }
  } else if (!viewport) {
    body = <p className="explore-empty">Loading map…</p>;
  } else if (!listEnabled) {
    body = (
      <div className="explore-empty">
        <p>Zoom in to list temples{stateName ? ` in ${stateName}` : ""}.</p>
        <p className="explore-empty-sub">
          Temples are listed once the map is zoomed closer.
        </p>
      </div>
    );
  } else if (listError && !listRaw) {
    body = (
      <div className="explore-empty">
        <p>Could not load temples in this area.</p>
        <p className="explore-empty-sub">Pan the map to try again.</p>
      </div>
    );
  } else if (!listRaw && listLoading) {
    body = <p className="explore-empty">Loading temples…</p>;
  } else if (listAll.length === 0) {
    body = (
      <div className="explore-empty">
        <p>No published temples in this area.</p>
        <p className="explore-empty-sub">Pan or zoom out to see more.</p>
      </div>
    );
  } else if (list.length === 0) {
    body = (
      <div className="explore-empty">
        <p>No temples match these filters.</p>
        {hasFilters && onClearFilters && (
          <button
            type="button"
            className="explore-back"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        )}
      </div>
    );
  } else {
    body = (
      <ul className="explore-list-items" aria-label="Temples in view">
        {list.map((t) => {
          const d = distanceOf(t);
          const selectedRow =
            t.id === selectedTempleId || t.slug === selectedTempleId;
          return (
            <li key={t.id}>
              <button
                type="button"
                className={`explore-row${selectedRow ? " is-selected" : ""}`}
                aria-current={selectedRow ? "true" : undefined}
                onClick={() => onSelect(t)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") onHover?.(t.id);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") onHover?.(null);
                }}
              >
                <Glyph
                  name={networkGlyphFor(t.slug)}
                  size={20}
                  className="explore-row-glyph"
                />
                <span className="explore-row-body">
                  <span className="explore-row-name">{displayName(t)}</span>
                  {locale === "en" && t.nameTe && (
                    <span className="explore-row-native" lang="te">
                      {t.nameTe}
                    </span>
                  )}
                  <span className="explore-row-meta">
                    {[t.tradition, t.locality || displayDistrict(t)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {d !== null && Number.isFinite(d) && (
                  <span className="explore-row-dist">{formatDistance(d)}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const sheetClass = [
    "explore-sheet",
    desktop ? "is-desktop" : "is-mobile",
    !desktop && snap === "full" ? "is-full" : "",
    !desktop && tabBarVisible ? "is-above-tabbar" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const listClass = `explore-list${!desktop && snap === "full" ? " is-scrollable" : ""}`;

  // Mobile browse state: sacred routes sit above the temple list. Desktop shows them in the map's bottom band.
  const routesRow =
    !desktop &&
    showRoutes &&
    onRouteSelect &&
    !selectedTempleId &&
    !district ? (
      <section
        className="explore-routes"
        aria-labelledby="explore-routes-title"
      >
        <h3 id="explore-routes-title" className="explore-routes-title">
          Sacred routes
        </h3>
        <div className="explore-routes-row">
          {SACRED_ROUTES.map((route) => (
            <button
              key={route.id}
              type="button"
              className="explore-route-card"
              onClick={() => onRouteSelect(route)}
            >
              <span className="explore-route-top">
                <span>{route.number}</span>
                <Glyph name={route.glyph} size={18} />
              </span>
              <span className="explore-route-title">{route.title}</span>
              <span className="explore-route-start">{route.start}</span>
            </button>
          ))}
        </div>
      </section>
    ) : null;

  // Mobile: the handle is the keyboard/tap target for snapping. Desktop has no handle.
  const handleOnly = !desktop && (
    <div className="explore-head" data-grabber>
      <button
        type="button"
        className="explore-handle"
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
      {selected ? handleOnly : header}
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

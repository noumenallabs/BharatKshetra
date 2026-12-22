"use client";

// Authority: saved IDs resolve via published catalog /api/v1/temples (P0-01) — DB is sole truth, no mock fallback.

import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  Suspense,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookOpen,
  Braces,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Compass,
  FileText,
  FolderInput,
  GripVertical,
  Landmark,
  Map as MapIcon,
  MapPin,
  MapPinOff,
  Navigation,
  NotebookPen,
  Pencil,
  Plus,
  Printer,
  Route as RouteIcon,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import {
  useSavedPlaces,
  type ExportableTemple,
} from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import { resolveBilingualHeading } from "@/lib/i18n/dictionary";
import { calculateRouteDistanceKm } from "@/lib/saved-places/store";
import { mapFacilitiesToLabels } from "@/lib/domain/public-display";
import {
  buildMultiStopDirectionsLegs,
  buildSingleStopDirectionsUrl,
} from "@/lib/geo/google-maps";
import { GoogleMapsExportButton } from "@/components/circuits/google-maps-export-button";
import {
  CircuitRouteMap,
  type CircuitMapStop,
} from "@/components/circuits/circuit-route-map";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { detectLocalLang } from "@/lib/i18n/local-script";

export interface TempleDetail {
  id: string;
  slug: string;
  stateSlug: string;
  name: string;
  nameTe: string | null;
  nameLocalLang?: string | null;
  locality: string;
  localityTe?: string | null;
  districtName: string;
  districtSlug?: string;
  districtNameTe?: string | null;
  deity: string;
  setting: string;
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities?: string[];
  features?: string[];
  history?: unknown[];
  visit?: {
    morning?: string;
    evening?: string;
    accessibility?: string;
    transport?: string;
  };
  sourceStatus?: string;
}

type VisitedFilter = "all" | "unvisited" | "visited";

function normalizeTemple(
  raw: Record<string, any>,
  locale: "en" | "te" = "en",
): TempleDetail {
  const name =
    raw?.name?.en ??
    raw?.name_en ??
    raw?.name?.primary ??
    raw?.name ??
    raw?.title ??
    raw?.slug ??
    "Unknown Temple";
  const nameTe =
    raw?.name?.local ?? raw?.name_local ?? raw?.name_te ?? raw?.nameTe ?? null;
  const districtName =
    raw?.district?.name ?? raw?.districtName ?? raw?.district_name ?? "India";
  const districtSlug =
    raw?.district?.slug ?? raw?.districtSlug ?? raw?.district_slug ?? "unknown";
  const stateSlug =
    raw?.state?.slug ?? raw?.stateSlug ?? raw?.state_slug ?? "andhra-pradesh";
  const nameLocalLang = nameTe
    ? (raw?.name?.localLang ??
      raw?.name_local_lang ??
      raw?.nameLocalLang ??
      detectLocalLang(nameTe, stateSlug))
    : null;
  const locality =
    raw?.locality?.en ?? raw?.locality_en ?? raw?.locality ?? districtName;
  const lat =
    typeof raw?.location?.latitude === "number"
      ? raw.location.latitude
      : typeof raw?.latitude === "number"
        ? raw.latitude
        : typeof raw?.lat === "number"
          ? raw.lat
          : null;
  const lng =
    typeof raw?.location?.longitude === "number"
      ? raw.location.longitude
      : typeof raw?.longitude === "number"
        ? raw.longitude
        : typeof raw?.lng === "number"
          ? raw.lng
          : null;
  const overview =
    raw?.overview?.summary ??
    raw?.summary_en ??
    raw?.overview ??
    raw?.description ??
    "";
  return {
    id: String(raw?.id ?? raw?.slug),
    slug: String(raw?.slug ?? raw?.canonical_slug ?? raw?.id),
    stateSlug,
    name,
    nameTe,
    nameLocalLang,
    locality,
    localityTe: raw?.locality?.te ?? raw?.locality_te ?? null,
    districtName,
    districtSlug,
    districtNameTe: raw?.district?.localName ?? raw?.districtNameTe ?? null,
    deity:
      raw?.traditions?.[0]?.name ??
      raw?.deity ??
      raw?.primaryDeity ??
      "Sacred Kshetram",
    setting: raw?.settings?.[0]?.name ?? raw?.setting ?? "Town",
    lat,
    lng,
    overview:
      overview ||
      "Architectural and historical overview is currently being compiled.",
    overviewTe:
      raw?.overview?.summaryTe ?? raw?.summary_te ?? raw?.overviewTe ?? null,
    specialities: (raw?.specialities ?? raw?.temple_specialities ?? [])
      .map((s: any) => (typeof s === "string" ? s : s.text))
      .filter(Boolean),
    features: mapFacilitiesToLabels(raw?.facilities, locale),
    history: raw?.claims ?? raw?.history ?? [],
    visit: raw?.visit,
    sourceStatus: raw?.sourceStatus ?? "",
  };
}

function detailToExportable(t: TempleDetail): ExportableTemple {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    nameTe: t.nameTe,
    deity: t.deity,
    districtName: t.districtName,
    locality: t.locality,
    coordinates:
      typeof t.lat === "number" && typeof t.lng === "number"
        ? { lat: t.lat, lng: t.lng }
        : null,
    timings:
      t.visit?.morning || t.visit?.evening
        ? [t.visit.morning, t.visit.evening].filter(Boolean).join(" · ")
        : undefined,
  };
}

function SavedPlacesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sharedIdsParam = searchParams.get("ids");
  const sharedIds = useMemo(
    () =>
      sharedIdsParam
        ? sharedIdsParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    [sharedIdsParam],
  );

  const {
    savedTempleIds,
    allSavedTempleIds,
    lists,
    activeListId,
    activeList,
    activeDays,
    setActiveList,
    createList,
    renameList,
    deleteList,
    addSave,
    removeSave,
    removeSaveFromAllLists,
    clearAllSaved,
    moveTempleToList,
    addTempleToList,
    addDay,
    renameDay,
    removeDay,
    moveStopToDay,
    reorderStopInDays,
    customNotes,
    setCustomNote,
    getCustomNote,
    isVisited,
    toggleVisited,
    registerTempleIdentity,
    exportItineraryJson,
    exportItineraryMarkdown,
  } = useSavedPlaces();

  const { language: locale, t } = useLanguage();

  const [fetchState, setFetchState] = useState<{
    key: string;
    temples: Record<string, TempleDetail>;
    missingIds: string[];
  }>({ key: "", temples: {}, missingIds: [] });
  const [copiedShare, setCopiedShare] = useState(false);
  const [exportedMd, setExportedMd] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [visitedFilter, setVisitedFilter] = useState<VisitedFilter>("all");
  const [viewingAllSaved, setViewingAllSaved] = useState(false);

  // Multi-day itinerary & synchronized route map state
  const [selectedStopOrder, setSelectedStopOrder] = useState<number | null>(
    null,
  );
  const [mapDayFilter, setMapDayFilter] = useState<string>("all");
  const [isMobileMapOpen, setIsMobileMapOpen] = useState<boolean>(true);
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [editingDayTitle, setEditingDayTitle] = useState<string>("");
  const [draggingStop, setDraggingStop] = useState<{
    dayId: string;
    index: number;
    templeId: string;
  } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<{
    dayId: string;
    index?: number;
  } | null>(null);

  // List creation / rename inline form state
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [isRenamingList, setIsRenamingList] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [confirmAction, setConfirmAction] = useState<"clear" | "delete" | null>(
    null,
  );

  const isSharedView = sharedIds.length > 0;
  const isAllSavedTab = !isSharedView && viewingAllSaved && lists.length > 1;
  const canEditDays = !isSharedView && !isAllSavedTab;
  const activeIds = isSharedView
    ? sharedIds
    : isAllSavedTab
      ? allSavedTempleIds
      : savedTempleIds;

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const activeKey =
    activeIds.length > 0 ? `${locale}:${activeIds.join(",")}` : "";

  // Fetch published temple details for all IDs in view
  useEffect(() => {
    if (!activeKey) {
      return;
    }
    const ctrl = new AbortController();
    Promise.allSettled(
      activeIds.map((id) =>
        fetch(`/api/v1/temples/${encodeURIComponent(id)}?locale=${locale}`, {
          signal: ctrl.signal,
        }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      ),
    )
      .then((results) => {
        if (ctrl.signal.aborted) return;
        const map: Record<string, TempleDetail> = {};
        const miss: string[] = [];
        results.forEach((res, idx) => {
          const id = activeIds[idx];
          if (res.status === "fulfilled") {
            const raw = (res.value as any)?.data ?? res.value;
            if (raw?.slug || raw?.id || raw?.canonical_slug) {
              try {
                const detail = normalizeTemple(raw, locale);
                map[id] = detail;
                if (detail.id) map[detail.id] = detail;
                if (detail.slug) map[detail.slug] = detail;
                if (detail.id && detail.slug && detail.id !== detail.slug) {
                  registerTempleIdentity(detail.id, detail.slug);
                }
              } catch {
                map[id] = raw as TempleDetail;
              }
            } else {
              miss.push(id);
            }
          } else {
            miss.push(id);
          }
        });
        setFetchState({ key: activeKey, temples: map, missingIds: miss });
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setFetchState({
          key: activeKey,
          temples: {},
          missingIds: activeIds.slice(),
        });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, locale, registerTempleIdentity]);

  const liveTemples = useMemo<Record<string, TempleDetail>>(
    () => (activeKey && fetchState.key === activeKey ? fetchState.temples : {}),
    [activeKey, fetchState],
  );
  const missingIds = useMemo<string[]>(
    () =>
      activeKey && fetchState.key === activeKey ? fetchState.missingIds : [],
    [activeKey, fetchState],
  );
  const isLoadingTemples = Boolean(activeKey) && fetchState.key !== activeKey;

  // Ordered resolved temples with their true 0-based index in activeIds
  const resolvedEntries = useMemo(() => {
    const result: Array<{ temple: TempleDetail; listIndex: number }> = [];
    const seen = new Set<string>();
    if (!liveTemples) return result;
    activeIds.forEach((id, idx) => {
      const temple = liveTemples[id];
      const dedupeKey = temple?.id || temple?.slug;
      if (temple && dedupeKey && !seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        result.push({ temple, listIndex: idx });
      }
    });
    return result;
  }, [activeIds, liveTemples]);

  const savedTemples = useMemo(
    () => resolvedEntries.map((e) => e.temple),
    [resolvedEntries],
  );

  const navigationLegs = useMemo(
    () =>
      buildMultiStopDirectionsLegs(
        savedTemples.map((t, idx) => ({
          lat: t.lat ?? undefined,
          lng: t.lng ?? undefined,
          query: t.name || t.slug,
          stopNumber: idx + 1,
        })),
      ),
    [savedTemples],
  );

  const checkVisited = useCallback(
    (temple: TempleDetail): boolean => {
      if (isAllSavedTab) {
        return lists.some(
          (l) => isVisited(temple.id, l.id) || isVisited(temple.slug, l.id),
        );
      }
      return isVisited(temple.id) || isVisited(temple.slug);
    },
    [isAllSavedTab, lists, isVisited],
  );

  const visitedCount = useMemo(
    () => savedTemples.filter((t) => checkVisited(t)).length,
    [savedTemples, checkVisited],
  );

  const filteredEntries = useMemo(() => {
    if (visitedFilter === "all") return resolvedEntries;
    return resolvedEntries.filter(({ temple }) => {
      const visited = checkVisited(temple);
      return visitedFilter === "visited" ? visited : !visited;
    });
  }, [resolvedEntries, visitedFilter, checkVisited]);

  const configuredDaysCount = canEditDays
    ? Math.max(1, activeDays.length)
    : Math.max(1, Math.ceil(savedTemples.length / 2));

  const estimatedKm = useMemo(
    () =>
      calculateRouteDistanceKm(
        savedTemples.map((t) => ({
          coordinates:
            typeof t.lat === "number" && typeof t.lng === "number"
              ? { lat: t.lat, lng: t.lng }
              : null,
        })),
      ),
    [savedTemples],
  );

  // Group resolved stops into day buckets with global 1-based stop numbers,
  // per-day distances, and per-day Google Maps directions.
  const dayBuckets = useMemo(() => {
    const sourceDays = canEditDays
      ? activeDays
      : [{ id: "day-1", title: "Day 1", templeIds: activeIds }];

    const seen = new Set<string>();
    let globalStopCounter = 0;

    return sourceDays.map((day, dayIndex) => {
      const entries: Array<{
        temple: TempleDetail;
        dayStopIndex: number;
        globalStopNumber: number;
      }> = [];

      if (liveTemples) {
        day.templeIds.forEach((rawId, dayStopIndex) => {
          const temple = liveTemples[rawId];
          const dedupeKey = temple?.id || temple?.slug;
          if (temple && dedupeKey && !seen.has(dedupeKey)) {
            seen.add(dedupeKey);
            globalStopCounter += 1;
            entries.push({
              temple,
              dayStopIndex,
              globalStopNumber: globalStopCounter,
            });
          }
        });
      }

      const visibleEntries =
        visitedFilter === "all"
          ? entries
          : entries.filter(({ temple }) => {
              const visited = checkVisited(temple);
              return visitedFilter === "visited" ? visited : !visited;
            });

      const dayTemples = entries.map((e) => e.temple);
      const distanceKm = calculateRouteDistanceKm(
        dayTemples.map((t) => ({
          coordinates:
            typeof t.lat === "number" &&
            Number.isFinite(t.lat) &&
            typeof t.lng === "number" &&
            Number.isFinite(t.lng)
              ? { lat: t.lat, lng: t.lng }
              : null,
        })),
      );

      const directionsLegs = buildMultiStopDirectionsLegs(
        entries.map(({ temple, globalStopNumber }) => ({
          lat: temple.lat ?? undefined,
          lng: temple.lng ?? undefined,
          query: temple.name || temple.slug,
          stopNumber: globalStopNumber,
        })),
      );

      const singleDirectionsUrl =
        entries.length === 1
          ? buildSingleStopDirectionsUrl({
              lat: entries[0].temple.lat ?? undefined,
              lng: entries[0].temple.lng ?? undefined,
              query: entries[0].temple.name || entries[0].temple.slug,
            })
          : null;

      return {
        id: day.id,
        title: day.title,
        dayIndex,
        rawStopCount: day.templeIds.length,
        entries,
        visibleEntries,
        distanceKm,
        directionsLegs,
        singleDirectionsUrl,
      };
    });
  }, [
    canEditDays,
    activeDays,
    activeIds,
    liveTemples,
    visitedFilter,
    checkVisited,
  ]);

  const effectiveMapDayFilter = useMemo(() => {
    if (mapDayFilter === "all") return "all";
    return dayBuckets.some((b) => b.id === mapDayFilter) ? mapDayFilter : "all";
  }, [mapDayFilter, dayBuckets]);

  const mapFilteredBuckets = useMemo(() => {
    if (effectiveMapDayFilter === "all") return dayBuckets;
    return dayBuckets.filter((b) => b.id === effectiveMapDayFilter);
  }, [dayBuckets, effectiveMapDayFilter]);

  const mapFilteredEntries = useMemo(
    () => mapFilteredBuckets.flatMap((b) => b.entries),
    [mapFilteredBuckets],
  );

  const mapStops: CircuitMapStop[] = useMemo(
    () =>
      mapFilteredEntries
        .filter(
          ({ temple }) =>
            typeof temple.lat === "number" &&
            Number.isFinite(temple.lat) &&
            typeof temple.lng === "number" &&
            Number.isFinite(temple.lng),
        )
        .map(({ temple, globalStopNumber }) => ({
          order: globalStopNumber,
          name:
            locale === "te" && temple.nameLocalLang === "te" && temple.nameTe
              ? temple.nameTe
              : temple.name,
          lat: temple.lat as number,
          lng: temple.lng as number,
        })),
    [mapFilteredEntries, locale],
  );

  const mapFilteredDistanceKm = useMemo(
    () =>
      calculateRouteDistanceKm(
        mapFilteredEntries.map(({ temple }) => ({
          coordinates:
            typeof temple.lat === "number" &&
            Number.isFinite(temple.lat) &&
            typeof temple.lng === "number" &&
            Number.isFinite(temple.lng)
              ? { lat: temple.lat, lng: temple.lng }
              : null,
        })),
      ),
    [mapFilteredEntries],
  );

  let selectedStopSummary: {
    order: number;
    temple: TempleDetail;
    dayTitle: string;
    dayDistanceKm: number;
  } | null = null;
  if (selectedStopOrder !== null) {
    for (const bucket of dayBuckets) {
      const found = bucket.entries.find(
        (e) => e.globalStopNumber === selectedStopOrder,
      );
      if (found) {
        selectedStopSummary = {
          order: found.globalStopNumber,
          temple: found.temple,
          dayTitle: bucket.title,
          dayDistanceKm: bucket.distanceKm,
        };
        break;
      }
    }
  }

  const handleSelectStopFromMap = useCallback((order: number) => {
    setSelectedStopOrder(order);
    if (typeof document !== "undefined") {
      const target = document.getElementById(`stop-${order}`);
      if (target) {
        const reducedMotion = Boolean(
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
        );
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center",
        });
      }
    }
  }, []);

  const displayListName = isSharedView
    ? t("saved_shared_title")
    : isAllSavedTab
      ? t("saved_all_saved_name")
      : activeList.name;

  const canReorder = canEditDays && visitedFilter === "all";

  // Handlers
  const handleRemove = (temple: TempleDetail) => {
    if (isAllSavedTab) {
      removeSaveFromAllLists(temple.id);
    } else {
      removeSave(temple.id);
    }
  };

  const handleToggleVisited = (temple: TempleDetail) => {
    if (isAllSavedTab) {
      const currentlyVisited = checkVisited(temple);
      lists.forEach((l) => {
        if (
          l.templeIds.includes(temple.id) ||
          l.templeIds.includes(temple.slug)
        ) {
          if (isVisited(temple.id, l.id) === currentlyVisited) {
            toggleVisited(temple.id, l.id);
          }
        }
      });
    } else {
      toggleVisited(temple.id);
    }
  };

  const handleClearAll = () => {
    setConfirmAction("clear");
  };

  const handleSaveSharedToDevice = () => {
    let savedCount = 0;
    sharedIds.forEach((rawId) => {
      const resolved = liveTemples?.[rawId];
      if (resolved) {
        if (resolved.id && resolved.slug && resolved.id !== resolved.slug) {
          registerTempleIdentity(resolved.id, resolved.slug);
        }
        addSave(resolved.id || resolved.slug);
      } else {
        addSave(rawId);
      }
      savedCount += 1;
    });
    setViewingAllSaved(false);
    showToast(
      `Saved ${savedCount} ${savedCount === 1 ? "stop" : "stops"} to "${activeList.name}".`,
    );
    router.replace("/saved");
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShareItinerary = () => {
    if (typeof window !== "undefined" && savedTemples.length > 0) {
      const slugs = savedTemples.map((t) => t.slug || t.id);
      const shareUrl = `${window.location.origin}/saved?ids=${encodeURIComponent(slugs.join(","))}`;
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 3000);
    }
  };

  const handleExportJson = () => {
    if (savedTemples.length === 0) return;
    exportItineraryJson(
      savedTemples.map(detailToExportable),
      displayListName,
      canEditDays ? activeDays : undefined,
    );
    showToast(`Exported "${displayListName}" as JSON.`);
  };

  const handleExportMarkdown = () => {
    if (savedTemples.length === 0) return;
    const md = exportItineraryMarkdown(
      savedTemples.map(detailToExportable),
      displayListName,
      canEditDays ? activeDays : undefined,
    );
    navigator.clipboard?.writeText(md).catch(() => {});
    const sluggedName = displayListName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bharatkshetra-${sluggedName || "itinerary"}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedMd(true);
    setTimeout(() => setExportedMd(false), 3000);
  };

  const handleMoveStopUp = (
    dayIndex: number,
    dayId: string,
    stopIndexInDay: number,
  ) => {
    if (!canReorder) return;
    if (stopIndexInDay > 0) {
      reorderStopInDays(dayId, stopIndexInDay, dayId, stopIndexInDay - 1);
    } else if (dayIndex > 0) {
      const prevDay = activeDays[dayIndex - 1];
      reorderStopInDays(dayId, 0, prevDay.id, prevDay.templeIds.length);
    }
  };

  const handleMoveStopDown = (
    dayIndex: number,
    dayId: string,
    stopIndexInDay: number,
    dayStopCount: number,
  ) => {
    if (!canReorder) return;
    if (stopIndexInDay < dayStopCount - 1) {
      reorderStopInDays(dayId, stopIndexInDay, dayId, stopIndexInDay + 1);
    } else if (dayIndex < activeDays.length - 1) {
      const nextDay = activeDays[dayIndex + 1];
      reorderStopInDays(dayId, stopIndexInDay, nextDay.id, 0);
    }
  };

  const handleAddDay = () => {
    addDay();
    showToast(`Added Day ${activeDays.length + 1}.`);
  };

  const handleSaveDayRename = (e: React.FormEvent, dayId: string) => {
    e.preventDefault();
    const trimmed = editingDayTitle.trim();
    if (!trimmed) {
      setEditingDayId(null);
      return;
    }
    renameDay(dayId, trimmed);
    setEditingDayId(null);
    showToast(`Renamed day to "${trimmed}".`);
  };

  const handleRemoveEmptyDay = (dayId: string, dayTitle: string) => {
    removeDay(dayId);
    if (mapDayFilter === dayId) {
      setMapDayFilter("all");
    }
    showToast(`Removed empty "${dayTitle}".`);
  };

  const handleCreateListSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    createList(trimmed);
    setViewingAllSaved(false);
    setNewListName("");
    setIsCreatingList(false);
    setVisitedFilter("all");
    showToast(`Created trip list "${trimmed}".`);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    renameList(activeListId, trimmed);
    setIsRenamingList(false);
    showToast(`Renamed list to "${trimmed}".`);
  };

  const handleDeleteActiveList = () => {
    if (lists.length <= 1) return;
    setConfirmAction("delete");
  };

  // Ensure customNotes reference stays reactive for inline inputs
  void customNotes;

  return (
    <div
      className="min-h-screen"
      style={{
        background: "var(--color-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-text-primary)",
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-5 pt-8 pb-20 sm:px-6">
        {/* Status / Warning Banners */}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center justify-between gap-3 rounded border px-4 py-2.5 text-sm print:hidden"
            style={{
              background: "var(--color-surface)",
              borderColor: "var(--color-accent)",
              color: "var(--color-text-primary)",
            }}
          >
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2
                size={16}
                style={{ color: "var(--color-accent)", flexShrink: 0 }}
              />
              {statusMessage}
            </span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label={t("saved_dismiss_notification")}
              className="p-1"
              style={{ color: "var(--color-text-muted)" }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {missingIds.length > 0 && (
          <div
            className="mb-4 rounded border px-4 py-2 text-center text-xs print:hidden"
            style={{
              background: "var(--color-status-unverified-wash)",
              borderColor: "var(--color-status-unverified)",
              color: "var(--color-text-primary)",
            }}
          >
            {missingIds.length} {t("saved_missing_notice")}
          </div>
        )}

        {/* Top Header Row */}
        <section className="flex flex-col justify-between gap-5 pb-6 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <h1
              lang={locale === "te" ? "te" : undefined}
              className="m-0 font-normal tracking-tight"
              style={{
                fontFamily:
                  locale === "te"
                    ? "var(--font-telugu)"
                    : "var(--font-display)",
                fontSize: "clamp(28px, 4vw, 36px)",
                lineHeight: locale === "te" ? 1.4 : 1.2,
                color: "var(--color-text-primary)",
              }}
            >
              {isSharedView ? t("saved_shared_title") : t("saved_my_title")}
            </h1>
            <p
              lang={locale === "te" ? "te" : undefined}
              className="m-0 text-sm sm:text-[15px]"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {isSharedView
                ? t("saved_shared_subtitle_planner")
                : t("saved_my_subtitle_planner")}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {isSharedView && savedTemples.length > 0 && (
              <button
                type="button"
                onClick={handleSaveSharedToDevice}
                className="inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-semibold transition-colors"
                style={{
                  borderColor: "var(--color-accent)",
                  background: "var(--color-accent)",
                  color: "var(--color-surface)",
                }}
              >
                <Bookmark size={14} />
                <span>{t("saved_save_to_device")}</span>
              </button>
            )}

            {savedTemples.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleShareItinerary}
                  className="inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  {copiedShare ? (
                    <CheckCircle2
                      size={14}
                      style={{ color: "var(--color-accent)" }}
                    />
                  ) : (
                    <Share2
                      size={14}
                      style={{ color: "var(--color-text-secondary)" }}
                    />
                  )}
                  <span>
                    {copiedShare
                      ? t("saved_share_copied")
                      : t("saved_share_itinerary")}
                  </span>
                </button>

                <GoogleMapsExportButton legs={navigationLegs} />

                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  {exportedMd ? (
                    <CheckCircle2
                      size={14}
                      style={{ color: "var(--color-accent)" }}
                    />
                  ) : (
                    <FileText
                      size={14}
                      style={{ color: "var(--color-text-secondary)" }}
                    />
                  )}
                  <span>
                    {exportedMd
                      ? t("saved_markdown_exported")
                      : t("saved_export_markdown")}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <Braces
                    size={14}
                    style={{ color: "var(--color-text-secondary)" }}
                  />
                  <span>{t("saved_export_json")}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <Printer
                    size={14}
                    style={{ color: "var(--color-text-secondary)" }}
                  />
                  <span>{t("saved_print")}</span>
                </button>

                {!isSharedView && !isAllSavedTab && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold transition-colors"
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--color-accent) 35%, var(--color-border))",
                      background: "var(--color-accent-soft)",
                      color: "var(--color-accent)",
                    }}
                  >
                    <Trash2 size={14} />
                    <span>{t("saved_clear_all_short")}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        {/* Horizontal Trip-List Bar */}
        {!isSharedView && (
          <section
            className="print:hidden"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label={t("saved_lists_aria")}
                className="flex items-center gap-6 overflow-x-auto"
              >
                {lists.map((list) => {
                  const selected = !isAllSavedTab && list.id === activeListId;
                  return (
                    <button
                      key={list.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setViewingAllSaved(false);
                        setActiveList(list.id);
                        setIsRenamingList(false);
                        setMapDayFilter("all");
                        setSelectedStopOrder(null);
                        setEditingDayId(null);
                      }}
                      className="font-tabular whitespace-nowrap pb-3 text-sm font-semibold transition-colors"
                      style={{
                        borderBottom: selected
                          ? "2px solid var(--color-accent)"
                          : "2px solid transparent",
                        color: selected
                          ? "var(--color-accent)"
                          : "var(--color-text-secondary)",
                        background: "transparent",
                        borderTop: "none",
                        borderLeft: "none",
                        borderRight: "none",
                      }}
                    >
                      {list.name} ({list.templeIds.length})
                    </button>
                  );
                })}

                {lists.length > 1 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isAllSavedTab}
                    onClick={() => {
                      setViewingAllSaved(true);
                      setIsRenamingList(false);
                      setMapDayFilter("all");
                      setSelectedStopOrder(null);
                      setEditingDayId(null);
                    }}
                    className="font-tabular whitespace-nowrap pb-3 text-sm font-semibold transition-colors"
                    style={{
                      borderBottom: isAllSavedTab
                        ? "2px solid var(--color-accent)"
                        : "2px solid transparent",
                      color: isAllSavedTab
                        ? "var(--color-accent)"
                        : "var(--color-text-secondary)",
                      background: "transparent",
                      borderTop: "none",
                      borderLeft: "none",
                      borderRight: "none",
                    }}
                  >
                    {t("saved_all_saved_tab")} ({allSavedTempleIds.length})
                  </button>
                )}
              </div>

              <div className="mb-2 flex items-center gap-2">
                {!isAllSavedTab && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setRenameValue(activeList.name);
                        setIsRenamingList((v) => !v);
                        setIsCreatingList(false);
                      }}
                      aria-label={`${t("saved_rename")} ${activeList.name}`}
                      title={t("saved_rename_list_title")}
                      className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-semibold"
                      style={{
                        borderColor: "var(--color-border)",
                        background: "var(--color-surface)",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      <Pencil size={13} />
                      <span className="hidden sm:inline">
                        {t("saved_rename")}
                      </span>
                    </button>
                    {lists.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteActiveList}
                        aria-label={`${t("saved_delete_list")} ${activeList.name}`}
                        title={t("saved_delete_list")}
                        className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-semibold"
                        style={{
                          borderColor: "var(--color-border)",
                          background: "var(--color-surface)",
                          color: "var(--color-accent)",
                        }}
                      >
                        <Trash2 size={13} />
                        <span className="hidden sm:inline">
                          {t("saved_delete_list")}
                        </span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingList((v) => !v);
                    setIsRenamingList(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                >
                  <Plus size={14} style={{ color: "var(--color-accent)" }} />
                  <span>{t("saved_new_trip_list")}</span>
                </button>
              </div>
            </div>

            {/* Inline Create Trip List Form */}
            {isCreatingList && (
              <form
                onSubmit={handleCreateListSubmit}
                className="mb-3 mt-1 flex flex-wrap items-center gap-2 rounded border p-3"
                style={{
                  background: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder={t("saved_new_list_placeholder")}
                  aria-label={t("saved_new_trip_list")}
                  autoFocus
                  className="min-w-[220px] flex-1 rounded border px-3 py-1.5 text-sm"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-canvas)",
                    color: "var(--color-text-primary)",
                  }}
                />
                <button
                  type="submit"
                  className="rounded border px-3.5 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: "var(--color-accent)",
                    background: "var(--color-accent)",
                    color: "var(--color-surface)",
                  }}
                >
                  {t("saved_create_list")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingList(false);
                    setNewListName("");
                  }}
                  className="rounded border px-3 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {t("saved_cancel")}
                </button>
              </form>
            )}

            {/* Inline Rename List Form */}
            {isRenamingList && !isAllSavedTab && (
              <form
                onSubmit={handleRenameSubmit}
                className="mb-3 mt-1 flex flex-wrap items-center gap-2 rounded border p-3"
                style={{
                  background: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  aria-label={t("saved_rename_list_title")}
                  autoFocus
                  className="min-w-[220px] flex-1 rounded border px-3 py-1.5 text-sm"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-canvas)",
                    color: "var(--color-text-primary)",
                  }}
                />
                <button
                  type="submit"
                  className="rounded border px-3.5 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: "var(--color-accent)",
                    background: "var(--color-accent)",
                    color: "var(--color-surface)",
                  }}
                >
                  {t("saved_save_name")}
                </button>
                <button
                  type="button"
                  onClick={() => setIsRenamingList(false)}
                  className="rounded border px-3 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {t("saved_cancel")}
                </button>
              </form>
            )}
          </section>
        )}

        {/* Loading Skeleton / Empty State */}
        {isLoadingTemples && savedTemples.length === 0 ? (
          <div
            className="mt-6 flex flex-col gap-4"
            role="status"
            aria-label="Loading saved itinerary"
          >
            {Array.from({
              length: Math.min(3, Math.max(1, activeIds.length)),
            }).map((_, i) => (
              <div
                key={`skeleton-${i}`}
                className="rounded border p-5"
                style={{
                  background: "var(--color-surface)",
                  borderColor: "var(--color-border)",
                }}
              >
                <div className="saved-skeleton-shimmer mb-3 h-5 w-2/5 rounded" />
                <div className="saved-skeleton-shimmer mb-2 h-3.5 w-3/5 rounded" />
                <div className="saved-skeleton-shimmer h-3.5 w-1/3 rounded" />
              </div>
            ))}
          </div>
        ) : savedTemples.length === 0 ? (
          <div
            className="mt-6 rounded border px-6 py-16 text-center"
            style={{
              background: "var(--color-surface)",
              borderColor: "var(--color-border)",
            }}
          >
            <Bookmark
              size={40}
              style={{
                color: "var(--color-ev-tradition)",
                margin: "0 auto 16px",
              }}
            />
            <h2
              lang={locale === "te" ? "te" : undefined}
              className="m-0 mb-2 text-xl font-normal"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {isSharedView
                ? t("saved_empty_shared_heading")
                : t("saved_empty_heading")}
            </h2>
            <p
              lang={locale === "te" ? "te" : undefined}
              className="mx-auto mb-6 max-w-[460px] text-sm leading-relaxed"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {t("saved_empty_body")}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded px-5 py-2.5 text-sm font-semibold no-underline"
              style={{
                background: "var(--color-accent)",
                color: "var(--color-surface)",
              }}
            >
              <Compass size={16} />
              <span>{t("saved_explore_atlas")}</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Warm Parchment Summary Strip */}
            <section
              className="mt-6 flex flex-col justify-between gap-4 rounded border px-5 py-3.5 sm:flex-row sm:items-center"
              style={{
                background: "var(--color-surface-sunk)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <Landmark
                    size={16}
                    style={{ color: "var(--color-ev-tradition)" }}
                  />
                  <span>
                    {savedTemples.length}{" "}
                    {savedTemples.length === 1
                      ? t("saved_temple_singular")
                      : t("saved_temples_plural")}
                  </span>
                </div>

                {!isSharedView && (
                  <>
                    <span
                      className="hidden sm:inline"
                      style={{ color: "var(--color-border)" }}
                      aria-hidden="true"
                    >
                      |
                    </span>
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        size={16}
                        style={{ color: "var(--color-accent)" }}
                      />
                      <span data-testid="visited-counter">
                        {visitedCount} {t("saved_visited_of")}{" "}
                        {savedTemples.length} {t("saved_visited_suffix")}
                      </span>
                    </div>
                  </>
                )}

                <span
                  className="hidden sm:inline"
                  style={{ color: "var(--color-border)" }}
                  aria-hidden="true"
                >
                  |
                </span>
                <div className="flex items-center gap-2">
                  <Clock
                    size={16}
                    style={{ color: "var(--color-ev-tradition)" }}
                  />
                  <span data-testid="days-summary">
                    {canEditDays
                      ? `${configuredDaysCount} ${configuredDaysCount === 1 ? t("saved_day") : t("saved_days")}`
                      : `~${configuredDaysCount} ${configuredDaysCount === 1 ? t("saved_day") : t("saved_days")}`}
                  </span>
                </div>

                {estimatedKm > 0 && (
                  <>
                    <span
                      className="hidden sm:inline"
                      style={{ color: "var(--color-border)" }}
                      aria-hidden="true"
                    >
                      |
                    </span>
                    <div className="flex items-center gap-2">
                      <RouteIcon
                        size={16}
                        style={{ color: "var(--color-ev-tradition)" }}
                      />
                      <span data-testid="distance-summary">
                        ~{estimatedKm.toLocaleString()} km
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Segmented Filter Control */}
              {!isSharedView && (
                <div
                  role="group"
                  aria-label={t("saved_filter_aria")}
                  className="inline-flex items-center self-start rounded border p-0.5 sm:self-auto print:hidden"
                  style={{
                    background: "var(--color-surface)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  {(
                    [
                      { key: "all", label: t("saved_filter_all") },
                      { key: "unvisited", label: t("saved_filter_unvisited") },
                      { key: "visited", label: t("saved_filter_visited") },
                    ] as const
                  ).map(({ key, label }) => {
                    const active = visitedFilter === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setVisitedFilter(key)}
                        className="rounded px-3 py-1 text-xs font-semibold transition-colors"
                        style={{
                          background: active
                            ? "var(--color-accent)"
                            : "transparent",
                          color: active
                            ? "var(--color-surface)"
                            : "var(--color-text-secondary)",
                          border: "none",
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Two-Column Split Workspace: Itinerary Schedule (left) + Sticky Route Map (right / collapsible top on mobile) */}
            <div className="mt-6 flex flex-col items-start gap-6 lg:flex-row">
              {/* Route Map Pane: collapsible top panel on mobile, sticky right column on desktop */}
              <aside
                aria-label={t("saved_route_map_aria")}
                className="order-1 w-full lg:order-2 lg:sticky lg:top-6 lg:w-[42%] print:hidden"
              >
                <div
                  className="overflow-hidden rounded-lg border"
                  style={{
                    background: "var(--color-surface)",
                    borderColor: "var(--color-border)",
                    boxShadow: "0 2px 12px rgba(51, 40, 32, 0.04)",
                  }}
                >
                  {/* Mobile Collapsible Disclosure Bar */}
                  <button
                    type="button"
                    aria-expanded={isMobileMapOpen}
                    aria-controls="saved-route-map-panel"
                    onClick={() => setIsMobileMapOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-2 border-b px-4 py-2.5 text-left text-xs font-semibold lg:hidden"
                    style={{
                      background: "var(--color-canvas)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <MapIcon
                        size={15}
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                      <span>
                        {t("saved_route_map")} ({mapStops.length}{" "}
                        {t("saved_visited_of")} {mapFilteredEntries.length}{" "}
                        {t("saved_mapped")})
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <span>
                        {isMobileMapOpen ? t("saved_hide") : t("saved_show")}
                      </span>
                      {isMobileMapOpen ? (
                        <ChevronUp size={15} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={15} aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {/* Map Body (always visible on lg+, toggled on mobile) */}
                  <div
                    id="saved-route-map-panel"
                    className={isMobileMapOpen ? "block" : "hidden lg:block"}
                  >
                    {/* Day Filter Strip + Active Distance Readout */}
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
                      style={{
                        background: "var(--color-canvas)",
                        borderColor: "var(--color-border)",
                      }}
                    >
                      <div
                        role="group"
                        aria-label={t("saved_filter_map_day_aria")}
                        className="flex flex-wrap items-center gap-1"
                      >
                        <button
                          type="button"
                          aria-pressed={effectiveMapDayFilter === "all"}
                          onClick={() => {
                            setMapDayFilter("all");
                          }}
                          className="rounded px-2.5 py-1 text-xs font-semibold transition-colors"
                          style={{
                            background:
                              effectiveMapDayFilter === "all"
                                ? "var(--color-accent)"
                                : "transparent",
                            color:
                              effectiveMapDayFilter === "all"
                                ? "var(--color-surface)"
                                : "var(--color-text-secondary)",
                            border: "none",
                          }}
                        >
                          {t("saved_all_days")}
                        </button>
                        {dayBuckets.map((bucket) => {
                          const active = effectiveMapDayFilter === bucket.id;
                          return (
                            <button
                              key={bucket.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setMapDayFilter(bucket.id);
                                if (
                                  selectedStopOrder !== null &&
                                  !bucket.entries.some(
                                    (e) =>
                                      e.globalStopNumber === selectedStopOrder,
                                  )
                                ) {
                                  setSelectedStopOrder(null);
                                }
                              }}
                              className="rounded px-2.5 py-1 text-xs font-semibold transition-colors"
                              style={{
                                background: active
                                  ? "var(--color-accent)"
                                  : "transparent",
                                color: active
                                  ? "var(--color-surface)"
                                  : "var(--color-text-secondary)",
                                border: "none",
                              }}
                            >
                              {bucket.title}
                            </button>
                          );
                        })}
                      </div>

                      <span
                        data-testid="map-distance-readout"
                        className="font-tabular text-xs font-semibold"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {mapFilteredDistanceKm > 0
                          ? `~${mapFilteredDistanceKm.toLocaleString()} km`
                          : `${mapStops.length} ${mapStops.length === 1 ? t("saved_pin_singular") : t("saved_pins_plural")}`}
                      </span>
                    </div>

                    {/* Interactive Route Map */}
                    <CircuitRouteMap
                      stops={mapStops}
                      totalStopCount={mapFilteredEntries.length}
                      selectedStopOrder={selectedStopOrder}
                      onSelectStop={handleSelectStopFromMap}
                      height={460}
                      hideHeader
                      noMarginBottom
                      ariaLabel={t("saved_route_map_aria")}
                      emptyMessage={
                        effectiveMapDayFilter === "all"
                          ? t("saved_map_no_coords")
                          : t("saved_map_no_day_coords")
                      }
                    />

                    {/* Selected Stop / Map Status Footer */}
                    <div
                      className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-xs"
                      style={{
                        background: "var(--color-surface)",
                        borderColor: "var(--color-border)",
                      }}
                    >
                      {selectedStopSummary ? (
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="font-tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                            style={{
                              background: "var(--color-accent)",
                              color: "var(--color-surface)",
                            }}
                          >
                            {selectedStopSummary.order}
                          </span>
                          <div className="min-w-0">
                            <div
                              className="truncate font-semibold"
                              style={{ color: "var(--color-text-primary)" }}
                            >
                              {locale === "te" &&
                              selectedStopSummary.temple.nameLocalLang ===
                                "te" &&
                              selectedStopSummary.temple.nameTe
                                ? selectedStopSummary.temple.nameTe
                                : selectedStopSummary.temple.name}
                            </div>
                            <div
                              className="truncate text-[11px]"
                              style={{ color: "var(--color-text-secondary)" }}
                            >
                              {selectedStopSummary.dayTitle} ·{" "}
                              {selectedStopSummary.temple.locality}
                              {selectedStopSummary.dayDistanceKm > 0
                                ? ` · ~${selectedStopSummary.dayDistanceKm} km`
                                : ""}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: "var(--color-text-muted)" }}>
                          {mapStops.length} {t("saved_visited_of")}{" "}
                          {mapFilteredEntries.length}{" "}
                          {mapFilteredEntries.length === 1
                            ? t("saved_shrine_singular")
                            : t("saved_shrines_plural")}{" "}
                          {t("saved_mapped")} · {t("saved_map_click_pin")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </aside>

              {/* Left Column: Day-by-Day Itinerary Schedule */}
              <div className="order-2 w-full space-y-6 lg:order-1 lg:w-[58%]">
                {/* Itinerary Schedule Header Bar */}
                <div className="flex items-center justify-between gap-3">
                  <h2
                    lang={locale === "te" ? "te" : undefined}
                    className="m-0 text-xl font-normal"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-text-primary)",
                    }}
                  >
                    {t("saved_itinerary_schedule")}
                  </h2>
                  {canEditDays && (
                    <button
                      type="button"
                      onClick={handleAddDay}
                      data-testid="add-day-button"
                      className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold transition-colors print:hidden"
                      style={{
                        borderColor: "var(--color-border)",
                        background: "var(--color-surface)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <Plus
                        size={14}
                        style={{ color: "var(--color-accent)" }}
                        aria-hidden="true"
                      />
                      <span>{t("saved_add_day")}</span>
                    </button>
                  )}
                </div>

                {/* Filtered Empty State */}
                {filteredEntries.length === 0 ? (
                  <div
                    className="rounded border px-6 py-10 text-center"
                    style={{
                      background: "var(--color-surface)",
                      borderColor: "var(--color-border)",
                    }}
                  >
                    <p
                      lang={locale === "te" ? "te" : undefined}
                      className="m-0 mb-3 text-sm"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {visitedFilter === "visited"
                        ? t("saved_filtered_none_visited")
                        : t("saved_filtered_all_visited")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisitedFilter("all")}
                      className="rounded border px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        borderColor: "var(--color-border)",
                        background: "var(--color-canvas)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      {t("saved_show_all_stops")}
                    </button>
                  </div>
                ) : (
                  /* Day Buckets */
                  <div className="space-y-6" aria-label="Itinerary days">
                    {dayBuckets.map((bucket) => {
                      const isDayDropTarget =
                        dragOverTarget?.dayId === bucket.id &&
                        dragOverTarget?.index === undefined;
                      const isEditingThisDay = editingDayId === bucket.id;
                      const canRemoveThisDay =
                        canEditDays &&
                        activeDays.length > 1 &&
                        bucket.rawStopCount === 0;
                      const dayDirectionsHref =
                        bucket.directionsLegs.length > 0
                          ? bucket.directionsLegs[0].url
                          : bucket.singleDirectionsUrl;

                      // When visited filter is active, hide buckets with zero matching stops
                      if (
                        visitedFilter !== "all" &&
                        bucket.visibleEntries.length === 0
                      ) {
                        return null;
                      }

                      return (
                        <section
                          key={bucket.id}
                          data-testid="itinerary-day-section"
                          data-day-id={bucket.id}
                          onDragOver={(e) => {
                            if (!canReorder || !draggingStop) return;
                            e.preventDefault();
                            if (
                              dragOverTarget?.dayId !== bucket.id ||
                              dragOverTarget?.index !== undefined
                            ) {
                              setDragOverTarget({ dayId: bucket.id });
                            }
                          }}
                          onDragLeave={(e) => {
                            if (
                              !e.currentTarget.contains(
                                e.relatedTarget as Node | null,
                              )
                            ) {
                              setDragOverTarget((curr) =>
                                curr?.dayId === bucket.id ? null : curr,
                              );
                            }
                          }}
                          onDrop={(e) => {
                            if (!canReorder || !draggingStop) return;
                            e.preventDefault();
                            reorderStopInDays(
                              draggingStop.dayId,
                              draggingStop.index,
                              bucket.id,
                              bucket.rawStopCount,
                            );
                            setDraggingStop(null);
                            setDragOverTarget(null);
                          }}
                          className="space-y-3 rounded-lg transition-colors"
                          style={{
                            outline: isDayDropTarget
                              ? "2px dashed var(--color-accent)"
                              : "none",
                            outlineOffset: 4,
                          }}
                        >
                          {/* Day Bucket Header */}
                          <div
                            className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"
                            style={{ borderColor: "var(--color-border)" }}
                          >
                            {isEditingThisDay ? (
                              <form
                                onSubmit={(e) =>
                                  handleSaveDayRename(e, bucket.id)
                                }
                                className="flex flex-wrap items-center gap-2"
                              >
                                <input
                                  type="text"
                                  value={editingDayTitle}
                                  onChange={(e) =>
                                    setEditingDayTitle(e.target.value)
                                  }
                                  aria-label={`Rename ${bucket.title}`}
                                  autoFocus
                                  className="rounded border px-2.5 py-1 text-sm font-semibold"
                                  style={{
                                    borderColor: "var(--color-accent)",
                                    background: "var(--color-surface)",
                                    color: "var(--color-text-primary)",
                                  }}
                                />
                                <button
                                  type="submit"
                                  className="rounded border px-2.5 py-1 text-xs font-semibold"
                                  style={{
                                    borderColor: "var(--color-accent)",
                                    background: "var(--color-accent)",
                                    color: "var(--color-surface)",
                                  }}
                                >
                                  {t("saved_save")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingDayId(null)}
                                  className="rounded border px-2.5 py-1 text-xs font-semibold"
                                  style={{
                                    borderColor: "var(--color-border)",
                                    background: "var(--color-surface)",
                                    color: "var(--color-text-secondary)",
                                  }}
                                >
                                  {t("saved_cancel")}
                                </button>
                              </form>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <h3
                                  className="font-tabular m-0 text-base font-semibold"
                                  style={{
                                    color: "var(--color-text-primary)",
                                  }}
                                >
                                  {bucket.title}{" "}
                                  <span
                                    className="mx-1"
                                    style={{
                                      color: "var(--color-text-muted)",
                                    }}
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>{" "}
                                  {bucket.entries.length}{" "}
                                  {bucket.entries.length === 1
                                    ? t("saved_temple_singular")
                                    : t("saved_temples_plural")}
                                  {bucket.distanceKm > 0 && (
                                    <>
                                      <span
                                        className="mx-1"
                                        style={{
                                          color: "var(--color-text-muted)",
                                        }}
                                        aria-hidden="true"
                                      >
                                        ·
                                      </span>
                                      ~{bucket.distanceKm.toLocaleString()} km
                                    </>
                                  )}
                                </h3>

                                {canEditDays && (
                                  <button
                                    type="button"
                                    aria-label={`Rename ${bucket.title}`}
                                    title={`Rename ${bucket.title}`}
                                    onClick={() => {
                                      setEditingDayId(bucket.id);
                                      setEditingDayTitle(bucket.title);
                                    }}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded border transition-colors print:hidden"
                                    style={{
                                      borderColor: "var(--color-border)",
                                      background: "var(--color-surface)",
                                      color: "var(--color-text-muted)",
                                    }}
                                  >
                                    <Pencil size={12} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            )}

                            <div className="flex items-center gap-2 print:hidden">
                              {dayDirectionsHref && (
                                <a
                                  href={dayDirectionsHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold no-underline transition-colors"
                                  style={{
                                    borderColor: "var(--color-border)",
                                    background: "var(--color-surface)",
                                    color: "var(--color-text-secondary)",
                                  }}
                                >
                                  <Navigation size={13} aria-hidden="true" />
                                  <span>{t("saved_day_directions")}</span>
                                </a>
                              )}

                              {canRemoveThisDay && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveEmptyDay(
                                      bucket.id,
                                      bucket.title,
                                    )
                                  }
                                  aria-label={`${t("saved_remove_day")} ${bucket.title}`}
                                  title={t("saved_remove_day")}
                                  className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold transition-colors"
                                  style={{
                                    borderColor: "var(--color-border)",
                                    background: "var(--color-surface)",
                                    color: "var(--color-accent)",
                                  }}
                                >
                                  <Trash2 size={12} aria-hidden="true" />
                                  <span>{t("saved_remove_day")}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Empty Day Drop Target */}
                          {bucket.visibleEntries.length === 0 ? (
                            <div
                              className="rounded-lg border border-dashed px-4 py-6 text-center text-xs"
                              style={{
                                background: "var(--color-surface)",
                                borderColor: isDayDropTarget
                                  ? "var(--color-accent)"
                                  : "var(--color-border)",
                                color: "var(--color-text-muted)",
                              }}
                            >
                              {t("saved_empty_day_hint")}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {bucket.visibleEntries.map(
                                ({
                                  temple,
                                  dayStopIndex,
                                  globalStopNumber,
                                }) => {
                                  const visited = checkVisited(temple);
                                  const noteValue = getCustomNote(
                                    temple.id,
                                    temple.slug,
                                  );
                                  const hasValidCoords =
                                    typeof temple.lat === "number" &&
                                    Number.isFinite(temple.lat) &&
                                    typeof temple.lng === "number" &&
                                    Number.isFinite(temple.lng);
                                  const directionsHref = hasValidCoords
                                    ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                        `${temple.name} ${temple.districtName}`,
                                      )}`;
                                  const otherLists = lists.filter(
                                    (l) => l.id !== activeListId,
                                  );
                                  const isSelected =
                                    selectedStopOrder === globalStopNumber;
                                  const isCardDropTarget =
                                    dragOverTarget?.dayId === bucket.id &&
                                    dragOverTarget?.index === dayStopIndex;
                                  const isFirstOverall =
                                    bucket.dayIndex === 0 && dayStopIndex === 0;
                                  const isLastOverall =
                                    bucket.dayIndex === dayBuckets.length - 1 &&
                                    dayStopIndex >= bucket.rawStopCount - 1;
                                  const templeHeading = resolveBilingualHeading(
                                    temple.name,
                                    temple.nameTe,
                                    locale,
                                    temple.nameLocalLang,
                                  );
                                  const cardLocality =
                                    locale === "te" && temple.localityTe
                                      ? temple.localityTe
                                      : temple.locality;
                                  const cardDistrict =
                                    locale === "te" && temple.districtNameTe
                                      ? temple.districtNameTe
                                      : temple.districtName;

                                  return (
                                    <article
                                      key={temple.id || temple.slug}
                                      id={`stop-${globalStopNumber}`}
                                      data-testid="itinerary-stop-card"
                                      data-status={
                                        visited ? "visited" : "unvisited"
                                      }
                                      data-selected={
                                        isSelected ? "true" : "false"
                                      }
                                      draggable={canReorder}
                                      onDragStart={(e) => {
                                        if (!canReorder) return;
                                        setDraggingStop({
                                          dayId: bucket.id,
                                          index: dayStopIndex,
                                          templeId: temple.id,
                                        });
                                        e.dataTransfer.effectAllowed = "move";
                                        e.dataTransfer.setData(
                                          "text/plain",
                                          temple.id,
                                        );
                                      }}
                                      onDragOver={(e) => {
                                        if (!canReorder || !draggingStop)
                                          return;
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (
                                          dragOverTarget?.dayId !== bucket.id ||
                                          dragOverTarget?.index !== dayStopIndex
                                        ) {
                                          setDragOverTarget({
                                            dayId: bucket.id,
                                            index: dayStopIndex,
                                          });
                                        }
                                      }}
                                      onDrop={(e) => {
                                        if (!canReorder || !draggingStop)
                                          return;
                                        e.preventDefault();
                                        e.stopPropagation();
                                        reorderStopInDays(
                                          draggingStop.dayId,
                                          draggingStop.index,
                                          bucket.id,
                                          dayStopIndex,
                                        );
                                        setDraggingStop(null);
                                        setDragOverTarget(null);
                                      }}
                                      onDragEnd={() => {
                                        setDraggingStop(null);
                                        setDragOverTarget(null);
                                      }}
                                      onClick={(e) => {
                                        const targetEl =
                                          e.target as HTMLElement;
                                        if (
                                          targetEl.closest(
                                            "button, select, input, a, label",
                                          )
                                        ) {
                                          return;
                                        }
                                        setSelectedStopOrder(globalStopNumber);
                                      }}
                                      className="break-inside-avoid print-avoid-break rounded-lg p-4 transition-colors sm:p-5"
                                      style={{
                                        background: "var(--color-surface)",
                                        border: isSelected
                                          ? "2px solid var(--color-accent)"
                                          : isCardDropTarget
                                            ? "2px dashed var(--color-accent)"
                                            : "1px solid var(--color-border)",
                                        cursor: "pointer",
                                      }}
                                    >
                                      <div className="flex flex-col gap-3.5 sm:flex-row sm:gap-4">
                                        {/* Left Rail: Drag Handle + Stop Circle + Keyboard Up/Down */}
                                        <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:justify-start">
                                          <div className="flex items-center gap-1.5 sm:flex-col">
                                            {canReorder && (
                                              <span
                                                aria-hidden="true"
                                                title="Drag to reorder"
                                                className="cursor-grab print:hidden"
                                                style={{
                                                  color:
                                                    "var(--color-text-muted)",
                                                }}
                                              >
                                                <GripVertical size={16} />
                                              </span>
                                            )}
                                            <div
                                              className="font-tabular flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                                              style={{
                                                background:
                                                  "var(--color-accent)",
                                                color: "var(--color-surface)",
                                              }}
                                            >
                                              {globalStopNumber}
                                            </div>
                                          </div>

                                          {canEditDays && (
                                            <div className="flex items-center gap-1 sm:flex-col print:hidden">
                                              <button
                                                type="button"
                                                aria-label={`Move ${temple.name} up`}
                                                title={
                                                  !canReorder
                                                    ? "Switch filter to All to reorder"
                                                    : "Move up"
                                                }
                                                disabled={
                                                  !canReorder || isFirstOverall
                                                }
                                                onClick={() =>
                                                  handleMoveStopUp(
                                                    bucket.dayIndex,
                                                    bucket.id,
                                                    dayStopIndex,
                                                  )
                                                }
                                                className="flex h-6 w-6 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                                                style={{
                                                  borderColor:
                                                    "var(--color-border)",
                                                  background:
                                                    "var(--color-canvas)",
                                                  color:
                                                    "var(--color-text-secondary)",
                                                }}
                                              >
                                                <ArrowUp size={13} />
                                              </button>
                                              <button
                                                type="button"
                                                aria-label={`Move ${temple.name} down`}
                                                title={
                                                  !canReorder
                                                    ? "Switch filter to All to reorder"
                                                    : "Move down"
                                                }
                                                disabled={
                                                  !canReorder || isLastOverall
                                                }
                                                onClick={() =>
                                                  handleMoveStopDown(
                                                    bucket.dayIndex,
                                                    bucket.id,
                                                    dayStopIndex,
                                                    bucket.rawStopCount,
                                                  )
                                                }
                                                className="flex h-6 w-6 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                                                style={{
                                                  borderColor:
                                                    "var(--color-border)",
                                                  background:
                                                    "var(--color-canvas)",
                                                  color:
                                                    "var(--color-text-secondary)",
                                                }}
                                              >
                                                <ArrowDown size={13} />
                                              </button>
                                            </div>
                                          )}
                                        </div>

                                        {/* Card Body */}
                                        <div className="min-w-0 flex-1 space-y-3">
                                          {/* Header & Right Controls */}
                                          <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-start">
                                            <div className="min-w-0 space-y-1">
                                              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                                <h4
                                                  lang={
                                                    templeHeading.primaryLang ===
                                                    "te"
                                                      ? "te"
                                                      : undefined
                                                  }
                                                  className="m-0 text-lg font-normal sm:text-xl"
                                                  style={{
                                                    fontFamily:
                                                      templeHeading.primaryLang ===
                                                      "te"
                                                        ? "var(--font-telugu)"
                                                        : "var(--font-display)",
                                                    color: isSelected
                                                      ? "var(--color-accent)"
                                                      : "var(--color-text-primary)",
                                                  }}
                                                >
                                                  {templeHeading.primary}
                                                </h4>
                                                {templeHeading.secondary && (
                                                  <span
                                                    lang={
                                                      templeHeading.secondaryLang ??
                                                      undefined
                                                    }
                                                    className={
                                                      templeHeading.secondaryLang ===
                                                      "te"
                                                        ? "font-telugu text-sm"
                                                        : "text-sm"
                                                    }
                                                    style={{
                                                      fontFamily:
                                                        templeHeading.secondaryLang &&
                                                        templeHeading.secondaryLang !==
                                                          "en"
                                                          ? "var(--font-native)"
                                                          : undefined,
                                                      color:
                                                        "var(--color-text-secondary)",
                                                    }}
                                                  >
                                                    {templeHeading.secondary}
                                                  </span>
                                                )}
                                              </div>

                                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                <span
                                                  className="inline-flex items-center gap-1 text-xs"
                                                  style={{
                                                    color:
                                                      "var(--color-text-secondary)",
                                                  }}
                                                >
                                                  <MapPin
                                                    size={13}
                                                    style={{
                                                      color:
                                                        "var(--color-ev-tradition)",
                                                    }}
                                                  />
                                                  <span>
                                                    {cardLocality},{" "}
                                                    {cardDistrict}{" "}
                                                    {t("saved_district_suffix")}
                                                  </span>
                                                </span>

                                                <span
                                                  className="rounded px-2 py-0.5 text-[11px] font-semibold"
                                                  style={{
                                                    background:
                                                      "var(--color-surface-sunk)",
                                                    color:
                                                      "var(--color-ev-tradition)",
                                                  }}
                                                >
                                                  {temple.deity}
                                                </span>

                                                {!hasValidCoords && (
                                                  <span
                                                    data-testid="unmapped-indicator"
                                                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold"
                                                    style={{
                                                      background:
                                                        "var(--color-status-unverified-wash)",
                                                      color:
                                                        "var(--color-text-primary)",
                                                    }}
                                                  >
                                                    <MapPinOff
                                                      size={11}
                                                      aria-hidden="true"
                                                    />
                                                    <span>
                                                      {t("saved_unmapped")}
                                                    </span>
                                                  </span>
                                                )}
                                              </div>
                                            </div>

                                            {/* Top Right Controls: Day Selector, Visited, Move to List, Remove */}
                                            {!isSharedView && (
                                              <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
                                                {canEditDays && (
                                                  <label
                                                    className="inline-flex items-center rounded border px-2 py-1 text-xs"
                                                    style={{
                                                      borderColor:
                                                        "var(--color-border)",
                                                      background:
                                                        "var(--color-canvas)",
                                                      color:
                                                        "var(--color-text-primary)",
                                                    }}
                                                  >
                                                    <span className="sr-only">
                                                      Move {temple.name} to Day
                                                    </span>
                                                    <select
                                                      aria-label={`Move ${temple.name} to Day`}
                                                      value={bucket.id}
                                                      onChange={(e) => {
                                                        const targetDayId =
                                                          e.target.value;
                                                        if (
                                                          !targetDayId ||
                                                          targetDayId ===
                                                            bucket.id
                                                        ) {
                                                          return;
                                                        }
                                                        const targetDay =
                                                          activeDays.find(
                                                            (d) =>
                                                              d.id ===
                                                              targetDayId,
                                                          );
                                                        moveStopToDay(
                                                          temple.id,
                                                          targetDayId,
                                                        );
                                                        if (targetDay) {
                                                          showToast(
                                                            `Moved "${temple.name}" to ${targetDay.title}.`,
                                                          );
                                                        }
                                                      }}
                                                      className="cursor-pointer border-0 bg-transparent text-xs font-semibold"
                                                      style={{
                                                        color:
                                                          "var(--color-text-primary)",
                                                      }}
                                                    >
                                                      {activeDays.map((d) => (
                                                        <option
                                                          key={d.id}
                                                          value={d.id}
                                                        >
                                                          {d.title}
                                                        </option>
                                                      ))}
                                                    </select>
                                                  </label>
                                                )}

                                                <button
                                                  type="button"
                                                  aria-pressed={visited}
                                                  onClick={() =>
                                                    handleToggleVisited(temple)
                                                  }
                                                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition-colors"
                                                  style={
                                                    visited
                                                      ? {
                                                          borderColor:
                                                            "var(--color-accent)",
                                                          background:
                                                            "var(--color-accent)",
                                                          color:
                                                            "var(--color-surface)",
                                                        }
                                                      : {
                                                          borderColor:
                                                            "var(--color-border)",
                                                          background:
                                                            "var(--color-surface)",
                                                          color:
                                                            "var(--color-text-primary)",
                                                        }
                                                  }
                                                >
                                                  {visited ? (
                                                    <Check size={13} />
                                                  ) : (
                                                    <Circle
                                                      size={13}
                                                      style={{
                                                        color:
                                                          "var(--color-text-secondary)",
                                                      }}
                                                    />
                                                  )}
                                                  <span>
                                                    {visited
                                                      ? t(
                                                          "saved_filter_visited",
                                                        )
                                                      : t(
                                                          "saved_filter_unvisited",
                                                        )}
                                                  </span>
                                                </button>

                                                {!isAllSavedTab &&
                                                  otherLists.length > 0 && (
                                                    <label
                                                      className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                                                      style={{
                                                        borderColor:
                                                          "var(--color-border)",
                                                        background:
                                                          "var(--color-surface)",
                                                        color:
                                                          "var(--color-text-secondary)",
                                                      }}
                                                    >
                                                      <FolderInput
                                                        size={13}
                                                        aria-hidden="true"
                                                      />
                                                      <span className="sr-only">
                                                        Move {temple.name} to
                                                        another list
                                                      </span>
                                                      <select
                                                        aria-label={`Move ${temple.name} to list`}
                                                        value=""
                                                        onChange={(e) => {
                                                          const targetId =
                                                            e.target.value;
                                                          if (!targetId) return;
                                                          const targetList =
                                                            lists.find(
                                                              (l) =>
                                                                l.id ===
                                                                targetId,
                                                            );
                                                          moveTempleToList(
                                                            temple.id,
                                                            targetId,
                                                            activeListId,
                                                          );
                                                          if (targetList) {
                                                            showToast(
                                                              `Moved "${temple.name}" to "${targetList.name}".`,
                                                            );
                                                          }
                                                        }}
                                                        className="max-w-[100px] cursor-pointer border-0 bg-transparent text-xs font-medium"
                                                        style={{
                                                          color:
                                                            "var(--color-text-primary)",
                                                        }}
                                                      >
                                                        <option value="">
                                                          {t(
                                                            "saved_move_to_list_placeholder",
                                                          )}
                                                        </option>
                                                        {otherLists.map((l) => (
                                                          <option
                                                            key={l.id}
                                                            value={l.id}
                                                          >
                                                            {l.name}
                                                          </option>
                                                        ))}
                                                      </select>
                                                    </label>
                                                  )}

                                                {isAllSavedTab &&
                                                  lists.length > 0 && (
                                                    <label
                                                      className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                                                      style={{
                                                        borderColor:
                                                          "var(--color-border)",
                                                        background:
                                                          "var(--color-surface)",
                                                        color:
                                                          "var(--color-text-secondary)",
                                                      }}
                                                    >
                                                      <FolderInput
                                                        size={13}
                                                        aria-hidden="true"
                                                      />
                                                      <select
                                                        aria-label={`Add ${temple.name} to list`}
                                                        value=""
                                                        onChange={(e) => {
                                                          const targetId =
                                                            e.target.value;
                                                          if (!targetId) return;
                                                          const targetList =
                                                            lists.find(
                                                              (l) =>
                                                                l.id ===
                                                                targetId,
                                                            );
                                                          addTempleToList(
                                                            temple.id,
                                                            targetId,
                                                          );
                                                          if (targetList) {
                                                            showToast(
                                                              `Added "${temple.name}" to "${targetList.name}".`,
                                                            );
                                                          }
                                                        }}
                                                        className="max-w-[100px] cursor-pointer border-0 bg-transparent text-xs font-medium"
                                                        style={{
                                                          color:
                                                            "var(--color-text-primary)",
                                                        }}
                                                      >
                                                        <option value="">
                                                          {t(
                                                            "saved_add_to_list_placeholder",
                                                          )}
                                                        </option>
                                                        {lists.map((l) => (
                                                          <option
                                                            key={l.id}
                                                            value={l.id}
                                                          >
                                                            {l.name}
                                                          </option>
                                                        ))}
                                                      </select>
                                                    </label>
                                                  )}

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleRemove(temple)
                                                  }
                                                  aria-label={`Remove ${temple.name}`}
                                                  title="Remove from list"
                                                  className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors"
                                                  style={{
                                                    borderColor:
                                                      "var(--color-border)",
                                                    background:
                                                      "var(--color-surface)",
                                                    color:
                                                      "var(--color-text-secondary)",
                                                  }}
                                                >
                                                  <Trash2 size={14} />
                                                </button>
                                              </div>
                                            )}
                                          </div>

                                          {/* Editorial Description */}
                                          <p
                                            className="m-0 text-sm leading-relaxed"
                                            style={{
                                              color:
                                                "var(--color-text-secondary)",
                                            }}
                                          >
                                            {locale === "en"
                                              ? temple.overview
                                              : temple.overviewTe ||
                                                temple.overview}
                                          </p>

                                          {/* Inline Cream Note Input */}
                                          {!isSharedView && (
                                            <div
                                              className="flex items-center gap-2.5 rounded border px-3 py-2 print:hidden"
                                              style={{
                                                background:
                                                  "var(--color-canvas)",
                                                borderColor:
                                                  "var(--color-border)",
                                              }}
                                            >
                                              <NotebookPen
                                                size={15}
                                                style={{
                                                  color: noteValue
                                                    ? "var(--color-ev-tradition)"
                                                    : "var(--color-text-muted)",
                                                  flexShrink: 0,
                                                }}
                                                aria-hidden="true"
                                              />
                                              <input
                                                type="text"
                                                value={noteValue}
                                                onChange={(e) =>
                                                  setCustomNote(
                                                    temple.id,
                                                    e.target.value,
                                                  )
                                                }
                                                placeholder={t(
                                                  "saved_note_placeholder",
                                                )}
                                                aria-label={`Pilgrimage note for ${templeHeading.primary}`}
                                                className="w-full border-0 bg-transparent p-0 text-sm"
                                                style={{
                                                  color:
                                                    "var(--color-text-primary)",
                                                }}
                                              />
                                            </div>
                                          )}

                                          {/* Plain-Text Note for Print */}
                                          {!isSharedView &&
                                            noteValue.trim().length > 0 && (
                                              <p
                                                data-testid="print-pilgrim-note"
                                                className="m-0 hidden border-l-2 px-3 py-2 text-xs leading-relaxed print:block"
                                                style={{
                                                  background:
                                                    "var(--color-surface-alt)",
                                                  borderColor:
                                                    "var(--color-accent)",
                                                  color:
                                                    "var(--color-text-secondary)",
                                                }}
                                              >
                                                <strong
                                                  style={{
                                                    color:
                                                      "var(--color-text-primary)",
                                                  }}
                                                >
                                                  {t(
                                                    "saved_pilgrim_note_label",
                                                  )}
                                                </strong>{" "}
                                                {noteValue.trim()}
                                              </p>
                                            )}

                                          {/* Footer Links */}
                                          <div
                                            className="flex flex-wrap items-center gap-5 pt-2 print:hidden"
                                            style={{
                                              borderTop:
                                                "1px solid var(--color-border)",
                                            }}
                                          >
                                            <Link
                                              href={`/${temple.stateSlug}/temples/${temple.slug}`}
                                              className="inline-flex items-center gap-1.5 text-xs font-semibold no-underline hover:underline"
                                              style={{
                                                color: "var(--color-accent)",
                                              }}
                                            >
                                              <BookOpen size={14} />
                                              <span>
                                                {t("saved_view_full_story")}
                                              </span>
                                            </Link>

                                            <a
                                              href={directionsHref}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1.5 text-xs font-semibold no-underline hover:underline"
                                              style={{
                                                color:
                                                  "var(--color-text-secondary)",
                                              }}
                                            >
                                              <Navigation size={13} />
                                              <span>
                                                {t("saved_directions")}
                                              </span>
                                            </a>
                                          </div>
                                        </div>
                                      </div>
                                    </article>
                                  );
                                },
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={
          confirmAction === "delete"
            ? `${t("saved_delete_list")}: "${activeList.name}"?`
            : `${t("saved_clear_all_short")}: "${activeList.name}"?`
        }
        description={
          confirmAction === "delete"
            ? t("saved_delete_confirm_desc")
            : t("saved_clear_confirm")
        }
        confirmLabel={
          confirmAction === "delete"
            ? t("saved_delete_list")
            : t("saved_clear_all_short")
        }
        cancelLabel={t("saved_cancel")}
        variant="destructive"
        onConfirm={() => {
          if (confirmAction === "delete") {
            const deletedName = activeList.name;
            deleteList(activeListId);
            setViewingAllSaved(false);
            showToast(`Deleted list "${deletedName}".`);
          } else if (confirmAction === "clear") {
            clearAllSaved();
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );
}

export default function SavedPlacesPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: 40, textAlign: "center" }}>
          Loading saved places…
        </div>
      }
    >
      <SavedPlacesContent />
    </Suspense>
  );
}

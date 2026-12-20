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
  Landmark,
  MapPin,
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
import {
  resolveBilingualHeading,
  translateSetting,
} from "@/lib/i18n/dictionary";
import { calculateRouteDistanceKm } from "@/lib/saved-places/store";
import { mapFacilitiesToLabels } from "@/lib/domain/public-display";
import { buildMultiStopDirectionsLegs } from "@/lib/geo/google-maps";
import { GoogleMapsExportButton } from "@/components/circuits/google-maps-export-button";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";

export interface TempleDetail {
  id: string;
  slug: string;
  stateSlug: string;
  name: string;
  nameTe: string | null;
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
    raw?.name?.primary ??
    raw?.name_en ??
    raw?.name ??
    raw?.title ??
    raw?.slug ??
    "Unknown Temple";
  const nameTe = raw?.name?.local ?? raw?.name_te ?? raw?.nameTe ?? null;
  const districtName =
    raw?.district?.name ?? raw?.districtName ?? raw?.district_name ?? "India";
  const districtSlug =
    raw?.district?.slug ?? raw?.districtSlug ?? raw?.district_slug ?? "unknown";
  const stateSlug =
    raw?.state?.slug ?? raw?.stateSlug ?? raw?.state_slug ?? "andhra-pradesh";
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
    setActiveList,
    createList,
    renameList,
    deleteList,
    addSave,
    removeSave,
    removeSaveFromAllLists,
    reorderSaved,
    clearAllSaved,
    moveTempleToList,
    addTempleToList,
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

  const [liveTemples, setLiveTemples] = useState<Record<
    string,
    TempleDetail
  > | null>(null);
  const [isLoadingTemples, setIsLoadingTemples] = useState(false);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [copiedShare, setCopiedShare] = useState(false);
  const [exportedMd, setExportedMd] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [visitedFilter, setVisitedFilter] = useState<VisitedFilter>("all");
  const [viewingAllSaved, setViewingAllSaved] = useState(false);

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

  // Fetch published temple details for all IDs in view
  useEffect(() => {
    if (activeIds.length === 0) {
      setLiveTemples({});
      setMissingIds([]);
      setIsLoadingTemples(false);
      return;
    }
    const ctrl = new AbortController();
    setIsLoadingTemples(true);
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
        setLiveTemples(map);
        setMissingIds(miss);
        setIsLoadingTemples(false);
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setLiveTemples({});
        setMissingIds(activeIds.slice());
        setIsLoadingTemples(false);
      });
    return () => ctrl.abort();
  }, [activeIds, locale, registerTempleIdentity]);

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

  const estimatedDays = Math.max(1, Math.ceil(savedTemples.length / 2));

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

  const displayListName = isSharedView
    ? "Shared Pilgrimage Itinerary"
    : isAllSavedTab
      ? "All Saved Places"
      : activeList.name;

  const canReorder = !isSharedView && !isAllSavedTab && visitedFilter === "all";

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
    exportItineraryJson(savedTemples.map(detailToExportable), displayListName);
    showToast(`Exported "${displayListName}" as JSON.`);
  };

  const handleExportMarkdown = () => {
    if (savedTemples.length === 0) return;
    const md = exportItineraryMarkdown(
      savedTemples.map(detailToExportable),
      displayListName,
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
      <div className="mx-auto w-full max-w-[1040px] px-5 pt-8 pb-20 sm:px-6">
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
              aria-label="Dismiss notification"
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
                ? t("saved_shared_subtitle")
                : t("saved_my_subtitle")}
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
                aria-label="Pilgrimage Lists"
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
                      title={t("saved_rename")}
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
                  placeholder="e.g., Rayalaseema 3-Day Yatra"
                  aria-label="New trip list name"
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
                  aria-label="Rename trip list"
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
              style={{
                fontFamily:
                  locale === "te"
                    ? "var(--font-telugu)"
                    : "var(--font-display)",
              }}
            >
              {isSharedView
                ? t("saved_empty_shared_heading")
                : locale === "te"
                  ? t("saved_empty_heading")
                  : `No temples in "${displayListName}" yet`}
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
                        {locale === "te"
                          ? `${visitedCount} / ${savedTemples.length} ${t("saved_visited_of")}`
                          : `${visitedCount} of ${savedTemples.length} ${t("saved_visited_of")}`}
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
                  <span>
                    ~{estimatedDays}{" "}
                    {estimatedDays === 1 ? t("saved_day") : t("saved_days")}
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
                  aria-label="Filter shrines"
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

            {/* Filtered Empty State */}
            {filteredEntries.length === 0 ? (
              <div
                className="mt-6 rounded border px-6 py-10 text-center"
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
                    ? t("saved_empty_filtered_visited")
                    : t("saved_empty_filtered_unvisited")}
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
              /* Vertical Stack of Numbered Stop Cards */
              <section className="mt-6 space-y-4" aria-label="Itinerary stops">
                {filteredEntries.map(({ temple, listIndex }) => {
                  const visited = checkVisited(temple);
                  const noteValue = getCustomNote(temple.id, temple.slug);
                  const directionsHref =
                    typeof temple.lat === "number" &&
                    typeof temple.lng === "number"
                      ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${temple.name} ${temple.districtName}`,
                        )}`;
                  const otherLists = lists.filter((l) => l.id !== activeListId);

                  return (
                    <article
                      key={temple.id || temple.slug}
                      data-testid="itinerary-stop-card"
                      data-status={visited ? "visited" : "unvisited"}
                      className="rounded border p-5 sm:p-6"
                      style={{
                        background: "var(--color-surface)",
                        borderColor: "var(--color-border)",
                      }}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
                        {/* Left Rail: Crimson Stop Circle + Move Up/Down */}
                        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:flex-col sm:justify-start">
                          <div
                            className="font-tabular flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold"
                            style={{
                              background: "var(--color-accent)",
                              color: "var(--color-surface)",
                            }}
                          >
                            {listIndex + 1}
                          </div>

                          {!isSharedView && !isAllSavedTab && (
                            <div className="flex items-center gap-1 sm:flex-col print:hidden">
                              <button
                                type="button"
                                aria-label={`Move ${temple.name} up`}
                                title={
                                  !canReorder
                                    ? "Switch filter to All to reorder"
                                    : "Move up"
                                }
                                disabled={!canReorder || listIndex === 0}
                                onClick={() =>
                                  reorderSaved(listIndex, listIndex - 1)
                                }
                                className="flex h-7 w-7 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                                style={{
                                  borderColor: "var(--color-border)",
                                  background: "var(--color-canvas)",
                                  color: "var(--color-text-secondary)",
                                }}
                              >
                                <ChevronUp size={15} />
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
                                  !canReorder ||
                                  listIndex >= activeIds.length - 1
                                }
                                onClick={() =>
                                  reorderSaved(listIndex, listIndex + 1)
                                }
                                className="flex h-7 w-7 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                                style={{
                                  borderColor: "var(--color-border)",
                                  background: "var(--color-canvas)",
                                  color: "var(--color-text-secondary)",
                                }}
                              >
                                <ChevronDown size={15} />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Card Body */}
                        <div className="min-w-0 flex-1 space-y-3.5">
                          {/* Header & Right Actions */}
                          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                            <div className="space-y-1">
                              {(() => {
                                const heading = resolveBilingualHeading(
                                  temple.name,
                                  temple.nameTe,
                                  locale,
                                );
                                return (
                                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                    <h2
                                      lang={
                                        heading.primaryLang === "te"
                                          ? "te"
                                          : undefined
                                      }
                                      className="m-0 text-xl font-normal sm:text-[22px]"
                                      style={{
                                        fontFamily:
                                          heading.primaryLang === "te"
                                            ? "var(--font-telugu)"
                                            : "var(--font-display)",
                                        color: "var(--color-text-primary)",
                                      }}
                                    >
                                      {heading.primary}
                                    </h2>
                                    {heading.secondary && (
                                      <span
                                        lang={
                                          heading.secondaryLang === "te"
                                            ? "te"
                                            : undefined
                                        }
                                        className={
                                          heading.secondaryLang === "te"
                                            ? "font-telugu text-base"
                                            : "text-sm font-medium"
                                        }
                                        style={{
                                          color: "var(--color-text-secondary)",
                                        }}
                                      >
                                        {heading.secondary}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}

                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <span
                                  className="inline-flex items-center gap-1 text-xs sm:text-[13px]"
                                  style={{
                                    color: "var(--color-text-secondary)",
                                  }}
                                >
                                  <MapPin
                                    size={14}
                                    style={{
                                      color: "var(--color-ev-tradition)",
                                    }}
                                  />
                                  <span>
                                    {locale === "te" && temple.localityTe
                                      ? temple.localityTe
                                      : temple.locality}
                                    ,{" "}
                                    {locale === "te" && temple.districtNameTe
                                      ? temple.districtNameTe
                                      : temple.districtName}{" "}
                                    {t("saved_district_suffix")}
                                  </span>
                                </span>

                                <span
                                  className="rounded px-2 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    background: "var(--color-surface-sunk)",
                                    color: "var(--color-ev-tradition)",
                                  }}
                                >
                                  {temple.deity}
                                </span>
                                <span
                                  className="rounded px-2 py-0.5 text-[11px] font-semibold"
                                  style={{
                                    background: "var(--color-surface-sunk)",
                                    color: "var(--color-ev-tradition)",
                                  }}
                                >
                                  {translateSetting(temple.setting, locale)}
                                </span>
                              </div>
                            </div>

                            {/* Top Right Controls: Visited, Move to List, Remove */}
                            {!isSharedView && (
                              <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                                <button
                                  type="button"
                                  aria-pressed={visited}
                                  onClick={() => handleToggleVisited(temple)}
                                  className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors"
                                  style={
                                    visited
                                      ? {
                                          borderColor: "var(--color-accent)",
                                          background: "var(--color-accent)",
                                          color: "var(--color-surface)",
                                        }
                                      : {
                                          borderColor: "var(--color-border)",
                                          background: "var(--color-surface)",
                                          color: "var(--color-text-primary)",
                                        }
                                  }
                                >
                                  {visited ? (
                                    <Check size={14} />
                                  ) : (
                                    <Circle
                                      size={14}
                                      style={{
                                        color: "var(--color-text-secondary)",
                                      }}
                                    />
                                  )}
                                  <span>
                                    {visited
                                      ? t("saved_visited_of")
                                      : t("saved_mark_visited")}
                                  </span>
                                </button>

                                {!isAllSavedTab && otherLists.length > 0 && (
                                  <label
                                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                                    style={{
                                      borderColor: "var(--color-border)",
                                      background: "var(--color-surface)",
                                      color: "var(--color-text-secondary)",
                                    }}
                                  >
                                    <FolderInput size={13} aria-hidden="true" />
                                    <span className="sr-only">
                                      Move {temple.name} to another list
                                    </span>
                                    <select
                                      aria-label={`Move ${temple.name} to list`}
                                      value=""
                                      onChange={(e) => {
                                        const targetId = e.target.value;
                                        if (!targetId) return;
                                        const targetList = lists.find(
                                          (l) => l.id === targetId,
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
                                      className="max-w-[115px] cursor-pointer border-0 bg-transparent text-xs font-medium"
                                      style={{
                                        color: "var(--color-text-primary)",
                                      }}
                                    >
                                      <option value="">
                                        {t("saved_move_to")}
                                      </option>
                                      {otherLists.map((l) => (
                                        <option key={l.id} value={l.id}>
                                          {l.name}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                )}

                                {isAllSavedTab && lists.length > 0 && (
                                  <label
                                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                                    style={{
                                      borderColor: "var(--color-border)",
                                      background: "var(--color-surface)",
                                      color: "var(--color-text-secondary)",
                                    }}
                                  >
                                    <FolderInput size={13} aria-hidden="true" />
                                    <select
                                      aria-label={`Add ${temple.name} to list`}
                                      value=""
                                      onChange={(e) => {
                                        const targetId = e.target.value;
                                        if (!targetId) return;
                                        const targetList = lists.find(
                                          (l) => l.id === targetId,
                                        );
                                        addTempleToList(temple.id, targetId);
                                        if (targetList) {
                                          showToast(
                                            `Added "${temple.name}" to "${targetList.name}".`,
                                          );
                                        }
                                      }}
                                      className="max-w-[115px] cursor-pointer border-0 bg-transparent text-xs font-medium"
                                      style={{
                                        color: "var(--color-text-primary)",
                                      }}
                                    >
                                      <option value="">
                                        {t("saved_add_to_list")}
                                      </option>
                                      {lists.map((l) => (
                                        <option key={l.id} value={l.id}>
                                          {l.name}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleRemove(temple)}
                                  aria-label={`${t("saved_remove_from_saved")}: ${temple.name}`}
                                  title={t("saved_remove_from_saved")}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border transition-colors"
                                  style={{
                                    borderColor: "var(--color-border)",
                                    background: "var(--color-surface)",
                                    color: "var(--color-text-secondary)",
                                  }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Editorial Description */}
                          <p
                            className="m-0 text-sm leading-relaxed"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {locale === "en"
                              ? temple.overview
                              : temple.overviewTe || temple.overview}
                          </p>

                          {/* Inline Cream Note Input */}
                          {!isSharedView && (
                            <div
                              className="flex items-center gap-2.5 rounded border px-3.5 py-2.5"
                              style={{
                                background: "var(--color-canvas)",
                                borderColor: "var(--color-border)",
                              }}
                            >
                              <NotebookPen
                                size={16}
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
                                  setCustomNote(temple.id, e.target.value)
                                }
                                placeholder={t("saved_note_placeholder")}
                                aria-label={`Pilgrimage note for ${temple.name}`}
                                className="w-full border-0 bg-transparent p-0 text-sm"
                                style={{ color: "var(--color-text-primary)" }}
                              />
                            </div>
                          )}

                          {/* Footer Links */}
                          <div
                            className="flex flex-wrap items-center gap-5 pt-2.5"
                            style={{
                              borderTop: "1px solid var(--color-border)",
                            }}
                          >
                            <Link
                              href={`/${temple.stateSlug}/temples/${temple.slug}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold no-underline hover:underline"
                              style={{ color: "var(--color-accent)" }}
                            >
                              <BookOpen size={14} />
                              <span>{t("saved_view_full_story")}</span>
                            </Link>

                            <a
                              href={directionsHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold no-underline hover:underline"
                              style={{ color: "var(--color-text-secondary)" }}
                            >
                              <Navigation size={13} />
                              <span>{t("saved_directions")}</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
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
            ? `Delete "${activeList.name}"?`
            : `Clear "${activeList.name}"?`
        }
        description={
          confirmAction === "delete"
            ? `Delete the trip list "${activeList.name}"? Stops saved only in this list will be removed.`
            : `Are you sure you want to remove all temples from "${activeList.name}"?`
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

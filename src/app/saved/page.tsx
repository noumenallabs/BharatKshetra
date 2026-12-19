"use client";

// Authority: saved IDs resolve via published catalog /api/v1/temples (P0-01) — DB is sole truth, no mock fallback.

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Trash2,
  Printer,
  Compass,
  MapPin,
  ExternalLink,
  ChevronRight,
  Share2,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";
import { SAVED_CLEAR_TITLE_TE } from "@/lib/feedback/ingest-messages";
import {
  isAbortError,
  partitionSavedFetchOutcomes,
  type SavedFetchOutcome,
} from "@/lib/http/fetch-error";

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
  history?: any[];
  visit?: {
    morning?: string;
    evening?: string;
    accessibility?: string;
    transport?: string;
  };
  sourceStatus?: string;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeTemple(raw: any): TempleDetail {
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
    id: raw?.id ?? raw?.slug,
    slug: raw?.slug ?? raw?.canonical_slug ?? raw?.id,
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
    features: (raw?.facilities ?? []).map((f: any) => f.slug).filter(Boolean),
    history: raw?.claims ?? raw?.history ?? [],
    visit: raw?.visit,
    sourceStatus: raw?.sourceStatus ?? "",
  };
}

function SavedPlacesContent() {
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

  const [liveTemples, setLiveTemples] = useState<Record<
    string,
    TempleDetail
  > | null>(null);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [retryCount, setRetryCount] = useState(0);
  const { savedTempleIds, removeSave, clearAllSaved, addSave } =
    useSavedPlaces();
  const { language: locale, t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const isSharedView = sharedIds.length > 0;
  const activeIds = isSharedView ? sharedIds : savedTempleIds;

  useEffect(() => {
    if (activeIds.length === 0) {
      setLiveTemples(null);
      setMissingIds([]);
      setFailedIds([]);
      return;
    }
    let cancelled = false;
    const ctrl = new AbortController();
    setFailedIds([]);

    Promise.all(
      activeIds.map(
        async (
          id,
        ): Promise<SavedFetchOutcome<{
          id: string;
          detail: TempleDetail;
        }> | null> => {
          try {
            const r = await fetch(`/api/v1/temples/${encodeURIComponent(id)}`, {
              signal: ctrl.signal,
              headers: { accept: "application/json" },
            });
            if (r.status === 404) return { status: "missing", id };
            if (!r.ok) return { status: "transient", id };
            const json = await r.json();
            const raw = (json as any)?.data ?? json;
            if (raw?.slug || raw?.id || raw?.canonical_slug) {
              let detail: TempleDetail;
              try {
                detail = normalizeTemple(raw);
              } catch {
                detail = raw as TempleDetail;
              }
              return { status: "ok", id, item: { id, detail } };
            }
            return { status: "missing", id };
          } catch (err) {
            if (isAbortError(err)) return null;
            return { status: "transient", id };
          }
        },
      ),
    ).then((rawOutcomes) => {
      if (cancelled) return;
      const outcomes = rawOutcomes.filter(
        (o): o is SavedFetchOutcome<{ id: string; detail: TempleDetail }> =>
          o !== null,
      );
      const {
        items: loaded,
        missingIds: miss,
        failedIds: failed,
      } = partitionSavedFetchOutcomes(
        outcomes,
        (entry) => entry.detail.slug || entry.id,
      );
      const map: Record<string, TempleDetail> = {};
      for (const entry of loaded) {
        map[entry.id] = entry.detail;
      }
      setLiveTemples(map);
      setMissingIds(miss);
      setFailedIds(failed);
    });
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [activeIds, retryCount]);

  const savedTemples: TempleDetail[] = useMemo(() => {
    const result: TempleDetail[] = [];
    const seen = new Set<string>();
    if (!liveTemples) return result;
    activeIds.forEach((id) => {
      const temple = liveTemples[id];
      if (temple && !seen.has(temple.slug)) {
        seen.add(temple.slug);
        result.push(temple);
      }
    });
    return result;
  }, [activeIds, liveTemples]);

  const handleRemove = (templeId: string) => {
    removeSave(templeId);
  };

  const handleClearAll = () => {
    setConfirmClearOpen(true);
  };

  const handleSaveSharedToDevice = () => {
    sharedIds.forEach((id) => addSave(id));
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
      navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const estimatedDays = Math.max(1, Math.ceil(savedTemples.length / 2));

  // Real Haversine straight-line distance across stops with verified coordinates
  const estimatedKm = useMemo(() => {
    const withCoords = savedTemples.filter(
      (t): t is TempleDetail & { lat: number; lng: number } =>
        typeof t.lat === "number" && typeof t.lng === "number",
    );
    if (withCoords.length < 2) return null;
    let total = 0;
    for (let i = 1; i < withCoords.length; i++) {
      total += haversineKm(
        withCoords[i - 1].lat,
        withCoords[i - 1].lng,
        withCoords[i].lat,
        withCoords[i].lng,
      );
    }
    return Math.round(total);
  }, [savedTemples]);

  return (
    <div className="min-h-screen bg-canvas font-sans text-text-primary">
      {failedIds.length > 0 && (
        <div className="max-w-[880px] mx-auto mt-4 px-5">
          <InlineFeedbackBanner
            variant="warning"
            message={`${failedIds.length} saved place(s) could not be loaded right now.`}
            onRetry={() => setRetryCount((c) => c + 1)}
          />
        </div>
      )}

      {missingIds.length > 0 && (
        <div className="max-w-[880px] mx-auto mt-4 px-5">
          <InlineFeedbackBanner
            variant="info"
            message={`${missingIds.length} saved place(s) could not be resolved from the live catalog.`}
          />
        </div>
      )}

      <div className="max-w-[880px] mx-auto px-5 pt-7 pb-20">
        <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
          <div>
            <h1
              lang={locale === "te" ? "te" : undefined}
              className="font-display text-2xl sm:text-3xl font-normal mb-1.5 text-text-primary"
            >
              {isSharedView ? t("saved_shared_title") : t("saved_my_title")}
            </h1>
            <p
              lang={locale === "te" ? "te" : undefined}
              className="text-sm text-text-muted m-0"
            >
              {isSharedView
                ? t("saved_shared_subtitle")
                : t("saved_my_subtitle")}
            </p>
          </div>

          {savedTemples.length > 0 && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {isSharedView && (
                <button
                  type="button"
                  onClick={handleSaveSharedToDevice}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border border-accent bg-accent hover:bg-accent-strong text-surface text-[13px] font-semibold transition-colors"
                >
                  <Bookmark size={14} />
                  <span>Save to My Device</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShareItinerary}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border border-border bg-surface hover:border-border-hover text-text-primary text-[13px] font-semibold transition-colors"
              >
                {copied ? (
                  <CheckCircle2 size={14} className="text-ev-scholarship" />
                ) : (
                  <Share2 size={14} />
                )}
                <span>{copied ? "Share Link Copied" : "Share Itinerary"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border border-border bg-surface hover:border-border-hover text-text-primary text-[13px] font-semibold transition-colors"
              >
                <Printer size={14} />
                <span>Print</span>
              </button>

              {!isSharedView && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border border-border bg-surface hover:border-accent text-accent text-[13px] font-semibold transition-colors"
                >
                  <Trash2 size={14} />
                  <span>Clear All</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Empty State */}
        {savedTemples.length === 0 ? (
          <div className="py-16 px-6 text-center bg-surface border border-border rounded-none">
            <Bookmark size={40} className="text-accent-brass mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2 text-text-primary">
              No saved temples yet
            </h2>
            <p className="text-sm text-text-muted max-w-[460px] mx-auto mb-6 leading-relaxed">
              Explore temples across India on the interactive living atlas and
              tap &quot;Save Place&quot; on any shrine profile to build your
              personalized pilgrimage plan.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-accent hover:bg-accent-strong text-surface rounded-[4px] text-sm font-semibold transition-colors"
            >
              <Compass size={16} />
              <span>Explore the Living Atlas</span>
            </Link>
          </div>
        ) : (
          <div>
            {/* Itinerary Summary Bar */}
            <div className="bg-surface-alt border border-border rounded-none px-6 py-4 mb-6 flex justify-between items-center flex-wrap gap-4">
              <div className="flex items-center gap-5 flex-wrap">
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Selected Shrines
                  </small>
                  <strong className="text-[15px] text-text-primary">
                    {savedTemples.length} Temples
                  </strong>
                </div>
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Suggested Pace
                  </small>
                  <strong className="text-[15px] text-text-primary">
                    ~{estimatedDays} {estimatedDays === 1 ? "Day" : "Days"}
                  </strong>
                </div>
                {estimatedKm !== null && (
                  <div>
                    <small className="block text-[11px] text-text-muted uppercase font-bold">
                      Straight-Line Span
                    </small>
                    <strong className="text-[15px] text-text-primary font-tabular">
                      ~{estimatedKm.toLocaleString()} km
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* List of Saved Temples */}
            <div className="flex flex-col gap-4">
              {savedTemples.map((temple, index) => {
                const directionsHref =
                  typeof temple.lat === "number" &&
                  typeof temple.lng === "number"
                    ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${temple.name} ${temple.districtName}`,
                      )}`;

                return (
                  <div
                    key={temple.id || temple.slug}
                    className="bg-surface border border-border rounded-none px-6 py-5 flex gap-4 items-start"
                  >
                    <div className="w-8 h-8 rounded-full bg-accent text-surface flex items-center justify-center font-bold text-sm shrink-0 mt-0.5 font-tabular">
                      {index + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold uppercase px-1.5 py-0.5 rounded-[4px] bg-surface-alt text-accent">
                              {temple.deity}
                            </span>
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-surface-alt text-accent-brass">
                              {temple.setting}
                            </span>
                          </div>

                          <h3
                            lang={locale === "te" ? "te" : undefined}
                            className="text-lg font-bold mb-0.5 text-text-primary"
                          >
                            {locale === "en"
                              ? temple.name
                              : temple.nameTe || temple.name}
                          </h3>

                          {temple.nameTe && (
                            <p
                              lang="te"
                              className="font-sacred text-sm text-accent mb-1.5"
                            >
                              {temple.nameTe}
                            </p>
                          )}

                          <div className="flex items-center gap-1.5 text-xs text-text-muted">
                            <MapPin size={13} className="text-accent-brass" />
                            <span>
                              {temple.locality}, {temple.districtName} District
                            </span>
                          </div>
                        </div>

                        {!isSharedView && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRemove(temple.id)}
                              title="Remove from saved places"
                              aria-label={`Remove ${temple.name} from saved places`}
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center bg-transparent border border-border hover:border-border-hover rounded-[4px] text-text-muted hover:text-accent transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-[13.5px] leading-relaxed text-text-primary my-2.5">
                        {locale === "en"
                          ? temple.overview
                          : temple.overviewTe || temple.overview}
                      </p>

                      <div className="flex items-center gap-4 pt-2.5 border-t border-border flex-wrap">
                        <Link
                          href={`/${temple.stateSlug}/temples/${temple.slug}`}
                          className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:text-accent-strong hover:underline"
                        >
                          <span>View Full Story &amp; History</span>
                          <ChevronRight size={14} />
                        </Link>

                        <a
                          href={directionsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
                        >
                          <Navigation size={12} />
                          <span>Directions</span>
                          <ExternalLink size={10} />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear all saved temples?"
        titleTe={SAVED_CLEAR_TITLE_TE}
        description="This removes all saved temples from this device. You can save temples again from the atlas at any time."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={clearAllSaved}
      />
    </div>
  );
}

export default function SavedPlacesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-text-muted">
          Loading saved places…
        </div>
      }
    >
      <SavedPlacesContent />
    </Suspense>
  );
}

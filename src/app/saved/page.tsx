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
import { Button, buttonClassName, Frame, StatusBadge } from "@/components/ui";
import styles from "./saved.module.css";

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
  visit?: { morning?: string; evening?: string; accessibility?: string; transport?: string };
  sourceStatus?: string;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeTemple(raw: any): TempleDetail {
  const name = raw?.name?.primary ?? raw?.name_en ?? raw?.name ?? raw?.title ?? raw?.slug ?? "Unknown Temple";
  const nameTe = raw?.name?.local ?? raw?.name_te ?? raw?.nameTe ?? null;
  const districtName = raw?.district?.name ?? raw?.districtName ?? raw?.district_name ?? "India";
  const districtSlug = raw?.district?.slug ?? raw?.districtSlug ?? raw?.district_slug ?? "unknown";
  const stateSlug = raw?.state?.slug ?? raw?.stateSlug ?? raw?.state_slug ?? "andhra-pradesh";
  const locality = raw?.locality?.en ?? raw?.locality_en ?? raw?.locality ?? districtName;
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
  const overview = raw?.overview?.summary ?? raw?.summary_en ?? raw?.overview ?? raw?.description ?? "";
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
    deity: raw?.traditions?.[0]?.name ?? raw?.deity ?? raw?.primaryDeity ?? "Sacred Kshetram",
    setting: raw?.settings?.[0]?.name ?? raw?.setting ?? "Town",
    lat,
    lng,
    overview: overview || "Architectural and historical overview is currently being compiled.",
    overviewTe: raw?.overview?.summaryTe ?? raw?.summary_te ?? raw?.overviewTe ?? null,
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

  const [liveTemples, setLiveTemples] = useState<Record<string, TempleDetail> | null>(null);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const { savedTempleIds, removeSave, clearAllSaved, addSave } = useSavedPlaces();
  const { language: locale } = useLanguage();
  const [copied, setCopied] = useState(false);

  const isSharedView = sharedIds.length > 0;
  const activeIds = isSharedView ? sharedIds : savedTempleIds;

  useEffect(() => {
    if (activeIds.length === 0) {
      setLiveTemples(null);
      setMissingIds([]);
      return;
    }
    const ctrl = new AbortController();
    Promise.allSettled(
      activeIds.map((id) =>
        fetch(`/api/v1/temples/${encodeURIComponent(id)}`, { signal: ctrl.signal }).then((r) =>
          r.ok ? r.json() : Promise.reject(r.status),
        ),
      ),
    )
      .then((results) => {
        const map: Record<string, TempleDetail> = {};
        const miss: string[] = [];
        results.forEach((res, idx) => {
          const id = activeIds[idx];
          if (res.status === "fulfilled") {
            const raw = (res.value as any)?.data ?? res.value;
            if (raw?.slug || raw?.id || raw?.canonical_slug) {
              try {
                map[id] = normalizeTemple(raw);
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
      })
      .catch(() => {
        setLiveTemples({});
        setMissingIds(activeIds.slice());
      });
    return () => ctrl.abort();
  }, [activeIds]);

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
    if (window.confirm("Are you sure you want to remove all saved temples from this device?")) {
      clearAllSaved();
    }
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
      total += haversineKm(withCoords[i - 1].lat, withCoords[i - 1].lng, withCoords[i].lat, withCoords[i].lng);
    }
    return Math.round(total);
  }, [savedTemples]);

  return (
    <div className={styles.page}>
      {missingIds.length > 0 && (
        <div className={styles.notice} role="status">
          {missingIds.length} saved place(s) could not be resolved from the live catalog.
        </div>
      )}

      <div className={styles.wrap}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>
              {isSharedView
                ? locale === "en"
                  ? "Shared Pilgrimage Itinerary"
                  : "భాగస్వామ్య యాత్రా ప్రణాళిక"
                : locale === "en"
                  ? "Saved Sacred Places"
                  : "భద్రపరచిన పుణ్యక్షేత్రాలు"}
            </h1>
            <p className={styles.subtitle}>
              {isSharedView
                ? "Viewing a shared pilgrimage list. Save it to this device to customize your own sequence."
                : "Your custom pilgrimage wishlist and visit sequence stored privately on this device."}
            </p>
          </div>

          {savedTemples.length > 0 && (
            <div className={styles.actions}>
              {isSharedView && (
                <Button variant="primary" size="sm" onClick={handleSaveSharedToDevice}>
                  <Bookmark size={14} />
                  <span>Save to My Device</span>
                </Button>
              )}

              <Button variant="ghost" size="sm" onClick={handleShareItinerary}>
                {copied ? <CheckCircle2 size={14} /> : <Share2 size={14} />}
                <span>{copied ? "Share Link Copied" : "Share Itinerary"}</span>
              </Button>

              <Button variant="primary" size="sm" onClick={handlePrint}>
                <Printer size={14} />
                <span>Print</span>
              </Button>

              {!isSharedView && (
                <Button variant="destructive" size="sm" onClick={handleClearAll}>
                  <Trash2 size={14} />
                  <span>Clear All</span>
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Empty State */}
        {savedTemples.length === 0 ? (
          <Frame tone="surface" padding="none" className={styles.empty}>
            <Bookmark size={36} className={styles.emptyIcon} />
            <h2 className={styles.emptyTitle}>No saved temples yet</h2>
            <p className={styles.emptyText}>
              Explore temples across India on the interactive living atlas and tap &quot;Save Place&quot; on any shrine
              profile to build your personalized pilgrimage plan.
            </p>
            <Link href="/" className={buttonClassName({ variant: "primary", size: "md" })}>
              <Compass size={16} />
              <span>Explore the Living Atlas</span>
            </Link>
          </Frame>
        ) : (
          <div>
            {/* Hairline Itinerary Summary Strip */}
            <div className={styles.summaryStrip}>
              <div className={styles.summaryCell}>
                <span className={styles.summaryLabel}>Selected Shrines</span>
                <strong className={styles.summaryValue}>{savedTemples.length} Temples</strong>
              </div>
              <div className={styles.summaryCell}>
                <span className={styles.summaryLabel}>Suggested Pace</span>
                <strong className={styles.summaryValue}>
                  ~{estimatedDays} {estimatedDays === 1 ? "Day" : "Days"}
                </strong>
              </div>
              {estimatedKm !== null && (
                <div className={styles.summaryCell}>
                  <span className={styles.summaryLabel}>Straight-Line Span</span>
                  <strong className={styles.summaryValue}>~{estimatedKm.toLocaleString()} km</strong>
                </div>
              )}
            </div>

            {/* Gazetteer List of Saved Temples */}
            <div className={styles.list}>
              {savedTemples.map((temple, index) => {
                const directionsHref =
                  typeof temple.lat === "number" && typeof temple.lng === "number"
                    ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${temple.name} ${temple.districtName}`,
                      )}`;

                return (
                  <article key={temple.id || temple.slug} className={styles.item}>
                    <div className={styles.itemNumber}>{String(index + 1).padStart(2, "0")}</div>

                    <div className={styles.itemBody}>
                      <div className={styles.itemTop}>
                        <div>
                          <div className={styles.badges}>
                            <StatusBadge variant="neutral" shape="square">
                              {temple.deity}
                            </StatusBadge>
                            <StatusBadge variant="ink" shape="square">
                              {temple.setting}
                            </StatusBadge>
                          </div>

                          <div className={styles.itemTitleRow}>
                            <h3 className={styles.itemTitle}>
                              {locale === "en" ? temple.name : temple.nameTe || temple.name}
                            </h3>
                            {temple.nameTe && locale === "en" && (
                              <span className={styles.itemTitleLocal} lang="te">
                                {temple.nameTe}
                              </span>
                            )}
                          </div>

                          <div className={styles.location}>
                            <MapPin size={13} className={styles.locationIcon} />
                            <span>
                              {temple.locality}, {temple.districtName} District
                            </span>
                          </div>
                        </div>

                        {!isSharedView && (
                          <button
                            type="button"
                            onClick={() => handleRemove(temple.id)}
                            title="Remove from saved places"
                            aria-label={`Remove ${temple.name} from saved places`}
                            className={styles.removeButton}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <p className={styles.overview}>
                        {locale === "en" ? temple.overview : temple.overviewTe || temple.overview}
                      </p>

                      <div className={styles.itemFooter}>
                        <Link href={`/${temple.stateSlug}/temples/${temple.slug}`} className={styles.entryLink}>
                          <span>View Full Story &amp; History</span>
                          <ChevronRight size={14} />
                        </Link>

                        <a
                          href={directionsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.directionsLink}
                        >
                          <Navigation size={12} />
                          <span>Directions</span>
                          <ExternalLink size={10} />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SavedPlacesPage() {
  return (
    <Suspense fallback={<div className={styles.loading}>Loading saved places…</div>}>
      <SavedPlacesContent />
    </Suspense>
  );
}

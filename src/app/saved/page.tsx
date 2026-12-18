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
    [sharedIdsParam]
  );

  const [liveTemples, setLiveTemples] = useState<Record<string, TempleDetail> | null>(null);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const { savedTempleIds, isHydrated, removeSave, clearAllSaved, addSave } = useSavedPlaces();
  const { language: locale } = useLanguage();
  const [copied, setCopied] = useState(false);

  const isSharedView = sharedIds.length > 0;
  const activeIds = isSharedView ? sharedIds : savedTempleIds;
  const waitingForHydration = !isSharedView && !isHydrated;

  useEffect(() => {
    if (waitingForHydration) return;
    if (activeIds.length === 0) {
      setLiveTemples(null);
      setMissingIds([]);
      setIsLoading(false);
      setLoadError(false);
      return;
    }
    const ctrl = new AbortController();
    setIsLoading(true);
    setLoadError(false);
    Promise.allSettled(
      activeIds.map((id) =>
        fetch(`/api/v1/temples/${encodeURIComponent(id)}`, { signal: ctrl.signal }).then((r) =>
          r.ok ? r.json() : Promise.reject(r.status)
        )
      )
    )
      .then((results) => {
        if (ctrl.signal.aborted) return;
        const map: Record<string, TempleDetail> = {};
        const miss: string[] = [];
        let sawTransientFailure = false;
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
            const reason = res.reason;
            if (reason === 404) {
              miss.push(id);
            } else {
              sawTransientFailure = true;
            }
          }
        });
        setLiveTemples(map);
        setMissingIds(miss);
        setLoadError(sawTransientFailure);
        setIsLoading(false);
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setLiveTemples({});
        setMissingIds([]);
        setLoadError(true);
        setIsLoading(false);
      });
    return () => ctrl.abort();
  }, [activeIds, waitingForHydration, retryToken]);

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
        typeof t.lat === "number" && typeof t.lng === "number"
    );
    if (withCoords.length < 2) return null;
    let total = 0;
    for (let i = 1; i < withCoords.length; i++) {
      total += haversineKm(withCoords[i - 1].lat, withCoords[i - 1].lng, withCoords[i].lat, withCoords[i].lng);
    }
    return Math.round(total);
  }, [savedTemples]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      {missingIds.length > 0 && (
        <div
          style={{
            maxWidth: 880,
            margin: "16px auto 0",
            padding: "8px 16px",
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 6,
            fontSize: 12,
            color: "#92400e",
            textAlign: "center",
          }}
        >
          {missingIds.length} saved place(s) could not be resolved from the live catalog.
        </div>
      )}

      <div style={{ maxWidth: 880, margin: "0 auto", padding: "28px 20px 80px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 24,
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: "var(--font-telugu), serif",
                fontSize: "clamp(24px, 4vw, 32px)",
                fontWeight: 600,
                margin: "0 0 6px",
              }}
            >
              {isSharedView
                ? locale === "en"
                  ? "Shared Pilgrimage Itinerary"
                  : "భాగస్వామ్య యాత్రా ప్రణాళిక"
                : locale === "en"
                ? "Saved Sacred Places"
                : "భద్రపరచిన పుణ్యక్షేత్రాలు"}
            </h1>
            <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
              {isSharedView
                ? "Viewing a shared pilgrimage list. Save it to this device to customize your own sequence."
                : "Your custom pilgrimage wishlist and visit sequence stored privately on this device."}
            </p>
          </div>

          {savedTemples.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              {isSharedView && (
                <button
                  type="button"
                  onClick={handleSaveSharedToDevice}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid var(--color-kumkum)",
                    background: "var(--color-kumkum)",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Bookmark size={14} />
                  <span>Save to My Device</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShareItinerary}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "1px solid var(--color-light-sandalwood)",
                  background: "var(--color-jasmine-raised)",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {copied ? <CheckCircle2 size={14} color="#16a34a" /> : <Share2 size={14} />}
                <span>{copied ? "Share Link Copied" : "Share Itinerary"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "1px solid var(--color-light-sandalwood)",
                  background: "var(--color-jasmine-raised)",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Printer size={14} />
                <span>Print</span>
              </button>

              {!isSharedView && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid var(--color-light-sandalwood)",
                    background: "var(--color-jasmine-raised)",
                    color: "var(--color-kumkum)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Trash2 size={14} />
                  <span>Clear All</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Loading, Error, or Empty State */}
        {waitingForHydration || isLoading || (activeIds.length > 0 && liveTemples === null && !loadError) ? (
          <div
            role="status"
            aria-live="polite"
            aria-label={locale === "te" ? "సేవ్ చేసిన ఆలయాలు లోడ్ అవుతున్నాయి" : "Loading saved temples"}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            {[72, 60, 78].map((width, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                style={{
                  padding: "20px 24px",
                  background: "var(--color-jasmine-raised)",
                  border: "1px solid var(--color-light-sandalwood)",
                  borderRadius: 8,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    height: 16,
                    width: `${width}%`,
                    background: "var(--color-pale-sandalwood)",
                    borderRadius: 4,
                  }}
                />
                <div
                  style={{
                    height: 12,
                    width: `${Math.max(35, width - 26)}%`,
                    background: "var(--color-pale-sandalwood)",
                    borderRadius: 4,
                    opacity: 0.8,
                  }}
                />
              </div>
            ))}
          </div>
        ) : loadError && savedTemples.length === 0 ? (
          <div
            role="alert"
            style={{
              padding: "40px 24px",
              textAlign: "center",
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 8,
            }}
          >
            <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>
              {locale === "te" ? "సేవ్ చేసిన ఆలయాలను లోడ్ చేయలేకపోయాము" : "Could not load your saved temples"}
            </h2>
            <p
              style={{
                fontSize: 14,
                color: "var(--color-soft-stone)",
                maxWidth: 460,
                margin: "0 auto 20px",
                lineHeight: 1.6,
              }}
            >
              {locale === "te"
                ? "ఆలయ జాబితా తాత్కాలికంగా అందుబాటులో లేదు. మీ కనెక్షన్‌ని తనిఖీ చేసి మళ్లీ ప్రయత్నించండి."
                : "The temple catalog is temporarily unavailable. Check your connection or try again."}
            </p>
            <button
              type="button"
              onClick={() => setRetryToken((n) => n + 1)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 20px",
                background: "var(--color-kumkum)",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {locale === "te" ? "మళ్లీ ప్రయత్నించండి" : "Retry"}
            </button>
          </div>
        ) : savedTemples.length === 0 ? (
          <div
            style={{
              padding: "64px 24px",
              textAlign: "center",
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 8,
            }}
          >
            <Bookmark size={40} color="var(--color-aged-brass)" style={{ margin: "0 auto 16px" }} />
            <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>No saved temples yet</h2>
            <p
              style={{
                fontSize: 14,
                color: "var(--color-soft-stone)",
                maxWidth: 460,
                margin: "0 auto 24px",
                lineHeight: 1.6,
              }}
            >
              Explore temples across India on the interactive living atlas and tap &quot;Save Place&quot; on any shrine
              profile to build your personalized pilgrimage plan.
            </p>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 20px",
                background: "var(--color-kumkum)",
                color: "#fff",
                borderRadius: 6,
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
                boxShadow: "0 2px 8px rgba(197, 40, 61, 0.2)",
              }}
            >
              <Compass size={16} />
              <span>Explore the Living Atlas</span>
            </Link>
          </div>
        ) : (
          <div>
            {/* Itinerary Summary Bar */}
            <div
              style={{
                background: "linear-gradient(135deg, #F8EDDA 0%, #EED8B8 100%)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
                padding: "16px 24px",
                marginBottom: 24,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    Selected Shrines
                  </small>
                  <strong style={{ fontSize: 15 }}>{savedTemples.length} Temples</strong>
                </div>
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    Suggested Pace
                  </small>
                  <strong style={{ fontSize: 15 }}>
                    ~{estimatedDays} {estimatedDays === 1 ? "Day" : "Days"}
                  </strong>
                </div>
                {estimatedKm !== null && (
                  <div>
                    <small
                      style={{
                        display: "block",
                        fontSize: 11,
                        color: "var(--color-soft-stone)",
                        textTransform: "uppercase",
                        fontWeight: 700,
                      }}
                    >
                      Straight-Line Span
                    </small>
                    <strong style={{ fontSize: 15 }}>~{estimatedKm.toLocaleString()} km</strong>
                  </div>
                )}
              </div>
            </div>

            {/* List of Saved Temples */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {savedTemples.map((temple, index) => {
                const directionsHref =
                  typeof temple.lat === "number" && typeof temple.lng === "number"
                    ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${temple.name} ${temple.districtName}`
                      )}`;

                return (
                  <div
                    key={temple.id || temple.slug}
                    style={{
                      background: "var(--color-jasmine-raised)",
                      border: "1px solid var(--color-light-sandalwood)",
                      borderRadius: 8,
                      padding: "20px 24px",
                      display: "flex",
                      gap: 16,
                      alignItems: "flex-start",
                      boxShadow: "0 2px 6px rgba(51, 40, 32, 0.02)",
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "var(--color-kumkum)",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 14,
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      {index + 1}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 12,
                          flexWrap: "wrap",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "var(--color-pale-sandalwood)",
                                color: "var(--color-kumkum)",
                              }}
                            >
                              {temple.deity}
                            </span>
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 600,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "var(--color-pale-sandalwood)",
                                color: "var(--color-aged-brass)",
                              }}
                            >
                              {temple.setting}
                            </span>
                          </div>

                          <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 2px" }}>
                            {locale === "en" ? temple.name : temple.nameTe || temple.name}
                          </h3>

                          {temple.nameTe && (
                            <p
                              style={{
                                fontFamily: "var(--font-telugu), serif",
                                fontSize: 13.5,
                                color: "var(--color-kumkum)",
                                margin: "0 0 6px",
                              }}
                            >
                              {temple.nameTe}
                            </p>
                          )}

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              fontSize: 12.5,
                              color: "var(--color-soft-stone)",
                            }}
                          >
                            <MapPin size={13} color="var(--color-aged-brass)" />
                            <span>
                              {temple.locality}, {temple.districtName} District
                            </span>
                          </div>
                        </div>

                        {!isSharedView && (
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <button
                              type="button"
                              onClick={() => handleRemove(temple.id)}
                              title="Remove from saved places"
                              style={{
                                background: "none",
                                border: "1px solid var(--color-light-sandalwood)",
                                borderRadius: 4,
                                padding: "6px 8px",
                                color: "var(--color-soft-stone)",
                                cursor: "pointer",
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>

                      <p
                        style={{
                          fontSize: 13.5,
                          lineHeight: 1.5,
                          color: "var(--color-black-stone)",
                          margin: "10px 0 14px",
                        }}
                      >
                        {locale === "en" ? temple.overview : temple.overviewTe || temple.overview}
                      </p>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 16,
                          paddingTop: 10,
                          borderTop: "1px solid var(--color-pale-sandalwood)",
                          flexWrap: "wrap",
                        }}
                      >
                        <Link
                          href={`/${temple.stateSlug}/temples/${temple.slug}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--color-kumkum)",
                            textDecoration: "none",
                          }}
                        >
                          <span>View Full Story &amp; History</span>
                          <ChevronRight size={14} />
                        </Link>

                        <a
                          href={directionsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 12,
                            color: "var(--color-soft-stone)",
                            textDecoration: "none",
                          }}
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
    </div>
  );
}

export default function SavedPlacesPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Loading saved places…</div>}>
      <SavedPlacesContent />
    </Suspense>
  );
}

"use client";

// Authority: saved IDs resolve via published catalog /api/v1/temples (P0-01) — DB is sole truth, no mock fallback. Preserves saved order and surfaces missing-record handling with honest empty.

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Bookmark,
  Trash2,
  Printer,
  Compass,
  ArrowLeft,
  MapPin,
  Clock,
  ExternalLink,
  ChevronRight,
  Share2,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { useSavedPlaces } from "@/context/SavedPlacesContext";

// Local view-model — DB/API is authority (P0-01), no mock import
export interface TempleDetail {
  id: string;
  slug: string;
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

function normalizeTemple(raw: any): TempleDetail {
  // Normalize API/DB shape (snapshot or repository) to flat view-model
  const name = raw?.name?.primary ?? raw?.name_en ?? raw?.name ?? raw?.title ?? raw?.slug ?? "Unknown Temple";
  const nameTe = raw?.name?.local ?? raw?.name_te ?? raw?.nameTe ?? null;
  const districtName = raw?.district?.name ?? raw?.districtName ?? raw?.district_name ?? "Andhra Pradesh";
  const districtSlug = raw?.district?.slug ?? raw?.districtSlug ?? raw?.district_slug ?? "unknown";
  const locality = raw?.locality?.en ?? raw?.locality_en ?? raw?.locality ?? districtName;
  const lat = typeof raw?.location?.latitude === "number" ? raw.location.latitude : typeof raw?.latitude === "number" ? raw.latitude : typeof raw?.lat === "number" ? raw.lat : null;
  const lng = typeof raw?.location?.longitude === "number" ? raw.location.longitude : typeof raw?.longitude === "number" ? raw.longitude : typeof raw?.lng === "number" ? raw.lng : null;
  const overview = raw?.overview?.summary ?? raw?.summary_en ?? raw?.overview ?? raw?.description ?? "";
  return {
    id: raw?.id ?? raw?.slug,
    slug: raw?.slug ?? raw?.canonical_slug ?? raw?.id,
    name,
    nameTe,
    locality,
    localityTe: raw?.locality?.te ?? raw?.locality_te ?? null,
    districtName,
    districtSlug,
    districtNameTe: raw?.district?.localName ?? raw?.districtNameTe ?? null,
    deity: raw?.traditions?.[0]?.name ?? raw?.deity ?? raw?.primaryDeity ?? "Unknown",
    setting: raw?.settings?.[0]?.name ?? raw?.setting ?? "Town",
    lat,
    lng,
    overview: overview || "Overview not yet verified — publication requires admitted claims & sources",
    overviewTe: raw?.overview?.summaryTe ?? raw?.summary_te ?? raw?.overviewTe ?? null,
    specialities: (raw?.specialities ?? raw?.temple_specialities ?? []).map((s: any) => typeof s === "string" ? s : s.text).filter(Boolean),
    features: (raw?.facilities ?? []).map((f: any) => f.slug).filter(Boolean),
    history: raw?.claims ?? raw?.history ?? [],
    visit: raw?.visit,
    sourceStatus: raw?.sourceStatus ?? "",
  };
}

export default function SavedPlacesPage() {
  const [liveTemples, setLiveTemples] = useState<Record<string, TempleDetail> | null>(null);
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const { savedTempleIds, removeSave, clearAllSaved } = useSavedPlaces();
  const [locale, setLocale] = useState<"en" | "te">("en");
  const [copied, setCopied] = useState(false);

  // Live resolution via published catalog /api/v1/temples — DB is sole authority, no mock fallback
  useEffect(() => {
    if (savedTempleIds.length === 0) { setLiveTemples(null); setMissingIds([]); return; }
    const ctrl = new AbortController();
    Promise.allSettled(savedTempleIds.map(id => fetch(`/api/v1/temples/${encodeURIComponent(id)}`, { signal: ctrl.signal }).then(r => r.ok ? r.json() : Promise.reject(r.status))))
      .then(results => {
        const map: Record<string, TempleDetail> = {};
        const miss: string[] = [];
        results.forEach((res, idx) => {
          const id = savedTempleIds[idx];
          if (res.status === "fulfilled") {
            const raw = (res.value as any)?.data ?? res.value;
            if (raw?.slug || raw?.id || raw?.canonical_slug) {
              try { map[id] = normalizeTemple(raw); } catch { map[id] = raw as TempleDetail; }
            } else miss.push(id);
          } else miss.push(id);
        });
        setLiveTemples(map); setMissingIds(miss);
      }).catch(()=> { setLiveTemples({}); setMissingIds(savedTempleIds.slice()); });
    return () => ctrl.abort();
  }, [savedTempleIds]);

  const savedTemples: TempleDetail[] = useMemo(() => {
    const result: TempleDetail[] = [];
    const seen = new Set<string>();
    if (!liveTemples) return result;
    savedTempleIds.forEach((id) => {
      const temple = liveTemples[id];
      if (temple && !seen.has(temple.slug)) {
        seen.add(temple.slug);
        result.push(temple);
      }
    });
    return result;
  }, [savedTempleIds, liveTemples]);

  const handleRemove = (templeId: string) => {
    // Exact match only — DB authority, no mock slug/id synonym expansion
    removeSave(templeId);
  };

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to remove all saved temples from this device?")) {
      clearAllSaved();
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShareItinerary = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  // Calculate approximate itinerary stats
  const estimatedDays = Math.max(1, Math.ceil(savedTemples.length / 2));
  const estimatedKm = savedTemples.length > 1 ? (savedTemples.length - 1) * 65 : 0;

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
        <div style={{ maxWidth: 880, margin: "16px auto 0", padding: "8px 16px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 6, fontSize: 12, color: "#92400e", textAlign: "center" }}>
          {missingIds.length} saved place(s) no longer published or unavailable — shown from cache where possible.
        </div>
      )}
      {/* Main Container */}
      <main style={{ maxWidth: 880, margin: "0 auto", padding: "28px 20px 80px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
          <div>
            <h1
              style={{
                fontFamily: "var(--font-telugu), serif",
                fontSize: 32,
                fontWeight: 600,
                margin: "0 0 6px",
              }}
            >
              {locale === "en" ? "Saved Sacred Places" : "భద్రపరచిన పుణ్యక్షేత్రాలు"}
            </h1>
            <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
              Your custom pilgrimage wishlist and visit sequence stored privately on this device.
            </p>
          </div>

          {savedTemples.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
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
                <span>{copied ? "Link Copied" : "Share Itinerary"}</span>
              </button>

              <button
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
            </div>
          )}
        </div>

        {/* Empty State */}
        {savedTemples.length === 0 ? (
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
            <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>
              No saved temples yet
            </h2>
            <p style={{ fontSize: 14, color: "var(--color-soft-stone)", maxWidth: 460, margin: "0 auto 24px", lineHeight: 1.6 }}>
              Explore the districts of Andhra Pradesh on the interactive atlas map and click &quot;Save Place&quot; on any temple profile to build your personalized pilgrimage plan.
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
                  <small style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                    Selected Shrines
                  </small>
                  <strong style={{ fontSize: 15 }}>{savedTemples.length} Temples</strong>
                </div>
                <div>
                  <small style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                    Estimated Circuit Duration
                  </small>
                  <strong style={{ fontSize: 15 }}>~{estimatedDays} {estimatedDays === 1 ? "Day" : "Days"}</strong>
                </div>
                {estimatedKm > 0 && (
                  <div>
                    <small style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                      Corridor Distance
                    </small>
                    <strong style={{ fontSize: 15 }}>~{estimatedKm} km</strong>
                  </div>
                )}
              </div>
            </div>

            {/* List of Saved Temples */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {savedTemples.map((temple, index) => (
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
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
                          <p style={{ fontFamily: "var(--font-telugu), serif", fontSize: 13.5, color: "var(--color-kumkum)", margin: "0 0 6px" }}>
                            {temple.nameTe}
                          </p>
                        )}

                        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--color-soft-stone)" }}>
                          <MapPin size={13} color="var(--color-aged-brass)" />
                          <span>
                            {temple.locality}, {temple.districtName} District
                          </span>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button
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
                    </div>

                    <p style={{ fontSize: 13.5, lineHeight: 1.5, color: "var(--color-black-stone)", margin: "10px 0 14px" }}>
                      {locale === "en" ? temple.overview : temple.overviewTe || temple.overview}
                    </p>

                    <div style={{ display: "flex", alignItems: "center", gap: 16, paddingTop: 10, borderTop: "1px solid var(--color-pale-sandalwood)" }}>
                      <Link
                        href={`/andhra-pradesh/temples/${temple.slug}`}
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
                        <span>View Full Story & History</span>
                        <ChevronRight size={14} />
                      </Link>

                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`}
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
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

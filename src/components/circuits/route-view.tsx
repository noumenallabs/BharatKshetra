"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Route as RouteIcon,
  Compass,
  Clock,
  Calendar,
  Car,
  MapPin,
  Bookmark,
  Share2,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Navigation,
  Printer,
} from "lucide-react";
import { PilgrimageRoute } from "@/types";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  buildMultiStopDirectionsLegs,
  buildSingleStopDirectionsUrl,
} from "@/lib/geo/google-maps";
import { GoogleMapsExportButton } from "./google-maps-export-button";
import { CircuitRouteMap } from "./circuit-route-map";

export function CanonicalRouteView({
  route,
  stateSlug = "andhra-pradesh",
}: {
  route: PilgrimageRoute;
  stateSlug?: string;
}) {
  const { language: locale } = useLanguage();
  const { addSave } = useSavedPlaces();
  const [savedAll, setSavedAll] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedStopOrder, setSelectedStopOrder] = useState<number | null>(
    null,
  );

  const navigationLegs = useMemo(
    () =>
      buildMultiStopDirectionsLegs(
        route.waypoints.map((wp) => ({
          lat: wp.coordinates?.lat,
          lng: wp.coordinates?.lng,
          query: wp.templeName?.en || wp.templeName?.te || wp.templeSlug,
          stopNumber: wp.order,
        })),
      ),
    [route.waypoints],
  );

  const mappedStops = useMemo(
    () =>
      route.waypoints
        .filter(
          (
            wp,
          ): wp is typeof wp & {
            coordinates: { lat: number; lng: number };
          } =>
            typeof wp.coordinates?.lat === "number" &&
            Number.isFinite(wp.coordinates.lat) &&
            typeof wp.coordinates?.lng === "number" &&
            Number.isFinite(wp.coordinates.lng),
        )
        .map((wp) => ({
          order: wp.order,
          name:
            locale === "en"
              ? wp.templeName?.en || wp.templeSlug
              : wp.templeName?.te || wp.templeName?.en || wp.templeSlug,
          lat: wp.coordinates.lat,
          lng: wp.coordinates.lng,
        })),
    [route.waypoints, locale],
  );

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

  const handleSaveAllWaypoints = () => {
    route.waypoints.forEach((w) => {
      const key = w.templeSlug || w.templeId;
      if (key) addSave(key);
    });
    setSavedAll(true);
    setTimeout(() => setSavedAll(false), 3500);
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      {/* Sub-navigation bar (non-header so it never clashes with global Navbar/atlas.css) */}
      <div
        style={{
          borderBottom: "1px solid var(--color-light-sandalwood)",
          background: "var(--color-jasmine-raised)",
          padding: "10px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link
            href={`/${stateSlug}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "var(--color-black-stone)",
              textDecoration: "none",
              padding: "6px 12px",
              borderRadius: 4,
              border: "1px solid var(--color-light-sandalwood)",
              background: "var(--color-jasmine-canvas)",
            }}
          >
            <ArrowLeft size={14} />
            <span>State Atlas</span>
          </Link>
          <span style={{ color: "var(--color-sandalwood)" }}>/</span>
          <Link
            href="/circuits"
            style={{
              fontSize: 13,
              color: "var(--color-soft-stone)",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            Sacred Circuits
          </Link>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 12px",
            border: "1px solid var(--color-light-sandalwood)",
            background: "var(--color-jasmine-canvas)",
            borderRadius: 4,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Printer size={13} />
          <span>Print Itinerary</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div
        style={{
          maxWidth: 960,
          margin: "0 auto",
          padding: "clamp(20px, 4vw, 32px) clamp(16px, 3vw, 24px) 64px",
        }}
      >
        {/* Route Hero Card */}
        <div
          style={{
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
            marginBottom: 32,
            boxShadow: "0 4px 16px rgba(51, 40, 32, 0.05)",
          }}
        >
          <div
            style={{
              padding: "32px 32px 24px",
              background:
                "linear-gradient(135deg, #F8EDDA 0%, #EED8B8 50%, #DFC092 100%)",
              borderBottom: "1px solid var(--color-light-sandalwood)",
              borderTopLeftRadius: 7,
              borderTopRightRadius: 7,
              borderBottomLeftRadius: route.transportAdvice ? 0 : 7,
              borderBottomRightRadius: route.transportAdvice ? 0 : 7,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 24,
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: "1 1 420px", maxWidth: 580 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      background: "var(--color-kumkum)",
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 4,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    Pilgrimage Circuit
                  </span>
                  <span
                    style={{
                      background: "rgba(51, 40, 32, 0.08)",
                      color: "var(--color-black-stone)",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "3px 8px",
                      borderRadius: 4,
                    }}
                  >
                    {route.theme}
                  </span>
                </div>

                <h1
                  style={{
                    fontFamily: "var(--font-telugu), serif",
                    fontSize: "clamp(22px, 4vw, 32px)",
                    lineHeight: 1.2,
                    fontWeight: 600,
                    margin: "0 0 6px",
                    color: "var(--color-black-stone)",
                  }}
                >
                  {locale === "en" ? route.title.en : route.title.te}
                </h1>

                {route.title.te && (
                  <p
                    style={{
                      fontFamily: "var(--font-telugu), serif",
                      fontSize: 18,
                      color: "var(--color-kumkum)",
                      margin: "0 0 12px",
                    }}
                  >
                    {route.title.te}
                  </p>
                )}

                <p
                  style={{
                    fontSize: 15,
                    lineHeight: 1.6,
                    color: "var(--color-black-stone)",
                    maxWidth: 720,
                    margin: 0,
                  }}
                >
                  {locale === "en"
                    ? route.description
                    : route.descriptionTe || route.description}
                </p>
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <GoogleMapsExportButton
                  legs={navigationLegs}
                  disabledReason="At least 2 stops with location data are required for multi-stop directions."
                  fullWidth
                />

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={handleSaveAllWaypoints}
                    style={{
                      flex: 1,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 6,
                      border: savedAll
                        ? "1px solid #16a34a"
                        : "1px solid var(--color-light-sandalwood)",
                      background: savedAll
                        ? "#16a34a"
                        : "var(--color-jasmine-raised)",
                      color: savedAll ? "#fff" : "var(--color-black-stone)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {savedAll ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <Bookmark size={14} />
                    )}
                    <span>
                      {savedAll ? "Saved all stops!" : "Save Full Circuit"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 6,
                      border: "1px solid var(--color-light-sandalwood)",
                      background: "var(--color-jasmine-raised)",
                      color: "var(--color-black-stone)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {copied ? (
                      <CheckCircle2 size={14} color="#16a34a" />
                    ) : (
                      <Share2 size={14} />
                    )}
                    <span>{copied ? "Copied" : "Share"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Circuit Key Stats Row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 16,
                marginTop: 24,
                paddingTop: 20,
                borderTop: "1px solid rgba(223, 192, 146, 0.6)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Compass size={20} color="var(--color-kumkum)" />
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
                    Geographic Span
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.geographicSpan}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <RouteIcon size={20} color="var(--color-aged-brass)" />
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
                    Total Distance
                  </small>
                  <strong
                    style={{
                      fontSize: 13.5,
                      fontVariantNumeric: "tabular-nums",
                    }}
                    title={
                      route.totalDistanceKm && route.totalDistanceKm > 0
                        ? "Approximate straight-line distance between geocoded shrines"
                        : undefined
                    }
                  >
                    {route.totalDistanceKm && route.totalDistanceKm > 0
                      ? `~${Math.round(route.totalDistanceKm).toLocaleString()} km (straight-line)`
                      : "Distance not yet verified"}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Calendar size={20} color="#0284c7" />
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
                    Recommended Duration
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.suggestedDuration?.trim()
                      ? route.suggestedDuration.trim()
                      : route.estimatedDays && route.estimatedDays > 0
                        ? `${route.estimatedDays} ${route.estimatedDays === 1 ? "Day" : "Days"}`
                        : "Duration not yet verified"}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MapPin size={20} color="#059669" />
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
                    Sacred Waypoints
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.waypoints.length} Shrines
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Transport Guidance */}
          {route.transportAdvice && (
            <div
              style={{
                padding: "16px 32px",
                background: "var(--color-pale-sandalwood)",
                borderBottomLeftRadius: 7,
                borderBottomRightRadius: 7,
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <Car
                size={18}
                color="var(--color-aged-brass)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <strong
                  style={{
                    display: "block",
                    fontSize: 13,
                    color: "var(--color-black-stone)",
                    marginBottom: 2,
                  }}
                >
                  Road & Transit Logistics:
                </strong>
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: "var(--color-soft-stone)",
                    margin: 0,
                  }}
                >
                  {route.transportAdvice}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Circuit Route Map */}
        <CircuitRouteMap
          stops={mappedStops}
          totalStopCount={route.waypoints.length}
          selectedStopOrder={selectedStopOrder}
          onSelectStop={handleSelectStopFromMap}
        />

        {/* Sequential Waypoint Timeline */}
        <section>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
            }}
          >
            <h2
              style={{
                fontFamily: "var(--font-telugu), serif",
                fontSize: 24,
                margin: 0,
              }}
            >
              Sequential Pilgrimage Itinerary
            </h2>
            <span style={{ fontSize: 13, color: "var(--color-soft-stone)" }}>
              {route.waypoints.length} Ordered Shrines
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {route.waypoints.map((wp, index) => {
              const isSelected = selectedStopOrder === wp.order;
              const trimmedStay = (wp.recommendedStay || "").trim();
              const trimmedNotes = (wp.notes || "").trim();
              const showStayBadge =
                trimmedStay.length > 0 && trimmedStay !== trimmedNotes;
              const directionsHref = buildSingleStopDirectionsUrl({
                lat: wp.coordinates?.lat,
                lng: wp.coordinates?.lng,
                query: wp.templeName?.en || wp.templeName?.te || wp.templeSlug,
              });

              return (
                <article
                  key={wp.templeSlug || index}
                  id={`stop-${wp.order}`}
                  data-selected={isSelected ? "true" : "false"}
                  onClick={() => setSelectedStopOrder(wp.order)}
                  style={{
                    background: "var(--color-jasmine-raised)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderLeft: isSelected
                      ? "4px solid var(--color-kumkum)"
                      : "1px solid var(--color-light-sandalwood)",
                    borderRadius: 8,
                    padding: "24px",
                    display: "flex",
                    gap: 20,
                    boxShadow: isSelected
                      ? "0 4px 14px rgba(164, 35, 58, 0.1)"
                      : "0 2px 8px rgba(51, 40, 32, 0.03)",
                    position: "relative",
                    transition:
                      "border-color 0.15s ease, box-shadow 0.15s ease",
                  }}
                >
                  {/* Step Order Badge */}
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "var(--color-kumkum)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 16,
                      flexShrink: 0,
                      fontVariantNumeric: "tabular-nums",
                      boxShadow: "0 2px 6px rgba(197, 40, 61, 0.25)",
                    }}
                  >
                    {wp.order}
                  </div>

                  {/* Waypoint Details */}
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
                        <h3
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                            margin: "0 0 4px",
                            color: "var(--color-black-stone)",
                          }}
                        >
                          {locale === "en"
                            ? wp.templeName.en
                            : wp.templeName.te || wp.templeName.en}
                        </h3>
                        {wp.templeName.te && (
                          <p
                            style={{
                              fontFamily: "var(--font-telugu), serif",
                              fontSize: 14,
                              color: "var(--color-kumkum)",
                              margin: "0 0 8px",
                            }}
                          >
                            {wp.templeName.te}
                          </p>
                        )}
                      </div>

                      {showStayBadge && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 12,
                              fontWeight: 600,
                              padding: "4px 10px",
                              borderRadius: 20,
                              background: "var(--color-pale-sandalwood)",
                              color: "var(--color-aged-brass)",
                              border: "1px solid var(--color-light-sandalwood)",
                            }}
                          >
                            <Clock size={12} />
                            <span>{trimmedStay}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {trimmedNotes && (
                      <p
                        style={{
                          fontSize: 14,
                          lineHeight: 1.6,
                          color: "var(--color-soft-stone)",
                          margin: "10px 0 16px",
                        }}
                      >
                        {trimmedNotes}
                      </p>
                    )}

                    {/* Waypoint Actions */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 16,
                        paddingTop: 12,
                        borderTop: "1px solid var(--color-pale-sandalwood)",
                      }}
                    >
                      <Link
                        href={`/${stateSlug}/temples/${wp.templeSlug}`}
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
                        <span>Explore Temple Profile & Story</span>
                        <ChevronRight size={14} />
                      </Link>

                      {directionsHref && (
                        <a
                          href={directionsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: "var(--color-soft-stone)",
                            textDecoration: "none",
                          }}
                        >
                          <Navigation size={12} />
                          <span>Get Directions</span>
                          <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

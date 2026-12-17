"use client";

import React, { useState } from "react";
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
  Printer,
} from "lucide-react";
import { PilgrimageRoute } from "@/types";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import { resolveBilingualHeading } from "@/lib/i18n/dictionary";

export function CanonicalRouteView({
  route,
  stateSlug = "andhra-pradesh",
}: {
  route: PilgrimageRoute;
  stateSlug?: string;
}) {
  const { language: locale, t } = useLanguage();
  const te = locale === "te";
  const { addSave } = useSavedPlaces();
  const [savedAll, setSavedAll] = useState(false);
  const [copied, setCopied] = useState(false);

  const routeHeading = resolveBilingualHeading(
    route.title.en,
    route.title.te,
    locale,
  );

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
            <span>{t("route_state_atlas")}</span>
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
            {t("route_sacred_circuits")}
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
          <span>{t("route_print_itinerary")}</span>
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
            overflow: "hidden",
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
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span
                    lang={te ? "te" : undefined}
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
                    {t("route_pilgrimage_circuit")}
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
                  lang={routeHeading.primaryLang === "te" ? "te" : undefined}
                  style={{
                    fontFamily: "var(--font-telugu), serif",
                    fontSize: "clamp(22px, 4vw, 32px)",
                    lineHeight: 1.2,
                    fontWeight: 600,
                    margin: "0 0 6px",
                    color: "var(--color-black-stone)",
                  }}
                >
                  {routeHeading.primary}
                </h1>

                {routeHeading.secondary && (
                  <p
                    lang={routeHeading.secondaryLang === "te" ? "te" : "en"}
                    style={{
                      fontFamily:
                        routeHeading.secondaryLang === "te"
                          ? "var(--font-telugu), serif"
                          : "var(--font-sans)",
                      fontSize: routeHeading.secondaryLang === "te" ? 18 : 15,
                      color:
                        routeHeading.secondaryLang === "te"
                          ? "var(--color-kumkum)"
                          : "var(--color-soft-stone)",
                      margin: "0 0 12px",
                    }}
                  >
                    {routeHeading.secondary}
                  </p>
                )}

                <p
                  lang={te && route.descriptionTe ? "te" : undefined}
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
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  onClick={handleSaveAllWaypoints}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid var(--color-kumkum)",
                    background: savedAll ? "#16a34a" : "var(--color-kumkum)",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {savedAll ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Bookmark size={14} />
                  )}
                  <span>
                    {savedAll
                      ? t("route_saved_all_stops")
                      : t("route_save_full_circuit")}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={t("route_share")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid var(--color-light-sandalwood)",
                    background: "var(--color-jasmine-raised)",
                    color: "var(--color-black-stone)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {copied ? (
                    <CheckCircle2 size={14} color="#16a34a" />
                  ) : (
                    <Share2 size={14} />
                  )}
                  <span>{copied ? t("route_copied") : t("route_share")}</span>
                </button>
                <span className="sr-only" role="status" aria-live="polite">
                  {copied
                    ? t("route_link_copied")
                    : savedAll
                      ? t("route_saved_all_stops")
                      : ""}
                </span>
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
                    lang={te ? "te" : undefined}
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_geographic_span")}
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
                    lang={te ? "te" : undefined}
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_total_distance")}
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.totalDistanceKm && route.totalDistanceKm > 0
                      ? `~${route.totalDistanceKm} km`
                      : t("route_distance_unverified")}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Calendar size={20} color="#0284c7" />
                <div>
                  <small
                    lang={te ? "te" : undefined}
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_recommended_duration")}
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.estimatedDays && route.estimatedDays > 0
                      ? `${route.estimatedDays} ${route.estimatedDays === 1 ? t("route_day") : t("route_days")}`
                      : t("route_duration_unverified")}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MapPin size={20} color="#059669" />
                <div>
                  <small
                    lang={te ? "te" : undefined}
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-soft-stone)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_sacred_waypoints")}
                  </small>
                  <strong style={{ fontSize: 13.5 }}>
                    {route.waypoints.length} {t("route_shrines")}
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
                borderBottom: "1px solid var(--color-light-sandalwood)",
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
                  {t("route_road_transit")}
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
              lang={te ? "te" : undefined}
              style={{
                fontFamily: "var(--font-telugu), serif",
                fontSize: 24,
                margin: 0,
              }}
            >
              {t("route_sequential_itinerary")}
            </h2>
            <span style={{ fontSize: 13, color: "var(--color-soft-stone)" }}>
              {route.waypoints.length} {t("route_ordered_shrines")}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {route.waypoints.map((wp, index) => {
              const wpHeading = resolveBilingualHeading(
                wp.templeName.en,
                wp.templeName.te,
                locale,
              );
              const stayLabel =
                wp.recommendedStay === "Visit — timing not yet verified"
                  ? t("route_visit_timing_unverified")
                  : wp.recommendedStay;

              return (
                <div
                  key={wp.templeSlug || index}
                  style={{
                    background: "var(--color-jasmine-raised)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderRadius: 8,
                    padding: "24px",
                    display: "flex",
                    gap: 20,
                    boxShadow: "0 2px 8px rgba(51, 40, 32, 0.03)",
                    position: "relative",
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
                          lang={
                            wpHeading.primaryLang === "te" ? "te" : undefined
                          }
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                            margin: "0 0 4px",
                            color: "var(--color-black-stone)",
                          }}
                        >
                          {wpHeading.primary}
                        </h3>
                        {wpHeading.secondary && (
                          <p
                            lang={
                              wpHeading.secondaryLang === "te" ? "te" : "en"
                            }
                            style={{
                              fontFamily:
                                wpHeading.secondaryLang === "te"
                                  ? "var(--font-telugu), serif"
                                  : "var(--font-sans)",
                              fontSize:
                                wpHeading.secondaryLang === "te" ? 14 : 13,
                              color:
                                wpHeading.secondaryLang === "te"
                                  ? "var(--color-kumkum)"
                                  : "var(--color-soft-stone)",
                              margin: "0 0 8px",
                            }}
                          >
                            {wpHeading.secondary}
                          </p>
                        )}
                      </div>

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
                          <span>{stayLabel}</span>
                        </span>
                      </div>
                    </div>

                    {wp.notes && (
                      <p
                        style={{
                          fontSize: 14,
                          lineHeight: 1.6,
                          color: "var(--color-soft-stone)",
                          margin: "10px 0 16px",
                        }}
                      >
                        {wp.notes}
                      </p>
                    )}

                    {/* Waypoint Actions */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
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
                        <span>{t("route_explore_temple_profile")}</span>
                        <ChevronRight size={14} />
                      </Link>

                      {wp.coordinates && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${wp.coordinates.lat},${wp.coordinates.lng}`}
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
                          <MapPin size={12} />
                          <span>{t("route_view_coordinates")}</span>
                          <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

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
import { resolveBilingualHeading } from "@/lib/i18n/dictionary";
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
  const { language: locale, t } = useLanguage();
  const { addSave } = useSavedPlaces();
  const routeHeading = resolveBilingualHeading(
    route.title.en,
    route.title.te,
    locale,
  );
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
        background: "var(--color-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-text-primary)",
      }}
    >
      {/* Sub-navigation bar (non-header so it never clashes with global Navbar) */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 print:hidden"
        style={{
          borderBottom: "1px solid var(--color-border)",
          background: "var(--color-surface)",
          padding: "10px 20px",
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
              color: "var(--color-text-primary)",
              textDecoration: "none",
              padding: "6px 12px",
              borderRadius: 4,
              border: "1px solid var(--color-border)",
              background: "var(--color-canvas)",
            }}
          >
            <ArrowLeft size={14} />
            <span>{t("route_state_atlas")}</span>
          </Link>
          <span style={{ color: "var(--color-border-hover)" }}>/</span>
          <Link
            href="/circuits"
            style={{
              fontSize: 13,
              color: "var(--color-text-muted)",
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
            border: "1px solid var(--color-border)",
            background: "var(--color-canvas)",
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
          className="shadow-[0_4px_16px_rgba(51,40,32,0.05)] print:shadow-none"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            marginBottom: 32,
          }}
        >
          <div
            style={{
              padding: "32px 32px 24px",
              background:
                "linear-gradient(135deg, var(--color-canvas) 0%, var(--color-surface-alt) 100%)",
              borderBottom: "1px solid var(--color-border)",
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
                      background: "var(--color-accent)",
                      color: "var(--color-surface)",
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
                      color: "var(--color-text-primary)",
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
                    fontFamily:
                      routeHeading.primaryLang === "te"
                        ? "var(--font-telugu), serif"
                        : "var(--font-display), serif",
                    fontSize: "clamp(22px, 4vw, 32px)",
                    lineHeight: routeHeading.primaryLang === "te" ? 1.4 : 1.2,
                    fontWeight: 400,
                    margin: "0 0 6px",
                    color: "var(--color-text-primary)",
                  }}
                >
                  {routeHeading.primary}
                </h1>

                {routeHeading.secondary && (
                  <p
                    lang={routeHeading.secondaryLang ?? undefined}
                    style={{
                      fontFamily:
                        routeHeading.secondaryLang === "te"
                          ? "var(--font-telugu), serif"
                          : "var(--font-sans)",
                      fontSize: routeHeading.secondaryLang === "te" ? 18 : 15,
                      lineHeight: 1.4,
                      color:
                        routeHeading.secondaryLang === "te"
                          ? "var(--color-accent)"
                          : "var(--color-text-muted)",
                      margin: "0 0 12px",
                    }}
                  >
                    {routeHeading.secondary}
                  </p>
                )}

                <p
                  lang={locale === "te" ? "te" : undefined}
                  style={{
                    fontSize: 15,
                    lineHeight: 1.6,
                    color: "var(--color-text-primary)",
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
              <div className="flex shrink-0 flex-col gap-2 print:hidden">
                <GoogleMapsExportButton
                  legs={navigationLegs}
                  disabledReason={t("route_directions_min_stops")}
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
                        ? "1px solid var(--color-status-verified)"
                        : "1px solid var(--color-border)",
                      background: savedAll
                        ? "var(--color-status-verified)"
                        : "var(--color-surface)",
                      color: savedAll
                        ? "var(--color-surface)"
                        : "var(--color-text-primary)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition:
                        "background-color var(--duration-fast) var(--ease-atlas), border-color var(--duration-fast) var(--ease-atlas), color var(--duration-fast) var(--ease-atlas)",
                      whiteSpace: "nowrap",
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
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 6,
                      border: "1px solid var(--color-border)",
                      background: "var(--color-surface)",
                      color: "var(--color-text-primary)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {copied ? (
                      <CheckCircle2
                        size={14}
                        color="var(--color-status-verified)"
                      />
                    ) : (
                      <Share2 size={14} />
                    )}
                    <span>{copied ? t("route_copied") : t("route_share")}</span>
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
                borderTop: "1px solid var(--color-border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Compass size={20} color="var(--color-accent)" />
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-text-muted)",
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
                <RouteIcon size={20} color="var(--color-ev-tradition)" />
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-text-muted)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_total_distance")}
                  </small>
                  <strong
                    style={{
                      fontSize: 13.5,
                      fontVariantNumeric: "tabular-nums",
                    }}
                    title={
                      route.totalDistanceKm && route.totalDistanceKm > 0
                        ? t("route_distance_straight_line_title")
                        : undefined
                    }
                  >
                    {route.totalDistanceKm && route.totalDistanceKm > 0
                      ? `~${Math.round(route.totalDistanceKm).toLocaleString()} ${t("route_distance_straight_line_suffix")}`
                      : t("route_distance_unverified")}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Calendar size={20} color="var(--color-ev-inscription)" />
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-text-muted)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_recommended_duration")}
                  </small>
                  <strong
                    style={{
                      fontSize: 13.5,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {route.suggestedDuration?.trim()
                      ? route.suggestedDuration.trim()
                      : route.estimatedDays && route.estimatedDays > 0
                        ? `${route.estimatedDays} ${route.estimatedDays === 1 ? t("route_day") : t("route_days")}`
                        : t("route_duration_unverified")}
                  </strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MapPin size={20} color="var(--color-status-verified)" />
                <div>
                  <small
                    style={{
                      display: "block",
                      fontSize: 11,
                      color: "var(--color-text-muted)",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    {t("route_sacred_waypoints")}
                  </small>
                  <strong
                    style={{
                      fontSize: 13.5,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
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
                background: "var(--color-surface-alt)",
                borderBottomLeftRadius: 7,
                borderBottomRightRadius: 7,
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <Car
                size={18}
                color="var(--color-ev-tradition)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <strong
                  style={{
                    display: "block",
                    fontSize: 13,
                    color: "var(--color-text-primary)",
                    marginBottom: 2,
                  }}
                >
                  {t("route_road_transit")}
                </strong>
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: "var(--color-text-muted)",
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
        <div className="print:hidden">
          <CircuitRouteMap
            stops={mappedStops}
            totalStopCount={route.waypoints.length}
            selectedStopOrder={selectedStopOrder}
            onSelectStop={handleSelectStopFromMap}
          />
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
              lang={locale === "te" ? "te" : undefined}
              style={{
                fontFamily: "var(--font-display), serif",
                fontSize: 24,
                fontWeight: 400,
                margin: 0,
              }}
            >
              {t("route_sequential_itinerary")}
            </h2>
            <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
              {route.waypoints.length} {t("route_ordered_shrines")}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {route.waypoints.map((wp, index) => {
              const isSelected = selectedStopOrder === wp.order;
              const trimmedStay = (wp.recommendedStay || "").trim();
              const trimmedNotes = (wp.notes || "").trim();
              const showStayBadge =
                trimmedStay.length > 0 && trimmedStay !== trimmedNotes;
              const wpHeading = resolveBilingualHeading(
                wp.templeName.en,
                wp.templeName.te,
                locale,
              );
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
                  className={`break-inside-avoid print-avoid-break print:shadow-none ${
                    isSelected
                      ? "shadow-[0_4px_14px_rgba(164,35,58,0.1)]"
                      : "shadow-[0_2px_8px_rgba(51,40,32,0.03)]"
                  }`}
                  style={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderLeft: isSelected
                      ? "4px solid var(--color-accent)"
                      : "1px solid var(--color-border)",
                    borderRadius: 8,
                    padding: "24px",
                    display: "flex",
                    gap: 20,
                    position: "relative",
                    transition:
                      "border-color var(--duration-fast) var(--ease-atlas), box-shadow var(--duration-fast) var(--ease-atlas)",
                  }}
                >
                  {/* Step Order Badge */}
                  <div
                    className="shadow-[0_2px_6px_rgba(197,40,61,0.25)] print:shadow-none"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "var(--color-accent)",
                      color: "var(--color-surface)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 16,
                      flexShrink: 0,
                      fontVariantNumeric: "tabular-nums",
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
                            color: "var(--color-text-primary)",
                          }}
                        >
                          {wpHeading.primary}
                        </h3>
                        {wpHeading.secondary && (
                          <p
                            lang={wpHeading.secondaryLang ?? undefined}
                            style={{
                              fontFamily:
                                wpHeading.secondaryLang === "te"
                                  ? "var(--font-telugu), serif"
                                  : "var(--font-sans)",
                              fontSize: 14,
                              lineHeight: 1.4,
                              color:
                                wpHeading.secondaryLang === "te"
                                  ? "var(--color-accent)"
                                  : "var(--color-text-muted)",
                              margin: "0 0 8px",
                            }}
                          >
                            {wpHeading.secondary}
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
                              background: "var(--color-surface-alt)",
                              color: "var(--color-ev-tradition)",
                              border: "1px solid var(--color-border)",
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
                          color: "var(--color-text-muted)",
                          margin: "10px 0 16px",
                        }}
                      >
                        {trimmedNotes}
                      </p>
                    )}

                    {/* Waypoint Actions */}
                    <div
                      className="flex flex-wrap items-center gap-4 print:hidden"
                      style={{
                        paddingTop: 12,
                        borderTop: "1px solid var(--color-surface-alt)",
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
                          color: "var(--color-accent)",
                          textDecoration: "none",
                        }}
                      >
                        <span>{t("route_explore_temple_profile")}</span>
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
                            color: "var(--color-text-muted)",
                            textDecoration: "none",
                          }}
                        >
                          <Navigation size={12} />
                          <span>{t("temple_get_directions")}</span>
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

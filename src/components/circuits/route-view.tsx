"use client";

import React, { useEffect, useRef, useState } from "react";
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
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Printer,
} from "lucide-react";
import { PilgrimageRoute } from "@/types";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";

type CopyState = "idle" | "copied" | "error";

export function CanonicalRouteView({
  route,
  stateSlug = "andhra-pradesh",
}: {
  route: PilgrimageRoute;
  stateSlug?: string;
}) {
  const { language: locale } = useLanguage();
  const te = locale === "te";
  const { addSave } = useSavedPlaces();
  const [savedAll, setSavedAll] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleSaveAllWaypoints = () => {
    route.waypoints.forEach((w) => {
      const key = w.templeSlug || w.templeId;
      if (key) addSave(key);
    });
    setSavedAll(true);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => setSavedAll(false), 3500);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    copyTimerRef.current = setTimeout(() => setCopyState("idle"), 3000);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const routeTitle = te ? route.title.te || route.title.en : route.title.en;
  const waypointCount = route.waypoints.length;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-text-primary)",
      }}
    >
      {/* Sub-navigation bar (non-header so it never clashes with global Navbar/atlas.css) */}
      <div
        style={{
          borderBottom: "1px solid var(--color-border)",
          background: "var(--color-surface-alt)",
          padding: "10px 20px",
        }}
      >
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <nav
            aria-label={te ? "మార్గదర్శిని" : "Breadcrumb"}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <Link
              href="/circuits"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "var(--color-text-primary)",
                textDecoration: "none",
                padding: "5px 10px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border)",
                background: "var(--color-surface)",
              }}
            >
              <ArrowLeft size={14} />
              <span>{te ? "పవిత్ర యాత్రా పథాలు" : "Sacred Circuits"}</span>
            </Link>
            <span aria-hidden="true" style={{ color: "var(--bk-rule-strong)" }}>
              /
            </span>
            <Link
              href={`/${stateSlug}`}
              style={{
                fontSize: 13,
                color: "var(--color-text-secondary)",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              {te ? "రాష్ట్ర పటం" : "State Atlas"}
            </Link>
          </nav>

          <button
            type="button"
            onClick={handlePrint}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              border: "1px solid var(--color-border)",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
              borderRadius: "var(--radius-sm)",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Printer size={13} color="var(--color-text-secondary)" />
            <span>{te ? "ప్రణాళికను ముద్రించండి" : "Print Itinerary"}</span>
          </button>
        </div>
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
        <section
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-lg)",
            padding: "clamp(20px, 3.5vw, 32px)",
            marginBottom: 32,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 20,
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 420px", minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    color: "var(--color-accent)",
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: te ? "none" : "uppercase",
                    letterSpacing: te ? "normal" : "0.06em",
                  }}
                >
                  {te ? "యాత్రా పథం" : "Pilgrimage Circuit"}
                </span>
                {route.theme && (
                  <span
                    style={{
                      background: "var(--color-surface-alt)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text-secondary)",
                      fontSize: 11.5,
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    {route.theme}
                  </span>
                )}
              </div>

              <h1
                lang={te ? "te" : "en"}
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(24px, 4vw, 32px)",
                  lineHeight: 1.25,
                  fontWeight: 600,
                  margin: "0 0 6px",
                  color: "var(--color-text-primary)",
                }}
              >
                {routeTitle}
              </h1>

              {!te && route.title.te && (
                <p
                  lang="te"
                  style={{
                    fontFamily: "var(--font-native)",
                    fontSize: 18,
                    color: "var(--color-accent)",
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
                  color: "var(--color-text-secondary)",
                  maxWidth: 720,
                  margin: 0,
                }}
              >
                {te
                  ? route.descriptionTe || route.description
                  : route.description}
              </p>
            </div>

            {/* Action Buttons */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexShrink: 0,
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={handleSaveAllWaypoints}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: "var(--radius-sm)",
                  border: savedAll
                    ? "1px solid var(--bk-brass)"
                    : "1px solid var(--color-accent)",
                  background: savedAll
                    ? "var(--bk-brass)"
                    : "var(--color-accent)",
                  color: "var(--bk-paper-raised)",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  transition:
                    "background-color 0.15s ease, border-color 0.15s ease",
                }}
              >
                {savedAll ? <CheckCircle2 size={14} /> : <Bookmark size={14} />}
                <span>
                  {savedAll
                    ? te
                      ? "అన్ని క్షేత్రాలు దాచబడ్డాయి!"
                      : "Saved all stops!"
                    : te
                      ? "పూర్తి పథాన్ని దాచండి"
                      : "Save Full Circuit"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-live="polite"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: "var(--radius-sm)",
                  border:
                    copyState === "error"
                      ? "1px solid var(--color-accent)"
                      : "1px solid var(--color-border)",
                  background: "var(--color-surface)",
                  color:
                    copyState === "error"
                      ? "var(--color-accent)"
                      : "var(--color-text-primary)",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {copyState === "copied" ? (
                  <CheckCircle2 size={14} color="var(--bk-brass)" />
                ) : copyState === "error" ? (
                  <AlertCircle size={14} color="var(--color-accent)" />
                ) : (
                  <Share2 size={14} color="var(--color-text-secondary)" />
                )}
                <span>
                  {copyState === "copied"
                    ? te
                      ? "కాపీ చేయబడింది"
                      : "Copied"
                    : copyState === "error"
                      ? te
                        ? "కాపీ విఫలమైంది"
                        : "Copy failed"
                      : te
                        ? "భాగస్వామ్యం"
                        : "Share"}
                </span>
              </button>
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
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <Compass
                size={18}
                color="var(--color-accent)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <small
                  style={{
                    display: "block",
                    fontSize: 11,
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                    fontWeight: 600,
                  }}
                >
                  {te ? "భౌగోళిక విస్తృతి" : "Geographic Span"}
                </small>
                <strong
                  style={{
                    fontSize: 14,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {route.geographicSpan}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <RouteIcon
                size={18}
                color="var(--bk-brass)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <small
                  style={{
                    display: "block",
                    fontSize: 11,
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                    fontWeight: 600,
                  }}
                >
                  {te ? "మొత్తం దూరం" : "Total Distance"}
                </small>
                <strong
                  style={{
                    fontSize: 14,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {route.totalDistanceKm && route.totalDistanceKm > 0
                    ? te
                      ? `~${route.totalDistanceKm} కి.మీ.`
                      : `~${route.totalDistanceKm} km`
                    : te
                      ? "దూరం ఇంకా ధృవీకరించబడలేదు"
                      : "Distance not yet verified"}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <Calendar
                size={18}
                color="var(--bk-brass)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <small
                  style={{
                    display: "block",
                    fontSize: 11,
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                    fontWeight: 600,
                  }}
                >
                  {te ? "సూచించిన వ్యవధి" : "Recommended Duration"}
                </small>
                <strong
                  style={{
                    fontSize: 14,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {route.estimatedDays && route.estimatedDays > 0
                    ? te
                      ? `${route.estimatedDays} రోజులు`
                      : `${route.estimatedDays} ${route.estimatedDays === 1 ? "Day" : "Days"}`
                    : te
                      ? "వ్యవధి ఇంకా ధృవీకరించబడలేదు"
                      : "Duration not yet verified"}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <MapPin
                size={18}
                color="var(--color-accent)"
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <div>
                <small
                  style={{
                    display: "block",
                    fontSize: 11,
                    color: "var(--color-text-secondary)",
                    textTransform: te ? "none" : "uppercase",
                    fontWeight: 600,
                  }}
                >
                  {te ? "పవిత్ర క్షేత్రాలు" : "Sacred Waypoints"}
                </small>
                <strong
                  style={{
                    fontSize: 14,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {te
                    ? `${waypointCount} ఆలయాలు`
                    : `${waypointCount} ${waypointCount === 1 ? "Shrine" : "Shrines"}`}
                </strong>
              </div>
            </div>
          </div>

          {/* Inset Sand-Tinted Transport Guidance */}
          {route.transportAdvice && (
            <div
              style={{
                marginTop: 24,
                padding: "14px 16px",
                background: "var(--color-surface-alt)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-sm)",
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <Car
                size={18}
                color="var(--bk-brass)"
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
                  {te ? "రహదారి & ప్రయాణ వివరాలు" : "Road & Transit Logistics"}
                </strong>
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: "var(--color-text-secondary)",
                    margin: 0,
                  }}
                >
                  {route.transportAdvice}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Sequential Waypoint Timeline */}
        <section>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              paddingBottom: 12,
              marginBottom: 20,
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 24,
                margin: 0,
                color: "var(--color-text-primary)",
              }}
            >
              {te
                ? "క్రమబద్ధమైన యాత్రా ప్రణాళిక"
                : "Sequential Pilgrimage Itinerary"}
            </h2>
            <span
              style={{
                fontSize: 13,
                color: "var(--color-text-secondary)",
                fontWeight: 500,
              }}
            >
              {te
                ? `${waypointCount} వరుస ఆలయాలు`
                : `${waypointCount} Ordered ${waypointCount === 1 ? "Shrine" : "Shrines"}`}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {route.waypoints.map((wp, index) => (
              <article
                key={wp.templeSlug || index}
                style={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-lg)",
                  padding: "24px",
                  display: "flex",
                  gap: 16,
                  position: "relative",
                }}
              >
                {/* Step Order Badge */}
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "var(--radius-pill)",
                    background: "var(--color-accent)",
                    color: "var(--bk-paper-raised)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: 14,
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {wp.order}
                </div>

                {/* Waypoint Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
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
                        lang={te ? "te" : "en"}
                        style={{
                          fontFamily: "var(--font-display)",
                          fontSize: 19,
                          fontWeight: 600,
                          margin: "0 0 4px",
                          color: "var(--color-text-primary)",
                        }}
                      >
                        {te
                          ? wp.templeName.te || wp.templeName.en
                          : wp.templeName.en}
                      </h3>
                      {!te && wp.templeName.te && (
                        <p
                          lang="te"
                          style={{
                            fontFamily: "var(--font-native)",
                            fontSize: 14,
                            color: "var(--color-accent)",
                            margin: "0 0 8px",
                          }}
                        >
                          {wp.templeName.te}
                        </p>
                      )}
                    </div>

                    {wp.recommendedStay && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 600,
                          padding: "4px 10px",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--color-surface-alt)",
                          color: "var(--color-text-secondary)",
                          border: "1px solid var(--color-border)",
                          flexShrink: 0,
                        }}
                      >
                        <Clock size={12} color="var(--bk-brass)" />
                        <span>{wp.recommendedStay}</span>
                      </span>
                    )}
                  </div>

                  {wp.notes && (
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: 1.6,
                        color: "var(--color-text-secondary)",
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
                      flexWrap: "wrap",
                      gap: 20,
                      paddingTop: 12,
                      borderTop: "1px solid var(--color-border)",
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
                      <span>
                        {te
                          ? "ఆలయ వివరాలు & చరిత్ర చూడండి"
                          : "Explore Temple Profile & Story"}
                      </span>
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
                          fontSize: 12.5,
                          color: "var(--color-text-secondary)",
                          textDecoration: "none",
                        }}
                      >
                        <MapPin size={12} />
                        <span>
                          {te
                            ? "పటంలో స్థానాన్ని చూడండి"
                            : "View Map Coordinates"}
                        </span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

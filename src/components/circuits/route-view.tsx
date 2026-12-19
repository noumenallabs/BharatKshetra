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
    <div className="min-h-screen bg-canvas font-sans text-text-primary">
      {/* Sub-navigation bar */}
      <div className="border-b border-border bg-surface px-5 py-2.5 flex items-center justify-between flex-wrap gap-2.5">
        <div className="flex items-center gap-2.5">
          <Link
            href={`/${stateSlug}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-primary px-3 py-1.5 rounded-[4px] border border-border bg-canvas hover:border-border-hover transition-colors"
          >
            <ArrowLeft size={14} />
            <span lang={te ? "te" : undefined}>{t("route_state_atlas")}</span>
          </Link>
          <span className="text-border-hover">/</span>
          <Link
            href="/circuits"
            className="text-[13px] text-text-muted hover:text-text-primary font-medium"
          >
            <span lang={te ? "te" : undefined}>
              {t("route_sacred_circuits")}
            </span>
          </Link>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border bg-canvas hover:border-border-hover rounded-[4px] text-xs font-semibold text-text-primary transition-colors"
        >
          <Printer size={13} />
          <span lang={te ? "te" : undefined}>{t("route_print_itinerary")}</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-16">
        {/* Route Hero Card */}
        <div className="bg-surface border border-border rounded-none overflow-hidden mb-8">
          <div className="p-6 sm:p-8 bg-surface-alt border-b border-border">
            <div className="flex justify-between items-start gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span
                    lang={te ? "te" : undefined}
                    className="bg-accent text-surface text-[11px] font-bold px-2 py-0.5 rounded-[4px] uppercase tracking-wider"
                  >
                    {t("route_pilgrimage_circuit")}
                  </span>
                  <span className="bg-surface border border-border text-text-primary text-[11px] font-semibold px-2 py-0.5 rounded-[4px]">
                    {route.theme}
                  </span>
                </div>

                <h1
                  lang={routeHeading.primaryLang === "te" ? "te" : undefined}
                  className="font-display text-2xl sm:text-3xl leading-tight font-normal mb-1.5 text-text-primary"
                >
                  {routeHeading.primary}
                </h1>

                {routeHeading.secondary && (
                  <p
                    lang={routeHeading.secondaryLang === "te" ? "te" : "en"}
                    className={
                      routeHeading.secondaryLang === "te"
                        ? "font-sacred text-lg text-accent mb-3"
                        : "text-[15px] text-text-muted mb-3"
                    }
                  >
                    {routeHeading.secondary}
                  </p>
                )}

                <p
                  lang={te && route.descriptionTe ? "te" : undefined}
                  className="text-[15px] leading-relaxed text-text-primary max-w-[720px] m-0"
                >
                  {locale === "en"
                    ? route.description
                    : route.descriptionTe || route.description}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveAllWaypoints}
                  className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border text-[13px] font-semibold transition-colors ${
                    savedAll
                      ? "border-ev-scholarship bg-ev-scholarship text-surface"
                      : "border-accent bg-accent hover:bg-accent-strong text-surface"
                  }`}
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
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[4px] border border-border bg-surface hover:border-border-hover text-text-primary text-[13px] font-semibold transition-colors"
                >
                  {copied ? (
                    <CheckCircle2 size={14} className="text-ev-scholarship" />
                  ) : (
                    <Share2 size={14} />
                  )}
                  <span>{copied ? "Copied" : "Share"}</span>
                </button>
              </div>
            </div>

            {/* Circuit Key Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t border-border">
              <div className="flex items-center gap-2.5">
                <Compass size={20} className="text-accent shrink-0" />
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Geographic Span
                  </small>
                  <strong className="text-[13.5px] text-text-primary">
                    {route.geographicSpan}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <RouteIcon size={20} className="text-accent-brass shrink-0" />
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Total Distance
                  </small>
                  <strong className="text-[13.5px] text-text-primary">
                    {route.totalDistanceKm && route.totalDistanceKm > 0
                      ? `~${route.totalDistanceKm} km`
                      : "Distance not yet verified"}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Calendar size={20} className="text-map-water shrink-0" />
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Recommended Duration
                  </small>
                  <strong className="text-[13.5px] text-text-primary">
                    {route.estimatedDays && route.estimatedDays > 0
                      ? `${route.estimatedDays} Days`
                      : "Duration not yet verified"}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <MapPin size={20} className="text-ev-scholarship shrink-0" />
                <div>
                  <small className="block text-[11px] text-text-muted uppercase font-bold">
                    Sacred Waypoints
                  </small>
                  <strong className="text-[13.5px] text-text-primary">
                    {route.waypoints.length} Shrines
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Transport Guidance */}
          {route.transportAdvice && (
            <div className="px-6 sm:px-8 py-4 bg-surface border-b border-border flex items-start gap-3">
              <Car size={18} className="text-accent-brass mt-0.5 shrink-0" />
              <div>
                <strong className="block text-[13px] text-text-primary mb-0.5">
                  Road &amp; Transit Logistics:
                </strong>
                <p className="text-[13px] leading-relaxed text-text-muted m-0">
                  {route.transportAdvice}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sequential Waypoint Timeline */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-normal m-0 text-text-primary">
              Sequential Pilgrimage Itinerary
            </h2>
            <span className="text-[13px] text-text-muted">
              {route.waypoints.length} Ordered Shrines
            </span>
          </div>

          <div className="flex flex-col gap-5">
            {route.waypoints.map((wp, index) => (
              <div
                key={wp.templeSlug || index}
                className="bg-surface border border-border rounded-none p-6 flex gap-5 relative"
              >
                {/* Step Order Badge */}
                <div className="w-9 h-9 rounded-full bg-accent text-surface flex items-center justify-center font-bold text-base shrink-0 font-tabular">
                  {wp.order}
                </div>

                {/* Waypoint Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-3 flex-wrap">
                    <div>
                      <h3
                        lang={locale === "te" ? "te" : undefined}
                        className="text-lg font-bold mb-1 text-text-primary"
                      >
                        {locale === "en"
                          ? wp.templeName.en
                          : wp.templeName.te || wp.templeName.en}
                      </h3>
                      {wp.templeName.te && (
                        <p
                          lang="te"
                          className="font-sacred text-sm text-accent mb-2"
                        >
                          {wp.templeName.te}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-alt text-accent-brass border border-border">
                        <Clock size={12} />
                        <span>{wp.recommendedStay}</span>
                      </span>
                    </div>
                  </div>

                  {wp.notes && (
                    <p className="text-sm leading-relaxed text-text-muted mt-2.5 mb-4">
                      {wp.notes}
                    </p>
                  )}

                  {/* Waypoint Actions */}
                  <div className="flex items-center gap-3.5 pt-3 border-t border-border">
                    <Link
                      href={`/${stateSlug}/temples/${wp.templeSlug}`}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:text-accent-strong hover:underline"
                    >
                      <span lang={te ? "te" : undefined}>
                        {t("route_explore_temple_profile")}
                      </span>
                      <ChevronRight size={14} />
                    </Link>

                    {wp.coordinates && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${wp.coordinates.lat},${wp.coordinates.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
                      >
                        <MapPin size={12} />
                        <span lang={te ? "te" : undefined}>
                          {t("route_view_coordinates")}
                        </span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

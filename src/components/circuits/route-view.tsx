"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Car,
  CheckCircle2,
  ChevronRight,
  Info,
  Printer,
  Share2,
} from "lucide-react";
import { PilgrimageRoute } from "@/types";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import { Breadcrumbs, Button, StatusBadge } from "@/components/ui";
import styles from "./route-view.module.css";

function formatStopNumber(order: number): string {
  return String(order).padStart(2, "0");
}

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
  const [selectedIndex, setSelectedIndex] = useState<number>(
    route.waypoints.length > 0 ? 0 : -1,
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

  const unverifiedStopsCount = route.waypoints.filter(
    (w) => !w.recommendedStay,
  ).length;
  const noticeText =
    unverifiedStopsCount > 0
      ? `Visit timings unverified for ${unverifiedStopsCount} ${unverifiedStopsCount === 1 ? "stop" : "stops"}`
      : "Confirm local temple darshan timings before travel";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Sub-bar: Breadcrumb & Print Action */}
        <div className={styles.subbar}>
          <Breadcrumbs
            items={[
              { label: "Atlas", href: `/${stateSlug}` },
              { label: "Sacred Circuits", href: "/circuits" },
              {
                label:
                  locale === "en"
                    ? route.title.en
                    : route.title.te || route.title.en,
              },
            ]}
          />

          <div className={styles.subbarActions}>
            <Button variant="ghost" size="sm" onClick={handleShare}>
              {copied ? <CheckCircle2 size={14} /> : <Share2 size={14} />}
              <span>{copied ? "Copied" : "Share"}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSaveAllWaypoints}
            >
              {savedAll ? <CheckCircle2 size={14} /> : <Bookmark size={14} />}
              <span>{savedAll ? "Saved all stops" : "Save Itinerary"}</span>
            </Button>
            <Button variant="primary" size="sm" onClick={handlePrint}>
              <Printer size={14} />
              <span>Print Itinerary</span>
            </Button>
          </div>
        </div>

        {/* Flat Bilingual Editorial Header Band */}
        <section className={styles.header}>
          <div className={styles.kickerRow}>
            <p className={styles.kicker}>Pilgrimage Circuit</p>
            {route.theme ? (
              <StatusBadge variant="neutral" shape="square">
                {route.theme}
              </StatusBadge>
            ) : null}
          </div>

          <div className={styles.titleRow}>
            <h1 className={styles.title}>
              {locale === "en"
                ? route.title.en
                : route.title.te || route.title.en}
            </h1>
            {route.title.te && locale === "en" ? (
              <span className={styles.titleLocal} lang="te">
                {route.title.te}
              </span>
            ) : null}
          </div>

          <p className={styles.description}>
            {locale === "en"
              ? route.description
              : route.descriptionTe || route.description}
          </p>
        </section>

        {/* Hairline-Bordered Horizontal Summary Strip */}
        <section aria-label="Circuit summary" className={styles.summaryStrip}>
          <div className={styles.summaryCell}>
            <p className={styles.summaryLabel}>Itinerary</p>
            <p className={styles.summaryValue}>
              {route.waypoints.length} Stops
            </p>
          </div>
          <div className={styles.summaryCell}>
            <p className={styles.summaryLabel}>Distance</p>
            <p className={styles.summaryValue}>
              {route.totalDistanceKm && route.totalDistanceKm > 0
                ? `${route.totalDistanceKm} km`
                : "Not verified"}
            </p>
          </div>
          <div className={styles.summaryCell}>
            <p className={styles.summaryLabel}>Duration</p>
            <p className={styles.summaryValue}>
              {route.estimatedDays && route.estimatedDays > 0
                ? `${route.estimatedDays} ${route.estimatedDays === 1 ? "Day" : "Days"}`
                : "Not verified"}
            </p>
          </div>
          <div className={styles.summaryNotice} role="status">
            <Info
              size={16}
              className={styles.summaryNoticeIcon}
              aria-hidden="true"
            />
            <span>{noticeText}</span>
          </div>
        </section>

        {route.transportAdvice ? (
          <div className={styles.transportRow}>
            <Car
              size={16}
              className={styles.transportIcon}
              aria-hidden="true"
            />
            <div>
              <strong>Road &amp; Transit:</strong> {route.transportAdvice}
            </div>
          </div>
        ) : null}

        {/* Vertical Numbered Gazetteer Stop List */}
        <section aria-label="Temple Stops" className={styles.stopsSection}>
          <div className={styles.stopsList}>
            {route.waypoints.map((wp, index) => {
              const isSelected = index === selectedIndex;
              const directionsUrl = wp.coordinates
                ? `https://www.google.com/maps/dir/?api=1&destination=${wp.coordinates.lat},${wp.coordinates.lng}`
                : null;

              return (
                <article
                  key={wp.templeSlug || index}
                  className={
                    isSelected ? styles.stopRowSelected : styles.stopRow
                  }
                >
                  <button
                    type="button"
                    className={styles.stopTrigger}
                    aria-expanded={isSelected}
                    onClick={() => setSelectedIndex(isSelected ? -1 : index)}
                  >
                    <span
                      className={
                        isSelected
                          ? `${styles.stopNumber} ${styles.stopNumberSelected}`
                          : styles.stopNumber
                      }
                    >
                      {formatStopNumber(wp.order)}
                    </span>

                    <div className={styles.stopNames}>
                      <h2 className={styles.stopName}>
                        {locale === "en"
                          ? wp.templeName.en
                          : wp.templeName.te || wp.templeName.en}
                      </h2>
                      {wp.templeName.te && locale === "en" ? (
                        <span className={styles.stopNameLocal} lang="te">
                          {wp.templeName.te}
                        </span>
                      ) : null}
                    </div>

                    <p className={styles.stopLocation}>
                      {route.geographicSpan || "Sacred waypoint"}
                    </p>

                    <div className={styles.stopEnd}>
                      {isSelected && directionsUrl ? (
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.directionsLink}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span>Directions</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                      ) : wp.recommendedStay ? (
                        <StatusBadge variant="neutral" shape="square">
                          {wp.recommendedStay}
                        </StatusBadge>
                      ) : null}
                    </div>
                  </button>

                  {isSelected ? (
                    <div className={styles.stopDetails}>
                      <div className={styles.stopDetailsInner}>
                        <div>
                          <p className={styles.detailLabel}>Recommended Stay</p>
                          <p className={styles.detailValue}>
                            {wp.recommendedStay || "Not yet verified"}
                          </p>
                        </div>

                        <div>
                          <p className={styles.detailLabel}>Sanctum Notes</p>
                          <p className={styles.detailNotes}>
                            {wp.notes ||
                              "Detailed sanctum notes are being compiled from verified sources."}
                          </p>
                        </div>

                        <div className={styles.stopActionsRow}>
                          <Link
                            href={`/${stateSlug}/temples/${wp.templeSlug}`}
                            className={styles.profileLink}
                          >
                            <span>Open Temple Entry</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </Link>

                          {directionsUrl ? (
                            <a
                              href={directionsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.directionsLink}
                            >
                              <span>Open in Maps</span>
                              <ArrowUpRight size={13} aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

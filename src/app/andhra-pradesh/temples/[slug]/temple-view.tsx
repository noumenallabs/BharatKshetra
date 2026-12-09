"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  ArrowLeft,
  Bookmark,
  Share2,
  Navigation,
  Clock3,
  Accessibility,
  TrainFront,
  Shirt,
  MapPin,
  Landmark,
  Mountain,
  Waves,
  Trees,
  Building2,
  CheckCircle2,
  FileEdit,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
export interface TempleDetail {
  id: string;
  slug: string;
  stateSlug?: string;
  stateName?: string;
  name: string;
  nameTe: string | null;
  locality: string;
  localityTe?: string | null;
  districtName: string;
  districtSlug: string;
  districtNameTe: string | null;
  deity: string;
  deityTe?: string;
  setting: string;
  settingIcon: string;
  lat: number | null;
  lng: number | null;
  overview: string;
  overviewTe?: string | null;
  specialities: string[];
  features: string[];
  history: Array<{ kind: string; label: string; text: string; periodLabel?: string | null; confidence: string }>;
  visit: { morning?: string; evening?: string; bestWindow?: string; etiquette?: string; accessibility?: string; transport?: string };
  sourceStatus: string;
  evidenceTier: "source_attributed" | "community_attributed" | "governed";
}

const ICON_MAP = {
  mountain: Mountain,
  waves: Waves,
  trees: Trees,
  "building-2": Building2,
};

export function CanonicalTempleView({
  temple,
  stateSlug: propStateSlug,
  stateName: propStateName,
}: {
  temple: TempleDetail;
  stateSlug?: string;
  stateName?: string;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "history" | "speciality" | "visit">("overview");
  const { language: locale } = useLanguage();
  const resolvedStateSlug = propStateSlug || temple.stateSlug || "andhra-pradesh";
  const resolvedStateName =
    propStateName ||
    temple.stateName ||
    resolvedStateSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  const { isSaved: isSavedCheck, toggleSave } = useSavedPlaces();
  const isSaved = isSavedCheck(temple.id) || isSavedCheck(temple.slug);
  const [copied, setCopied] = useState(false);

  const handleToggleSave = () => {
    const key = temple.id || temple.slug;
    toggleSave(key);
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const SettingIcon = ICON_MAP[temple.settingIcon as keyof typeof ICON_MAP] || Landmark;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      {/* Main Container */}
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 64px" }}>
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            fontSize: 13,
            marginBottom: 20,
            color: "var(--color-soft-stone)",
          }}
        >
          <Link href="/" style={{ color: "inherit", textDecoration: "none" }}>
            {locale === "en" ? "Living Atlas" : "పటం"}
          </Link>
          <span>/</span>
          <Link href={`/${resolvedStateSlug}`} style={{ color: "inherit", textDecoration: "none" }}>
            {resolvedStateName}
          </Link>
          <span>/</span>
          <Link href={`/${resolvedStateSlug}/districts/${temple.districtSlug}`} style={{ color: "inherit", textDecoration: "none", fontWeight: 500 }}>
            {temple.districtName} District
          </Link>
          <span>/</span>
          <span style={{ color: "var(--color-black-stone)", fontWeight: 600 }}>
            {locale === "en" ? temple.name : temple.nameTe || temple.name}
          </span>
        </nav>

        {/* Temple Hero Card */}
        <div
          style={{
            background: "var(--color-jasmine-raised)",
            border: "1px solid var(--color-light-sandalwood)",
            borderRadius: 8,
            overflow: "hidden",
            marginBottom: 24,
            boxShadow: "0 4px 16px rgba(51, 40, 32, 0.05)",
          }}
        >
          {/* Header Banner */}
          <div
            style={{
              padding: "32px 32px 24px",
              background: "linear-gradient(135deg, #F8EDDA 0%, #EED8B8 50%, #DFC092 100%)",
              borderBottom: "1px solid var(--color-light-sandalwood)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span
                    style={{
                      background: "rgba(197, 40, 61, 0.12)",
                      color: "var(--color-kumkum)",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 4,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {temple.deity} Kshetram
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "rgba(51, 40, 32, 0.08)",
                      color: "var(--color-black-stone)",
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "3px 8px",
                      borderRadius: 4,
                    }}
                  >
                    <SettingIcon size={12} />
                    <span>{temple.setting} Setting</span>
                  </span>
                </div>

                <h1
                  style={{
                    fontFamily: "var(--font-telugu), serif",
                    fontSize: "clamp(22px, 3.5vw, 32px)",
                    lineHeight: 1.25,
                    fontWeight: 600,
                    margin: "0 0 6px",
                    color: "var(--color-black-stone)",
                  }}
                >
                  {locale === "en" ? temple.name : temple.nameTe || temple.name}
                </h1>

                {temple.nameTe && (
                  <p
                    style={{
                      fontFamily: "var(--font-telugu), serif",
                      fontSize: 18,
                      color: "var(--color-kumkum)",
                      margin: "0 0 10px",
                    }}
                  >
                    {temple.nameTe}
                  </p>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--color-soft-stone)" }}>
                  <MapPin size={14} color="var(--color-aged-brass)" />
                  <span>
                    {temple.locality}, {temple.districtName} District, {resolvedStateName}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  onClick={handleToggleSave}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: isSaved ? "1px solid var(--color-kumkum)" : "1px solid var(--color-light-sandalwood)",
                    background: isSaved ? "var(--color-kumkum)" : "var(--color-jasmine-raised)",
                    color: isSaved ? "#fff" : "var(--color-black-stone)",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Bookmark size={14} fill={isSaved ? "#fff" : "none"} />
                  <span>{isSaved ? "Saved" : "Save Place"}</span>
                </button>

                <button
                  onClick={handleShare}
                  title="Copy permanent share link"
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
                  {copied ? <CheckCircle2 size={14} color="#16a34a" /> : <Share2 size={14} />}
                  <span>{copied ? "Link Copied!" : "Share"}</span>
                </button>

                <a
                  href={
                    typeof temple.lat === "number" && typeof temple.lng === "number"
                      ? `https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${temple.name} ${temple.districtName} ${resolvedStateName}`)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 6,
                    background: "var(--color-black-stone)",
                    color: "var(--color-jasmine-canvas)",
                    fontSize: 13,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  <Navigation size={14} />
                  <span>{locale === "en" ? "Directions" : "దిశలు"}</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Temple details"
            onKeyDown={(e) => {
              const order = ["overview", "history", "speciality", "visit"] as const;
              const idx = order.indexOf(activeTab);
              if (e.key === "ArrowRight") {
                e.preventDefault();
                const next = order[(idx + 1) % order.length];
                setActiveTab(next);
                document.getElementById(`temple-tab-${next}`)?.focus();
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                const prev = order[(idx - 1 + order.length) % order.length];
                setActiveTab(prev);
                document.getElementById(`temple-tab-${prev}`)?.focus();
              } else if (e.key === "Home") {
                e.preventDefault();
                setActiveTab(order[0]);
                document.getElementById(`temple-tab-${order[0]}`)?.focus();
              } else if (e.key === "End") {
                e.preventDefault();
                setActiveTab(order[order.length - 1]);
                document.getElementById(`temple-tab-${order[order.length - 1]}`)?.focus();
              }
            }}
            style={{
              display: "flex",
              overflowX: "auto",
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
              scrollSnapType: "x mandatory",
              gap: 8,
              borderBottom: "1px solid var(--color-light-sandalwood)",
              background: "var(--color-jasmine-canvas)",
              padding: "0 16px",
            }}
          >
            {(["overview", "history", "speciality", "visit"] as const).map((tab) => (
              <button
                key={tab}
                id={`temple-tab-${tab}`}
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls={`temple-panel-${tab}`}
                tabIndex={activeTab === tab ? 0 : -1}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: "14px 20px",
                  fontSize: 14,
                  fontWeight: activeTab === tab ? 700 : 500,
                  color: activeTab === tab ? "var(--color-kumkum)" : "var(--color-soft-stone)",
                  borderBottom: activeTab === tab ? "3px solid var(--color-kumkum)" : "3px solid transparent",
                  background: "none",
                  borderTop: "none",
                  borderLeft: "none",
                  borderRight: "none",
                  cursor: "pointer",
                  textTransform: "capitalize",
                  whiteSpace: "nowrap",
                  scrollSnapAlign: "start",
                  flexShrink: 0,
                }}
              >
                {tab === "overview" && (locale === "en" ? "Overview" : "సమీక్ష")}
                {tab === "history" && (locale === "en" ? "History & Inscriptions" : "చరిత్ర & శాసనాలు")}
                {tab === "speciality" && (locale === "en" ? "Sacred Specialities" : "విశేషాలు")}
                {tab === "visit" && (locale === "en" ? "Visit Information" : "సందర్శన వివరాలు")}
              </button>
            ))}
          </div>

          {/* Tab Contents */}
          <div style={{ padding: "28px 32px" }}>
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div id="temple-panel-overview" role="tabpanel" aria-labelledby="temple-tab-overview">
                <div style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px", color: "var(--color-aged-brass)" }}>
                    Sthala Purana & Cultural Overview
                  </h3>
                  <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--color-black-stone)", margin: 0 }}>
                    {locale === "en" ? temple.overview : temple.overviewTe || temple.overview}
                  </p>
                </div>

                {temple.specialities && temple.specialities.length > 0 && (
                  <div style={{ marginTop: 24, padding: "16px 20px", background: "var(--color-pale-sandalwood)", borderRadius: 6 }}>
                    <h4 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 10px", color: "var(--color-black-stone)" }}>
                      Architectural Highlights & Distinctions
                    </h4>
                    <p style={{ margin: "0 0 8px", fontSize: 14, lineHeight: 1.6, color: "var(--color-soft-stone)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {temple.specialities.slice(0, 2).join(" · ")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("speciality")}
                      style={{ background: "none", border: "none", padding: 0, color: "var(--color-kumkum)", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}
                    >
                      View all {temple.specialities.length} specialities →
                    </button>
                  </div>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: 16,
                    marginTop: 24,
                  }}
                >
                  <div style={{ padding: 14, background: "var(--color-jasmine-canvas)", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)" }}>
                    <span style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                      Primary Deity
                    </span>
                    <strong style={{ fontSize: 14 }}>{temple.deity}</strong>
                  </div>
                  <div style={{ padding: 14, background: "var(--color-jasmine-canvas)", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)" }}>
                    <span style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                      Geographic Setting
                    </span>
                    <strong style={{ fontSize: 14 }}>{temple.setting} Landscape</strong>
                  </div>
                  <div style={{ padding: 14, background: "var(--color-jasmine-canvas)", borderRadius: 6, border: "1px solid var(--color-light-sandalwood)" }}>
                    <span style={{ display: "block", fontSize: 11, color: "var(--color-soft-stone)", textTransform: "uppercase", fontWeight: 700 }}>
                      Location
                    </span>
                    <strong style={{ fontSize: 14 }}>
                      {temple.locality} · {temple.districtName} District
                    </strong>
                    {typeof temple.lat === "number" && typeof temple.lng === "number" && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${temple.lat},${temple.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 8, fontSize: 12, fontWeight: 600, color: "var(--color-kumkum)", textDecoration: "none" }}
                      >
                        <Navigation size={12} />
                        <span>Directions</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. HISTORY */}
            {activeTab === "history" && (
              <div id="temple-panel-history" role="tabpanel" aria-labelledby="temple-tab-history">
                <div style={{ marginBottom: 16 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px", color: "var(--color-aged-brass)" }}>
                    Evidence-Based Historical Chronology
                  </h3>
                  <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0 }}>
                    Claims are classified by source type and certainty. Inscriptions and official records are distinct from living oral lore.
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
                  {temple.history.length > 0 ? (
                    temple.history.map((h, i) => {
                      const badgeColor =
                        h.kind === "official_record"
                          ? "#16a34a"
                          : h.kind === "inscription"
                          ? "var(--color-kumkum)"
                          : h.kind === "scholarly_interpretation"
                          ? "var(--color-aged-brass)"
                          : "#64748b";

                      return (
                        <div
                          key={`${h.kind}-${h.label}-${i}`}
                          style={{
                            padding: 16,
                            borderRadius: 6,
                            border: "1px solid var(--color-light-sandalwood)",
                            background: "var(--color-jasmine-canvas)",
                            borderLeft: `4px solid ${badgeColor}`,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                padding: "2px 8px",
                                borderRadius: 4,
                                background: "var(--color-pale-sandalwood)",
                                color: badgeColor,
                              }}
                            >
                              {h.label}
                            </span>

                            <span style={{ fontSize: 11, color: "var(--color-soft-stone)", fontWeight: 600 }}>
                              Confidence: {h.confidence.toUpperCase()}
                            </span>
                          </div>

                          <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--color-black-stone)", margin: 0 }}>
                            {h.text}
                          </p>
                        </div>
                      );
                    })
                  ) : (
                    <div
                      style={{
                        padding: "20px 24px",
                        borderRadius: 6,
                        border: "1px solid var(--color-light-sandalwood)",
                        background: "var(--color-jasmine-canvas)",
                        borderLeft: "4px solid var(--color-aged-brass)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            padding: "2px 8px",
                            borderRadius: 4,
                            background: "var(--color-pale-sandalwood)",
                            color: "var(--color-aged-brass)",
                          }}
                        >
                          {locale === "en" ? "Epigraphical Notice" : "శాసన గమనిక"}
                        </span>
                        <span style={{ fontSize: 11, color: "var(--color-soft-stone)", fontWeight: 600 }}>
                          {locale === "en" ? "Archival Documentation Active" : "పరిశీలనలో ఉంది"}
                        </span>
                      </div>
                      <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--color-black-stone)", margin: "0 0 10px" }}>
                        {locale === "en"
                          ? "Inscriptions, copper-plate grants, and dynastic patronage records for this kshetra are currently being indexed and verified from Archaeological Survey of India (ASI) epigraphia volumes."
                          : "ఈ ఆలయానికి సంబంధించిన పురాతన శాసనాలు, తామ్ర శాసనాలు మరియు చారిత్రక ఆధారాల నమోదు ప్రక్రియ పురోగతిలో ఉంది."}
                      </p>
                      {temple.overview && (
                        <p style={{ fontSize: 13, color: "var(--color-soft-stone)", lineHeight: 1.5, margin: 0, fontStyle: "italic" }}>
                          &ldquo;{temple.overview}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. SPECIALITY */}
            {activeTab === "speciality" && (
              <div id="temple-panel-speciality" role="tabpanel" aria-labelledby="temple-tab-speciality">
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 16px", color: "var(--color-aged-brass)" }}>
                  Unique Rituals, Sacred Geometry & Traditions
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {temple.specialities.length === 0 ? (
                    <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                      {locale === "en"
                        ? "Ritual distinctions and architectural highlights for this kshetra are currently being compiled from primary sources."
                        : "ఈ క్షేత్ర విశేషాలు ప్రస్తుతం పరిశీలనలో ఉన్నాయి."}
                    </p>
                  ) : (
                    temple.specialities.map((item, idx) => (
                    <div
                      key={`spec-${idx}-${item.slice(0, 24)}`}
                      style={{
                        padding: "14px 18px",
                        background: "var(--color-jasmine-canvas)",
                        border: "1px solid var(--color-light-sandalwood)",
                        borderRadius: 6,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          background: "var(--color-kumkum)",
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 700,
                          flexShrink: 0,
                          marginTop: 2,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--color-black-stone)", margin: 0 }}>
                        {item}
                      </p>
                    </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 4. VISIT */}
            {activeTab === "visit" && (
              <div id="temple-panel-visit" role="tabpanel" aria-labelledby="temple-tab-visit">
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 16px", color: "var(--color-aged-brass)" }}>
                  Practical Pilgrim & Visitor Information
                </h3>

                {!temple.visit?.morning && !temple.visit?.etiquette && !temple.visit?.accessibility && !temple.visit?.transport ? (
                  <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                    {locale === "en"
                      ? "Darshan hours, dress etiquette, and visitor logistics have not yet been independently verified for this shrine. Confirm locally before travelling or submit a field update."
                      : "సందర్శన సమయాలు మరియు వివరాలు ఇంకా ధృవీకరించబడలేదు."}
                  </p>
                ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                  {temple.visit?.morning && (
                    <div style={{ padding: 16, background: "var(--color-jasmine-canvas)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <Clock3 size={16} color="var(--color-kumkum)" />
                        <strong style={{ fontSize: 13 }}>Darshan Hours</strong>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: "0 0 4px" }}>
                        Morning: <strong>{temple.visit.morning}</strong>
                      </p>
                      {temple.visit?.evening && (
                        <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0 }}>
                          Evening: <strong>{temple.visit.evening}</strong>
                        </p>
                      )}
                    </div>
                  )}

                  {temple.visit?.etiquette && (
                    <div style={{ padding: 16, background: "var(--color-jasmine-canvas)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <Shirt size={16} color="var(--color-aged-brass)" />
                        <strong style={{ fontSize: 13 }}>Dress Code & Etiquette</strong>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0 }}>
                        {temple.visit.etiquette}
                      </p>
                    </div>
                  )}

                  {temple.visit?.accessibility && (
                    <div style={{ padding: 16, background: "var(--color-jasmine-canvas)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <Accessibility size={16} color="#0284c7" />
                        <strong style={{ fontSize: 13 }}>Accessibility</strong>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0 }}>
                        {temple.visit.accessibility}
                      </p>
                    </div>
                  )}

                  {temple.visit?.transport && (
                    <div style={{ padding: 16, background: "var(--color-jasmine-canvas)", border: "1px solid var(--color-light-sandalwood)", borderRadius: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <TrainFront size={16} color="#059669" />
                        <strong style={{ fontSize: 13 }}>Transport & Connectivity</strong>
                      </div>
                      <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0 }}>
                        {temple.visit.transport}
                      </p>
                    </div>
                  )}
                </div>
                )}
              </div>
            )}
          </div>
        </div>
        <footer
          style={{
            maxWidth: 960,
            margin: "16px auto 0",
            padding: "8px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            fontSize: 12,
            color: "var(--color-soft-stone)",
            borderTop: "1px solid var(--color-light-sandalwood)",
            background: "var(--color-pale-sandalwood)",
            borderRadius: 6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {temple.evidenceTier !== "governed" ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: temple.evidenceTier === "community_attributed" ? "#fef3c7" : "#dbeafe",
                  color: temple.evidenceTier === "community_attributed" ? "#92400e" : "#1e40af",
                }}
              >
                {temple.evidenceTier === "community_attributed" ? "Community-sourced" : "Source-attributed"}
              </span>
            ) : (
              <ShieldCheck size={16} color="#16a34a" />
            )}
            <span>{temple.sourceStatus}</span>
            {typeof temple.lat === "number" && typeof temple.lng === "number" && (
              <span style={{ fontSize: 11, opacity: 0.8 }}>
                · {temple.lat.toFixed(4)}° N, {temple.lng.toFixed(4)}° E
              </span>
            )}
            {(typeof temple.lat !== "number" || typeof temple.lng !== "number") && (
              <span style={{ fontSize: 11, opacity: 0.8 }}> · District location verified</span>
            )}
          </div>

          <Link
            href={`/corrections?templeId=${temple.id}&temple=${temple.slug}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              color: "var(--color-kumkum)",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <FileEdit size={14} />
            <span>Suggest a correction</span>
          </Link>
        </footer>
      </div>
    </div>
  );
}

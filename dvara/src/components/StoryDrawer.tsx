"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TEMPLES_DATA } from "@/data/temples";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useFilters } from "@/context/FilterContext";
import {
  X,
  Bookmark,
  Share2,
  MapPin,
  Clock3,
  Calendar,
  ScrollText,
  Landmark,
  Shirt,
  TrainFront,
  ExternalLink,
  MessageSquarePlus,
  BookOpen,
  Sparkles,
} from "lucide-react";

interface StoryDrawerProps {
  templeId?: string | null;
  onClose?: () => void;
}

export function StoryDrawer({ templeId, onClose }: StoryDrawerProps) {
  const { language, t } = useLanguage();
  const { isSaved, toggleSave } = useSavedPlaces();
  const { selectedTempleId, setSelectedTempleId } = useFilters();
  const [activeTab, setActiveTab] = useState<
    "sthala" | "architecture" | "epigraphy" | "festivals" | "sources"
  >("sthala");
  const [copied, setCopied] = useState(false);

  const activeId = templeId !== undefined ? templeId : selectedTempleId;
  const temple = TEMPLES_DATA.find((t) => t.id === activeId || t.slug === activeId);

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    } else {
      setSelectedTempleId(null);
    }
  }, [onClose, setSelectedTempleId]);

  // Keyboard close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose]);

  if (!temple) return null;

  const saved = isSaved(temple.id);

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const tabs = [
    { id: "sthala", labelKey: "temple_tab_sthala", icon: Sparkles },
    { id: "architecture", labelKey: "temple_tab_architecture", icon: Landmark },
    { id: "epigraphy", labelKey: "temple_tab_epigraphy", icon: ScrollText },
    { id: "festivals", labelKey: "temple_tab_festivals", icon: Calendar },
    { id: "sources", labelKey: "temple_tab_sources", icon: BookOpen },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="temple-story-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={handleClose}
      />

      {/* Drawer Container */}
      <aside
        className="relative w-full max-w-2xl h-full shadow-2xl flex flex-col z-10 overflow-y-auto animate-in slide-in-from-right duration-300"
        style={{
          backgroundColor: "var(--color-jasmine-canvas)",
          color: "var(--color-black-stone)",
          borderLeft: "1px solid var(--color-sandalwood)",
        }}
      >
        {/* Drawer Header Banner */}
        <div
          className="sticky top-0 z-20 border-b px-5 py-4 flex items-center justify-between gap-4 backdrop-blur-md"
          style={{
            backgroundColor: "rgba(255, 250, 243, 0.96)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          <div className="flex items-center gap-2 truncate">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: "var(--color-kumkum)" }}
            />
            <span className="text-xs font-bold uppercase tracking-wider truncate" style={{ color: "var(--color-aged-brass)" }}>
              {temple.complexType}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Bookmark Action */}
            <button
              type="button"
              onClick={() => toggleSave(temple.id)}
              className="p-2 rounded-sm border transition-all hover:scale-105 active:scale-95"
              style={{
                backgroundColor: saved ? "var(--color-pale-sandalwood)" : "var(--color-jasmine-canvas)",
                borderColor: saved ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                color: saved ? "var(--color-kumkum)" : "var(--color-soft-stone)",
              }}
              title={saved ? "Saved in Itinerary" : "Save to Pilgrimage Circuit"}
              aria-label={saved ? "Saved in Itinerary" : "Save to Pilgrimage Circuit"}
            >
              <Bookmark size={16} style={{ fill: saved ? "var(--color-kumkum)" : "none" }} />
            </button>

            {/* Share Action */}
            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-sm border transition-all hover:bg-[var(--color-pale-sandalwood)]"
              style={{
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
              title="Share temple link"
              aria-label="Share temple link"
            >
              <Share2 size={16} />
            </button>

            {/* Close Action */}
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-sm border transition-all hover:bg-[var(--color-pale-sandalwood)] text-stone-700 hover:text-red-700"
              style={{
                borderColor: "var(--color-light-sandalwood)",
              }}
              aria-label="Close story drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Hero Photo / Title Header */}
        <div className="p-5 sm:p-6 border-b" style={{ backgroundColor: "var(--color-jasmine-raised)", borderColor: "var(--color-light-sandalwood)" }}>
          {/* Tags bar */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className="px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-kumkum)",
              }}
            >
              {language === "te" ? temple.deityTe || temple.primaryDeity : temple.primaryDeity}
            </span>
            <span
              className="px-2 py-0.5 text-xs font-medium rounded-xs border"
              style={{
                backgroundColor: "var(--color-jasmine-canvas)",
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
            >
              {temple.century} · {temple.dynasty}
            </span>
            <span
              className="px-2 py-0.5 text-xs font-medium rounded-xs border"
              style={{
                backgroundColor: "var(--color-jasmine-canvas)",
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
            >
              {temple.districtName} District
            </span>
          </div>

          <h2
            id="temple-story-title"
            className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? temple.name.te : temple.name.en}
          </h2>
          {temple.name.te && (
            <p className="text-sm font-semibold mt-1" style={{ color: "var(--color-soft-stone)", fontFamily: "var(--font-telugu)" }}>
              {temple.name.te}
            </p>
          )}

          <p className="text-xs sm:text-sm font-medium mt-2 flex items-center gap-1.5" style={{ color: "var(--color-soft-stone)" }}>
            <MapPin size={14} style={{ color: "var(--color-kumkum)" }} />
            <span>{temple.locality.en} ({temple.coordinates.lat.toFixed(4)}° N, {temple.coordinates.lng.toFixed(4)}° E)</span>
          </p>

          {/* Quick Overview Summary */}
          <div
            className="mt-4 p-3.5 rounded-sm border text-xs sm:text-sm leading-relaxed"
            style={{
              backgroundColor: "var(--color-jasmine-canvas)",
              borderColor: "var(--color-light-sandalwood)",
              color: "var(--color-soft-stone)",
            }}
          >
            <p>{language === "te" ? temple.overviewTe || temple.overview : temple.overview}</p>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div
          className="sticky top-[61px] z-10 flex border-b overflow-x-auto no-scrollbar"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-light-sandalwood)",
          }}
          role="tablist"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-all ${
                  isActive ? "border-[var(--color-kumkum)] text-[var(--color-kumkum)]" : "border-transparent text-[var(--color-soft-stone)] hover:text-[var(--color-black-stone)]"
                }`}
              >
                <Icon size={15} />
                <span>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panes */}
        <div className="p-5 sm:p-6 space-y-6 flex-1">
          {/* Tab 1: Sthala Purana & Sacred Lore */}
          {activeTab === "sthala" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-2" style={{ color: "var(--color-black-stone)" }}>
                  <Sparkles size={16} style={{ color: "var(--color-kumkum)" }} />
                  <span>{language === "te" ? "స్థల పురాణ ప్రాశస్త్యం" : "Sthala Purana & Origin Lore"}</span>
                </h3>
                <div
                  className="p-4 rounded-sm border leading-relaxed text-sm space-y-3"
                  style={{
                    backgroundColor: "var(--color-jasmine-raised)",
                    borderColor: "var(--color-light-sandalwood)",
                    color: "var(--color-soft-stone)",
                  }}
                >
                  <p>{language === "te" ? temple.sthalaPuranaTe || temple.sthalaPurana : temple.sthalaPurana}</p>
                </div>
              </div>

              {/* Tags & Cultural Context */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--color-aged-brass)" }}>
                  {language === "te" ? "సాంస్కృతిక వర్గీకరణ ట్యాగ్‌లు" : "Sacred Tags & Traditions"}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {temple.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 text-xs font-medium rounded-xs border"
                      style={{
                        backgroundColor: "var(--color-pale-sandalwood)",
                        borderColor: "var(--color-sandalwood)",
                        color: "var(--color-black-stone)",
                      }}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Architecture & Dynastic Heritage */}
          {activeTab === "architecture" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-3" style={{ color: "var(--color-black-stone)" }}>
                  <Landmark size={16} style={{ color: "var(--color-aged-brass)" }} />
                  <span>{language === "te" ? "శిల్పకళా విశేషాలు & నిర్మాణం" : "Architectural Highlights"}</span>
                </h3>

                <div className="space-y-3">
                  {temple.architecturalHighlights.map((highlight, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-sm border flex items-start gap-3 text-sm leading-relaxed"
                      style={{
                        backgroundColor: "var(--color-jasmine-raised)",
                        borderColor: "var(--color-light-sandalwood)",
                      }}
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5"
                        style={{ backgroundColor: "var(--color-aged-brass)" }}
                      >
                        {idx + 1}
                      </span>
                      <p style={{ color: "var(--color-soft-stone)" }}>{highlight}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="p-4 rounded-sm border space-y-2 text-xs"
                style={{
                  backgroundColor: "var(--color-pale-sandalwood)",
                  borderColor: "var(--color-sandalwood)",
                }}
              >
                <p>
                  <strong>{language === "te" ? "ప్రధాన శైలి:" : "Primary Architectural Style:"}</strong> {temple.architectureStyle}
                </p>
                <p>
                  <strong>{language === "te" ? "నిర్మించిన రాజవంశాలు:" : "Patron Dynasties:"}</strong> {temple.dynasty}
                </p>
                <p>
                  <strong>{language === "te" ? "ప్రాచీన శతాబ్దం:" : "Earliest Recorded Antiquity:"}</strong> {temple.century} ({temple.centuryCe} CE)
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Epigraphy & Inscriptions Timeline */}
          {activeTab === "epigraphy" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-1" style={{ color: "var(--color-black-stone)" }}>
                  <ScrollText size={16} style={{ color: "var(--color-kumkum)" }} />
                  <span>{language === "te" ? "శిలా శాసనాల రికార్డులు" : "Epigraphical Inscription Corpus"}</span>
                </h3>
                <p className="text-xs mb-4" style={{ color: "var(--color-soft-stone)" }}>
                  {language === "te"
                    ? "ఆర్కియాలజికల్ సర్వే ఆఫ్ ఇండియా (ASI) మరియు విశ్వవిద్యాలయాల ద్వారా పరిశోధించబడిన స్థాయి-A ఆధారాలు."
                    : "Level A epigraphical records transcribed and published by ASI and epigraphical bureaus."}
                </p>

                {temple.epigraphicalRecords.length === 0 ? (
                  <p className="text-xs italic p-4 border rounded-sm">No epigraphical records catalogued yet for this profile.</p>
                ) : (
                  <div className="space-y-4">
                    {temple.epigraphicalRecords.map((record) => (
                      <div
                        key={record.inscriptionId}
                        className="p-4 rounded-sm border space-y-2 text-sm shadow-2xs"
                        style={{
                          backgroundColor: "var(--color-jasmine-raised)",
                          borderColor: "var(--color-light-sandalwood)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 border-b pb-2">
                          <span className="font-bold text-xs" style={{ color: "var(--color-kumkum)" }}>
                            {record.ruler} ({record.dynasty || "Imperial"})
                          </span>
                          <span
                            className="px-2 py-0.5 text-[10px] font-mono rounded-xs border"
                            style={{
                              backgroundColor: "var(--color-pale-sandalwood)",
                              borderColor: "var(--color-sandalwood)",
                            }}
                          >
                            {record.year}
                          </span>
                        </div>

                        <p className="text-xs leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
                          {record.summary}
                        </p>

                        {record.sourceReference && (
                          <p className="text-[11px] font-mono italic pt-1 border-t" style={{ color: "var(--color-aged-brass)" }}>
                            Ref: {record.sourceReference}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 4: Festivals & Logistics */}
          {activeTab === "festivals" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Festivals list */}
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-3" style={{ color: "var(--color-black-stone)" }}>
                  <Calendar size={16} style={{ color: "var(--color-kumkum)" }} />
                  <span>{language === "te" ? "వార్షిక ఉత్సవాలు & బ్రహ్మోత్సవాలు" : "Festival Calendar"}</span>
                </h3>

                <div className="space-y-3">
                  {temple.festivals.map((fest, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-sm border space-y-1.5 text-sm"
                      style={{
                        backgroundColor: "var(--color-jasmine-raised)",
                        borderColor: "var(--color-light-sandalwood)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-sm" style={{ color: "var(--color-black-stone)" }}>
                          {language === "te" ? fest.nameTe || fest.name : fest.name}
                        </h4>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-xs border" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-sandalwood)" }}>
                          {fest.tithiOrMonth}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
                        {fest.description}
                      </p>
                      {fest.significance && (
                        <p className="text-[11px] italic" style={{ color: "var(--color-aged-brass)" }}>
                          ✦ {fest.significance}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Logistics & Practical Visit Guidance */}
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-3" style={{ color: "var(--color-black-stone)" }}>
                  <Clock3 size={16} style={{ color: "var(--color-aged-brass)" }} />
                  <span>{language === "te" ? "సందర్శన వివరాలు & మార్గదర్శకాలు" : "Practical Visit Information"}</span>
                </h3>

                <div
                  className="p-4 rounded-sm border space-y-3 text-xs sm:text-sm"
                  style={{
                    backgroundColor: "var(--color-jasmine-raised)",
                    borderColor: "var(--color-light-sandalwood)",
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <Clock3 size={16} style={{ color: "var(--color-kumkum)" }} className="shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-xs uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
                        {language === "te" ? "దర్శన సమయాలు" : "Darshan Timings"}
                      </strong>
                      <p style={{ color: "var(--color-black-stone)" }}>{temple.logistics.timings}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Shirt size={16} style={{ color: "var(--color-kumkum)" }} className="shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-xs uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
                        {language === "te" ? "వస్త్రధారణ నిబంధనలు" : "Dress Code"}
                      </strong>
                      <p style={{ color: "var(--color-soft-stone)" }}>{temple.logistics.dressCode}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <TrainFront size={16} style={{ color: "var(--color-kumkum)" }} className="shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-xs uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
                        {language === "te" ? "రైలు & విమాన రవాణా" : "Rail & Airport Connectivity"}
                      </strong>
                      <p style={{ color: "var(--color-soft-stone)" }}>
                        {temple.logistics.nearestRail} · {temple.logistics.nearestAirport}
                      </p>
                    </div>
                  </div>

                  {temple.logistics.website && (
                    <div className="pt-2 border-t flex items-center justify-between">
                      <span className="text-xs" style={{ color: "var(--color-soft-stone)" }}>Official Portal:</span>
                      <a
                        href={temple.logistics.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                        style={{ color: "var(--color-kumkum)" }}
                      >
                        <span>Visit Devasthanam Portal</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Sources & Citations */}
          {activeTab === "sources" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2 mb-2" style={{ color: "var(--color-black-stone)" }}>
                  <BookOpen size={16} style={{ color: "var(--color-aged-brass)" }} />
                  <span>{language === "te" ? "పరిశోధనాధారాలు & గ్రంథాలు" : "Academic Sources & Epigraphical Series"}</span>
                </h3>
                <p className="text-xs mb-4" style={{ color: "var(--color-soft-stone)" }}>
                  Every claim in this profile is verified against peer-reviewed inscriptions or historical gazetteers.
                </p>

                <div className="space-y-3">
                  {temple.sources.map((srcId) => (
                    <div
                      key={srcId}
                      className="p-3.5 rounded-sm border text-xs leading-relaxed"
                      style={{
                        backgroundColor: "var(--color-jasmine-raised)",
                        borderColor: "var(--color-light-sandalwood)",
                      }}
                    >
                      <p className="font-mono font-semibold" style={{ color: "var(--color-kumkum)" }}>
                        Source ID: {srcId}
                      </p>
                      <p className="mt-1" style={{ color: "var(--color-soft-stone)" }}>
                        Verified against Dvara Source Registry. Graded Level A / B Scholarly Evidence.
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggest Correction Action Button */}
              <div
                className="p-4 rounded-sm border text-center space-y-2 mt-6"
                style={{
                  backgroundColor: "var(--color-pale-sandalwood)",
                  borderColor: "var(--color-sandalwood)",
                }}
              >
                <p className="text-xs font-medium" style={{ color: "var(--color-black-stone)" }}>
                  {language === "te"
                    ? "ఈ ఆలయ చరిత్ర లేదా సమయాలలో మార్పులు ఉన్నాయా?"
                    : "Notice a factual inaccuracy or recent timing update?"}
                </p>
                <Link
                  href={`/corrections?templeId=${temple.id}`}
                  onClick={handleClose}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-sm text-white shadow-2xs"
                  style={{ backgroundColor: "var(--color-kumkum)" }}
                >
                  <MessageSquarePlus size={14} />
                  <span>{t("temple_suggest_correction", "Suggest a Correction")}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

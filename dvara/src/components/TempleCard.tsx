"use client";

import React from "react";
import { Temple } from "@/types";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useFilters } from "@/context/FilterContext";
import {
  Bookmark,
  Compass,
  CheckCircle2,
  Utensils,
  ScrollText,
  Mountain,
  Waves,
  Trees,
  Building2,
  ArrowRight,
} from "lucide-react";

interface TempleCardProps {
  temple: Temple;
  onSelect?: (templeId: string) => void;
}

export function TempleCard({ temple, onSelect }: TempleCardProps) {
  const { language, t } = useLanguage();
  const { isSaved, toggleSave } = useSavedPlaces();
  const { setSelectedTempleId } = useFilters();

  const saved = isSaved(temple.id);

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(temple.id);
    } else {
      setSelectedTempleId(temple.id);
    }
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSave(temple.id);
  };

  const getSettingIcon = () => {
    switch (temple.setting) {
      case "Hill":
        return <Mountain size={13} className="text-amber-700" />;
      case "River":
      case "Coast":
        return <Waves size={13} className="text-blue-700" />;
      case "Forest":
        return <Trees size={13} className="text-emerald-700" />;
      case "Town":
      default:
        return <Building2 size={13} className="text-stone-700" />;
    }
  };

  // Determine tradition color badge
  const getTraditionColor = () => {
    const trad = temple.tradition.toLowerCase();
    if (trad.includes("shaiva") || trad.includes("shiva")) return "var(--color-kumkum)";
    if (trad.includes("vaishnava") || trad.includes("vishnu")) return "var(--color-aged-brass)";
    if (trad.includes("shakta") || trad.includes("devi")) return "#9B2226";
    return "var(--color-soft-stone)";
  };

  return (
    <article
      onClick={handleCardClick}
      className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-sm border transition-all duration-200 cursor-pointer hover:shadow-md hover:border-[var(--color-sandalwood)]"
      style={{
        backgroundColor: "var(--color-jasmine-raised)",
        borderColor: "var(--color-light-sandalwood)",
      }}
      tabIndex={0}
      role="button"
      aria-label={`${temple.name.en} temple details`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardClick();
        }
      }}
    >
      {/* Top Header Row: Tradition Pill, Dynasty Badge & Bookmark */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Deity / Tradition Tag */}
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-xs border"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
                color: getTraditionColor(),
              }}
            >
              {getSettingIcon()}
              <span>{language === "te" ? temple.deityTe || temple.primaryDeity : temple.primaryDeity}</span>
            </span>

            {/* Dynasty & Century Badge */}
            <span
              className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium rounded-xs border"
              style={{
                backgroundColor: "var(--color-jasmine-canvas)",
                borderColor: "var(--color-light-sandalwood)",
                color: "var(--color-soft-stone)",
              }}
            >
              {temple.century}
            </span>
          </div>

          {/* Bookmark Button */}
          <button
            type="button"
            onClick={handleBookmark}
            className="p-1.5 rounded-sm border transition-all hover:scale-110 active:scale-95"
            style={{
              backgroundColor: saved ? "var(--color-pale-sandalwood)" : "var(--color-jasmine-canvas)",
              borderColor: saved ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
              color: saved ? "var(--color-kumkum)" : "var(--color-soft-stone)",
            }}
            title={saved ? "Remove from Itinerary" : "Save to Circuit"}
            aria-label={saved ? `Remove ${temple.name.en} from saved itinerary` : `Save ${temple.name.en} to itinerary`}
          >
            <Bookmark size={15} style={{ fill: saved ? "var(--color-kumkum)" : "none" }} />
          </button>
        </div>

        {/* Temple Names (Bilingual) */}
        <h3
          className="text-base sm:text-lg font-bold tracking-tight group-hover:text-[var(--color-kumkum)] transition-colors leading-snug"
          style={{
            color: "var(--color-black-stone)",
            fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
          }}
        >
          {language === "te" ? temple.name.te : temple.name.en}
        </h3>
        {language !== "te" && temple.name.te && (
          <p className="text-xs font-medium mt-0.5" style={{ color: "var(--color-soft-stone)", fontFamily: "var(--font-telugu)" }}>
            {temple.name.te}
          </p>
        )}

        {/* Locality & District */}
        <p className="text-xs font-medium mt-1 flex items-center gap-1" style={{ color: "var(--color-soft-stone)" }}>
          <Compass size={12} style={{ color: "var(--color-aged-brass)" }} />
          <span>{temple.locality.en}, {temple.districtName} District</span>
        </p>

        {/* Brief Overview */}
        <p className="text-xs leading-relaxed mt-2.5 line-clamp-2" style={{ color: "var(--color-soft-stone)" }}>
          {language === "te" ? temple.overviewTe || temple.overview : temple.overview}
        </p>
      </div>

      {/* Bottom Metadata & CTA Action */}
      <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: "var(--color-light-sandalwood)" }}>
        {/* Micro Badges: Verified status, Annadanam, Step-free */}
        <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--color-soft-stone)" }}>
          <span className="inline-flex items-center gap-1" title="Timings Verified">
            <CheckCircle2 size={13} className="text-emerald-700" />
            <span className="hidden sm:inline">Verified</span>
          </span>

          {temple.logistics.annadanamAvailable && (
            <span className="inline-flex items-center gap-1" title="Daily Annadanam Facility">
              <Utensils size={12} style={{ color: "var(--color-aged-brass)" }} />
              <span className="hidden md:inline">Annadanam</span>
            </span>
          )}

          {temple.epigraphicalRecords.length > 0 && (
            <span className="inline-flex items-center gap-1" title={`${temple.epigraphicalRecords.length} Inscriptions`}>
              <ScrollText size={12} style={{ color: "var(--color-kumkum)" }} />
              <span>{temple.epigraphicalRecords.length} Inscriptions</span>
            </span>
          )}
        </div>

        {/* Action Link Button */}
        <span
          className="inline-flex items-center gap-1 text-xs font-semibold group-hover:translate-x-0.5 transition-transform"
          style={{ color: "var(--color-kumkum)" }}
        >
          <span>{t("temple_explore", "Explore")}</span>
          <ArrowRight size={13} />
        </span>
      </div>
    </article>
  );
}

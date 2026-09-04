"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DISTRICTS_DATA } from "@/data/districts";
import { useLanguage } from "@/context/LanguageContext";
import { useFilters } from "@/context/FilterContext";
import { GeographicalRegion } from "@/types";
import {
  Compass,
  MapPin,
  Waves,
  Landmark,
  ArrowUpRight,
} from "lucide-react";

interface DistrictGridProps {
  onSelectDistrict?: (districtSlug: string) => void;
  showFilters?: boolean;
}

export function DistrictGrid({ onSelectDistrict, showFilters = true }: DistrictGridProps) {
  const { language } = useLanguage();
  const { setSelectedDistrict, setViewMode } = useFilters();
  const [activeRegion, setActiveRegion] = useState<string>("all");

  const regions: Array<{ id: string; labelEn: string; labelTe: string }> = [
    { id: "all", labelEn: "All 26 Districts", labelTe: "అన్ని 26 జిల్లాలు" },
    { id: "Coastal Andhra", labelEn: "Coastal Andhra (12)", labelTe: "కోస్తాంధ్ర (12)" },
    { id: "Rayalaseema", labelEn: "Rayalaseema (8)", labelTe: "రాయలసీమ (8)" },
    { id: "Uttarandhra", labelEn: "Uttarandhra (6)", labelTe: "ఉత్తరాంధ్ర (6)" },
  ];

  const filteredDistricts = DISTRICTS_DATA.filter((d) => {
    if (activeRegion === "all") return true;
    return d.geographicalRegion === (activeRegion as GeographicalRegion);
  });

  const handleDistrictClick = (slug: string) => {
    if (onSelectDistrict) {
      onSelectDistrict(slug);
    } else {
      setSelectedDistrict(slug);
      setViewMode("split");
    }
  };

  return (
    <section
      id="districts"
      className="w-full py-12 md:py-16"
      style={{
        backgroundColor: "var(--color-jasmine-canvas)",
      }}
      aria-label="26 Districts Atlas Browser"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
              style={{
                backgroundColor: "var(--color-pale-sandalwood)",
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-aged-brass)",
              }}
            >
              <Compass size={14} />
              <span>{language === "te" ? "26 జిల్లాల భౌగోళిక వ్యవస్థ" : "26-District Sacred Geography"}</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight"
              style={{
                color: "var(--color-black-stone)",
                fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
              }}
            >
              {language === "te" ? "ఆంధ్రప్రదేశ్ జిల్లా పరిచయం" : "Explore Andhra Pradesh by District"}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te"
                ? "2022 పునర్వ్యవస్థీకరించిన 26 జిల్లాల చారిత్రక రాజధానులు, పవిత్ర నదీ తీరాలు మరియు విశిష్ట పుణ్యక్షేత్రాలు."
                : "Browse historical capitals, sacred river basins, and living temple cultures across all twenty-six reorganized districts."}
            </p>
          </div>

          {/* Regional Filter Tabs */}
          {showFilters && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
              {regions.map((r) => {
                const isSelected = activeRegion === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRegion(r.id)}
                    className={`px-3 py-1.5 rounded-sm text-xs font-semibold whitespace-nowrap border transition-all ${
                      isSelected
                        ? "shadow-2xs"
                        : "hover:bg-[var(--color-pale-sandalwood)]"
                    }`}
                    style={{
                      backgroundColor: isSelected ? "var(--color-kumkum)" : "var(--color-jasmine-raised)",
                      color: isSelected ? "#FFFFFF" : "var(--color-black-stone)",
                      borderColor: isSelected ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                    }}
                  >
                    {language === "te" ? r.labelTe : r.labelEn}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 26 Districts Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredDistricts.map((district) => (
            <div
              key={district.slug}
              className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-sm border transition-all duration-200 hover:shadow-md hover:border-[var(--color-sandalwood)] hover:-translate-y-0.5"
              style={{
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-light-sandalwood)",
              }}
            >
              <div>
                {/* District Header: Code Pill, Region Badge, Mapped count */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="px-2 py-0.5 text-[10px] font-bold font-mono uppercase rounded-xs border"
                    style={{
                      backgroundColor: "var(--color-pale-sandalwood)",
                      borderColor: "var(--color-sandalwood)",
                      color: "var(--color-kumkum)",
                    }}
                  >
                    {district.code}
                  </span>

                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--color-aged-brass)" }}
                  >
                    {district.geographicalRegion}
                  </span>
                </div>

                {/* District Name (Bilingual) */}
                <Link
                  href={`/andhra-pradesh/${district.slug}`}
                  className="block group-hover:text-[var(--color-kumkum)] transition-colors"
                >
                  <h3
                    className="text-lg font-bold tracking-tight"
                    style={{
                      color: "var(--color-black-stone)",
                      fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                    }}
                  >
                    {language === "te" ? district.name.te : district.name.en}
                  </h3>
                  {language !== "te" && district.name.te && (
                    <p className="text-xs font-semibold" style={{ color: "var(--color-soft-stone)", fontFamily: "var(--font-telugu)" }}>
                      {district.name.te}
                    </p>
                  )}
                </Link>

                {/* Headquarters & River systems */}
                <div className="mt-2.5 space-y-1 text-xs" style={{ color: "var(--color-soft-stone)" }}>
                  <p className="flex items-center gap-1.5">
                    <MapPin size={13} style={{ color: "var(--color-kumkum)" }} />
                    <span>HQ: <strong>{district.headquarters}</strong></span>
                  </p>
                  {district.rivers.length > 0 && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Waves size={13} style={{ color: "var(--color-aged-brass)" }} />
                      <span className="truncate">{district.rivers.slice(0, 3).join(", ")}</span>
                    </p>
                  )}
                </div>

                {/* Cultural Summary */}
                <p className="text-xs leading-relaxed mt-2.5 line-clamp-2" style={{ color: "var(--color-soft-stone)" }}>
                  {language === "te" ? district.culturalSummaryTe || district.culturalSummary : district.culturalSummary}
                </p>
              </div>

              {/* Bottom Actions: Filter map or View profile */}
              <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: "var(--color-light-sandalwood)" }}>
                <button
                  type="button"
                  onClick={() => handleDistrictClick(district.slug)}
                  className="text-xs font-semibold hover:underline flex items-center gap-1"
                  style={{ color: "var(--color-kumkum)" }}
                >
                  <span>{district.templeCount} Mapped Temples</span>
                </button>

                <Link
                  href={`/andhra-pradesh/${district.slug}`}
                  className="p-1 rounded-sm border hover:bg-[var(--color-pale-sandalwood)] transition-colors"
                  style={{ borderColor: "var(--color-light-sandalwood)", color: "var(--color-black-stone)" }}
                  title={`Explore ${district.name.en} District`}
                  aria-label={`Explore ${district.name.en} District`}
                >
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

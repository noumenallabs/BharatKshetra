"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { useFilters } from "@/context/FilterContext";
import { Compass, Landmark, ScrollText, ArrowRight, Route } from "lucide-react";
import { DISTRICTS_DATA } from "@/data/districts";
import { TEMPLES_DATA } from "@/data/temples";
import { PILGRIMAGE_ROUTES } from "@/data/routes";

export function HeroSection() {
  const { language, t } = useLanguage();
  const { setViewMode } = useFilters();

  const totalDistricts = DISTRICTS_DATA.length;
  const totalTemples = TEMPLES_DATA.length;
  const totalRoutes = PILGRIMAGE_ROUTES.length;

  return (
    <section
      className="relative w-full border-b overflow-hidden py-10 md:py-16 lg:py-20"
      style={{
        backgroundColor: "var(--color-jasmine-canvas)",
        borderColor: "var(--color-light-sandalwood)",
      }}
      aria-label="Bharat Kshetra Hero Introduction"
    >
      {/* Subtle cartographic background texture */}
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(var(--color-black-stone) 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-3xl space-y-5">
          {/* Sacred Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm border shadow-2xs"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
            }}
          >
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--color-kumkum)" }}
            />
            <span
              className="text-xs font-semibold tracking-wide uppercase"
              style={{ color: "var(--color-soft-stone)" }}
            >
              {language === "te"
                ? "ఆంధ్రప్రదేశ్ పవిత్ర భౌగోళిక జీవన పటం"
                : "Andhra Pradesh · Living Cultural Atlas"}
            </span>
          </div>

          {/* Main Headline */}
          <h1
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.15]"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? (
              <>
                శిలా శాసనాలు, శిల్పకళ &<br />
                <span style={{ color: "var(--color-kumkum)" }}>జీవించే ఆచారాల</span> పవిత్ర దర్శనం.
              </>
            ) : (
              <>
                Explore Sacred Places Through <br />
                <span style={{ color: "var(--color-kumkum)" }}>Geography & Epigraphy.</span>
              </>
            )}
          </h1>

          {/* Subtitle / Description */}
          <p
            className="text-base sm:text-lg md:text-xl font-normal leading-relaxed max-w-2xl"
            style={{ color: "var(--color-soft-stone)" }}
          >
            {t("app_descriptor")}
          </p>

          {/* Action CTAs */}
          <div className="pt-3 flex flex-wrap items-center gap-3 sm:gap-4">
            <a
              href="#atlas-map-section"
              onClick={() => setViewMode("split")}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-sm text-white shadow-xs transition-all hover:scale-102 active:scale-98"
              style={{
                backgroundColor: "var(--color-kumkum)",
              }}
            >
              <Compass size={17} />
              <span>{t("hero_cta_explore", "Explore Interactive Atlas")}</span>
              <ArrowRight size={15} />
            </a>

            <a
              href="#circuits"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-sm border transition-all hover:bg-[var(--color-pale-sandalwood)] active:scale-98"
              style={{
                backgroundColor: "var(--color-jasmine-raised)",
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-black-stone)",
              }}
            >
              <Route size={16} style={{ color: "var(--color-aged-brass)" }} />
              <span>{t("hero_cta_circuits", "View Curated Circuits")}</span>
            </a>

            <Link
              href="/andhra-pradesh"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-sm hover:underline"
              style={{ color: "var(--color-soft-stone)" }}
            >
              <span>{language === "te" ? "26 జిల్లాల డైరెక్టరీ →" : "View 26 District Profiles →"}</span>
            </Link>
          </div>
        </div>

        {/* Live Metrics Ticker Bar */}
        <div
          className="mt-12 pt-8 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-6"
          style={{ borderColor: "var(--color-light-sandalwood)" }}
        >
          <div
            className="p-4 rounded-sm border transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--color-jasmine-raised)",
              borderColor: "var(--color-light-sandalwood)",
            }}
          >
            <div className="flex items-center gap-2 mb-1" style={{ color: "var(--color-kumkum)" }}>
              <Compass size={18} />
              <span className="text-2xl sm:text-3xl font-bold font-mono">{totalDistricts}</span>
            </div>
            <p className="text-xs font-semibold" style={{ color: "var(--color-black-stone)" }}>
              {t("stat_districts", "Districts Mapped")}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te" ? "సమగ్ర భౌగోళిక సరిహద్దులు" : "Complete Post-2022 Reorganized"}
            </p>
          </div>

          <div
            className="p-4 rounded-sm border transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--color-jasmine-raised)",
              borderColor: "var(--color-light-sandalwood)",
            }}
          >
            <div className="flex items-center gap-2 mb-1" style={{ color: "var(--color-aged-brass)" }}>
              <Landmark size={18} />
              <span className="text-2xl sm:text-3xl font-bold font-mono">{totalTemples}+</span>
            </div>
            <p className="text-xs font-semibold" style={{ color: "var(--color-black-stone)" }}>
              {t("stat_temples", "Deep Sacred Kshetras")}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te" ? "స్థల పురాణ & ఆగమ విశ్లేషణ" : "Flagship Sthala Purana Profiles"}
            </p>
          </div>

          <div
            className="p-4 rounded-sm border transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--color-jasmine-raised)",
              borderColor: "var(--color-light-sandalwood)",
            }}
          >
            <div className="flex items-center gap-2 mb-1" style={{ color: "var(--color-kumkum)" }}>
              <Route size={18} />
              <span className="text-2xl sm:text-3xl font-bold font-mono">{totalRoutes}</span>
            </div>
            <p className="text-xs font-semibold" style={{ color: "var(--color-black-stone)" }}>
              {t("stat_circuits", "Curated Circuits")}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te" ? "పంచారామ & అహోబిల పథాలు" : "Pancharama, Ahobilam, Jyotirlinga"}
            </p>
          </div>

          <div
            className="p-4 rounded-sm border transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--color-jasmine-raised)",
              borderColor: "var(--color-light-sandalwood)",
            }}
          >
            <div className="flex items-center gap-2 mb-1" style={{ color: "var(--color-aged-brass)" }}>
              <ScrollText size={18} />
              <span className="text-2xl sm:text-3xl font-bold font-mono">1,500+</span>
            </div>
            <p className="text-xs font-semibold" style={{ color: "var(--color-black-stone)" }}>
              {t("stat_epigraphy", "Epigraphical Inscriptions")}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-soft-stone)" }}>
              {language === "te" ? "ASI & TTD శాసన పరిశోధన" : "Level A Scholarly Verified"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PILGRIMAGE_ROUTES } from "@/data/routes";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import {
  Route as RouteIcon,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export function CuratedCircuits() {
  const { language } = useLanguage();
  const { addSave, isSaved } = useSavedPlaces();
  const [selectedRouteId, setSelectedRouteId] = useState(PILGRIMAGE_ROUTES[0].id);
  const [addedRouteId, setAddedRouteId] = useState<string | null>(null);

  const activeRoute = PILGRIMAGE_ROUTES.find((r) => r.id === selectedRouteId) || PILGRIMAGE_ROUTES[0];

  const handleAddAllWaypoints = (waypoints: typeof activeRoute.waypoints) => {
    waypoints.forEach((wp) => {
      addSave(wp.templeSlug);
    });
    setAddedRouteId(activeRoute.id);
  };

  return (
    <section
      id="circuits"
      className="w-full py-12 md:py-16 border-b"
      style={{
        backgroundColor: "var(--color-jasmine-canvas)",
        borderColor: "var(--color-light-sandalwood)",
      }}
      aria-label="Curated Sacred Circuits"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
              color: "var(--color-kumkum)",
            }}
          >
            <RouteIcon size={14} />
            <span>{language === "te" ? "ప్రసిద్ధ యాత్రా పథాలు" : "Curated Pilgrimage Routes"}</span>
          </div>
          <h2
            className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight"
            style={{
              color: "var(--color-black-stone)",
              fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
            }}
          >
            {language === "te" ? "ఆంధ్రప్రదేశ్ పవిత్ర పుణ్యక్షేత్ర మార్గాలు" : "Explore Curated Pilgrimage Circuits"}
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
            {language === "te"
              ? "వేల సంవత్సరాల ఆధ్యాత్మిక సంప్రదాయాలు, శిల్పకళ మరియు భౌగోళిక విస్తృతిని అనుసరించి రూపొందించిన ప్రామాణిక యాత్రా ప్రణాళికలు."
              : "Historically sequenced sacred routes connecting major kshetras with verified distance, recommended duration, and waypoints."}
          </p>
        </div>

        {/* Route Selector Tabs / Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
          {PILGRIMAGE_ROUTES.map((route) => {
            const isSelected = route.id === selectedRouteId;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => setSelectedRouteId(route.id)}
                className={`px-4 py-2.5 rounded-sm text-xs sm:text-sm font-semibold whitespace-nowrap border transition-all ${
                  isSelected
                    ? "shadow-xs -translate-y-0.5"
                    : "hover:bg-[var(--color-pale-sandalwood)]"
                }`}
                style={{
                  backgroundColor: isSelected ? "var(--color-kumkum)" : "var(--color-jasmine-raised)",
                  color: isSelected ? "#FFFFFF" : "var(--color-black-stone)",
                  borderColor: isSelected ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                }}
              >
                {language === "te" ? route.title.te : route.title.en}
              </button>
            );
          })}
        </div>

        {/* Selected Route Spotlight Card */}
        <div
          className="p-6 md:p-8 rounded-sm border shadow-sm"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Route Details & Waypoints list */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className="px-2.5 py-0.5 text-xs font-semibold rounded-xs border"
                    style={{
                      backgroundColor: "var(--color-pale-sandalwood)",
                      borderColor: "var(--color-sandalwood)",
                      color: "var(--color-aged-brass)",
                    }}
                  >
                    {activeRoute.theme}
                  </span>
                  <span
                    className="px-2 py-0.5 text-xs font-medium rounded-xs border"
                    style={{
                      backgroundColor: "var(--color-jasmine-canvas)",
                      borderColor: "var(--color-light-sandalwood)",
                      color: "var(--color-soft-stone)",
                    }}
                  >
                    {activeRoute.geographicSpan}
                  </span>
                </div>

                <h3
                  className="text-xl sm:text-2xl font-bold"
                  style={{
                    color: "var(--color-black-stone)",
                    fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                  }}
                >
                  {language === "te" ? activeRoute.title.te : activeRoute.title.en}
                </h3>
                <p className="text-sm leading-relaxed mt-2" style={{ color: "var(--color-soft-stone)" }}>
                  {language === "te" ? activeRoute.descriptionTe || activeRoute.description : activeRoute.description}
                </p>
              </div>

              {/* Waypoints Sequence List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--color-aged-brass)" }}>
                  {language === "te" ? "యాత్రా మార్గ వరుస క్రమం (Waypoints)" : "Circuit Waypoints & Stops"}
                </h4>

                <div className="relative border-l-2 ml-3.5 space-y-4 py-1" style={{ borderColor: "var(--color-sandalwood)" }}>
                  {activeRoute.waypoints.map((wp) => {
                    const saved = isSaved(wp.templeSlug);
                    return (
                      <div key={wp.order} className="relative pl-6">
                        {/* Waypoint Number Pill */}
                        <div
                          className="absolute -left-3.5 top-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-2xs"
                          style={{ backgroundColor: "var(--color-kumkum)" }}
                        >
                          {wp.order}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <Link
                            href={`/andhra-pradesh/temples/${wp.templeSlug}`}
                            className="text-left font-bold text-sm hover:text-[var(--color-kumkum)] hover:underline transition-colors"
                            style={{ color: "var(--color-black-stone)" }}
                          >
                            {language === "te" ? wp.templeName.te : wp.templeName.en}
                          </Link>

                          <div className="flex items-center gap-1.5 self-start">
                            {saved && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-xs" style={{ backgroundColor: "rgba(197, 40, 61, 0.12)", color: "var(--color-kumkum)" }}>
                                Saved
                              </span>
                            )}
                            <span className="text-xs font-medium px-2 py-0.5 rounded-xs border" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-light-sandalwood)", color: "var(--color-soft-stone)" }}>
                              {wp.recommendedStay}
                            </span>
                          </div>
                        </div>

                        {wp.notes && (
                          <p className="text-xs mt-1 leading-normal" style={{ color: "var(--color-soft-stone)" }}>
                            {wp.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Route Metrics & Add to Itinerary Actions */}
            <div className="space-y-6 flex flex-col justify-between border-t lg:border-t-0 lg:border-l lg:pl-8 pt-6 lg:pt-0" style={{ borderColor: "var(--color-light-sandalwood)" }}>
              <div className="space-y-4">
                <div
                  className="p-4 rounded-sm border space-y-3"
                  style={{
                    backgroundColor: "var(--color-pale-sandalwood)",
                    borderColor: "var(--color-sandalwood)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium" style={{ color: "var(--color-soft-stone)" }}>
                      {language === "te" ? "మొత్తం ప్రయాణ దూరం" : "Total Road Distance"}
                    </span>
                    <strong className="text-base font-bold font-mono" style={{ color: "var(--color-black-stone)" }}>
                      ~{activeRoute.totalDistanceKm} km
                    </strong>
                  </div>

                  <div className="flex items-center justify-between border-t pt-2" style={{ borderColor: "var(--color-light-sandalwood)" }}>
                    <span className="text-xs font-medium" style={{ color: "var(--color-soft-stone)" }}>
                      {language === "te" ? "సూచించిన సమయం" : "Estimated Duration"}
                    </span>
                    <strong className="text-base font-bold font-mono" style={{ color: "var(--color-black-stone)" }}>
                      {activeRoute.estimatedDays} {activeRoute.estimatedDays === 1 ? "Day" : "Days"}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between border-t pt-2" style={{ borderColor: "var(--color-light-sandalwood)" }}>
                    <span className="text-xs font-medium" style={{ color: "var(--color-soft-stone)" }}>
                      {language === "te" ? "క్షేత్రాల సంఖ్య" : "Sacred Waypoints"}
                    </span>
                    <strong className="text-base font-bold font-mono" style={{ color: "var(--color-kumkum)" }}>
                      {activeRoute.waypoints.length} Temples
                    </strong>
                  </div>
                </div>

                {activeRoute.transportAdvice && (
                  <div className="p-3.5 rounded-sm border text-xs leading-relaxed" style={{ backgroundColor: "var(--color-jasmine-canvas)", borderColor: "var(--color-light-sandalwood)", color: "var(--color-soft-stone)" }}>
                    <p className="font-semibold text-stone-800 mb-1">
                      {language === "te" ? "రవాణా & ప్రయాణ సలహా:" : "Travel & Route Advice:"}
                    </p>
                    <p>{activeRoute.transportAdvice}</p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4">
                {addedRouteId === activeRoute.id ? (
                  <Link
                    href="/saved"
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm text-white shadow-xs transition-all"
                    style={{ backgroundColor: "#16a34a" }}
                  >
                    <CheckCircle2 size={17} />
                    <span>{language === "te" ? "ప్రణాళికలో చేర్చబడింది — వీక్షించండి" : "Added! View Saved Itinerary →"}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAddAllWaypoints(activeRoute.waypoints)}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-sm text-white shadow-xs transition-all hover:scale-102 active:scale-98"
                    style={{ backgroundColor: "var(--color-kumkum)" }}
                  >
                    <PlusCircle size={17} />
                    <span>{language === "te" ? "అన్ని క్షేత్రాలను ప్రణాళికలో చేర్చు" : "Add All to My Itinerary"}</span>
                  </button>
                )}

                <Link
                  href={`/andhra-pradesh/routes/${activeRoute.slug}`}
                  className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-sm border text-center hover:bg-[var(--color-pale-sandalwood)] transition-colors"
                  style={{
                    borderColor: "var(--color-sandalwood)",
                    color: "var(--color-black-stone)",
                  }}
                >
                  <span>{language === "te" ? "పూర్తి యాత్రా వివరాలు చూడండి" : "Open Full Route Itinerary"}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useSavedPlaces } from "@/context/SavedPlacesContext";
import { useFilters } from "@/context/FilterContext";
import {
  X,
  Bookmark,
  Printer,
  Download,
  Copy,
  Check,
  Trash2,
  ArrowUp,
  ArrowDown,
  Navigation,
  MapPin,
  Clock,
  Compass,
  FileText,
} from "lucide-react";

export function SavedPlacesDrawer() {
  const { language, t } = useLanguage();
  const {
    savedTemples,
    isDrawerOpen,
    closeDrawer,
    removeSave,
    reorderSaved,
    clearAllSaved,
    customNotes,
    setCustomNote,
    totalDistanceKm,
    exportItineraryJson,
    exportItineraryMarkdown,
  } = useSavedPlaces();
  const { setSelectedTempleId } = useFilters();
  const [copied, setCopied] = useState(false);

  if (!isDrawerOpen) return null;

  const handleCopy = () => {
    const md = exportItineraryMarkdown();
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const generateGoogleMapsUrl = () => {
    if (savedTemples.length === 0) return "#";
    const origin = `${savedTemples[0].coordinates.lat},${savedTemples[0].coordinates.lng}`;
    const destination = `${savedTemples[savedTemples.length - 1].coordinates.lat},${savedTemples[savedTemples.length - 1].coordinates.lng}`;
    const waypoints = savedTemples
      .slice(1, -1)
      .map((t) => `${t.coordinates.lat},${t.coordinates.lng}`)
      .join("|");
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-places-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        onClick={closeDrawer}
      />

      {/* Drawer Panel */}
      <aside
        className="relative w-full max-w-xl h-full shadow-2xl flex flex-col z-10 overflow-y-auto animate-in slide-in-from-right duration-250"
        style={{
          backgroundColor: "var(--color-jasmine-canvas)",
          color: "var(--color-black-stone)",
          borderLeft: "1px solid var(--color-sandalwood)",
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-20 border-b px-5 py-4 flex items-center justify-between gap-4 backdrop-blur-md"
          style={{
            backgroundColor: "rgba(255, 250, 243, 0.96)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          <div className="flex items-center gap-2">
            <Bookmark size={18} style={{ color: "var(--color-kumkum)", fill: "var(--color-kumkum)" }} />
            <h2 id="saved-places-drawer-title" className="text-base font-bold">
              {t("saved_title", "My Pilgrimage Itinerary")}
            </h2>
            <span
              className="px-2 py-0.5 text-xs font-bold rounded-full text-white"
              style={{ backgroundColor: "var(--color-kumkum)" }}
            >
              {savedTemples.length}
            </span>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            className="p-1.5 rounded-sm border hover:bg-[var(--color-pale-sandalwood)]"
            style={{ borderColor: "var(--color-light-sandalwood)" }}
            aria-label="Close saved places drawer"
          >
            <X size={17} />
          </button>
        </div>

        {/* Itinerary Metrics Bar */}
        {savedTemples.length > 0 && (
          <div
            className="px-5 py-3 border-b flex items-center justify-between text-xs"
            style={{
              backgroundColor: "var(--color-pale-sandalwood)",
              borderColor: "var(--color-sandalwood)",
            }}
          >
            <div>
              <span className="text-stone-600 block">{t("saved_total_distance", "Estimated Distance")}</span>
              <strong className="text-sm font-bold font-mono" style={{ color: "var(--color-black-stone)" }}>
                ~{totalDistanceKm} km
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm border hover:bg-[var(--color-jasmine-raised)]"
                style={{ borderColor: "var(--color-sandalwood)" }}
                title="Print / Save as PDF"
              >
                <Printer size={13} />
                <span className="hidden sm:inline">Print</span>
              </button>

              <button
                type="button"
                onClick={exportItineraryJson}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm border hover:bg-[var(--color-jasmine-raised)]"
                style={{ borderColor: "var(--color-sandalwood)" }}
                title="Download JSON data"
              >
                <Download size={13} />
                <span className="hidden sm:inline">JSON</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm border hover:bg-[var(--color-jasmine-raised)]"
                style={{ borderColor: "var(--color-sandalwood)" }}
                title="Copy itinerary as text"
              >
                {copied ? <Check size={13} className="text-emerald-700" /> : <Copy size={13} />}
                <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Saved List Content */}
        <div className="p-5 flex-1 space-y-4">
          {savedTemples.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <Bookmark size={36} className="mx-auto text-stone-400" />
              <h3 className="text-base font-bold" style={{ color: "var(--color-black-stone)" }}>
                {language === "te" ? "మీ యాత్రా జాబితా ఖాళీగా ఉంది" : "Your itinerary is empty"}
              </h3>
              <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: "var(--color-soft-stone)" }}>
                {t("saved_empty")}
              </p>
            </div>
          ) : (
            savedTemples.map((temple, idx) => (
              <div
                key={temple.id}
                className="p-4 rounded-sm border shadow-2xs space-y-2.5 transition-all"
                style={{
                  backgroundColor: "var(--color-jasmine-raised)",
                  borderColor: "var(--color-light-sandalwood)",
                }}
              >
                {/* Header Row with Index & Reorder Controls */}
                <div className="flex items-center justify-between gap-2 border-b pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                      style={{ backgroundColor: "var(--color-kumkum)" }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: "var(--color-aged-brass)" }}>
                      {temple.districtName} District
                    </span>
                  </div>

                  {/* Re-order & Delete Controls */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => reorderSaved(idx, idx - 1)}
                      className="p-1 rounded-sm border disabled:opacity-30 hover:bg-[var(--color-pale-sandalwood)]"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                      title="Move earlier in route"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === savedTemples.length - 1}
                      onClick={() => reorderSaved(idx, idx + 1)}
                      className="p-1 rounded-sm border disabled:opacity-30 hover:bg-[var(--color-pale-sandalwood)]"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                      title="Move later in route"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSave(temple.id)}
                      className="p-1 rounded-sm border text-red-700 hover:bg-red-50 ml-1"
                      style={{ borderColor: "var(--color-light-sandalwood)" }}
                      title="Remove from itinerary"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Title & Details */}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      setSelectedTempleId(temple.id);
                    }}
                    className="text-left font-bold text-base hover:text-[var(--color-kumkum)] hover:underline transition-colors block"
                    style={{
                      fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                    }}
                  >
                    {language === "te" ? temple.name.te : temple.name.en}
                  </button>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {temple.primaryDeity} · {temple.locality.en}
                  </p>
                </div>

                {/* Logistics Snippet */}
                <div className="text-xs flex flex-wrap items-center gap-3 pt-1 text-stone-600">
                  <span className="flex items-center gap-1">
                    <Clock size={12} style={{ color: "var(--color-kumkum)" }} />
                    <span>{temple.logistics.timings}</span>
                  </span>
                </div>

                {/* Custom Pilgrim Note Input */}
                <div className="pt-2 border-t">
                  <input
                    type="text"
                    value={customNotes[temple.id] || ""}
                    onChange={(e) => setCustomNote(temple.id, e.target.value)}
                    placeholder="Add pilgrim note (e.g. Arrive for Suprabhatam, booked room)..."
                    className="w-full text-xs p-1.5 rounded-xs border focus:outline-none bg-transparent"
                    style={{ borderColor: "var(--color-light-sandalwood)" }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Actions */}
        {savedTemples.length > 0 && (
          <div
            className="sticky bottom-0 border-t p-4 space-y-2 backdrop-blur-md"
            style={{
              backgroundColor: "rgba(255, 250, 243, 0.96)",
              borderColor: "var(--color-light-sandalwood)",
            }}
          >
            <a
              href={generateGoogleMapsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-sm text-white shadow-xs transition-all hover:scale-101"
              style={{ backgroundColor: "var(--color-kumkum)" }}
            >
              <Navigation size={14} />
              <span>{language === "te" ? "గూగుల్ మ్యాప్స్‌లో రూట్ తెరవండి" : "Open Multi-Stop Route in Maps"}</span>
            </a>

            <button
              type="button"
              onClick={clearAllSaved}
              className="w-full text-xs text-stone-500 hover:text-red-700 font-medium py-1 transition-colors"
            >
              {t("saved_clear_all", "Clear All Saved Places")}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useFilters, SortOption } from "@/context/FilterContext";
import { DISTRICTS_DATA } from "@/data/districts";
import {
  Search,
  SlidersHorizontal,
  X,
  Map as MapIcon,
  LayoutGrid,
  Columns,
  RotateCcw,
  ChevronDown,
} from "lucide-react";

export function FilterBar() {
  const { language, t } = useLanguage();
  const {
    searchQuery,
    setSearchQuery,
    selectedDistrict,
    setSelectedDistrict,
    selectedDeity,
    setSelectedDeity,
    selectedDynasty,
    setSelectedDynasty,
    selectedSetting,
    setSelectedSetting,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    activeFilterCount,
    clearAllFilters,
    filteredTemples,
  } = useFilters();

  const [expandedMobile, setExpandedMobile] = useState(false);

  const deities = [
    { id: "all", label: "All Deities" },
    { id: "Vishnu", label: "Vishnu / Venkateswara" },
    { id: "Shiva", label: "Shiva / Mallikarjuna" },
    { id: "Narasimha", label: "Narasimha (Ahobilam/Simhachalam)" },
    { id: "Shakti", label: "Shakti / Devi Peethas" },
    { id: "Rama", label: "Rama (Kodandarama)" },
    { id: "Sun", label: "Surya / Sun God" },
    { id: "Ganesha", label: "Ganesha / Vinayaka" },
  ];

  const dynasties = [
    { id: "all", label: "All Dynasties" },
    { id: "Eastern Chalukya", label: "Eastern Chalukya (Vengi)" },
    { id: "Vijayanagara", label: "Vijayanagara Empire" },
    { id: "Chola", label: "Imperial Chola" },
    { id: "Kakatiya", label: "Kakatiya Dynasty" },
    { id: "Eastern Ganga", label: "Eastern Ganga (Kalinga)" },
    { id: "Pallava", label: "Pallava Dynasty" },
    { id: "Reddy", label: "Reddi Kingdom (Kondaveedu/Rajahmundry)" },
  ];

  const settings = [
    { id: "all", label: "All Settings" },
    { id: "Hill", label: "Hilltop / Mountain" },
    { id: "River", label: "Riverfront / Delta" },
    { id: "Coast", label: "Coastal Belt" },
    { id: "Town", label: "Heritage Town" },
    { id: "Forest", label: "Forest / Wilderness" },
    { id: "Rural", label: "Rural Sanctuary" },
  ];

  return (
    <div
      className="w-full border-y sticky top-16 md:top-18 z-30 transition-colors shadow-2xs"
      style={{
        backgroundColor: "var(--color-jasmine-raised)",
        borderColor: "var(--color-light-sandalwood)",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        {/* Main Bar: Search, Quick Selects, View Mode Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input & District Select */}
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
            {/* Quick Search */}
            <div className="relative flex-1 min-w-[180px] max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--color-soft-stone)" }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("filter_title", "Filter by keyword, deity, sthala...")}
                className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm rounded-sm border focus:outline-none transition-colors"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-black"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* District Dropdown */}
            <div className="relative">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-semibold rounded-sm border cursor-pointer focus:outline-none"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: selectedDistrict !== "all" ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
                aria-label="Filter by district"
              >
                <option value="all">{t("filter_all_districts", "All 26 Districts")}</option>
                {DISTRICTS_DATA.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {language === "te" ? d.name.te : d.name.en} ({d.templeCount})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--color-soft-stone)" }}
              />
            </div>

            {/* Mobile Filter Toggle */}
            <button
              type="button"
              onClick={() => setExpandedMobile(!expandedMobile)}
              className="md:hidden flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-sm border"
              style={{
                backgroundColor: activeFilterCount > 0 ? "var(--color-pale-sandalwood)" : "var(--color-jasmine-canvas)",
                borderColor: "var(--color-sandalwood)",
                color: "var(--color-black-stone)",
              }}
            >
              <SlidersHorizontal size={13} />
              <span>Filters {activeFilterCount > 0 && `(${activeFilterCount})`}</span>
            </button>
          </div>

          {/* Desktop Selects: Deity, Dynasty, Setting, Sort */}
          <div className="hidden md:flex items-center gap-2">
            {/* Deity Filter */}
            <div className="relative">
              <select
                value={selectedDeity}
                onChange={(e) => setSelectedDeity(e.target.value)}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-sm border cursor-pointer focus:outline-none"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: selectedDeity !== "all" ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
                aria-label="Filter by deity"
              >
                {deities.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500" />
            </div>

            {/* Dynasty Filter */}
            <div className="relative">
              <select
                value={selectedDynasty}
                onChange={(e) => setSelectedDynasty(e.target.value)}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-sm border cursor-pointer focus:outline-none"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: selectedDynasty !== "all" ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
                aria-label="Filter by dynasty"
              >
                {dynasties.map((dyn) => (
                  <option key={dyn.id} value={dyn.id}>
                    {dyn.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500" />
            </div>

            {/* Setting Filter */}
            <div className="relative">
              <select
                value={selectedSetting}
                onChange={(e) => setSelectedSetting(e.target.value)}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-sm border cursor-pointer focus:outline-none"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: selectedSetting !== "all" ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
                aria-label="Filter by setting"
              >
                {settings.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500" />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="appearance-none pl-3 pr-7 py-1.5 text-xs font-medium rounded-sm border cursor-pointer focus:outline-none"
                style={{
                  backgroundColor: "var(--color-jasmine-canvas)",
                  borderColor: "var(--color-light-sandalwood)",
                  color: "var(--color-black-stone)",
                }}
                aria-label="Sort temples"
              >
                <option value="prominence">{t("filter_sort_prominence", "Prominence")}</option>
                <option value="name">{t("filter_sort_name", "Name (A-Z)")}</option>
                <option value="centuryCe">{t("filter_sort_century", "Antiquity")}</option>
                <option value="district">{t("filter_sort_district", "District")}</option>
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500" />
            </div>
          </div>

          {/* View Mode Toggle Controls */}
          <div className="flex items-center gap-1 border p-0.5 rounded-sm" style={{ borderColor: "var(--color-light-sandalwood)", backgroundColor: "var(--color-jasmine-canvas)" }}>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`p-1.5 rounded-xs transition-colors ${
                viewMode === "split" ? "bg-[var(--color-kumkum)] text-white" : "text-stone-600 hover:text-black"
              }`}
              title="Split Map & Grid View"
              aria-label="Split Map & Grid View"
            >
              <Columns size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`p-1.5 rounded-xs transition-colors ${
                viewMode === "map" ? "bg-[var(--color-kumkum)] text-white" : "text-stone-600 hover:text-black"
              }`}
              title="Map-First View"
              aria-label="Map-First View"
            >
              <MapIcon size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-xs transition-colors ${
                viewMode === "grid" ? "bg-[var(--color-kumkum)] text-white" : "text-stone-600 hover:text-black"
              }`}
              title="Grid List View"
              aria-label="Grid List View"
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>

        {/* Mobile Expanded Filters Panel */}
        {expandedMobile && (
          <div className="md:hidden pt-3 border-t mt-3 grid grid-cols-2 gap-2 animate-in slide-in-from-top-1 duration-200">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider block mb-1 text-stone-600">Deity</label>
              <select
                value={selectedDeity}
                onChange={(e) => setSelectedDeity(e.target.value)}
                className="w-full p-1.5 text-xs rounded-sm border"
              >
                {deities.map((d) => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider block mb-1 text-stone-600">Dynasty</label>
              <select
                value={selectedDynasty}
                onChange={(e) => setSelectedDynasty(e.target.value)}
                className="w-full p-1.5 text-xs rounded-sm border"
              >
                {dynasties.map((d) => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider block mb-1 text-stone-600">Setting</label>
              <select
                value={selectedSetting}
                onChange={(e) => setSelectedSetting(e.target.value)}
                className="w-full p-1.5 text-xs rounded-sm border"
              >
                {settings.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider block mb-1 text-stone-600">Sort</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full p-1.5 text-xs rounded-sm border"
              >
                <option value="prominence">Prominence</option>
                <option value="name">Name (A-Z)</option>
                <option value="centuryCe">Antiquity</option>
                <option value="district">District</option>
              </select>
            </div>
          </div>
        )}

        {/* Active Filter Chips & Results Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t text-xs" style={{ borderColor: "var(--color-light-sandalwood)" }}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-stone-700">
              Showing <strong>{filteredTemples.length}</strong> {language === "te" ? "ఆలయ రికార్డులు" : "Sacred Kshetras"}
            </span>

            {selectedDistrict !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[11px]" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-sandalwood)" }}>
                <span>District: {selectedDistrict}</span>
                <button type="button" onClick={() => setSelectedDistrict("all")} className="hover:text-red-700">
                  <X size={11} />
                </button>
              </span>
            )}

            {selectedDeity !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[11px]" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-sandalwood)" }}>
                <span>Deity: {selectedDeity}</span>
                <button type="button" onClick={() => setSelectedDeity("all")} className="hover:text-red-700">
                  <X size={11} />
                </button>
              </span>
            )}

            {selectedDynasty !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[11px]" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-sandalwood)" }}>
                <span>Dynasty: {selectedDynasty}</span>
                <button type="button" onClick={() => setSelectedDynasty("all")} className="hover:text-red-700">
                  <X size={11} />
                </button>
              </span>
            )}

            {selectedSetting !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[11px]" style={{ backgroundColor: "var(--color-pale-sandalwood)", borderColor: "var(--color-sandalwood)" }}>
                <span>Setting: {selectedSetting}</span>
                <button type="button" onClick={() => setSelectedSetting("all")} className="hover:text-red-700">
                  <X size={11} />
                </button>
              </span>
            )}
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
            >
              <RotateCcw size={11} />
              <span>{t("filter_clear", "Reset All")}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

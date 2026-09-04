"use client";

import React, { createContext, useContext, useState, useMemo, useCallback } from "react";
import { Temple, GeographicalRegion } from "@/types";
import { TEMPLES_DATA } from "@/data/temples";
import { DISTRICTS_DATA } from "@/data/districts";

export type ViewMode = "map" | "grid" | "split";
export type SortOption = "name" | "centuryCe" | "district" | "prominence";

interface FilterContextType {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedDistrict: string;
  setSelectedDistrict: (districtSlug: string) => void;
  selectedRegion: string;
  setSelectedRegion: (region: string) => void;
  selectedDeity: string;
  setSelectedDeity: (deity: string) => void;
  selectedDynasty: string;
  setSelectedDynasty: (dynasty: string) => void;
  selectedArchitecture: string;
  setSelectedArchitecture: (arch: string) => void;
  selectedTradition: string;
  setSelectedTradition: (tradition: string) => void;
  selectedSetting: string;
  setSelectedSetting: (setting: string) => void;
  selectedFacilities: string[];
  toggleFacility: (facility: string) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  selectedTempleId: string | null;
  setSelectedTempleId: (id: string | null) => void;
  isSearchModalOpen: boolean;
  setIsSearchModalOpen: (open: boolean) => void;
  activeFilterCount: number;
  clearAllFilters: () => void;
  filteredTemples: Temple[];
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [selectedDeity, setSelectedDeity] = useState("all");
  const [selectedDynasty, setSelectedDynasty] = useState("all");
  const [selectedArchitecture, setSelectedArchitecture] = useState("all");
  const [selectedTradition, setSelectedTradition] = useState("all");
  const [selectedSetting, setSelectedSetting] = useState("all");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>("prominence");
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [selectedTempleId, setSelectedTempleId] = useState<string | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  const toggleFacility = useCallback((facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility]
    );
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedDistrict("all");
    setSelectedRegion("all");
    setSelectedDeity("all");
    setSelectedDynasty("all");
    setSelectedArchitecture("all");
    setSelectedTradition("all");
    setSelectedSetting("all");
    setSelectedFacilities([]);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedDistrict !== "all") count++;
    if (selectedRegion !== "all") count++;
    if (selectedDeity !== "all") count++;
    if (selectedDynasty !== "all") count++;
    if (selectedArchitecture !== "all") count++;
    if (selectedTradition !== "all") count++;
    if (selectedSetting !== "all") count++;
    count += selectedFacilities.length;
    return count;
  }, [
    searchQuery,
    selectedDistrict,
    selectedRegion,
    selectedDeity,
    selectedDynasty,
    selectedArchitecture,
    selectedTradition,
    selectedSetting,
    selectedFacilities,
  ]);

  const filteredTemples = useMemo(() => {
    return TEMPLES_DATA.filter((temple) => {
      // 1. Search query across bilingual name, deity, sthala purana, dynasty, district
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesName =
          temple.name.en.toLowerCase().includes(q) ||
          temple.name.te.toLowerCase().includes(q) ||
          temple.locality.en.toLowerCase().includes(q) ||
          temple.locality.te.toLowerCase().includes(q);
        const matchesDeity =
          temple.primaryDeity.toLowerCase().includes(q) ||
          (temple.deityTe && temple.deityTe.toLowerCase().includes(q));
        const matchesDistrict =
          temple.districtName.toLowerCase().includes(q) ||
          (temple.districtNameTe && temple.districtNameTe.toLowerCase().includes(q));
        const matchesOverview =
          temple.overview.toLowerCase().includes(q) ||
          temple.sthalaPurana.toLowerCase().includes(q);
        const matchesDynasty = temple.dynasty.toLowerCase().includes(q);

        if (!matchesName && !matchesDeity && !matchesDistrict && !matchesOverview && !matchesDynasty) {
          return false;
        }
      }

      // 2. District filter
      if (selectedDistrict !== "all" && temple.districtSlug !== selectedDistrict) {
        return false;
      }

      // 3. Region filter
      if (selectedRegion !== "all") {
        const dist = DISTRICTS_DATA.find((d) => d.slug === temple.districtSlug);
        if (!dist || dist.geographicalRegion !== (selectedRegion as GeographicalRegion)) {
          return false;
        }
      }

      // 4. Deity filter
      if (selectedDeity !== "all") {
        if (!temple.primaryDeity.toLowerCase().includes(selectedDeity.toLowerCase())) {
          return false;
        }
      }

      // 5. Dynasty filter
      if (selectedDynasty !== "all") {
        if (!temple.dynasty.toLowerCase().includes(selectedDynasty.toLowerCase())) {
          return false;
        }
      }

      // 6. Architecture Style filter
      if (selectedArchitecture !== "all") {
        if (!temple.architectureStyle.toLowerCase().includes(selectedArchitecture.toLowerCase())) {
          return false;
        }
      }

      // 7. Tradition filter
      if (selectedTradition !== "all") {
        if (!temple.tradition.toLowerCase().includes(selectedTradition.toLowerCase())) {
          return false;
        }
      }

      // 8. Setting filter
      if (selectedSetting !== "all" && temple.setting !== selectedSetting) {
        return false;
      }

      // 9. Facilities filter
      if (selectedFacilities.length > 0) {
        for (const fac of selectedFacilities) {
          if (fac === "annadanam" && !temple.logistics.annadanamAvailable) return false;
          if (fac === "accommodation" && !temple.logistics.accommodationAvailable) return false;
          if (fac === "step_free" && !temple.logistics.stepFreeApproach) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "name") {
        return a.name.en.localeCompare(b.name.en);
      }
      if (sortBy === "centuryCe") {
        return a.centuryCe - b.centuryCe;
      }
      if (sortBy === "district") {
        return a.districtName.localeCompare(b.districtName);
      }
      if (sortBy === "prominence") {
        if (a.prominence === "flagship" && b.prominence !== "flagship") return -1;
        if (b.prominence === "flagship" && a.prominence !== "flagship") return 1;
        return a.name.en.localeCompare(b.name.en);
      }
      return 0;
    });
  }, [
    searchQuery,
    selectedDistrict,
    selectedRegion,
    selectedDeity,
    selectedDynasty,
    selectedArchitecture,
    selectedTradition,
    selectedSetting,
    selectedFacilities,
    sortBy,
  ]);

  const value = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      selectedDistrict,
      setSelectedDistrict,
      selectedRegion,
      setSelectedRegion,
      selectedDeity,
      setSelectedDeity,
      selectedDynasty,
      setSelectedDynasty,
      selectedArchitecture,
      setSelectedArchitecture,
      selectedTradition,
      setSelectedTradition,
      selectedSetting,
      setSelectedSetting,
      selectedFacilities,
      toggleFacility,
      sortBy,
      setSortBy,
      viewMode,
      setViewMode,
      selectedTempleId,
      setSelectedTempleId,
      isSearchModalOpen,
      setIsSearchModalOpen,
      activeFilterCount,
      clearAllFilters,
      filteredTemples,
    }),
    [
      searchQuery,
      selectedDistrict,
      selectedRegion,
      selectedDeity,
      selectedDynasty,
      selectedArchitecture,
      selectedTradition,
      selectedSetting,
      selectedFacilities,
      toggleFacility,
      sortBy,
      viewMode,
      selectedTempleId,
      isSearchModalOpen,
      activeFilterCount,
      clearAllFilters,
      filteredTemples,
    ]
  );

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error("useFilters must be used within a FilterProvider");
  }
  return context;
}

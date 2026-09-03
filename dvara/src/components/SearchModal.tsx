"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useFilters } from "@/context/FilterContext";
import { DISTRICTS_DATA } from "@/data/districts";
import { TEMPLES_DATA } from "@/data/temples";
import { PILGRIMAGE_ROUTES } from "@/data/routes";
import {
  Search,
  X,
  Compass,
  Landmark,
  Route,
  ArrowRight,
} from "lucide-react";

interface SearchItem {
  id: string;
  type: "temple" | "district" | "route";
  title: string;
  titleTe?: string;
  subtitle: string;
  category: string;
  slug: string;
}

export function SearchModal() {
  const router = useRouter();
  const { language } = useLanguage();
  const { isSearchModalOpen, setIsSearchModalOpen, setSelectedTempleId, setSelectedDistrict } = useFilters();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global keydown listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchModalOpen(!isSearchModalOpen);
      }
      if (e.key === "Escape" && isSearchModalOpen) {
        setIsSearchModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchModalOpen, setIsSearchModalOpen]);

  // Focus input on open
  useEffect(() => {
    if (isSearchModalOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
        setSelectedIndex(0);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isSearchModalOpen]);

  // Compute live search results across temples, districts, and routes
  const results = useMemo((): SearchItem[] => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Return featured recommendations when query is empty
      const featuredTemples = TEMPLES_DATA.slice(0, 4).map((t) => ({
        id: t.id,
        type: "temple" as const,
        title: t.name.en,
        titleTe: t.name.te,
        subtitle: `${t.primaryDeity} · ${t.districtName} District`,
        category: "Featured Kshetram",
        slug: t.slug,
      }));
      const featuredDistricts = DISTRICTS_DATA.slice(0, 3).map((d) => ({
        id: d.slug,
        type: "district" as const,
        title: d.name.en,
        titleTe: d.name.te,
        subtitle: `${d.geographicalRegion} · ${d.templeCount} Mapped Temples`,
        category: "District",
        slug: d.slug,
      }));
      return [...featuredTemples, ...featuredDistricts];
    }

    const matchedTemples: SearchItem[] = TEMPLES_DATA.filter(
      (t) =>
        t.name.en.toLowerCase().includes(q) ||
        t.name.te.toLowerCase().includes(q) ||
        t.primaryDeity.toLowerCase().includes(q) ||
        (t.deityTe && t.deityTe.toLowerCase().includes(q)) ||
        t.districtName.toLowerCase().includes(q) ||
        t.locality.en.toLowerCase().includes(q) ||
        t.overview.toLowerCase().includes(q) ||
        t.dynasty.toLowerCase().includes(q)
    ).map((t) => ({
      id: t.id,
      type: "temple",
      title: t.name.en,
      titleTe: t.name.te,
      subtitle: `${t.primaryDeity} · ${t.locality.en}, ${t.districtName}`,
      category: "Temple Kshetram",
      slug: t.slug,
    }));

    const matchedDistricts: SearchItem[] = DISTRICTS_DATA.filter(
      (d) =>
        d.name.en.toLowerCase().includes(q) ||
        d.name.te.toLowerCase().includes(q) ||
        d.headquarters.toLowerCase().includes(q) ||
        d.rivers.some((r) => r.toLowerCase().includes(q))
    ).map((d) => ({
      id: d.slug,
      type: "district",
      title: d.name.en,
      titleTe: d.name.te,
      subtitle: `HQ: ${d.headquarters} · ${d.rivers.join(", ")}`,
      category: "District Atlas",
      slug: d.slug,
    }));

    const matchedRoutes: SearchItem[] = PILGRIMAGE_ROUTES.filter(
      (r) =>
        r.title.en.toLowerCase().includes(q) ||
        r.title.te.toLowerCase().includes(q) ||
        r.theme.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    ).map((r) => ({
      id: r.id,
      type: "route",
      title: r.title.en,
      titleTe: r.title.te,
      subtitle: `${r.theme} · ${r.waypoints.length} Waypoints · ${r.totalDistanceKm} km`,
      category: "Sacred Circuit",
      slug: r.slug,
    }));

    return [...matchedTemples, ...matchedDistricts, ...matchedRoutes].slice(0, 10);
  }, [query]);

  const handleSelectItem = (item: SearchItem) => {
    setIsSearchModalOpen(false);
    if (item.type === "temple") {
      setSelectedTempleId(item.id);
    } else if (item.type === "district") {
      setSelectedDistrict(item.slug);
      router.push(`/andhra-pradesh/${item.slug}`);
    } else if (item.type === "route") {
      router.push(`/#circuits`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < results.length ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : results.length - 1));
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      handleSelectItem(results[selectedIndex]);
    }
  };

  if (!isSearchModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex justify-center items-start"
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-modal"
    >
      {/* Dark overlay backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        onClick={() => setIsSearchModalOpen(false)}
      />

      {/* Modal Container */}
      <div
        className="relative w-full max-w-2xl rounded-sm border shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150"
        style={{
          backgroundColor: "var(--color-jasmine-canvas)",
          borderColor: "var(--color-sandalwood)",
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div
          className="flex items-center px-4 py-3.5 border-b"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          <Search size={18} style={{ color: "var(--color-kumkum)" }} className="shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={
              language === "te"
                ? "ఆలయాలు, దేవతలు, జిల్లాలు, శాసనాలు శోధించండి..."
                : "Type to search sacred kshetras, deities, districts, circuits..."
            }
            className="w-full text-sm sm:text-base bg-transparent border-0 focus:outline-none placeholder:text-stone-400 font-medium"
            style={{ color: "var(--color-black-stone)" }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 text-stone-500 hover:text-black mr-2"
            >
              <X size={14} />
            </button>
          )}
          <kbd
            className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded border uppercase text-stone-500"
            style={{ borderColor: "var(--color-light-sandalwood)", backgroundColor: "var(--color-jasmine-canvas)" }}
          >
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 divide-y divide-stone-200/50">
          {results.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Compass size={28} className="mx-auto text-stone-400" />
              <p className="text-sm font-semibold" style={{ color: "var(--color-black-stone)" }}>
                {language === "te" ? "ఫలితాలు కనుగొనబడలేదు" : "No sacred places found"}
              </p>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                {language === "te"
                  ? "వేరొక అక్షరక్రమం, దేవత లేదా జిల్లా పేరుతో ప్రయత్నించండి."
                  : "Try searching with a different deity, district, or alternative transliterated name."}
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              const Icon =
                item.type === "temple" ? Landmark : item.type === "district" ? Compass : Route;

              return (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => handleSelectItem(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-sm cursor-pointer transition-colors ${
                    isSelected ? "shadow-2xs" : ""
                  }`}
                  style={{
                    backgroundColor: isSelected ? "var(--color-pale-sandalwood)" : "transparent",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-sm flex items-center justify-center border shrink-0"
                      style={{
                        backgroundColor: "var(--color-jasmine-raised)",
                        borderColor: isSelected ? "var(--color-kumkum)" : "var(--color-light-sandalwood)",
                      }}
                    >
                      <Icon
                        size={16}
                        style={{
                          color: isSelected ? "var(--color-kumkum)" : "var(--color-aged-brass)",
                        }}
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-bold text-sm truncate"
                          style={{
                            color: "var(--color-black-stone)",
                            fontFamily: language === "te" ? "var(--font-telugu)" : "var(--font-sans)",
                          }}
                        >
                          {language === "te" ? item.titleTe || item.title : item.title}
                        </span>
                        {language !== "te" && item.titleTe && (
                          <span className="text-xs text-stone-500 truncate font-normal">
                            ({item.titleTe})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 truncate mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span
                      className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-xs border"
                      style={{
                        backgroundColor: "var(--color-jasmine-canvas)",
                        borderColor: "var(--color-light-sandalwood)",
                        color: "var(--color-soft-stone)",
                      }}
                    >
                      {item.category}
                    </span>
                    <ArrowRight size={13} className="text-stone-400" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info bar */}
        <div
          className="border-t px-4 py-2 text-[11px] flex items-center justify-between text-stone-500"
          style={{
            backgroundColor: "var(--color-jasmine-raised)",
            borderColor: "var(--color-light-sandalwood)",
          }}
        >
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
            <span>ESC to close</span>
          </div>
          <span>Dvara Global Atlas Palette</span>
        </div>
      </div>
    </div>
  );
}

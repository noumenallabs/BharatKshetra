"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, Bookmark, Landmark, Compass, BookOpen } from "lucide-react";

interface AppHeaderProps {
  locale: "en" | "te";
  savedCount: number;
  showFilters: boolean;
  showSaved: boolean;
  onToggleFilters: () => void;
  onToggleSaved: () => void;
  onToggleLocale: () => void;
  onSelectDistrict?: (districtSlug: string) => void;
  onSelectTemple?: (districtSlug: string, templeId: string) => void;
}

interface SearchResult {
  type: "District" | "Temple";
  id: string;
  slug: string;
  districtSlug: string;
  name: string;
  meta: string;
}

export function AppHeader({
  locale,
  savedCount,
  showFilters,
  showSaved,
  onToggleFilters,
  onToggleSaved,
  onToggleLocale,
  onSelectDistrict,
  onSelectTemple,
}: AppHeaderProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const fetchSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      const url = `/api/v1/search?q=${encodeURIComponent(trimmed)}&limit=6&locale=${locale}`;
      const r = await fetch(url, { headers: { accept: "application/json" } });
      if (!r.ok) {
        setResults([]);
        return;
      }
      const j = await r.json();
      const items: any[] = j.results || j.data || [];
      const mapped: SearchResult[] = items.slice(0, 6).map((it: any) => {
        const kind = String(it.kind || it.type || "").toLowerCase();
        const isDistrict = kind === "district";
        return {
          type: isDistrict ? "District" : "Temple",
          id: String(it.id || it.slug),
          slug: String(it.slug || it.id),
          districtSlug: String(it.districtSlug || it.district_slug || it.slug || ""),
          name: String(it.title || it.name || it.slug || ""),
          meta: String(it.subtitle || it.meta || it.districtName || ""),
        };
      });
      // defensive dedupe by id
      const seen = new Set<string>();
      const deduped: SearchResult[] = [];
      for (const it of mapped) {
        const key = `${it.type}-${it.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push(it);
      }
      setResults(deduped);
    } catch {
      setResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchSearch(query);
    }, 280);
    return () => clearTimeout(t);
  }, [query, fetchSearch]);

  const searchResults = results;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header>
      <div className="brand">
        <span className="brand-mark">
          <Landmark size={18} style={{ color: "var(--color-kumkum)" }} />
        </span>
        <span>
          <strong>{locale === "en" ? "Bharat Kshetra" : "భారత క్షేత్ర"}</strong>
          <small>{locale === "en" ? "The living temple atlas" : "జీవించే ఆలయ పటం"}</small>
        </span>
      </div>

      <div className="search-wrap" ref={searchWrapRef}>
        <div className="search">
          <span className="mobile-search-brand" aria-hidden="true">
            <Landmark size={17} style={{ color: "var(--color-kumkum)" }} />
          </span>
          <Search size={18} className="desktop-search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setIsOpen(false);
              } else if (e.key === "Enter" && searchResults.length > 0) {
                const first = searchResults[0];
                if (first.type === "District") {
                  onSelectDistrict?.(first.districtSlug);
                } else {
                  onSelectTemple?.(first.districtSlug, first.id);
                }
                setIsOpen(false);
                setQuery("");
              }
            }}
            aria-label="Search districts, temples, deities, and localities"
            placeholder={
              locale === "en"
                ? "Search temples, deities, towns…"
                : "ఆలయం, దేవత లేదా పట్టణం శోధించండి…"
            }
          />
          <button
            type="button"
            className="mobile-search-locale"
            onClick={onToggleLocale}
            aria-label={locale === "en" ? "తెలుగు — Switch language to Telugu" : "EN — Switch language to English"}
          >
            {locale === "en" ? "తెలుగు" : "EN"}
          </button>
        </div>

        {isOpen && query.trim().length > 0 && (
          <div className="results is-open" role="listbox" style={{ display: "block" }}>
            {searchLoading ? (
              <div className="result" style={{ color: "var(--color-soft-stone)", padding: "12px" }}>
                {locale === "en" ? "Searching…" : "శోధిస్తోంది…"}
              </div>
            ) : searchResults.length === 0 ? (
              <div className="result" style={{ color: "var(--color-soft-stone)", padding: "12px" }}>
                {locale === "en"
                  ? "No place found — try another temple, deity, or district name."
                  : "స్థలం కనుగొనబడలేదు — మరొక శోధన ప్రయత్నించండి."}
              </div>
            ) : (
              searchResults.map((item, index) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  className="result"
                  role="option"
                  aria-selected={index === 0}
                  onClick={() => {
                    if (item.type === "District") {
                      onSelectDistrict?.(item.districtSlug);
                    } else {
                      onSelectTemple?.(item.districtSlug, item.id);
                    }
                    setIsOpen(false);
                    setQuery("");
                  }}
                >
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.meta}</small>
                  </span>
                  <span className="result-type">{item.type}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <nav className="actions" aria-label="Atlas actions">
        <Link href="/circuits" className="action" title="Curated Sacred Circuits">
          <Compass size={17} />
          <span>{locale === "en" ? "Circuits" : "పథాలు"}</span>
        </Link>
        <Link href="/about" className="action" title="About & Methodology">
          <BookOpen size={17} />
          <span>{locale === "en" ? "About" : "గురించి"}</span>
        </Link>
        <button
          type="button"
          className={`action ${showFilters ? "is-active" : ""}`}
          onClick={onToggleFilters}
          aria-label="Toggle filters"
        >
          <SlidersHorizontal size={18} />
          <span>{locale === "en" ? "Filters" : "ఫిల్టర్లు"}</span>
        </button>

        <button
          type="button"
          className="action"
          onClick={onToggleLocale}
          aria-label="Switch language"
          title="Switch language"
        >
          {locale === "en" ? "EN / తెలుగు" : "తెలుగు / EN"}
        </button>

        <button
          type="button"
          className={`action ${showSaved ? "is-active" : ""}`}
          onClick={onToggleSaved}
          aria-label="Saved temples"
        >
          <Bookmark size={18} />
          <span>{locale === "en" ? "Saved" : "దాచినవి"}</span>
          {savedCount > 0 && (
            <small className="saved-count" style={{ display: "inline-block", marginLeft: 4 }}>
              ({savedCount})
            </small>
          )}
        </button>
      </nav>
    </header>
  );
}

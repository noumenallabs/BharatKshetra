"use client";

// Authority: live /api/v1/search is primary (P0-01). No mock fallback — ALL_MOCK_TEMPLES/DISTRICTS_DATA/ROUTES_DATA are not used; public search is DB-backed only and returns honest empty on no results or catalog unavailable.

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search as SearchIcon,
  MapPin,
  Landmark,
  Route as RouteIcon,
  ArrowRight,
  Filter,
  X,
  SlidersHorizontal,
} from "lucide-react";


interface SearchResult {
  type: "temple" | "district" | "route";
  id: string;
  slug: string;
  titleEn: string;
  titleTe?: string | null;
  subtitle: string;
  districtName?: string;
  deity?: string;
  setting?: string;
  evidenceTier?: string;
  url: string;
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const initialType = (searchParams.get("type") as "all" | "temple" | "district" | "route") || "all";
  const initialSetting = searchParams.get("setting") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<"all" | "temple" | "district" | "route">(initialType);
  const [selectedSetting, setSelectedSetting] = useState<string>(initialSetting);
  const [locale, setLocale] = useState<"en" | "te">("en");
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);


  // Live authority: fetch published search (P0-01) — DB-backed only, no mock fallback
  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) { setLiveResults(null); setLiveError(null); return; }
    const ctrl = new AbortController();
    fetch(`/api/v1/search?q=${encodeURIComponent(q)}&limit=20&locale=${locale}`, { signal: ctrl.signal, headers: { "x-request-id": crypto.randomUUID() } })
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)))
      .then(j => {
        const items = (j?.data ?? j?.results ?? []) as any[];
        const mapped: SearchResult[] = items.map((it:any) => ({
          type: (it.kind === "district" ? "district" : "temple") as SearchResult["type"],
          id: it.id, slug: it.slug, titleEn: it.title ?? it.titleEn ?? it.slug,
          titleTe: it.titleTe ?? null, subtitle: it.subtitle ?? it.districtName ?? "",
          districtName: it.districtName, deity: it.deity, setting: it.setting,
          evidenceTier: it.evidenceTier,
          url: it.kind === "district" ? `/?district=${it.slug}` : `/?temple=${it.slug}`,
        }));
        setLiveResults(mapped); setLiveError(null);
      })
      .catch(e => { if (e.name !== "AbortError") { setLiveResults([]); setLiveError("Live catalog unavailable — please try again."); } });
    return () => ctrl.abort();
  }, [query, locale]);

  // Sync with URL query parameters (q, type, setting)
  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null && q !== query) {
      setQuery(q);
    }
    const t = searchParams.get("type") as "all" | "temple" | "district" | "route" | null;
    if (t && t !== selectedType && ["all", "temple", "district", "route"].includes(t)) {
      setSelectedType(t);
    } else if (!t && selectedType !== "all") {
      // keep local if URL cleared? don't auto-reset to avoid loop, only sync when present
    }
    const s = searchParams.get("setting");
    if (s !== null && s !== selectedSetting) {
      setSelectedSetting(s);
    }
  }, [searchParams]);

  // Debounced URL sync for query — guarded to avoid loop
  useEffect(() => {
    const timeout = setTimeout(() => {
      const current = searchParams.toString();
      const params = new URLSearchParams(current);
      if (query.trim()) {
        params.set("q", query.trim());
      } else {
        params.delete("q");
      }
      params.sort();
      const queryString = params.toString();
      if (queryString !== current) {
        router.replace(queryString ? `?${queryString}` : "?", { scroll: false });
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [query, router, searchParams]);

  const buildAndPushParams = (updates: Record<string, string | null>) => {
    const current = searchParams.toString();
    const params = new URLSearchParams(current);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "all" || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    params.sort();
    const qs = params.toString();
    if (qs === current) return;
    router.push(qs ? `?${qs}` : "?", { scroll: false });
  };

  const handleTypeChange = (t: "all" | "temple" | "district" | "route") => {
    setSelectedType(t);
    buildAndPushParams({ type: t });
  };

  const handleSettingChange = (s: string) => {
    setSelectedSetting(s);
    buildAndPushParams({ setting: s });
  };

  const clearAllFilters = () => {
    setQuery("");
    setSelectedType("all");
    setSelectedSetting("all");
    router.push("?", { scroll: false });
  };

  // P0-01: live is authoritative — no mock fallback. Honest empty while loading or on error.
  const sourceResults: SearchResult[] = liveResults ?? [];
  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();

    return sourceResults.filter((item) => {
      // Type filter
      if (selectedType !== "all" && item.type !== selectedType) {
        return false;
      }

      // Setting filter - only applies to temples
      if (selectedSetting !== "all") {
        if (item.type !== "temple") return true;
        if (item.setting !== selectedSetting) {
          return false;
        }
      }

      // Query match
      if (!q) return true;

      const matchEn = item.titleEn.toLowerCase().includes(q);
      const matchTe = item.titleTe?.toLowerCase().includes(q) ?? false;
      const matchSub = item.subtitle.toLowerCase().includes(q);
      const matchDistrict = item.districtName?.toLowerCase().includes(q) ?? false;
      const matchDeity = item.deity?.toLowerCase().includes(q) ?? false;

      return matchEn || matchTe || matchSub || matchDistrict || matchDeity;
    });
  }, [sourceResults, query, selectedType, selectedSetting]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      {/* Main Container */}
      <main style={{ maxWidth: 840, margin: "0 auto", padding: "28px 20px 80px" }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontFamily: "var(--font-telugu), serif", fontSize: 26, fontWeight: 600, color: "var(--color-black-stone)", margin: 0 }}>
            {locale === "en" ? "Universal Sacred Search" : "సమగ్ర ఆలయ శోధన"}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--color-soft-stone)" }}>
            {locale === "en"
              ? "Search the living temple atlas — documented kshetras, districts, and sacred pilgrimage traditions."
              : "పవిత్ర క్షేత్రాలు, జిల్లాలు మరియు సంప్రదాయాలను శోధించండి."}
          </p>
        </div>

        {/* Quick Suggestion Chips */}
        {!query && (
          <div style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "var(--color-soft-stone)", fontWeight: 500 }}>
              {locale === "en" ? "Popular Searches:" : "ప్రముఖ శోధనలు:"}
            </span>
            {["Tirupati", "Srisailam", "Lepakshi", "Simhachalam", "Draksharamam", "Ahobilam", "Kalahasti"].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                style={{
                  background: "var(--color-jasmine-raised)",
                  border: "1px solid var(--color-light-sandalwood)",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 12,
                  color: "var(--color-black-stone)",
                  cursor: "pointer",
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
        {/* Search Input Box */}
        <div
          style={{
            position: "relative",
            marginBottom: 24,
            boxShadow: "0 4px 16px rgba(51, 40, 32, 0.06)",
            borderRadius: 8,
          }}
        >
          <SearchIcon
            size={20}
            color="var(--color-aged-brass)"
            style={{
              position: "absolute",
              left: 18,
              top: "50%",
              transform: "translateY(-50%)",
            }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === "en"
                ? "Search temples, deities, districts, rivers, or architectural styles (e.g. Narasimha, Tirupati, Pancharama)..."
                : "ఆలయాలు, దేవుళ్లు, జిల్లాలు లేదా శిల్పకళా రీతుల కోసం వెతకండి..."
            }
            autoFocus
            style={{
              width: "100%",
              padding: "16px 48px 16px 50px",
              fontSize: 16,
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 8,
              color: "var(--color-black-stone)",
              boxSizing: "border-box",
            }}
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              style={{
                position: "absolute",
                right: 16,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "var(--color-soft-stone)",
                cursor: "pointer",
                padding: 4,
              }}
              aria-label="Clear search input"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 28,
            paddingBottom: 16,
            borderBottom: "1px solid var(--color-light-sandalwood)",
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--color-aged-brass)", textTransform: "uppercase" }}>
            Filter:
          </span>

          {(["all", "temple", "district", "route"] as const).map((t) => (
            <button
              key={t}
              onClick={() => handleTypeChange(t)}
              aria-pressed={selectedType === t}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 12.5,
                fontWeight: 600,
                border: selectedType === t ? "2px solid var(--color-kumkum)" : "1px solid var(--color-light-sandalwood)",
                background: selectedType === t ? "var(--color-kumkum)" : "var(--color-jasmine-raised)",
                color: selectedType === t ? "#fff" : "var(--color-black-stone)",
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {selectedType === t ? "✓ " : ""}
              {t === "all" ? "All Results" : t === "temple" ? "Temples" : t === "district" ? "Districts" : "Routes"}
            </button>
          ))}

          <span style={{ color: "var(--color-sandalwood)" }}>|</span>

          {(["all", "Hill", "River", "Coast", "Town", "Forest"] as const).map((s) => (
            <button
              key={s}
              onClick={() => handleSettingChange(s)}
              aria-pressed={selectedSetting === s}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 500,
                border: selectedSetting === s ? "2px solid var(--color-aged-brass)" : "1px solid var(--color-light-sandalwood)",
                background: selectedSetting === s ? "var(--color-aged-brass)" : "var(--color-jasmine-raised)",
                color: selectedSetting === s ? "#fff" : "var(--color-soft-stone)",
                cursor: "pointer",
              }}
            >
              {selectedSetting === s ? "✓ " : ""}
              {s === "all" ? "All Settings" : `${s} Setting`}
            </button>
          ))}
        </div>

        {/* Live authority banner (P0-01) */}
        {liveError && <div style={{ marginBottom: 12, padding: "8px 12px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 6, fontSize: 12, color: "#92400e" }}>{liveError}</div>}
        {liveResults !== null && !liveError && <div style={{ marginBottom: 12, fontSize: 11, color: "var(--color-soft-stone)" }}>Live results from <code>/api/v1/search</code> — published revisions only.</div>}
        {/* Results Header */}
        <div role="status" aria-live="polite" aria-atomic="true" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-soft-stone)" }}>
            Found <strong>{filteredResults.length}</strong> matching sacred {filteredResults.length === 1 ? "place" : "places"}
          </span>
        </div>

        {/* Results List */}
        {filteredResults.length === 0 ? (
          query.trim() === "" && selectedType === "all" && selectedSetting === "all" ? (
            // idle state
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
              }}
            >
              <Landmark size={32} color="var(--color-aged-brass)" style={{ margin: "0 auto 12px" }} />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                Start typing to explore
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                Start typing to explore sacred places — 1 character shows up to 6 autocomplete suggestions with highlights.
              </p>
              <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: "8px 0 0" }}>
                Try searching for deities, districts, rivers, or architectural styles.
              </p>
            </div>
          ) : query.trim() === "" ? (
            // zero results due to filters
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
              }}
            >
              <Landmark size={32} color="var(--color-aged-brass)" style={{ margin: "0 auto 12px" }} />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                No results with these filters
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                No results with these filters — try adjusting type or setting.
              </p>
              <button
                onClick={clearAllFilters}
                style={{
                  marginTop: 16,
                  padding: "8px 16px",
                  background: "var(--color-kumkum)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            // no-match due to query
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
              }}
            >
              <Landmark size={32} color="var(--color-aged-brass)" style={{ margin: "0 auto 12px" }} />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                No matches for &quot;{query}&quot;
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                No matches for &quot;{query}&quot; — Try another spelling, locality, deity, or district. Try transliteration.
              </p>
              <button
                onClick={clearAllFilters}
                style={{
                  marginTop: 16,
                  padding: "8px 16px",
                  background: "var(--color-kumkum)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Clear search
              </button>
            </div>
          )
        ) : (
          <div role="list" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {filteredResults.map((item) => {
              const Icon = item.type === "temple" ? Landmark : item.type === "district" ? MapPin : RouteIcon;
              const typeBadgeColor =
                item.type === "temple"
                  ? "var(--color-kumkum)"
                  : item.type === "district"
                  ? "var(--color-aged-brass)"
                  : "#0284c7";

              return (
                <Link
                  key={`${item.type}-${item.id}`}
                  href={item.url}
                  role="listitem"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    padding: "16px 20px",
                    background: "var(--color-jasmine-raised)",
                    border: "1px solid var(--color-light-sandalwood)",
                    borderRadius: 8,
                    textDecoration: "none",
                    color: "inherit",
                    boxShadow: "0 2px 6px rgba(51, 40, 32, 0.02)",
                    transition: "transform 0.15s ease, border-color 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 6,
                        background: "var(--color-pale-sandalwood)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: typeBadgeColor,
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      <Icon size={18} />
                    </div>

                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "var(--color-pale-sandalwood)",
                            color: typeBadgeColor,
                          }}
                        >
                          {item.type}
                        </span>

                        {item.type === "temple" && item.evidenceTier === "community_attributed" && (
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: "#fef3c7",
                              color: "#92400e",
                            }}
                          >
                            {locale === "en" ? "Community" : "సంఘ-ఆధారిత"}
                          </span>
                        )}

                        <strong style={{ fontSize: 16, color: "var(--color-black-stone)" }}>
                          {item.titleEn}
                        </strong>

                        {item.titleTe && (
                          <span style={{ fontFamily: "var(--font-telugu), serif", fontSize: 13, color: "var(--color-kumkum)" }}>
                            ({item.titleTe})
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: 13, color: "var(--color-soft-stone)", margin: 0, lineHeight: 1.4 }}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div style={{ color: "var(--color-soft-stone)", display: "flex", alignItems: "center" }}>
                    <ArrowRight size={16} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Loading Dvara search...</div>}>
      <SearchContent />
    </Suspense>
  );
}

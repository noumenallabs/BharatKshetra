"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search as SearchIcon,
  MapPin,
  Map as MapIcon,
  Landmark,
  Route as RouteIcon,
  ArrowRight,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  normaliseKind,
  searchResultHref,
  searchResultMapHref,
} from "@/lib/search/result-href";

type ResultType = "temple" | "district" | "route" | "state";
type TypeFilter = "all" | "temple" | "district" | "route";

interface SearchResult {
  type: ResultType;
  id: string;
  slug: string;
  titleEn: string;
  titleTe?: string | null;
  subtitle: string;
  districtName?: string;
  deity?: string;
  setting?: string;
  settings?: string[];
  evidenceTier?: string;
  url: string;
  mapUrl: string | null;
}

interface ApiRouteSummary {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  stopCount: number;
}

interface ApiSearchItem {
  id: string;
  kind?: string;
  slug: string;
  title?: string;
  titleEn?: string;
  titleTe?: string | null;
  subtitle?: string;
  districtName?: string;
  districtSlug?: string;
  stateSlug?: string;
  deity?: string;
  setting?: string;
  settings?: string[];
  evidenceTier?: string;
}

const SETTING_OPTIONS = [
  { value: "all", label: "All Settings" },
  { value: "hill", label: "Hill Setting" },
  { value: "river", label: "River Setting" },
  { value: "coast", label: "Coast Setting" },
  { value: "town", label: "Town Setting" },
  { value: "forest", label: "Forest Setting" },
] as const;

const SETTING_LABELS: Record<string, string> = {
  hill: "Hill Setting",
  river: "River Setting",
  coast: "Coast Setting",
  town: "Town Setting",
  forest: "Forest Setting",
  cave: "Cave Setting",
  island: "Island Setting",
  rural: "Rural Setting",
};

function formatSettingBadge(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (SETTING_LABELS[key]) return SETTING_LABELS[key];
  if (!key) return "";
  return `${key.charAt(0).toUpperCase()}${key.slice(1)} Setting`;
}

function normalizeSettingParam(raw: string | null): string {
  if (!raw) return "all";
  const normalized = raw.trim().toLowerCase();
  return normalized || "all";
}

function normalizeTypeParam(raw: string | null): TypeFilter {
  const normalized = (raw || "").trim().toLowerCase();
  if (normalized === "temple" || normalized === "district" || normalized === "route") {
    return normalized;
  }
  if (normalized === "circuit") return "route";
  return "all";
}

function mapApiItems(items: ApiSearchItem[]): SearchResult[] {
  // Every result opens its own page (spec 8.7); a hit with no page is left out.
  return items.flatMap((it) => {
    const kind = normaliseKind(it.kind);
    const url = searchResultHref({ kind, slug: it.slug, stateSlug: it.stateSlug });
    if (!url) return [];
    const mapUrl = searchResultMapHref({ kind, slug: it.slug, stateSlug: it.stateSlug });
    const type: ResultType =
      kind === "circuit"
        ? "route"
        : kind === "temple"
          ? "temple"
          : kind === "state"
            ? "state"
            : "district";
    return [
      {
        type,
        id: it.id,
        slug: it.slug,
        titleEn: it.title ?? it.titleEn ?? it.slug,
        titleTe: it.titleTe ?? null,
        subtitle: it.subtitle ?? it.districtName ?? "",
        districtName: it.districtName,
        deity: it.deity,
        setting: it.setting,
        settings: Array.isArray(it.settings) ? it.settings : undefined,
        evidenceTier: it.evidenceTier,
        url,
        mapUrl,
      },
    ];
  });
}

// Published circuits from the public routes API (its default scope is Andhra Pradesh,
// where every circuit is published today). Circuits open at /circuits/[slug].
function useRouteSearchItems(): SearchResult[] {
  const [items, setItems] = useState<SearchResult[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/routes", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { items?: ApiRouteSummary[] } | null) => {
        if (cancelled || !j?.items) return;
        setItems(
          j.items.map((r) => ({
            type: "route",
            id: r.id,
            slug: r.slug,
            titleEn: r.title.en,
            titleTe: r.title.te,
            subtitle: `${r.theme} · ${r.geographicSpan} (${r.stopCount} shrines)`,
            url: `/circuits/${r.slug}`,
            mapUrl: `/?c=${r.slug}`,
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return items;
}

function buildSearchApiUrl(params: {
  q: string;
  locale: string;
  type: TypeFilter;
  setting: string;
  cursor?: string | null;
}): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  sp.set("limit", "20");
  sp.set("locale", params.locale);
  if (params.type !== "all") sp.set("type", params.type);
  if (params.setting !== "all") sp.set("setting", params.setting.toLowerCase());
  if (params.cursor) sp.set("cursor", params.cursor);
  return `/api/v1/search?${sp.toString()}`;
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language: locale } = useLanguage();
  const initialQuery = searchParams.get("q") || "";
  const initialType = normalizeTypeParam(searchParams.get("type"));
  const initialSetting = normalizeSettingParam(searchParams.get("setting"));

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<TypeFilter>(initialType);
  const [selectedSetting, setSelectedSetting] = useState<string>(initialSetting);
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const routeSearchItems = useRouteSearchItems();

  useEffect(() => {
    const q = query.trim();
    const hasSetting = selectedSetting !== "all";
    if (q.length < 1 && !hasSetting) {
      setLiveResults(null);
      setNextCursor(null);
      setIsLoading(false);
      setLiveError(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setIsLoading(true);
      const url = buildSearchApiUrl({
        q,
        locale,
        type: selectedType,
        setting: selectedSetting,
      });
      fetch(url, {
        signal: ctrl.signal,
        headers: { "x-request-id": crypto.randomUUID() },
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`))))
        .then((j) => {
          const items = (j?.data ?? j?.results ?? []) as ApiSearchItem[];
          setLiveResults(mapApiItems(items));
          setNextCursor(typeof j?.nextCursor === "string" && j.nextCursor.length > 0 ? j.nextCursor : null);
          setLiveError(null);
          setIsLoading(false);
        })
        .catch((e) => {
          if (e.name !== "AbortError") {
            setLiveResults([]);
            setNextCursor(null);
            setLiveError("Live catalog unavailable — please try again.");
            setIsLoading(false);
          }
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, locale, selectedType, selectedSetting]);

  const handleLoadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return;
    const q = query.trim();
    setIsLoadingMore(true);
    const url = buildSearchApiUrl({
      q,
      locale,
      type: selectedType,
      setting: selectedSetting,
      cursor: nextCursor,
    });
    fetch(url, {
      headers: { "x-request-id": crypto.randomUUID() },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`))))
      .then((j) => {
        const items = (j?.data ?? j?.results ?? []) as ApiSearchItem[];
        const mapped = mapApiItems(items);
        setLiveResults((prev) => {
          const existing = prev ?? [];
          const seen = new Set(existing.map((item) => `${item.type}-${item.id}`));
          const appended = mapped.filter((item) => !seen.has(`${item.type}-${item.id}`));
          return [...existing, ...appended];
        });
        setNextCursor(typeof j?.nextCursor === "string" && j.nextCursor.length > 0 ? j.nextCursor : null);
        setLiveError(null);
      })
      .catch(() => {
        setLiveError("Could not load more results — please try again.");
      })
      .finally(() => {
        setIsLoadingMore(false);
      });
  }, [nextCursor, isLoadingMore, query, locale, selectedType, selectedSetting]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null && q !== query) {
      setQuery(q);
    }
    const t = normalizeTypeParam(searchParams.get("type"));
    if (searchParams.has("type") && t !== selectedType) {
      setSelectedType(t);
    }
    const s = normalizeSettingParam(searchParams.get("setting"));
    if (searchParams.has("setting") && s !== selectedSetting) {
      setSelectedSetting(s);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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

  const handleTypeChange = (t: TypeFilter) => {
    setSelectedType(t);
    buildAndPushParams({ type: t });
  };

  const handleSettingChange = (s: string) => {
    const normalized = s.toLowerCase();
    setSelectedSetting(normalized);
    buildAndPushParams({ setting: normalized });
  };

  const clearAllFilters = () => {
    setQuery("");
    setSelectedType("all");
    setSelectedSetting("all");
    setNextCursor(null);
    router.push("?", { scroll: false });
  };

  const displayedResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Preserve backend-ranked results as-is (no client-side substring or setting re-filtering).
    const combined: SearchResult[] = [...(liveResults ?? [])];

    // Append client-fetched curated pilgrimage routes only when no landscape setting filter is active
    // and routes are eligible for the current type filter.
    if (selectedSetting === "all" && (selectedType === "route" || (selectedType === "all" && q.length > 0))) {
      const existingRouteSlugs = new Set(combined.filter((i) => i.type === "route").map((i) => i.slug));
      for (const r of routeSearchItems) {
        if (existingRouteSlugs.has(r.slug)) continue;
        if (!q) {
          combined.push(r);
          continue;
        }
        const matchEn = r.titleEn.toLowerCase().includes(q);
        const matchTe = r.titleTe?.toLowerCase().includes(q) ?? false;
        const matchSub = r.subtitle.toLowerCase().includes(q);
        if (matchEn || matchTe || matchSub) {
          combined.push(r);
        }
      }
    }

    return combined;
  }, [liveResults, routeSearchItems, query, selectedType, selectedSetting]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      <div style={{ maxWidth: 840, margin: "0 auto", padding: "28px 20px 80px" }}>
        <div style={{ marginBottom: 20 }}>
          <h1
            style={{
              fontFamily: "var(--font-telugu), serif",
              fontSize: "clamp(22px, 4vw, 28px)",
              fontWeight: 600,
              color: "var(--color-black-stone)",
              margin: 0,
            }}
          >
            {locale === "en" ? "Universal Sacred Search" : "సమగ్ర ఆలయ శోధన"}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-soft-stone)" }}>
            {locale === "en"
              ? "Search the pan-India living temple atlas — documented kshetras, districts, and curated pilgrimage routes."
              : "పవిత్ర క్షేత్రాలు, జిల్లాలు మరియు యాత్రా పథాలను శోధించండి."}
          </p>
        </div>

        {/* Pan-India Popular Suggestion Chips */}
        {!query && selectedSetting === "all" && (
          <div style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "var(--color-soft-stone)", fontWeight: 500 }}>
              {locale === "en" ? "Popular Searches:" : "ప్రముఖ శోధనలు:"}
            </span>
            {["Tirupati", "Varanasi", "Madurai", "Srisailam", "Puri", "Kedarnath", "Hampi"].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                style={{
                  background: "var(--color-jasmine-raised)",
                  border: "1px solid var(--color-light-sandalwood)",
                  borderRadius: 999,
                  padding: "6px 12px",
                  fontSize: 12.5,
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
            marginBottom: 20,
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
                ? "Search temples, deities, districts, or pilgrimage routes (e.g. Shiva, Tirupati, Pancharama)..."
                : "ఆలయాలు, దేవుళ్లు, జిల్లాలు లేదా యాత్రా పథాల కోసం వెతకండి..."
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
              type="button"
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
            marginBottom: 20,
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
              type="button"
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

          <span style={{ color: "var(--color-sandalwood)" }} aria-hidden="true">
            |
          </span>

          {SETTING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleSettingChange(opt.value)}
              aria-pressed={selectedSetting === opt.value}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 500,
                border:
                  selectedSetting === opt.value
                    ? "2px solid var(--color-aged-brass)"
                    : "1px solid var(--color-light-sandalwood)",
                background: selectedSetting === opt.value ? "var(--color-aged-brass)" : "var(--color-jasmine-raised)",
                color: selectedSetting === opt.value ? "#fff" : "var(--color-soft-stone)",
                cursor: "pointer",
              }}
            >
              {selectedSetting === opt.value ? "✓ " : ""}
              {opt.label}
            </button>
          ))}
        </div>

        {liveError && (
          <div
            style={{
              marginBottom: 12,
              padding: "8px 12px",
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: 6,
              fontSize: 12,
              color: "#92400e",
            }}
          >
            {liveError}
          </div>
        )}

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
        >
          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--color-soft-stone)" }}>
            {isLoading && displayedResults.length === 0 ? (
              locale === "en" ? (
                "Searching catalog…"
              ) : (
                "శోధిస్తోంది…"
              )
            ) : (
              <>
                Showing <strong style={{ color: "var(--color-black-stone)" }}>{displayedResults.length}</strong>{" "}
                matching {displayedResults.length === 1 ? "result" : "results"}
                {nextCursor ? "+" : ""}
              </>
            )}
          </span>
        </div>

        {displayedResults.length === 0 ? (
          isLoading ? (
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
                color: "var(--color-soft-stone)",
              }}
            >
              {locale === "en" ? "Searching sacred places…" : "పవిత్ర క్షేత్రాల కోసం శోధిస్తోంది…"}
            </div>
          ) : query.trim() === "" && selectedType === "all" && selectedSetting === "all" ? (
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
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>Start typing to explore</h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                Search across 33,000+ documented temples, districts, and curated pilgrimage routes.
              </p>
            </div>
          ) : query.trim() === "" ? (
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
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>No results with these filters</h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                Try entering a search term or clearing the active type and landscape filters.
              </p>
              <button
                type="button"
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
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>No matches for &quot;{query}&quot;</h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                Try another spelling, locality, deity, or district name.
              </p>
              <button
                type="button"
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
          <>
            <div role="list" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {displayedResults.map((item) => {
                const Icon =
                  item.type === "temple"
                    ? Landmark
                    : item.type === "state"
                      ? MapIcon
                      : item.type === "district"
                        ? MapPin
                        : RouteIcon;

                const iconColor =
                  item.type === "temple"
                    ? "var(--color-aged-brass)"
                    : item.type === "state"
                      ? "#214346"
                      : item.type === "district"
                        ? "var(--color-aged-brass)"
                        : "#0369a1";

                const typeBadgeStyle =
                  item.type === "temple"
                    ? { background: "var(--color-bk-verm-soft)", color: "var(--color-kumkum)" }
                    : item.type === "state"
                      ? { background: "#c5e9ed", color: "#214346" }
                      : item.type === "district"
                        ? { background: "var(--color-pale-sandalwood)", color: "var(--color-aged-brass)" }
                        : { background: "#e0f2fe", color: "#0369a1" };

                const settingLabel =
                  item.type === "temple" && item.setting ? formatSettingBadge(item.setting) : "";

                const subtitleParts = [item.subtitle];
                if (
                  item.type === "temple" &&
                  item.deity &&
                  !item.subtitle.toLowerCase().includes(item.deity.toLowerCase())
                ) {
                  subtitleParts.push(item.deity);
                }
                const fullSubtitle = subtitleParts.filter(Boolean).join(" • ");

                return (
                  <article
                    key={`${item.type}-${item.id}`}
                    role="listitem"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    style={{
                      padding: "18px 20px",
                      background: "var(--color-jasmine-raised)",
                      border: "1px solid var(--color-light-sandalwood)",
                      borderRadius: 10,
                      boxShadow: "0 2px 8px rgba(35, 31, 32, 0.04)",
                    }}
                  >
                    <Link
                      href={item.url}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 14,
                        textDecoration: "none",
                        color: "inherit",
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 8,
                          background: "var(--color-pale-sandalwood)",
                          border: "1px solid var(--color-light-sandalwood)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: iconColor,
                          flexShrink: 0,
                          marginTop: 2,
                        }}
                      >
                        <Icon size={20} />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, flexWrap: "wrap" }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.06em",
                              padding: "2px 7px",
                              borderRadius: 4,
                              ...typeBadgeStyle,
                            }}
                          >
                            {item.type}
                          </span>

                          {settingLabel && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: "2px 8px",
                                borderRadius: 4,
                                background: "var(--color-status-unverified-wash)",
                                color: "var(--color-aged-brass)",
                              }}
                            >
                              {settingLabel}
                            </span>
                          )}

                          {item.type === "temple" && item.evidenceTier === "community_attributed" && (
                            <span
                              style={{
                                fontSize: 9.5,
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
                        </div>

                        <h2
                          style={{
                            fontFamily: "var(--font-display)",
                            fontSize: 18,
                            fontWeight: 600,
                            color: "var(--color-black-stone)",
                            margin: 0,
                            lineHeight: 1.35,
                          }}
                        >
                          {item.titleEn}
                          {item.titleTe && (
                            <span
                              style={{
                                fontFamily: "var(--font-telugu), serif",
                                fontSize: 14,
                                fontWeight: 400,
                                color: item.type === "state" ? "#214346" : "var(--color-kumkum)",
                                marginLeft: 6,
                              }}
                            >
                              ({item.titleTe})
                            </span>
                          )}
                        </h2>

                        {fullSubtitle && (
                          <p
                            style={{
                              fontSize: 13.5,
                              color: "var(--color-soft-stone)",
                              margin: "4px 0 0",
                              lineHeight: 1.4,
                            }}
                          >
                            {fullSubtitle}
                          </p>
                        )}
                      </div>
                    </Link>

                    {item.mapUrl && (
                      <div style={{ flexShrink: 0 }}>
                        <Link
                          href={item.mapUrl}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "8px 13px",
                            borderRadius: 8,
                            border: "1px solid var(--color-light-sandalwood)",
                            background: "var(--color-jasmine-raised)",
                            color: "var(--color-black-stone)",
                            fontSize: 12.5,
                            fontWeight: 600,
                            textDecoration: "none",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <MapPin size={15} color="var(--color-aged-brass)" />
                          <span>{locale === "en" ? "Show on map" : "మ్యాప్‌లో చూడండి"}</span>
                          <ArrowRight size={14} color="var(--color-soft-stone)" />
                        </Link>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {nextCursor && (
              <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  style={{
                    padding: "10px 24px",
                    borderRadius: 8,
                    border: "1px solid var(--color-light-sandalwood)",
                    background: "var(--color-jasmine-raised)",
                    color: "var(--color-black-stone)",
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: "0 2px 8px rgba(35, 31, 32, 0.04)",
                    cursor: isLoadingMore ? "wait" : "pointer",
                    opacity: isLoadingMore ? 0.7 : 1,
                  }}
                >
                  {isLoadingMore
                    ? locale === "en"
                      ? "Loading more results…"
                      : "మరిన్ని ఫలితాలు లోడ్ అవుతున్నాయి…"
                    : locale === "en"
                      ? "Load more results"
                      : "మరిన్ని ఫలితాలు చూపించు"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Loading Bharat Kshetra search…</div>}>
      <SearchContent />
    </Suspense>
  );
}

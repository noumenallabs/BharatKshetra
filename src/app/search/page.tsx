"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Search as SearchIcon, Landmark, ChevronRight, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  filterSearchResults,
  mapApiSearchItems,
  type RawApiSearchItem,
  type SearchResult,
  type SearchResultType,
  type SearchTypeFilter,
} from "@/lib/search/search-page-helpers";

const VALID_TYPES: readonly SearchTypeFilter[] = [
  "all",
  "temple",
  "district",
  "state",
  "route",
];

const LANDSCAPE_SETTINGS = [
  "all",
  "Hill",
  "River",
  "Coast",
  "Town",
  "Forest",
] as const;

const PAGE_SIZE = 20;

interface ApiRouteSummary {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  stopCount: number;
}

interface SearchApiResponse {
  query?: string;
  results?: RawApiSearchItem[];
  data?: RawApiSearchItem[];
  nextCursor?: string | null;
  totalCount?: number;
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
          })),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return items;
}

function getTypeBadgeStyle(type: SearchResultType): {
  background: string;
  color: string;
  label: string;
} {
  switch (type) {
    case "temple":
      return {
        background: "var(--color-bk-verm-soft)",
        color: "var(--color-kumkum)",
        label: "TEMPLE",
      };
    case "state":
      return {
        background:
          "color-mix(in srgb, var(--bk-river) 22%, var(--bk-paper-raised))",
        color: "var(--bk-water-label)",
        label: "STATE",
      };
    case "district":
      return {
        background: "var(--bk-turmeric-wash)",
        color: "var(--color-aged-brass)",
        label: "DISTRICT",
      };
    case "route":
      return {
        background: "#e0f2fe",
        color: "#0369a1",
        label: "ROUTE",
      };
  }
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language: locale } = useLanguage();
  const initialQuery = searchParams.get("q") || "";
  const rawInitialType = searchParams.get("type") as SearchTypeFilter | null;
  const initialType: SearchTypeFilter =
    rawInitialType && VALID_TYPES.includes(rawInitialType)
      ? rawInitialType
      : "all";
  const initialSetting = searchParams.get("setting") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] =
    useState<SearchTypeFilter>(initialType);
  const [selectedSetting, setSelectedSetting] =
    useState<string>(initialSetting);
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const loadMoreCtrlRef = useRef<AbortController | null>(null);
  const routeSearchItems = useRouteSearchItems();

  useEffect(() => {
    const q = query.trim();
    if (loadMoreCtrlRef.current) {
      loadMoreCtrlRef.current.abort();
      loadMoreCtrlRef.current = null;
    }
    setIsLoadingMore(false);

    if (q.length < 1) {
      setLiveResults(null);
      setNextCursor(null);
      setTotalCount(null);
      setLiveError(null);
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(
        `/api/v1/search?q=${encodeURIComponent(q)}&limit=${PAGE_SIZE}&locale=${locale}`,
        {
          signal: ctrl.signal,
          headers: { "x-request-id": crypto.randomUUID() },
        },
      )
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)),
        )
        .then((j: SearchApiResponse) => {
          const items = j?.results ?? j?.data ?? [];
          const mapped = mapApiSearchItems(items);
          setLiveResults(mapped);
          setNextCursor(j?.nextCursor ?? null);
          setTotalCount(
            typeof j?.totalCount === "number" ? j.totalCount : mapped.length,
          );
          setLiveError(null);
        })
        .catch((e) => {
          if (e.name !== "AbortError") {
            setLiveResults([]);
            setNextCursor(null);
            setTotalCount(null);
            setLiveError("Live catalog unavailable — please try again.");
          }
        });
    }, 250);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, locale]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null && q !== query) {
      setQuery(q);
    }
    const t = searchParams.get("type") as SearchTypeFilter | null;
    if (t && t !== selectedType && VALID_TYPES.includes(t)) {
      setSelectedType(t);
    }
    const s = searchParams.get("setting");
    if (s !== null && s !== selectedSetting) {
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
        router.replace(queryString ? `?${queryString}` : "?", {
          scroll: false,
        });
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

  const handleTypeChange = (t: SearchTypeFilter) => {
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

  const handleLoadMore = async () => {
    const q = query.trim();
    if (!q || !nextCursor || isLoadingMore) return;

    const ctrl = new AbortController();
    loadMoreCtrlRef.current = ctrl;
    setIsLoadingMore(true);

    try {
      const res = await fetch(
        `/api/v1/search?q=${encodeURIComponent(q)}&limit=${PAGE_SIZE}&cursor=${encodeURIComponent(nextCursor)}&locale=${locale}`,
        {
          signal: ctrl.signal,
          headers: { "x-request-id": crypto.randomUUID() },
        },
      );
      if (!res.ok) {
        throw new Error(`search ${res.status}`);
      }
      const j = (await res.json()) as SearchApiResponse;
      const mapped = mapApiSearchItems(j?.results ?? j?.data ?? []);
      setLiveResults((prev) => {
        const existing = prev ?? [];
        const seen = new Set(existing.map((item) => `${item.type}-${item.id}`));
        const nextItems = mapped.filter(
          (item) => !seen.has(`${item.type}-${item.id}`),
        );
        return [...existing, ...nextItems];
      });
      setNextCursor(j?.nextCursor ?? null);
      if (typeof j?.totalCount === "number") {
        setTotalCount(j.totalCount);
      }
      setLiveError(null);
    } catch (e: unknown) {
      if (!(e instanceof Error && e.name === "AbortError")) {
        setLiveError("Could not load more results — please try again.");
      }
    } finally {
      if (loadMoreCtrlRef.current === ctrl) {
        loadMoreCtrlRef.current = null;
      }
      setIsLoadingMore(false);
    }
  };

  const filteredResults = useMemo(
    () =>
      filterSearchResults(liveResults, routeSearchItems, {
        query,
        selectedType,
        selectedSetting,
      }),
    [liveResults, routeSearchItems, query, selectedType, selectedSetting],
  );

  const loadedCount = liveResults?.length ?? 0;
  const hasActiveClientFilter =
    selectedType !== "all" || selectedSetting !== "all";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-jasmine-canvas)",
        fontFamily: "var(--font-sans)",
        color: "var(--color-black-stone)",
      }}
    >
      <div
        style={{
          maxWidth: 840,
          margin: "0 auto",
          padding: "36px 24px 80px",
        }}
      >
        <div style={{ marginBottom: 24 }}>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(26px, 4vw, 34px)",
              fontWeight: 600,
              color: "var(--color-black-stone)",
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            {locale === "en" ? "Universal Sacred Search" : "సమగ్ర ఆలయ శోధన"}
          </h1>
          <p
            style={{
              margin: "8px 0 0",
              fontSize: 14.5,
              color: "var(--color-soft-stone)",
              maxWidth: "65ch",
              lineHeight: 1.5,
            }}
          >
            {locale === "en"
              ? "Search the pan-India living temple atlas: documented kshetras, districts, states, and curated pilgrimage routes."
              : "పవిత్ర క్షేత్రాలు, జిల్లాలు, రాష్ట్రాలు మరియు యాత్రా పథాలను శోధించండి."}
          </p>
        </div>

        {/* Pan-India Popular Suggestion Chips */}
        {!query && (
          <div
            style={{
              marginBottom: 20,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: "var(--color-soft-stone)",
                fontWeight: 500,
              }}
            >
              {locale === "en" ? "Popular Searches:" : "ప్రముఖ శోధనలు:"}
            </span>
            {[
              "Tirupati",
              "Varanasi",
              "Madurai",
              "Srisailam",
              "Puri",
              "Kedarnath",
              "Hampi",
            ].map((tag) => (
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
            boxShadow: "0 2px 12px rgba(51, 40, 32, 0.04)",
            borderRadius: 6,
          }}
        >
          <SearchIcon
            size={19}
            color="var(--color-soft-stone)"
            style={{
              position: "absolute",
              left: 16,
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
                ? "Search temples, deities, districts, states, or pilgrimage routes (e.g. Shiva, Tirupati, Andhra)..."
                : "ఆలయాలు, దేవుళ్లు, జిల్లాలు, రాష్ట్రాలు లేదా యాత్రా పథాల కోసం వెతకండి..."
            }
            aria-label="Search temples, districts, states, or routes"
            autoFocus
            style={{
              width: "100%",
              padding: "14px 48px 14px 46px",
              fontSize: 15.5,
              background: "var(--color-jasmine-raised)",
              border: "1px solid var(--color-light-sandalwood)",
              borderRadius: 6,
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
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "var(--color-soft-stone)",
                cursor: "pointer",
                padding: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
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
            marginBottom: 22,
            paddingBottom: 18,
            borderBottom: "1px solid var(--color-light-sandalwood)",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: "var(--color-soft-stone)",
              textTransform: "uppercase",
              marginRight: 4,
            }}
          >
            Filter:
          </span>

          {VALID_TYPES.map((t) => {
            const active = selectedType === t;
            const label =
              t === "all"
                ? "All Results"
                : t === "temple"
                  ? "Temples"
                  : t === "district"
                    ? "Districts"
                    : t === "state"
                      ? "States"
                      : "Routes";
            return (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                aria-pressed={active}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 500,
                  border: active
                    ? "1px solid var(--color-kumkum)"
                    : "1px solid var(--color-light-sandalwood)",
                  background: active
                    ? "var(--color-kumkum)"
                    : "var(--color-jasmine-raised)",
                  color: active ? "#fff" : "var(--color-soft-stone)",
                  cursor: "pointer",
                }}
              >
                {active ? "✓ " : ""}
                {label}
              </button>
            );
          })}

          <span
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: 1,
              height: 20,
              background: "var(--color-light-sandalwood)",
              margin: "0 4px",
            }}
          />

          {LANDSCAPE_SETTINGS.map((s) => {
            const active = selectedSetting === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => handleSettingChange(s)}
                aria-pressed={active}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 500,
                  border: active
                    ? "1px solid var(--color-aged-brass)"
                    : "1px solid var(--color-light-sandalwood)",
                  background: active
                    ? "var(--color-aged-brass)"
                    : "var(--color-jasmine-raised)",
                  color: active ? "#fff" : "var(--color-soft-stone)",
                  cursor: "pointer",
                }}
              >
                {active ? "✓ " : ""}
                {s === "all" ? "All Settings" : `${s} Setting`}
              </button>
            );
          })}
        </div>

        {liveError && (
          <div
            style={{
              marginBottom: 14,
              padding: "10px 14px",
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: 6,
              fontSize: 13,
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
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <span
            style={{
              fontSize: 13.5,
              color: "var(--color-soft-stone)",
            }}
          >
            {query.trim() && totalCount !== null ? (
              hasActiveClientFilter ? (
                <>
                  Showing <strong>{filteredResults.length}</strong> matching{" "}
                  {filteredResults.length === 1 ? "result" : "results"} (
                  {loadedCount} of {totalCount} loaded)
                </>
              ) : (
                <>
                  Showing <strong>{filteredResults.length}</strong> of{" "}
                  <strong>{totalCount}</strong> matching{" "}
                  {totalCount === 1 ? "result" : "results"}
                </>
              )
            ) : (
              <>
                Found <strong>{filteredResults.length}</strong> matching{" "}
                {filteredResults.length === 1 ? "result" : "results"}
              </>
            )}
          </span>
        </div>

        {filteredResults.length === 0 ? (
          query.trim() === "" &&
          selectedType === "all" &&
          selectedSetting === "all" ? (
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                borderRadius: 8,
              }}
            >
              <Landmark
                size={32}
                color="var(--color-aged-brass)"
                style={{ margin: "0 auto 12px" }}
              />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                Start typing to explore
              </h3>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--color-soft-stone)",
                  margin: 0,
                }}
              >
                Search across 33,000+ documented temples, districts, states, and
                curated pilgrimage routes.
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
              <Landmark
                size={32}
                color="var(--color-aged-brass)"
                style={{ margin: "0 auto 12px" }}
              />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                No results with these filters
              </h3>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--color-soft-stone)",
                  margin: 0,
                }}
              >
                Try entering a search term or clearing the active type and
                landscape filters.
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
              <Landmark
                size={32}
                color="var(--color-aged-brass)"
                style={{ margin: "0 auto 12px" }}
              />
              <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                No matches for &quot;{query}&quot;
              </h3>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--color-soft-stone)",
                  margin: 0,
                }}
              >
                {hasActiveClientFilter
                  ? "Try clearing the active type or landscape setting filter, or load more results."
                  : "Try another spelling, locality, deity, state, or district name."}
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
          <div
            role="list"
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            {filteredResults.map((item) => {
              const badge = getTypeBadgeStyle(item.type);
              const settingTags =
                item.type === "temple"
                  ? item.settings && item.settings.length > 0
                    ? item.settings
                    : item.setting
                      ? [item.setting]
                      : []
                  : [];
              const hasTempleMeta =
                item.type === "temple" &&
                (Boolean(item.deity) || settingTags.length > 0);

              return (
                <div key={`${item.type}-${item.id}`} role="listitem">
                  <Link
                    href={item.url}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      padding: "20px 22px",
                      background: "var(--color-jasmine-raised)",
                      border: "1px solid var(--color-light-sandalwood)",
                      borderRadius: 10,
                      textDecoration: "none",
                      color: "inherit",
                      boxShadow: "0 1px 4px rgba(51, 40, 32, 0.03)",
                      transition:
                        "border-color 0.15s ease, box-shadow 0.15s ease",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                            padding: "2px 8px",
                            borderRadius: 4,
                            background: badge.background,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>

                        {item.type === "temple" &&
                          item.evidenceTier === "community_attributed" && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.05em",
                                padding: "2px 7px",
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
                          fontSize: 19,
                          fontWeight: 600,
                          color: "var(--color-black-stone)",
                          margin: 0,
                          lineHeight: 1.3,
                        }}
                      >
                        {item.titleEn}
                        {item.titleTe && item.titleTe !== item.titleEn && (
                          <span
                            style={{
                              fontFamily: "var(--font-telugu), serif",
                              fontWeight: 400,
                              fontSize: 16,
                              color: "var(--color-soft-stone)",
                              marginLeft: 6,
                            }}
                          >
                            ({item.titleTe})
                          </span>
                        )}
                      </h2>

                      {item.subtitle && (
                        <p
                          style={{
                            fontSize: 13.5,
                            color: "var(--color-soft-stone)",
                            margin: 0,
                            lineHeight: 1.4,
                          }}
                        >
                          {item.subtitle}
                        </p>
                      )}

                      {hasTempleMeta && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 8,
                            paddingTop: 4,
                          }}
                        >
                          {item.deity && (
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                letterSpacing: "0.02em",
                                padding: "3px 10px",
                                borderRadius: 6,
                                background: "var(--color-jasmine-canvas)",
                                color: "var(--color-soft-stone)",
                                border:
                                  "1px solid var(--color-light-sandalwood)",
                              }}
                            >
                              {locale === "en"
                                ? `Deity: ${item.deity}`
                                : `దైవం: ${item.deity}`}
                            </span>
                          )}
                          {settingTags.map((settingLabel) => (
                            <span
                              key={settingLabel}
                              style={{
                                fontSize: 11.5,
                                fontWeight: 600,
                                letterSpacing: "0.02em",
                                padding: "3px 10px",
                                borderRadius: 6,
                                background: "var(--color-jasmine-canvas)",
                                color: "var(--color-soft-stone)",
                                border:
                                  "1px solid var(--color-light-sandalwood)",
                              }}
                            >
                              {settingLabel}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        color: "var(--color-soft-stone)",
                        display: "flex",
                        alignItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <ChevronRight size={20} />
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {nextCursor && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              paddingTop: 28,
            }}
          >
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              style={{
                padding: "10px 24px",
                borderRadius: 6,
                background: "var(--color-jasmine-raised)",
                border: "1px solid var(--color-light-sandalwood)",
                fontSize: 14,
                fontWeight: 500,
                color: "var(--color-black-stone)",
                cursor: isLoadingMore ? "wait" : "pointer",
                opacity: isLoadingMore ? 0.65 : 1,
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
            {totalCount !== null && (
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  color: "var(--color-soft-stone)",
                }}
              >
                {loadedCount} of {totalCount} loaded
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: 40, textAlign: "center" }}>
          Loading Bharat Kshetra search…
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}

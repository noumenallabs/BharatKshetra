"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  Suspense,
} from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search as SearchIcon,
  MapPin,
  Map as MapIcon,
  Landmark,
  Route as RouteIcon,
  ArrowRight,
  Clock,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  resolveBilingualHeading,
  translateSetting,
  translateStateName,
  type TranslationKey,
} from "@/lib/i18n/dictionary";
import {
  normaliseKind,
  searchResultHref,
  searchResultMapHref,
} from "@/lib/search/result-href";
import {
  POPULAR_SEARCH_TERMS,
  QUICK_DISCOVERY_SHORTCUTS,
  TRADITION_FILTER_OPTIONS,
  type DiscoveryShortcut,
} from "@/lib/atlas/filter-options";
import {
  RECENT_SEARCHES_EVENT,
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
  type RecentSearchItem,
} from "@/lib/search/recent-searches";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";

type ResultType = "temple" | "district" | "route" | "state";
type TypeFilter = "all" | "temple" | "district" | "route";

interface SearchResult {
  type: ResultType;
  id: string;
  slug: string;
  titleEn: string;
  titleTe?: string | null;
  titleLocalLang?: string | null;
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
  titleLocal?: string | null;
  titleLocalLang?: string | null;
  subtitle?: string;
  districtName?: string;
  districtSlug?: string;
  stateSlug?: string;
  deity?: string;
  setting?: string;
  settings?: string[];
  evidenceTier?: string;
}

const SETTING_OPTIONS: ReadonlyArray<{
  value: string;
  labelKey: TranslationKey;
}> = [
  { value: "all", labelKey: "search_setting_all" },
  { value: "hill", labelKey: "search_setting_hill" },
  { value: "river", labelKey: "search_setting_river" },
  { value: "coast", labelKey: "search_setting_coast" },
  { value: "town", labelKey: "search_setting_town" },
  { value: "forest", labelKey: "search_setting_forest" },
];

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

function formatSettingBadge(raw: string, locale: "en" | "te"): string {
  if (locale === "te") {
    return translateSetting(raw, "te") ?? "";
  }
  const key = raw.trim().toLowerCase();
  if (SETTING_LABELS[key]) return SETTING_LABELS[key];
  if (!key) return "";
  return `${key.charAt(0).toUpperCase()}${key.slice(1)} Setting`;
}

interface StateOption {
  slug: string;
  nameEn: string;
}

function normalizeFilterParam(raw: string | null): string {
  if (!raw) return "all";
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized === "pan-india") return "all";
  return normalized;
}

function normalizeTypeParam(raw: string | null): TypeFilter {
  const normalized = (raw || "").trim().toLowerCase();
  if (
    normalized === "temple" ||
    normalized === "district" ||
    normalized === "route"
  ) {
    return normalized;
  }
  if (normalized === "circuit") return "route";
  return "all";
}

function mapApiItems(items: ApiSearchItem[]): SearchResult[] {
  // Every result opens its own page (spec 8.7); a hit with no page is left out.
  return items.flatMap((it) => {
    const kind = normaliseKind(it.kind);
    const url = searchResultHref({
      kind,
      slug: it.slug,
      stateSlug: it.stateSlug,
    });
    if (!url) return [];
    const mapUrl = searchResultMapHref({
      kind,
      slug: it.slug,
      stateSlug: it.stateSlug,
    });
    const type: ResultType =
      kind === "circuit"
        ? "route"
        : kind === "temple"
          ? "temple"
          : kind === "state"
            ? "state"
            : "district";
    const titleLocal = it.titleLocal ?? it.titleTe ?? null;
    const titleLocalLang =
      it.titleLocalLang ?? (titleLocal && it.titleTe ? "te" : null);
    return [
      {
        type,
        id: it.id,
        slug: it.slug,
        titleEn: it.title ?? it.titleEn ?? it.slug,
        titleTe: titleLocal,
        titleLocalLang,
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
function useRouteSearchItems(shrinesSuffix: string): SearchResult[] {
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
            subtitle: `${r.theme} · ${r.geographicSpan} (${r.stopCount} ${shrinesSuffix})`,
            url: `/circuits/${r.slug}`,
            mapUrl: `/?c=${r.slug}`,
          })),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shrinesSuffix]);
  return items;
}

function useStatesList(): StateOption[] {
  const [states, setStates] = useState<StateOption[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/states", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          j: {
            data?: Array<{
              slug?: string;
              name?: { en?: string };
              status?: string;
            }>;
          } | null,
        ) => {
          if (cancelled || !Array.isArray(j?.data)) return;
          const mapped: StateOption[] = [];
          for (const s of j.data) {
            if (!s.slug || !s.name?.en) continue;
            mapped.push({ slug: s.slug, nameEn: s.name.en });
          }
          setStates(mapped);
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return states;
}

function buildSearchApiUrl(params: {
  q: string;
  locale: string;
  type: TypeFilter;
  setting: string;
  tradition: string;
  state: string;
  cursor?: string | null;
}): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  sp.set("limit", "20");
  sp.set("locale", params.locale);
  if (params.type !== "all") sp.set("type", params.type);
  if (params.setting !== "all") sp.set("setting", params.setting.toLowerCase());
  if (params.tradition !== "all") {
    sp.set("tradition", params.tradition.toLowerCase());
  }
  if (params.state !== "all") sp.set("state", params.state.toLowerCase());
  if (params.cursor) sp.set("cursor", params.cursor);
  return `/api/v1/search?${sp.toString()}`;
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language: locale, t } = useLanguage();
  const initialQuery = searchParams.get("q") || "";
  const initialType = normalizeTypeParam(searchParams.get("type"));
  const initialSetting = normalizeFilterParam(searchParams.get("setting"));
  const initialTradition = normalizeFilterParam(searchParams.get("tradition"));
  const initialState = normalizeFilterParam(
    searchParams.get("state") || searchParams.get("stateSlug"),
  );

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<TypeFilter>(initialType);
  const [selectedSetting, setSelectedSetting] =
    useState<string>(initialSetting);
  const [selectedTradition, setSelectedTradition] =
    useState<string>(initialTradition);
  const [selectedState, setSelectedState] = useState<string>(initialState);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>([]);
  const [rawLiveResults, setLiveResults] = useState<SearchResult[] | null>(
    null,
  );
  const [rawNextCursor, setNextCursor] = useState<string | null>(null);
  const [rawIsLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [rawLiveError, setLiveError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const routeSearchItems = useRouteSearchItems(t("search_shrines_suffix"));
  const stateOptions = useStatesList();

  useEffect(() => {
    const syncRecents = () => setRecentSearches(loadRecentSearches());
    syncRecents();
    window.addEventListener(RECENT_SEARCHES_EVENT, syncRecents);
    window.addEventListener("storage", syncRecents);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_EVENT, syncRecents);
      window.removeEventListener("storage", syncRecents);
    };
  }, []);

  const hasSearchCriteria =
    query.trim().length >= 1 ||
    selectedSetting !== "all" ||
    selectedTradition !== "all" ||
    selectedState !== "all";

  useEffect(() => {
    if (!hasSearchCriteria) {
      return;
    }
    const q = query.trim();
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setIsLoading(true);
      const url = buildSearchApiUrl({
        q,
        locale,
        type: selectedType,
        setting: selectedSetting,
        tradition: selectedTradition,
        state: selectedState,
      });
      fetch(url, {
        signal: ctrl.signal,
        headers: { "x-request-id": crypto.randomUUID() },
      })
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)),
        )
        .then((j) => {
          const items = (j?.data ?? j?.results ?? []) as ApiSearchItem[];
          setLiveResults(mapApiItems(items));
          setNextCursor(
            typeof j?.nextCursor === "string" && j.nextCursor.length > 0
              ? j.nextCursor
              : null,
          );
          setLiveError(null);
          setIsLoading(false);
        })
        .catch((e) => {
          if (e.name !== "AbortError") {
            setLiveResults([]);
            setNextCursor(null);
            setLiveError(t("search_error_unavailable"));
            setIsLoading(false);
          }
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    query,
    locale,
    selectedType,
    selectedSetting,
    selectedTradition,
    selectedState,
    retryCount,
  ]);

  const liveResults = hasSearchCriteria ? rawLiveResults : null;
  const nextCursor = hasSearchCriteria ? rawNextCursor : null;
  const isLoading = hasSearchCriteria ? rawIsLoading : false;
  const liveError = hasSearchCriteria ? rawLiveError : null;

  const handleLoadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return;
    const q = query.trim();
    setIsLoadingMore(true);
    const url = buildSearchApiUrl({
      q,
      locale,
      type: selectedType,
      setting: selectedSetting,
      tradition: selectedTradition,
      state: selectedState,
      cursor: nextCursor,
    });
    fetch(url, {
      headers: { "x-request-id": crypto.randomUUID() },
    })
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)),
      )
      .then((j) => {
        const items = (j?.data ?? j?.results ?? []) as ApiSearchItem[];
        const mapped = mapApiItems(items);
        setLiveResults((prev) => {
          const existing = prev ?? [];
          const seen = new Set(
            existing.map((item) => `${item.type}-${item.id}`),
          );
          const appended = mapped.filter(
            (item) => !seen.has(`${item.type}-${item.id}`),
          );
          return [...existing, ...appended];
        });
        setNextCursor(
          typeof j?.nextCursor === "string" && j.nextCursor.length > 0
            ? j.nextCursor
            : null,
        );
        setLiveError(null);
      })
      .catch(() => {
        setLiveError(t("search_load_more_error"));
      })
      .finally(() => {
        setIsLoadingMore(false);
      });
  }, [
    nextCursor,
    isLoadingMore,
    query,
    locale,
    selectedType,
    selectedSetting,
    selectedTradition,
    selectedState,
  ]);

  const searchParamsKey = searchParams.toString();
  const [prevSearchParamsKey, setPrevSearchParamsKey] =
    useState(searchParamsKey);
  if (prevSearchParamsKey !== searchParamsKey) {
    setPrevSearchParamsKey(searchParamsKey);
    const q = searchParams.get("q");
    if (q !== null && q !== query) {
      setQuery(q);
    }
    const t = normalizeTypeParam(searchParams.get("type"));
    if (t !== selectedType) {
      setSelectedType(t);
    }
    const s = normalizeFilterParam(searchParams.get("setting"));
    if (s !== selectedSetting) {
      setSelectedSetting(s);
    }
    const tr = normalizeFilterParam(searchParams.get("tradition"));
    if (tr !== selectedTradition) {
      setSelectedTradition(tr);
    }
    const st = normalizeFilterParam(
      searchParams.get("state") || searchParams.get("stateSlug"),
    );
    if (st !== selectedState) {
      setSelectedState(st);
    }
  }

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

  const handleTypeChange = (t: TypeFilter) => {
    setSelectedType(t);
    buildAndPushParams({ type: t });
  };

  const handleSettingChange = (s: string) => {
    const normalized = s.toLowerCase();
    setSelectedSetting(normalized);
    buildAndPushParams({ setting: normalized });
  };

  const handleTraditionChange = (tr: string) => {
    const normalized = tr.toLowerCase();
    setSelectedTradition(normalized);
    buildAndPushParams({ tradition: normalized });
  };

  const handleStateChange = (st: string) => {
    const normalized = st.toLowerCase();
    setSelectedState(normalized);
    buildAndPushParams({ state: normalized, stateSlug: null });
  };

  const applyDiscoveryShortcut = (shortcut: DiscoveryShortcut) => {
    const nextQ = shortcut.params.q ?? "";
    const nextType: TypeFilter = shortcut.params.type ?? "all";
    const nextSetting = shortcut.params.setting ?? "all";
    const nextTradition = shortcut.params.tradition ?? "all";
    const nextState = shortcut.params.state ?? "all";
    setQuery(nextQ);
    setSelectedType(nextType);
    setSelectedSetting(nextSetting);
    setSelectedTradition(nextTradition);
    setSelectedState(nextState);
    buildAndPushParams({
      q: nextQ || null,
      type: nextType,
      setting: nextSetting,
      tradition: nextTradition,
      state: nextState,
      stateSlug: null,
    });
  };

  const handleSelectQuerySuggestion = (term: string) => {
    setQuery(term);
    setRecentSearches(
      saveRecentSearch({ kind: "query", label: term, query: term }),
    );
  };

  const handleSelectRecent = (recent: RecentSearchItem) => {
    setRecentSearches(
      saveRecentSearch({
        id: recent.id,
        kind: recent.kind,
        label: recent.label,
        labelTe: recent.labelTe,
        subtitle: recent.subtitle,
        query: recent.query,
        href: recent.href,
      }),
    );
    if (recent.kind === "query" && recent.query) {
      setQuery(recent.query);
    } else if (recent.href) {
      router.push(recent.href);
    }
  };

  const clearAllFilters = () => {
    setQuery("");
    setSelectedType("all");
    setSelectedSetting("all");
    setSelectedTradition("all");
    setSelectedState("all");
    setNextCursor(null);
    router.push("?", { scroll: false });
  };

  const displayedResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Preserve backend-ranked results as-is (no client-side substring or setting re-filtering).
    const combined: SearchResult[] = [...(liveResults ?? [])];

    // Append client-fetched curated pilgrimage routes only when no temple-only or state filter is active
    // and routes are eligible for the current type filter.
    if (
      selectedSetting === "all" &&
      selectedTradition === "all" &&
      selectedState === "all" &&
      (selectedType === "route" || (selectedType === "all" && q.length > 0))
    ) {
      const existingRouteSlugs = new Set(
        combined.filter((i) => i.type === "route").map((i) => i.slug),
      );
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
  }, [
    liveResults,
    routeSearchItems,
    query,
    selectedType,
    selectedSetting,
    selectedTradition,
    selectedState,
  ]);

  return (
    <div className="min-h-screen bg-canvas font-sans text-text-primary">
      <div className="max-w-[840px] mx-auto px-5 pt-7 pb-20">
        <div className="mb-5">
          <h1
            lang={locale === "te" ? "te" : undefined}
            className="font-display text-2xl sm:text-3xl font-normal text-text-primary m-0"
          >
            {t("search_title")}
          </h1>
          <p
            lang={locale === "te" ? "te" : undefined}
            className="mt-1 text-[13.5px] text-text-muted"
          >
            {t("search_subtitle")}
          </p>
        </div>

        {/* Recent Searches & Popular Suggestion Chips */}
        {!query &&
          selectedSetting === "all" &&
          selectedTradition === "all" &&
          selectedState === "all" && (
            <div className="mb-5 space-y-2.5">
              {recentSearches.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    lang={locale === "te" ? "te" : undefined}
                    className="text-xs text-text-muted font-medium"
                  >
                    {t("search_recent")}
                  </span>
                  {recentSearches.map((recent) => (
                    <div
                      key={recent.id}
                      className="inline-flex items-center gap-1.5 bg-surface border border-border hover:border-border-hover rounded-[4px] pl-2.5 pr-1.5 py-1 text-[12.5px] text-text-primary transition-colors"
                    >
                      <Clock
                        size={13}
                        aria-hidden="true"
                        className="text-text-muted shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => handleSelectRecent(recent)}
                        className="bg-transparent border-0 p-0 text-inherit font-medium hover:underline cursor-pointer"
                      >
                        {locale === "te" && recent.labelTe
                          ? recent.labelTe
                          : recent.label}
                      </button>
                      <button
                        type="button"
                        lang={locale === "te" ? "te" : undefined}
                        onClick={() =>
                          setRecentSearches(removeRecentSearch(recent.id))
                        }
                        aria-label={`${t("search_recent_remove")}: ${recent.label}`}
                        className="bg-transparent border-0 p-0.5 text-text-muted hover:text-text-primary inline-flex items-center justify-center cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    lang={locale === "te" ? "te" : undefined}
                    onClick={() => setRecentSearches(clearRecentSearches())}
                    className="bg-transparent border-0 px-1.5 py-1 text-xs text-text-muted hover:text-text-primary underline-offset-2 hover:underline cursor-pointer"
                  >
                    {t("search_recent_clear")}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <span
                  lang={locale === "te" ? "te" : undefined}
                  className="text-xs text-text-muted font-medium"
                >
                  {t("search_popular")}
                </span>
                {POPULAR_SEARCH_TERMS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleSelectQuerySuggestion(tag)}
                    className="bg-surface border border-border hover:border-border-hover rounded-[4px] px-3 py-1.5 text-[12.5px] text-text-primary transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

        {/* Search Input Box */}
        <div className="relative mb-6">
          <SearchIcon
            size={20}
            className="text-accent-brass absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            lang={locale === "te" ? "te" : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim()) {
                const q = query.trim();
                setRecentSearches(
                  saveRecentSearch({ kind: "query", label: q, query: q }),
                );
              }
            }}
            placeholder={t("search_placeholder")}
            className="w-full py-3.5 pl-12 pr-12 text-base bg-surface border-[1.5px] border-border-strong rounded-[4px] text-text-primary placeholder:text-text-muted box-border"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 text-text-muted hover:text-text-primary p-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center"
              aria-label={t("search_clear_input")}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="space-y-2.5 mb-7 pb-4 border-b border-border">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              lang={locale === "te" ? "te" : undefined}
              className="text-xs font-bold text-accent-brass uppercase"
            >
              {t("search_filter_label")}
            </span>

            {(["all", "temple", "district", "route"] as const).map((type) => (
              <button
                key={type}
                type="button"
                lang={locale === "te" ? "te" : undefined}
                onClick={() => handleTypeChange(type)}
                aria-pressed={selectedType === type}
                className={`px-3 py-1.5 rounded-[4px] text-[12.5px] font-semibold capitalize transition-colors ${
                  selectedType === type
                    ? "border border-text-primary bg-text-primary text-surface forced-colors:border-[Highlight] forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:-outline-offset-2"
                    : "border border-border bg-surface hover:border-border-hover text-text-primary forced-colors:border-[ButtonBorder]"
                }`}
              >
                {selectedType === type ? "✓ " : ""}
                {type === "all"
                  ? t("search_type_all")
                  : type === "temple"
                    ? t("search_type_temple")
                    : type === "district"
                      ? t("search_type_district")
                      : t("search_type_route")}
              </button>
            ))}

            <span className="text-border-hover" aria-hidden="true">
              |
            </span>

            {SETTING_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                lang={locale === "te" ? "te" : undefined}
                onClick={() => handleSettingChange(opt.value)}
                aria-pressed={selectedSetting === opt.value}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                  selectedSetting === opt.value
                    ? "border border-accent-brass bg-accent-brass text-surface forced-colors:border-[Highlight] forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:-outline-offset-2"
                    : "border border-border bg-surface hover:border-border-hover text-text-muted forced-colors:border-[ButtonBorder]"
                }`}
              >
                {selectedSetting === opt.value ? "✓ " : ""}
                {t(opt.labelKey)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              lang={locale === "te" ? "te" : undefined}
              className="text-xs font-bold text-accent-brass uppercase"
            >
              {t("search_tradition_label")}
            </span>

            <button
              type="button"
              lang={locale === "te" ? "te" : undefined}
              onClick={() => handleTraditionChange("all")}
              aria-pressed={selectedTradition === "all"}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                selectedTradition === "all"
                  ? "border border-accent-brass bg-accent-brass text-surface forced-colors:border-[Highlight] forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:-outline-offset-2"
                  : "border border-border bg-surface hover:border-border-hover text-text-muted forced-colors:border-[ButtonBorder]"
              }`}
            >
              {selectedTradition === "all" ? "✓ " : ""}
              {t("search_tradition_all")}
            </button>

            {TRADITION_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                lang={locale === "te" ? "te" : undefined}
                onClick={() => handleTraditionChange(opt.value)}
                aria-pressed={selectedTradition === opt.value}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                  selectedTradition === opt.value
                    ? "border border-accent-brass bg-accent-brass text-surface forced-colors:border-[Highlight] forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:-outline-offset-2"
                    : "border border-border bg-surface hover:border-border-hover text-text-muted forced-colors:border-[ButtonBorder]"
                }`}
              >
                {selectedTradition === opt.value ? "✓ " : ""}
                {locale === "te" ? opt.te : opt.en}
              </button>
            ))}

            <span className="text-border-hover" aria-hidden="true">
              |
            </span>

            <label
              htmlFor="search-state-filter"
              lang={locale === "te" ? "te" : undefined}
              className="inline-flex items-center gap-2"
            >
              <span className="text-xs font-bold text-accent-brass uppercase">
                {t("search_state_label")}
              </span>
              <select
                id="search-state-filter"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                aria-label={t("search_state_filter_aria")}
                className="px-2.5 py-1.5 rounded-[4px] text-xs font-medium border border-border hover:border-border-hover bg-surface text-text-primary transition-colors"
              >
                <option value="all" lang={locale === "te" ? "te" : undefined}>
                  {t("search_state_all")}
                </option>
                {stateOptions.map((st) => (
                  <option key={st.slug} value={st.slug}>
                    {translateStateName(st.slug, st.nameEn, locale)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {liveError && (
          <InlineFeedbackBanner
            variant="warning"
            message={liveError}
            onRetry={() => setRetryCount((c) => c + 1)}
            className="mb-4"
          />
        )}

        {(() => {
          const isIdleEmpty =
            query.trim() === "" &&
            selectedType === "all" &&
            selectedSetting === "all" &&
            !isLoading;

          return (
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={
                isIdleEmpty ? "" : "flex justify-between items-center mb-4"
              }
            >
              {!isIdleEmpty && (
                <span
                  lang={locale === "te" ? "te" : undefined}
                  className="text-[13px] font-semibold text-text-muted tabular-nums"
                >
                  {isLoading && displayedResults.length === 0 ? (
                    t("search_searching")
                  ) : (
                    <>
                      {t("search_showing_prefix")}{" "}
                      <strong className="text-text-primary tabular-nums">
                        {displayedResults.length}
                      </strong>{" "}
                      {displayedResults.length === 1
                        ? t("search_result_singular")
                        : t("search_result_plural")}
                      {nextCursor ? "+" : ""}
                    </>
                  )}
                </span>
              )}
            </div>
          );
        })()}

        {displayedResults.length === 0 ? (
          isLoading ? (
            <div
              lang={locale === "te" ? "te" : undefined}
              className="py-12 px-6 text-center bg-surface border border-border rounded-none text-text-muted"
            >
              {t("search_searching_places")}
            </div>
          ) : query.trim() === "" &&
            selectedType === "all" &&
            selectedSetting === "all" &&
            selectedTradition === "all" &&
            selectedState === "all" ? (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2
                lang={locale === "te" ? "te" : undefined}
                className="text-lg font-semibold mb-2 text-text-primary"
              >
                {t("search_start_heading")}
              </h2>
              <p
                lang={locale === "te" ? "te" : undefined}
                className="text-sm text-text-muted mb-6 mt-0"
              >
                {t("search_start_body")}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {QUICK_DISCOVERY_SHORTCUTS.map((shortcut) => (
                  <button
                    key={shortcut.id}
                    type="button"
                    lang={locale === "te" ? "te" : undefined}
                    onClick={() => applyDiscoveryShortcut(shortcut)}
                    className="bg-surface border border-border hover:border-border-hover rounded-[4px] px-3.5 py-2 text-[12.5px] font-medium text-text-primary transition-colors cursor-pointer"
                  >
                    {locale === "te" ? shortcut.te : shortcut.en}
                  </button>
                ))}
              </div>
            </div>
          ) : query.trim() === "" ? (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2
                lang={locale === "te" ? "te" : undefined}
                className="text-lg font-semibold mb-2 text-text-primary"
              >
                {t("search_no_filter_heading")}
              </h2>
              <p
                lang={locale === "te" ? "te" : undefined}
                className="text-sm text-text-muted m-0"
              >
                {t("search_no_filter_body")}
              </p>
              <button
                type="button"
                lang={locale === "te" ? "te" : undefined}
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border border-transparent forced-colors:border-[ButtonBorder] rounded-[4px] text-[13px] font-semibold transition-colors"
              >
                {t("search_clear_filters")}
              </button>
            </div>
          ) : (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2
                lang={locale === "te" ? "te" : undefined}
                className="text-lg font-semibold mb-2 text-text-primary"
              >
                {t("search_no_match_prefix")} &quot;{query}&quot;
              </h2>
              <p
                lang={locale === "te" ? "te" : undefined}
                className="text-sm text-text-muted m-0"
              >
                {t("search_no_match_body")}
              </p>
              <button
                type="button"
                lang={locale === "te" ? "te" : undefined}
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border border-transparent forced-colors:border-[ButtonBorder] rounded-[4px] text-[13px] font-semibold transition-colors"
              >
                {t("search_clear_search")}
              </button>
            </div>
          )
        ) : (
          <>
            <div role="list" className="flex flex-col gap-3">
              {displayedResults.map((item) => {
                const Icon =
                  item.type === "temple"
                    ? Landmark
                    : item.type === "state"
                      ? MapIcon
                      : item.type === "district"
                        ? MapPin
                        : RouteIcon;
                const typeBadgeClass =
                  item.type === "temple"
                    ? "text-accent"
                    : item.type === "district"
                      ? "text-accent-brass"
                      : "text-map-water";

                const settingLabel =
                  item.type === "temple" && item.setting
                    ? formatSettingBadge(item.setting, locale)
                    : "";

                const itemHeading = resolveBilingualHeading(
                  item.titleEn,
                  item.titleTe,
                  locale,
                  item.titleLocalLang,
                );
                const typeBadgeLabel =
                  item.type === "temple"
                    ? t("search_badge_temple")
                    : item.type === "district"
                      ? t("search_badge_district")
                      : item.type === "state"
                        ? t("search_badge_state")
                        : t("search_badge_route");

                const subtitleParts = [item.subtitle];
                if (
                  item.type === "temple" &&
                  item.deity &&
                  !item.subtitle
                    .toLowerCase()
                    .includes(item.deity.toLowerCase())
                ) {
                  subtitleParts.push(item.deity);
                }
                const fullSubtitle = subtitleParts.filter(Boolean).join(" • ");

                return (
                  <article
                    key={`${item.type}-${item.id}`}
                    role="listitem"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 bg-surface border border-border hover:border-border-hover rounded-none transition-colors"
                  >
                    <Link
                      href={item.url}
                      onClick={() => {
                        setRecentSearches(
                          saveRecentSearch({
                            id: `${item.type === "route" ? "circuit" : item.type}:${item.id}`,
                            kind: item.type === "route" ? "circuit" : item.type,
                            label: item.titleEn,
                            labelTe: item.titleTe,
                            subtitle: item.subtitle,
                            href: item.url,
                          }),
                        );
                      }}
                      className="flex items-start gap-3.5 text-inherit no-underline flex-1 min-w-0"
                    >
                      <div
                        className={`w-10 h-10 rounded-[4px] bg-surface-alt border border-border flex items-center justify-center shrink-0 mt-0.5 ${typeBadgeClass}`}
                      >
                        <Icon size={18} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span
                            lang={locale === "te" ? "te" : undefined}
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[4px] border border-transparent forced-colors:border-[CanvasText] bg-surface-alt ${typeBadgeClass}`}
                          >
                            {typeBadgeLabel}
                          </span>

                          {settingLabel && (
                            <span
                              lang={locale === "te" ? "te" : undefined}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border border-transparent forced-colors:border-[CanvasText] bg-status-unverified-wash text-accent-brass"
                            >
                              {settingLabel}
                            </span>
                          )}

                          {item.type === "temple" &&
                            item.evidenceTier === "community_attributed" && (
                              <span
                                lang={locale === "te" ? "te" : undefined}
                                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-status-unverified-wash border border-status-unverified text-text-primary"
                              >
                                {t("search_badge_community")}
                              </span>
                            )}
                        </div>

                        <h2
                          lang={
                            itemHeading.primaryLang === "te" ? "te" : undefined
                          }
                          className="font-display text-lg font-normal text-text-primary m-0 leading-snug"
                        >
                          {itemHeading.primary}
                          {itemHeading.secondary && (
                            <span
                              lang={itemHeading.secondaryLang ?? undefined}
                              className={
                                itemHeading.secondaryLang === "en"
                                  ? "font-sans text-[13.5px] font-normal text-text-muted ml-1.5"
                                  : "text-[13.5px] font-normal text-accent ml-1.5"
                              }
                              style={
                                itemHeading.secondaryLang &&
                                itemHeading.secondaryLang !== "en"
                                  ? { fontFamily: "var(--font-native)" }
                                  : undefined
                              }
                            >
                              ({itemHeading.secondary})
                            </span>
                          )}
                        </h2>

                        {fullSubtitle && (
                          <p className="text-[13px] text-text-muted mt-1 mb-0 leading-snug">
                            {fullSubtitle}
                          </p>
                        )}
                      </div>
                    </Link>

                    {item.mapUrl && (
                      <div className="shrink-0">
                        <Link
                          href={item.mapUrl}
                          lang={locale === "te" ? "te" : undefined}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-[4px] border border-border hover:border-border-hover bg-surface text-text-primary text-[12.5px] font-semibold no-underline whitespace-nowrap transition-colors"
                        >
                          <MapPin size={15} className="text-accent-brass" />
                          <span>{t("search_show_on_map")}</span>
                          <ArrowRight size={14} className="text-text-muted" />
                        </Link>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {nextCursor && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  lang={locale === "te" ? "te" : undefined}
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="min-h-[44px] px-6 py-2.5 rounded-[4px] border border-border hover:border-border-hover bg-surface text-text-primary text-sm font-semibold transition-colors disabled:opacity-70 disabled:cursor-wait"
                >
                  {isLoadingMore
                    ? t("search_loading_more")
                    : t("search_load_more")}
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
    <Suspense
      fallback={
        <div className="p-10 text-center text-text-muted">
          Loading Bharat Kshetra search…
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}

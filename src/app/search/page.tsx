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
  resolveBilingualHeading,
  translateSetting,
  type TranslationKey,
} from "@/lib/i18n/dictionary";
import {
  normaliseKind,
  searchResultHref,
  searchResultMapHref,
} from "@/lib/search/result-href";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";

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

const TYPE_FILTER_KEYS: Record<TypeFilter, TranslationKey> = {
  all: "search_type_all",
  temple: "search_type_temple",
  district: "search_type_district",
  route: "search_type_route",
};

const RESULT_BADGE_KEYS: Record<ResultType, TranslationKey> = {
  temple: "search_badge_temple",
  district: "search_badge_district",
  route: "search_badge_route",
  state: "search_badge_state",
};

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
  const key = raw.trim().toLowerCase();
  if (!key) return "";
  if (locale === "te") {
    return translateSetting(key, "te") ?? raw;
  }
  if (SETTING_LABELS[key]) return SETTING_LABELS[key];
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
function useRouteSearchItems(shrinesLabel: string): SearchResult[] {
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
            subtitle: `${r.theme} · ${r.geographicSpan} (${r.stopCount} ${shrinesLabel})`,
            url: `/circuits/${r.slug}`,
            mapUrl: `/?c=${r.slug}`,
          })),
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shrinesLabel]);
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
  const { language: locale, t } = useLanguage();
  const initialQuery = searchParams.get("q") || "";
  const initialType = normalizeTypeParam(searchParams.get("type"));
  const initialSetting = normalizeSettingParam(searchParams.get("setting"));

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<TypeFilter>(initialType);
  const [selectedSetting, setSelectedSetting] =
    useState<string>(initialSetting);
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const routeSearchItems = useRouteSearchItems(t("search_shrines_suffix"));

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
  }, [query, locale, selectedType, selectedSetting, retryCount, t]);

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
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)),
      )
      .then((j) => {
        const items = (j?.data ?? j?.results ?? []) as ApiSearchItem[];
        const mapped = mapApiItems(items);
        setLiveResults((prev) => {
          const existing = prev ?? [];
          const seen = new Set(existing.map((item) => `${item.type}-${item.id}`));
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
        setLiveError(t("search_error_load_more"));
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
    t,
  ]);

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
    if (
      selectedSetting === "all" &&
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
  }, [liveResults, routeSearchItems, query, selectedType, selectedSetting]);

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

        {/* Pan-India Popular Suggestion Chips */}
        {!query && selectedSetting === "all" && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span
              lang={locale === "te" ? "te" : undefined}
              className="text-xs text-text-muted font-medium"
            >
              {t("search_popular")}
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
                className="bg-surface border border-border hover:border-border-hover rounded-[4px] px-3 py-1.5 text-[12.5px] text-text-primary transition-colors"
              >
                {tag}
              </button>
            ))}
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
            placeholder={t("search_placeholder")}
            autoFocus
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
        <div
          lang={locale === "te" ? "te" : undefined}
          className="flex items-center gap-2 flex-wrap mb-7 pb-4 border-b border-border"
        >
          <span className="text-xs font-bold text-accent-brass uppercase">
            {t("search_filter_label")}
          </span>

          {(["all", "temple", "district", "route"] as const).map((typeKey) => (
            <button
              key={typeKey}
              type="button"
              onClick={() => handleTypeChange(typeKey)}
              aria-pressed={selectedType === typeKey}
              className={`px-3 py-1.5 rounded-[4px] text-[12.5px] font-semibold transition-colors ${
                selectedType === typeKey
                  ? "border border-text-primary bg-text-primary text-surface"
                  : "border border-border bg-surface hover:border-border-hover text-text-primary"
              }`}
            >
              {selectedType === typeKey ? "✓ " : ""}
              {t(TYPE_FILTER_KEYS[typeKey])}
            </button>
          ))}

          <span className="text-border-hover" aria-hidden="true">
            |
          </span>

          {SETTING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleSettingChange(opt.value)}
              aria-pressed={selectedSetting === opt.value}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                selectedSetting === opt.value
                  ? "border border-accent-brass bg-accent-brass text-surface"
                  : "border border-border bg-surface hover:border-border-hover text-text-muted"
              }`}
            >
              {selectedSetting === opt.value ? "✓ " : ""}
              {t(opt.labelKey)}
            </button>
          ))}
        </div>

        {liveError && (
          <InlineFeedbackBanner
            variant="warning"
            message={liveError}
            onRetry={() => setRetryCount((c) => c + 1)}
            className="mb-4"
          />
        )}

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="flex justify-between items-center mb-4"
        >
          <span
            lang={locale === "te" ? "te" : undefined}
            className="text-[13px] font-semibold text-text-muted"
          >
            {isLoading && displayedResults.length === 0 ? (
              t("search_searching_catalog")
            ) : (
              <>
                {t("search_found_prefix")}{" "}
                <strong className="text-text-primary">
                  {displayedResults.length}
                </strong>{" "}
                {displayedResults.length === 1
                  ? t("search_result_singular")
                  : t("search_result_plural")}
                {nextCursor ? "+" : ""}
              </>
            )}
          </span>
        </div>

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
            selectedSetting === "all" ? (
            <div
              lang={locale === "te" ? "te" : undefined}
              className="py-12 px-6 text-center bg-surface border border-border rounded-none"
            >
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                {t("search_start_heading")}
              </h2>
              <p className="text-sm text-text-muted m-0">
                {t("search_start_body")}
              </p>
            </div>
          ) : query.trim() === "" ? (
            <div
              lang={locale === "te" ? "te" : undefined}
              className="py-12 px-6 text-center bg-surface border border-border rounded-none"
            >
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                {t("search_no_filter_heading")}
              </h2>
              <p className="text-sm text-text-muted m-0">
                {t("search_no_filter_body")}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-[4px] text-[13px] font-semibold transition-colors"
              >
                {t("search_clear_filters")}
              </button>
            </div>
          ) : (
            <div
              lang={locale === "te" ? "te" : undefined}
              className="py-12 px-6 text-center bg-surface border border-border rounded-none"
            >
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                {t("search_no_match_prefix")} &quot;{query}&quot;
              </h2>
              <p className="text-sm text-text-muted m-0">
                {t("search_no_match_body")}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-[4px] text-[13px] font-semibold transition-colors"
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
                );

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
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[4px] bg-surface-alt ${typeBadgeClass}`}
                          >
                            {t(RESULT_BADGE_KEYS[item.type])}
                          </span>

                          {settingLabel && (
                            <span
                              lang={locale === "te" ? "te" : undefined}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-status-unverified-wash text-accent-brass"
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
                              lang={
                                itemHeading.secondaryLang === "te"
                                  ? "te"
                                  : undefined
                              }
                              className="font-sacred text-[13.5px] font-normal text-accent ml-1.5"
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

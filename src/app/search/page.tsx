"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search as SearchIcon,
  MapPin,
  Landmark,
  Route as RouteIcon,
  ArrowRight,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { normaliseKind, searchResultHref } from "@/lib/search/result-href";
import { InlineFeedbackBanner } from "@/components/feedback/InlineFeedbackBanner";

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

interface ApiRouteSummary {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  stopCount: number;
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

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language: locale } = useLanguage();
  const initialQuery = searchParams.get("q") || "";
  const initialType =
    (searchParams.get("type") as "all" | "temple" | "district" | "route") ||
    "all";
  const initialSetting = searchParams.get("setting") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<
    "all" | "temple" | "district" | "route"
  >(initialType);
  const [selectedSetting, setSelectedSetting] =
    useState<string>(initialSetting);
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const routeSearchItems = useRouteSearchItems();

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) {
      setLiveResults(null);
      setLiveError(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(
        `/api/v1/search?q=${encodeURIComponent(q)}&limit=20&locale=${locale}`,
        {
          signal: ctrl.signal,
          headers: { "x-request-id": crypto.randomUUID() },
        },
      )
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`)),
        )
        .then((j) => {
          const items = (j?.data ?? j?.results ?? []) as any[];
          // Every result opens its own page (spec 8.7); a hit with no page is left out.
          const mapped: SearchResult[] = items.flatMap((it: any) => {
            const kind = normaliseKind(it.kind);
            const url = searchResultHref({
              kind,
              slug: it.slug,
              stateSlug: it.stateSlug,
            });
            if (!url) return [];
            return [
              {
                type: (kind === "circuit"
                  ? "route"
                  : kind === "temple"
                    ? "temple"
                    : "district") as SearchResult["type"],
                id: it.id,
                slug: it.slug,
                titleEn: it.title ?? it.titleEn ?? it.slug,
                titleTe: it.titleTe ?? null,
                subtitle: it.subtitle ?? it.districtName ?? "",
                districtName: it.districtName,
                deity: it.deity,
                setting: it.setting,
                evidenceTier: it.evidenceTier,
                url,
              },
            ];
          });
          setLiveResults(mapped);
          setLiveError(null);
        })
        .catch((e) => {
          if (e.name !== "AbortError") {
            setLiveResults([]);
            setLiveError("Live catalog unavailable — please try again.");
          }
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, locale, retryCount]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null && q !== query) {
      setQuery(q);
    }
    const t = searchParams.get("type") as
      "all" | "temple" | "district" | "route" | null;
    if (
      t &&
      t !== selectedType &&
      ["all", "temple", "district", "route"].includes(t)
    ) {
      setSelectedType(t);
    }
    const s = searchParams.get("setting");
    if (s !== null && s !== selectedSetting) {
      setSelectedSetting(s);
    }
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

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const combined: SearchResult[] = [...(liveResults ?? [])];

    // Include curated pilgrimage routes when searching or when Routes filter is active
    if (selectedType === "route" || q.length > 0) {
      const existingRouteSlugs = new Set(
        combined.filter((i) => i.type === "route").map((i) => i.slug),
      );
      for (const r of routeSearchItems) {
        if (!existingRouteSlugs.has(r.slug)) {
          combined.push(r);
        }
      }
    }

    return combined.filter((item) => {
      if (selectedType !== "all" && item.type !== selectedType) {
        return false;
      }

      if (selectedSetting !== "all") {
        if (item.type !== "temple") return false;
        const itemSetting = (item.setting || "").toLowerCase();
        if (!itemSetting.includes(selectedSetting.toLowerCase())) {
          return false;
        }
      }

      if (!q) return true;

      const matchEn = item.titleEn.toLowerCase().includes(q);
      const matchTe = item.titleTe?.toLowerCase().includes(q) ?? false;
      const matchSub = item.subtitle.toLowerCase().includes(q);
      const matchDistrict =
        item.districtName?.toLowerCase().includes(q) ?? false;
      const matchDeity = item.deity?.toLowerCase().includes(q) ?? false;

      return matchEn || matchTe || matchSub || matchDistrict || matchDeity;
    });
  }, [liveResults, routeSearchItems, query, selectedType, selectedSetting]);

  return (
    <div className="min-h-screen bg-canvas font-sans text-text-primary">
      <div className="max-w-[840px] mx-auto px-5 pt-7 pb-20">
        <div className="mb-5">
          <h1
            lang={locale === "te" ? "te" : undefined}
            className="font-display text-2xl sm:text-3xl font-normal text-text-primary m-0"
          >
            {locale === "en" ? "Universal Sacred Search" : "సమగ్ర ఆలయ శోధన"}
          </h1>
          <p
            lang={locale === "te" ? "te" : undefined}
            className="mt-1 text-[13.5px] text-text-muted"
          >
            {locale === "en"
              ? "Search the pan-India living temple atlas — documented kshetras, districts, and curated pilgrimage routes."
              : "పవిత్ర క్షేత్రాలు, జిల్లాలు మరియు యాత్రా పథాలను శోధించండి."}
          </p>
        </div>

        {/* Pan-India Popular Suggestion Chips */}
        {!query && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span
              lang={locale === "te" ? "te" : undefined}
              className="text-xs text-text-muted font-medium"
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
            placeholder={
              locale === "en"
                ? "Search temples, deities, or circuits"
                : "ఆలయాలు, దేవుళ్లు లేదా యాత్రా పథాలు వెతకండి"
            }
            autoFocus
            className="w-full py-3.5 pl-12 pr-12 text-base bg-surface border-[1.5px] border-border-strong rounded-[4px] text-text-primary placeholder:text-text-muted box-border"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 text-text-muted hover:text-text-primary p-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center"
              aria-label="Clear search input"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap mb-7 pb-4 border-b border-border">
          <span className="text-xs font-bold text-accent-brass uppercase">
            Filter:
          </span>

          {(["all", "temple", "district", "route"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              aria-pressed={selectedType === t}
              className={`px-3 py-1.5 rounded-[4px] text-[12.5px] font-semibold capitalize transition-colors ${
                selectedType === t
                  ? "border border-text-primary bg-text-primary text-surface"
                  : "border border-border bg-surface hover:border-border-hover text-text-primary"
              }`}
            >
              {selectedType === t ? "✓ " : ""}
              {t === "all"
                ? "All Results"
                : t === "temple"
                  ? "Temples"
                  : t === "district"
                    ? "Districts"
                    : "Routes"}
            </button>
          ))}

          <span className="text-border-hover">|</span>

          {(["all", "Hill", "River", "Coast", "Town", "Forest"] as const).map(
            (s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSettingChange(s)}
                aria-pressed={selectedSetting === s}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                  selectedSetting === s
                    ? "border border-accent-brass bg-accent-brass text-surface"
                    : "border border-border bg-surface hover:border-border-hover text-text-muted"
                }`}
              >
                {selectedSetting === s ? "✓ " : ""}
                {s === "all" ? "All Settings" : `${s} Setting`}
              </button>
            ),
          )}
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
          <span className="text-[13px] font-semibold text-text-muted">
            Found <strong>{filteredResults.length}</strong> matching{" "}
            {filteredResults.length === 1 ? "result" : "results"}
          </span>
        </div>

        {filteredResults.length === 0 ? (
          query.trim() === "" &&
          selectedType === "all" &&
          selectedSetting === "all" ? (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                Start typing to explore
              </h2>
              <p className="text-sm text-text-muted m-0">
                Search across 33,000+ documented temples, districts, and curated
                pilgrimage routes.
              </p>
            </div>
          ) : query.trim() === "" ? (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                No results with these filters
              </h2>
              <p className="text-sm text-text-muted m-0">
                Try entering a search term or clearing the active type and
                landscape filters.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-[4px] text-[13px] font-semibold transition-colors"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="py-12 px-6 text-center bg-surface border border-border rounded-none">
              <Landmark size={32} className="text-accent-brass mx-auto mb-3" />
              <h2 className="text-lg font-semibold mb-2 text-text-primary">
                No matches for &quot;{query}&quot;
              </h2>
              <p className="text-sm text-text-muted m-0">
                Try another spelling, locality, deity, or district name.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 min-h-[44px] px-4 py-2 bg-accent hover:bg-accent-strong text-surface border-0 rounded-[4px] text-[13px] font-semibold transition-colors"
              >
                Clear search
              </button>
            </div>
          )
        ) : (
          <div role="list" className="flex flex-col gap-3">
            {filteredResults.map((item) => {
              const Icon =
                item.type === "temple"
                  ? Landmark
                  : item.type === "district"
                    ? MapPin
                    : RouteIcon;
              const typeBadgeClass =
                item.type === "temple"
                  ? "text-accent"
                  : item.type === "district"
                    ? "text-accent-brass"
                    : "text-map-water";

              return (
                <div key={`${item.type}-${item.id}`} role="listitem">
                  <Link
                    href={item.url}
                    className="flex items-center justify-between gap-4 px-5 py-4 bg-surface border border-border hover:border-border-hover rounded-none text-inherit transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-9 h-9 rounded-[4px] bg-surface-alt flex items-center justify-center shrink-0 mt-0.5 ${typeBadgeClass}`}
                      >
                        <Icon size={18} />
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[4px] bg-surface-alt ${typeBadgeClass}`}
                          >
                            {item.type}
                          </span>

                          {item.type === "temple" &&
                            item.evidenceTier === "community_attributed" && (
                              <span
                                lang={locale === "te" ? "te" : undefined}
                                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-status-unverified-wash border border-status-unverified text-text-primary"
                              >
                                {locale === "en" ? "Community" : "సంఘ-ఆధారిత"}
                              </span>
                            )}

                          <strong className="text-base text-text-primary">
                            {item.titleEn}
                          </strong>

                          {item.titleTe && (
                            <span
                              lang="te"
                              className="font-sacred text-[13px] text-accent"
                            >
                              ({item.titleTe})
                            </span>
                          )}
                        </div>

                        <p className="text-[13px] text-text-muted m-0 leading-snug">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="text-text-muted flex items-center shrink-0">
                      <ArrowRight size={16} />
                    </div>
                  </Link>
                </div>
              );
            })}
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
        <div className="p-10 text-center text-text-muted">
          Loading Bharat Kshetra search…
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}

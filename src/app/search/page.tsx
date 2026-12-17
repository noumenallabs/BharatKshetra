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
import { resolveBilingualHeading, type TranslationKey } from "@/lib/i18n/dictionary";
import { normaliseKind, searchResultHref } from "@/lib/search/result-href";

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
function useRouteSearchItems(locale: "en" | "te"): SearchResult[] {
  const [raw, setRaw] = useState<ApiRouteSummary[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/routes", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { items?: ApiRouteSummary[] } | null) => {
        if (cancelled || !j?.items) return;
        setRaw(j.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return useMemo(
    () =>
      raw.map((r) => ({
        type: "route",
        id: r.id,
        slug: r.slug,
        titleEn: r.title.en,
        titleTe: r.title.te,
        subtitle: `${r.theme} · ${r.geographicSpan} (${r.stopCount} ${
          locale === "te" ? "దేవాలయాలు" : "shrines"
        })`,
        url: `/circuits/${r.slug}`,
      })),
    [raw, locale]
  );
}

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language: locale, t } = useLanguage();
  const te = locale === "te";
  const initialQuery = searchParams.get("q") || "";
  const initialType = (searchParams.get("type") as "all" | "temple" | "district" | "route") || "all";
  const initialSetting = searchParams.get("setting") || "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<"all" | "temple" | "district" | "route">(initialType);
  const [selectedSetting, setSelectedSetting] = useState<string>(initialSetting);
  const [liveResults, setLiveResults] = useState<SearchResult[] | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const routeSearchItems = useRouteSearchItems(locale);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) {
      setLiveResults(null);
      setLiveError(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/v1/search?q=${encodeURIComponent(q)}&limit=20&locale=${locale}`, {
        signal: ctrl.signal,
        headers: { "x-request-id": crypto.randomUUID() },
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`))))
        .then((j) => {
          const items = (j?.data ?? j?.results ?? []) as any[];
          // Every result opens its own page (spec 8.7); a hit with no page is left out.
          const mapped: SearchResult[] = items.flatMap((it: any) => {
            const kind = normaliseKind(it.kind);
            const url = searchResultHref({ kind, slug: it.slug, stateSlug: it.stateSlug });
            if (!url) return [];
            return [{
            type: (kind === "circuit" ? "route" : kind === "temple" ? "temple" : "district") as SearchResult["type"],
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
            }];
          });
          setLiveResults(mapped);
          setLiveError(null);
        })
        .catch((e) => {
          if (e.name !== "AbortError") {
            setLiveResults([]);
            setLiveError(t("search_error_unavailable"));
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
    const t = searchParams.get("type") as "all" | "temple" | "district" | "route" | null;
    if (t && t !== selectedType && ["all", "temple", "district", "route"].includes(t)) {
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

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const combined: SearchResult[] = [...(liveResults ?? [])];

    // Include curated pilgrimage routes when searching or when Routes filter is active
    if (selectedType === "route" || q.length > 0) {
      const existingRouteSlugs = new Set(combined.filter((i) => i.type === "route").map((i) => i.slug));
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
      const matchDistrict = item.districtName?.toLowerCase().includes(q) ?? false;
      const matchDeity = item.deity?.toLowerCase().includes(q) ?? false;

      return matchEn || matchTe || matchSub || matchDistrict || matchDeity;
    });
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
            lang={te ? "te" : undefined}
            style={{
              fontFamily: "var(--font-telugu), serif",
              fontSize: "clamp(22px, 4vw, 28px)",
              fontWeight: 600,
              color: "var(--color-black-stone)",
              margin: 0,
            }}
          >
            {t("search_title")}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-soft-stone)" }}>
            {t("search_subtitle")}
          </p>
        </div>

        {/* Pan-India Popular Suggestion Chips */}
        {!query && (
          <div style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "var(--color-soft-stone)", fontWeight: 500 }}>
              {t("search_popular")}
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
            placeholder={t("search_placeholder")}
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
              aria-label={t("search_clear_input")}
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
          <span
            lang={te ? "te" : undefined}
            style={{ fontSize: 12, fontWeight: 700, color: "var(--color-aged-brass)", textTransform: "uppercase" }}
          >
            {t("search_filter_label")}
          </span>

          {(
            [
              { value: "all", key: "search_type_all" },
              { value: "temple", key: "search_type_temple" },
              { value: "district", key: "search_type_district" },
              { value: "route", key: "search_type_route" },
            ] as const satisfies ReadonlyArray<{
              value: "all" | "temple" | "district" | "route";
              key: TranslationKey;
            }>
          ).map(({ value: typeVal, key }) => (
            <button
              key={typeVal}
              type="button"
              onClick={() => handleTypeChange(typeVal)}
              aria-pressed={selectedType === typeVal}
              lang={te ? "te" : undefined}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 12.5,
                fontWeight: 600,
                border:
                  selectedType === typeVal
                    ? "2px solid var(--color-kumkum)"
                    : "1px solid var(--color-light-sandalwood)",
                background: selectedType === typeVal ? "var(--color-kumkum)" : "var(--color-jasmine-raised)",
                color: selectedType === typeVal ? "#fff" : "var(--color-black-stone)",
                cursor: "pointer",
              }}
            >
              {selectedType === typeVal ? "✓ " : ""}
              {t(key)}
            </button>
          ))}

          <span style={{ color: "var(--color-sandalwood)" }}>|</span>

          {(
            [
              { value: "all", key: "search_setting_all" },
              { value: "Hill", key: "search_setting_hill" },
              { value: "River", key: "search_setting_river" },
              { value: "Coast", key: "search_setting_coast" },
              { value: "Town", key: "search_setting_town" },
              { value: "Forest", key: "search_setting_forest" },
            ] as const satisfies ReadonlyArray<{ value: string; key: TranslationKey }>
          ).map(({ value: settingVal, key }) => (
            <button
              key={settingVal}
              type="button"
              onClick={() => handleSettingChange(settingVal)}
              aria-pressed={selectedSetting === settingVal}
              lang={te ? "te" : undefined}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 500,
                border:
                  selectedSetting === settingVal
                    ? "2px solid var(--color-aged-brass)"
                    : "1px solid var(--color-light-sandalwood)",
                background: selectedSetting === settingVal ? "var(--color-aged-brass)" : "var(--color-jasmine-raised)",
                color: selectedSetting === settingVal ? "#fff" : "var(--color-soft-stone)",
                cursor: "pointer",
              }}
            >
              {selectedSetting === settingVal ? "✓ " : ""}
              {t(key)}
            </button>
          ))}
        </div>

        {liveError && (
          <div
            role="alert"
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
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-soft-stone)" }}>
            {t("search_found_prefix")} <strong>{filteredResults.length}</strong>{" "}
            {filteredResults.length === 1 ? t("search_result_singular") : t("search_result_plural")}
          </span>
        </div>

        {filteredResults.length === 0 ? (
          query.trim() === "" && selectedType === "all" && selectedSetting === "all" ? (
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
              <h3 lang={te ? "te" : undefined} style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                {t("search_start_heading")}
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                {t("search_start_body")}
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
              <h3 lang={te ? "te" : undefined} style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                {t("search_no_filter_heading")}
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                {t("search_no_filter_body")}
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
                {t("search_clear_filters")}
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
              <h3 lang={te ? "te" : undefined} style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>
                {t("search_no_match_prefix")} &quot;{query}&quot;
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-soft-stone)", margin: 0 }}>
                {t("search_no_match_body")}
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
                {t("search_clear_search")}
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
              const typeBadgeLabel =
                item.type === "temple"
                  ? t("search_badge_temple")
                  : item.type === "district"
                  ? t("search_badge_district")
                  : t("search_badge_route");
              const heading = resolveBilingualHeading(item.titleEn, item.titleTe, locale);

              return (
                <div key={`${item.type}-${item.id}`} role="listitem">
                <Link
                  href={item.url}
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
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2, flexWrap: "wrap" }}>
                        <span
                          lang={te ? "te" : undefined}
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
                          {typeBadgeLabel}
                        </span>

                        {item.type === "temple" && item.evidenceTier === "community_attributed" && (
                          <span
                            lang={te ? "te" : undefined}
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
                            {t("search_badge_community")}
                          </span>
                        )}

                        <strong
                          lang={heading.primaryLang === "te" ? "te" : undefined}
                          style={{ fontSize: 16, color: "var(--color-black-stone)" }}
                        >
                          {heading.primary}
                        </strong>

                        {heading.secondary && (
                          <span
                            lang={heading.secondaryLang === "te" ? "te" : "en"}
                            style={{
                              fontFamily:
                                heading.secondaryLang === "te"
                                  ? "var(--font-telugu), serif"
                                  : "var(--font-sans)",
                              fontSize: 13,
                              color:
                                heading.secondaryLang === "te"
                                  ? "var(--color-kumkum)"
                                  : "var(--color-soft-stone)",
                            }}
                          >
                            ({heading.secondary})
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
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Loading Bharat Kshetra search…</div>}>
      <SearchContent />
    </Suspense>
  );
}

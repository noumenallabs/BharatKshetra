import { normaliseKind, searchResultHref } from "@/lib/search/result-href";

export type SearchResultType = "temple" | "district" | "state" | "route";
export type SearchTypeFilter = "all" | SearchResultType;

export interface SearchResult {
  type: SearchResultType;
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
}

export interface RawApiSearchItem {
  id?: string;
  kind?: string;
  slug?: string;
  title?: string;
  titleEn?: string;
  titleTe?: string | null;
  subtitle?: string;
  districtSlug?: string;
  districtName?: string;
  stateSlug?: string;
  deity?: string;
  setting?: string;
  settings?: string[];
  evidenceTier?: string;
}

/**
 * Maps raw `/api/v1/search` items to `/search` UI models.
 * Preserves `kind: "state"` as `type: "state"` and carries temple `deity`,
 * `setting`, and `settings` metadata through verbatim.
 */
export function mapApiSearchItems(items: RawApiSearchItem[]): SearchResult[] {
  return items.flatMap((it) => {
    const kind = normaliseKind(it.kind);
    const slug = String(it.slug ?? "");
    const url = searchResultHref({
      kind,
      slug,
      stateSlug: it.stateSlug,
      districtSlug: it.districtSlug,
    });
    if (!url) return [];

    const type: SearchResultType =
      kind === "circuit"
        ? "route"
        : kind === "temple"
          ? "temple"
          : kind === "state"
            ? "state"
            : "district";

    const settings = Array.isArray(it.settings)
      ? it.settings.filter(
          (s): s is string => typeof s === "string" && s.trim().length > 0,
        )
      : undefined;
    const setting =
      typeof it.setting === "string" && it.setting.trim().length > 0
        ? it.setting.trim()
        : settings?.[0];
    const deity =
      typeof it.deity === "string" && it.deity.trim().length > 0
        ? it.deity.trim()
        : undefined;

    return [
      {
        type,
        id: String(it.id ?? slug),
        slug,
        titleEn: it.title ?? it.titleEn ?? slug,
        titleTe: it.titleTe ?? null,
        subtitle: it.subtitle ?? it.districtName ?? "",
        districtName: it.districtName,
        deity,
        setting,
        settings,
        evidenceTier: it.evidenceTier,
        url,
      },
    ];
  });
}

/**
 * Checks whether a temple search result matches the selected landscape setting pill
 * using the `settings` array returned by `/api/v1/search` (with `setting` fallback).
 */
export function matchesLandscapeSetting(
  item: SearchResult,
  selectedSetting: string,
): boolean {
  if (selectedSetting === "all") return true;
  if (item.type !== "temple") return false;

  const target = selectedSetting.trim().toLowerCase();
  if (!target) return true;

  const candidates =
    item.settings && item.settings.length > 0
      ? item.settings
      : item.setting
        ? [item.setting]
        : [];

  return candidates.some((s) => s.toLowerCase().includes(target));
}

/**
 * Filters search results for `/search`.
 *
 * Trusts backend `/api/v1/search` matching completely — never applies literal
 * `.includes(q)` checks to `liveResults`, so PostgreSQL full-text, trigram,
 * unaccent, deity, and alternate-name hits are always preserved.
 */
export function filterSearchResults(
  liveResults: SearchResult[] | null,
  routeSearchItems: SearchResult[],
  options: {
    query: string;
    selectedType: SearchTypeFilter;
    selectedSetting: string;
  },
): SearchResult[] {
  const q = options.query.trim().toLowerCase();
  const combined: SearchResult[] = [...(liveResults ?? [])];

  // Include curated pilgrimage routes when browsing the Routes tab with an empty query,
  // or as a fallback for matching routes not already returned by `/api/v1/search`.
  if (options.selectedType === "route" && q.length === 0) {
    const existingRouteSlugs = new Set(
      combined.filter((i) => i.type === "route").map((i) => i.slug),
    );
    for (const r of routeSearchItems) {
      if (!existingRouteSlugs.has(r.slug)) {
        combined.push(r);
      }
    }
  } else if (q.length > 0 && options.selectedType === "route") {
    const existingRouteSlugs = new Set(
      combined.filter((i) => i.type === "route").map((i) => i.slug),
    );
    for (const r of routeSearchItems) {
      if (existingRouteSlugs.has(r.slug)) continue;
      const matchesFallbackRoute =
        r.titleEn.toLowerCase().includes(q) ||
        (r.titleTe?.toLowerCase().includes(q) ?? false) ||
        r.subtitle.toLowerCase().includes(q);
      if (matchesFallbackRoute) {
        combined.push(r);
      }
    }
  }

  return combined.filter((item) => {
    if (options.selectedType !== "all" && item.type !== options.selectedType) {
      return false;
    }
    if (!matchesLandscapeSetting(item, options.selectedSetting)) {
      return false;
    }
    return true;
  });
}

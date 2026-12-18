export interface AtlasFilterValues {
  tradition: string[];
  setting: string[];
  facility: string[];
}

export interface ExploreTemplesUrlOptions {
  bbox: [number, number, number, number];
  limit: number;
  locale: "en" | "te";
  near?: { lat: number; lng: number } | null;
  stateSlug?: string | null;
  filters: AtlasFilterValues;
}

const r3 = (n: number) => n.toFixed(3);

function normalizeFilterSlugs(values: readonly string[] | undefined): string[] {
  if (!values || values.length === 0) return [];
  const seen = new Set<string>();
  for (const raw of values) {
    const slug = raw.trim().toLowerCase();
    if (slug) seen.add(slug);
  }
  return Array.from(seen).sort();
}

/**
 * Build the `/api/v1/temples` request URL for `ExploreSheet`, forwarding active
 * `tradition`, `setting`, and `facility` filters plus `state` when a state is selected.
 */
export function buildExploreTemplesUrl(
  options: ExploreTemplesUrlOptions,
): string {
  const params = new URLSearchParams();
  params.set("bbox", options.bbox.map(r3).join(","));
  params.set("limit", String(options.limit));

  if (options.near) {
    params.set("near", `${r3(options.near.lat)},${r3(options.near.lng)}`);
    params.set("sort", "distance");
  } else {
    params.set("sort", "prominence");
  }

  params.set("locale", options.locale);

  const stateSlug = options.stateSlug?.trim();
  if (stateSlug && stateSlug !== "all" && stateSlug !== "pan-india") {
    params.set("state", stateSlug);
  }

  for (const slug of normalizeFilterSlugs(options.filters.tradition)) {
    params.append("tradition", slug);
  }
  for (const slug of normalizeFilterSlugs(options.filters.setting)) {
    params.append("setting", slug);
  }
  for (const slug of normalizeFilterSlugs(options.filters.facility)) {
    params.append("facility", slug);
  }

  return `/api/v1/temples?${params.toString()}`;
}

export type MapLibreFilterExpression = unknown[];

function buildCategoryClause(
  values: readonly string[],
  propertyName: "tradition_slugs" | "setting_slugs" | "facility_slugs",
): MapLibreFilterExpression | null {
  const slugs = normalizeFilterSlugs(values);
  if (slugs.length === 0) return null;

  const propExpr = ["coalesce", ["get", propertyName], ""];
  const predicates = slugs.map((slug) => ["in", `|${slug}|`, propExpr]);

  if (predicates.length === 1) return predicates[0];
  return ["any", ...predicates];
}

/**
 * Compile active atlas filters into a MapLibre filter expression matching the compact
 * pipe-delimited `tradition_slugs`, `setting_slugs`, and `facility_slugs` MVT properties.
 * Returns `null` when no filters are active.
 */
export function buildMvtFilterExpression(
  filters: AtlasFilterValues,
): MapLibreFilterExpression | null {
  const clauses: MapLibreFilterExpression[] = [];

  const traditionClause = buildCategoryClause(
    filters.tradition,
    "tradition_slugs",
  );
  if (traditionClause) clauses.push(traditionClause);

  const settingClause = buildCategoryClause(filters.setting, "setting_slugs");
  if (settingClause) clauses.push(settingClause);

  const facilityClause = buildCategoryClause(
    filters.facility,
    "facility_slugs",
  );
  if (facilityClause) clauses.push(facilityClause);

  if (clauses.length === 0) return null;
  if (clauses.length === 1) return clauses[0];
  return ["all", ...clauses];
}

/**
 * Combine an optional compiled MVT attribute filter with an exclusion filter (e.g. `notPinned`
 * in district view) using `["all", ...]`, flattening nested `all` clauses.
 */
export function combineMvtFilters(
  attributeFilter: MapLibreFilterExpression | null,
  exclusionFilter: MapLibreFilterExpression,
): MapLibreFilterExpression {
  if (!attributeFilter) return exclusionFilter;
  if (attributeFilter[0] === "all") {
    return ["all", ...attributeFilter.slice(1), exclusionFilter];
  }
  return ["all", attributeFilter, exclusionFilter];
}

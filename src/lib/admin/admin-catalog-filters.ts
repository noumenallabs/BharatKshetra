import type { AdminTemple } from "./admin-data";

export type NormalizedEditorialStatus = AdminTemple["status"];

export type AdminTempleSortBy = "name" | "district" | "century" | "updated";
export type AdminTempleSortOrder = "asc" | "desc";

export interface AdminTempleFilters {
  stateSlug?: string;
  districtSlug?: string;
  status?: string;
  deity?: string;
  tradition?: string;
  search?: string;
  sortBy?: AdminTempleSortBy;
  sortOrder?: AdminTempleSortOrder;
}

export interface AdminStateCoverageItem {
  slug: string;
  name: string;
  total: number;
  published: number;
}

export interface AdminCatalogStats {
  totalTemples: number;
  byStatus: Record<NormalizedEditorialStatus, number>;
  stateCoverage: AdminStateCoverageItem[];
}

export const NORMALIZED_EDITORIAL_STATUSES: readonly NormalizedEditorialStatus[] =
  [
    "published",
    "review",
    "needs_sources",
    "draft",
    "ready_to_publish",
    "archived",
  ] as const;

export const RAW_STATUS_TO_EDITORIAL_STATUS: Readonly<
  Record<string, NormalizedEditorialStatus>
> = {
  published: "published",
  draft: "draft",
  under_review: "review",
  reviewed: "review",
  fact_check_queued: "review",
  fact_checked: "ready_to_publish",
  publish_queued: "ready_to_publish",
  unpublished: "draft",
  needs_revision: "needs_sources",
  archived: "archived",
  review: "review",
  needs_sources: "needs_sources",
  ready_to_publish: "ready_to_publish",
  ready_for_editorial_review: "review",
  in_editorial_review: "review",
  ready_for_fact_check: "review",
  in_fact_check: "review",
  correction_required: "needs_sources",
};

const EDITORIAL_STATUS_TO_RAW_STATUSES: Record<
  NormalizedEditorialStatus,
  readonly string[]
> = (() => {
  const grouped: Record<NormalizedEditorialStatus, string[]> = {
    published: [],
    review: [],
    needs_sources: [],
    draft: [],
    ready_to_publish: [],
    archived: [],
  };
  for (const [raw, normalized] of Object.entries(
    RAW_STATUS_TO_EDITORIAL_STATUS,
  )) {
    grouped[normalized].push(raw);
  }
  return grouped;
})();

export function normalizeEditorialStatus(
  rawStatus: string | null | undefined,
): NormalizedEditorialStatus {
  if (!rawStatus) return "draft";
  return RAW_STATUS_TO_EDITORIAL_STATUS[rawStatus] ?? "draft";
}

export function expandEditorialStatusToRawStatuses(status: string): string[] {
  const trimmed = status.trim();
  if (!trimmed || trimmed === "all") return [];
  if (trimmed in EDITORIAL_STATUS_TO_RAW_STATUSES) {
    return [
      ...EDITORIAL_STATUS_TO_RAW_STATUSES[trimmed as NormalizedEditorialStatus],
    ];
  }
  return [trimmed];
}

const TRADITION_SLUG_ALIASES: Readonly<Record<string, readonly string[]>> = {
  shaiva: ["shiva"],
  vaishnava: ["vishnu", "narasimha", "rama"],
  shakta: ["shakti"],
  surya: ["sun"],
  saura: ["sun"],
  ganapatya: ["ganapati"],
  kaumara: ["subrahmanya"],
  smarta: ["smarta"],
};

export function resolveTraditionFilter(tradition: string): {
  slugs: string[];
  namePattern: string;
} {
  const normalized = tradition.trim().toLowerCase();
  const mappedSlugs = TRADITION_SLUG_ALIASES[normalized] ?? [];
  const slugs = Array.from(new Set([normalized, ...mappedSlugs]));
  return {
    slugs,
    namePattern: normalized,
  };
}

export function buildAdminTemplesQueryParams(
  filters: AdminTempleFilters = {},
  cursor?: string | null,
  limit = 500,
): URLSearchParams {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 500, 1), 500);
  const params = new URLSearchParams({ limit: String(safeLimit) });

  if (filters.stateSlug && filters.stateSlug !== "all") {
    params.set("stateSlug", filters.stateSlug);
  }
  if (filters.districtSlug && filters.districtSlug !== "all") {
    params.set("districtSlug", filters.districtSlug);
  }
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters.deity && filters.deity !== "all") {
    params.set("deity", filters.deity);
  }
  if (filters.tradition && filters.tradition !== "all") {
    params.set("tradition", filters.tradition);
  }
  if (filters.search && filters.search.trim().length > 0) {
    params.set("search", filters.search.trim());
  }
  if (filters.sortBy) {
    params.set("sortBy", filters.sortBy);
  }
  if (filters.sortOrder) {
    params.set("sortOrder", filters.sortOrder);
  }
  if (cursor) {
    params.set("cursor", cursor);
  }
  return params;
}

export function filterDistrictsByState<T extends { stateSlug?: string | null }>(
  districts: readonly T[],
  stateSlug: string,
): T[] {
  if (!stateSlug || stateSlug === "all") {
    return [...districts];
  }
  return districts.filter((d) => d.stateSlug === stateSlug);
}

export function createEmptyCatalogStats(): AdminCatalogStats {
  return {
    totalTemples: 0,
    byStatus: {
      published: 0,
      review: 0,
      needs_sources: 0,
      draft: 0,
      ready_to_publish: 0,
      archived: 0,
    },
    stateCoverage: [],
  };
}

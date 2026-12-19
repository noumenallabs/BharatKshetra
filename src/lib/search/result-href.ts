/** Where a search result goes (design spec 8.7). A temple always opens its temple page. */

export type SearchKind = "temple" | "district" | "circuit" | "state";

export interface SearchHit {
  kind: SearchKind;
  slug: string;
  stateSlug?: string | null;
  districtSlug?: string | null;
}

const SEGMENT_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;

function seg(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  return SEGMENT_RE.test(v) ? v : null;
}

export function searchResultHref(hit: SearchHit): string | null {
  const slug = seg(hit.slug);
  const state = seg(hit.stateSlug);
  if (!slug) return null;
  switch (hit.kind) {
    case "temple":
      return state ? `/${state}/temples/${slug}` : `/?p=${slug}`;
    case "district":
      return state ? `/${state}/districts/${slug}` : null;
    case "circuit":
      return `/circuits/${slug}`;
    case "state":
      return `/${slug}`;
    default:
      return null;
  }
}

/** Atlas map URL focused on the temple (`/?p=<slug>`) or corresponding geography. */
export function searchResultMapHref(hit: SearchHit): string | null {
  const slug = seg(hit.slug);
  const state = seg(hit.stateSlug);
  if (!slug) return null;
  switch (hit.kind) {
    case "temple":
      return `/?p=${slug}`;
    case "district":
      return state ? `/${state}/districts/${slug}` : null;
    case "circuit":
      return `/?c=${slug}`;
    case "state":
      return `/${slug}`;
    default:
      return null;
  }
}

/** Group labels in the order the omnibox shows them. */
export const SEARCH_GROUPS: Array<{
  kind: SearchKind;
  en: string;
  te: string;
}> = [
  { kind: "temple", en: "Temples", te: "ఆలయాలు" },
  { kind: "district", en: "Towns and districts", te: "పట్టణాలు, జిల్లాలు" },
  { kind: "circuit", en: "Circuits", te: "యాత్రలు" },
  { kind: "state", en: "States", te: "రాష్ట్రాలు" },
];

export function normaliseKind(raw: unknown): SearchKind {
  const k = String(raw ?? "").toLowerCase();
  if (k === "district" || k === "circuit" || k === "state") return k;
  if (k === "route") return "circuit";
  return "temple";
}

/** Group hits by kind, keeping order within each group and at most `perGroup` per group. */
export function groupHits<T extends { kind: SearchKind }>(
  hits: T[],
  perGroup = 5,
): Array<{ kind: SearchKind; items: T[] }> {
  return SEARCH_GROUPS.map((g) => ({
    kind: g.kind,
    items: hits.filter((h) => h.kind === g.kind).slice(0, perGroup),
  })).filter((g) => g.items.length > 0);
}

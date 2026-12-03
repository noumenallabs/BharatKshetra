// ── Canonical India state/UT catalog for ingest ─────────────────────────────
// Single source of truth mapping the DB `states.slug` values (see
// src/lib/db/seed.ts "India expansion") to the external identifiers each
// connector needs. Every entry verified:
// - ISO 3166-2:IN codes per the ISO Online Browsing Platform naming used by OSM
//   boundary relations (IN-AP … IN-PY).
// - Wikidata QIDs verified live against the wbgetentities/wbsearchentities API.
// Connectors must resolve through this catalog and throw
// UnmappedStateError for unknown slugs — silent geographic fallback (e.g. an
// AP bounding box for any unmapped state) misfiles temples and is forbidden.

export interface IndiaStateEntry {
  /** DB states.slug, e.g. "andhra-pradesh" */
  slug: string;
  /** ISO 3166-2:IN subdivision code, e.g. "IN-AP" */
  iso31662: string;
  /**
   * Tag value OSM boundary relations actually carry in `ISO3166-2`.
   * OSM follows the official code except Chhattisgarh (IN-CG, official IN-CT)
   * and Uttarakhand (IN-UK, official IN-UT), which use vehicle codes.
   * Defaults to {@link iso31662} when omitted.
   */
  osmIsoTag?: string;
  /** Wikidata administrative-entity QID, e.g. "Q1159" */
  wikidataQid: string;
}

export class UnmappedStateError extends Error {
  constructor(connectorId: string, stateSlug: string | null | undefined) {
    super(
      `ingest:${connectorId}: state "${stateSlug ?? "null"}" has no catalog entry — refusing to guess a geographic scope`
    );
    this.name = "UnmappedStateError";
  }
}

const ENTRIES: IndiaStateEntry[] = [
  // ── States ──────────────────────────────────────────────────────────────
  { slug: "andhra-pradesh", iso31662: "IN-AP", wikidataQid: "Q1159" },
  { slug: "arunachal-pradesh", iso31662: "IN-AR", wikidataQid: "Q1162" },
  { slug: "assam", iso31662: "IN-AS", wikidataQid: "Q1164" },
  { slug: "bihar", iso31662: "IN-BR", wikidataQid: "Q1165" },
  { slug: "chhattisgarh", iso31662: "IN-CT", osmIsoTag: "IN-CG", wikidataQid: "Q1168" },
  { slug: "goa", iso31662: "IN-GA", wikidataQid: "Q1171" },
  { slug: "gujarat", iso31662: "IN-GJ", wikidataQid: "Q1061" },
  { slug: "haryana", iso31662: "IN-HR", wikidataQid: "Q1174" },
  { slug: "himachal-pradesh", iso31662: "IN-HP", wikidataQid: "Q1177" },
  { slug: "jharkhand", iso31662: "IN-JH", wikidataQid: "Q1184" },
  { slug: "karnataka", iso31662: "IN-KA", wikidataQid: "Q1185" },
  { slug: "kerala", iso31662: "IN-KL", wikidataQid: "Q1186" },
  { slug: "madhya-pradesh", iso31662: "IN-MP", wikidataQid: "Q1188" },
  { slug: "maharashtra", iso31662: "IN-MH", wikidataQid: "Q1191" },
  { slug: "manipur", iso31662: "IN-MN", wikidataQid: "Q1193" },
  { slug: "meghalaya", iso31662: "IN-ML", wikidataQid: "Q1195" },
  { slug: "mizoram", iso31662: "IN-MZ", wikidataQid: "Q1502" },
  { slug: "nagaland", iso31662: "IN-NL", wikidataQid: "Q1599" },
  { slug: "odisha", iso31662: "IN-OD", wikidataQid: "Q22048" },
  { slug: "punjab", iso31662: "IN-PB", wikidataQid: "Q22424" },
  { slug: "rajasthan", iso31662: "IN-RJ", wikidataQid: "Q1437" },
  { slug: "sikkim", iso31662: "IN-SK", wikidataQid: "Q1505" },
  { slug: "tamil-nadu", iso31662: "IN-TN", wikidataQid: "Q1445" },
  { slug: "telangana", iso31662: "IN-TS", wikidataQid: "Q677037" },
  { slug: "tripura", iso31662: "IN-TR", wikidataQid: "Q1363" },
  { slug: "uttar-pradesh", iso31662: "IN-UP", wikidataQid: "Q1498" },
  { slug: "uttarakhand", iso31662: "IN-UT", osmIsoTag: "IN-UK", wikidataQid: "Q1499" },
  { slug: "west-bengal", iso31662: "IN-WB", wikidataQid: "Q1356" },
  // ── Union territories ───────────────────────────────────────────────────
  { slug: "andaman-and-nicobar-islands", iso31662: "IN-AN", wikidataQid: "Q40888" },
  { slug: "chandigarh", iso31662: "IN-CH", wikidataQid: "Q43433" },
  { slug: "dadra-and-nagar-haveli-and-daman-and-diu", iso31662: "IN-DH", wikidataQid: "Q77997266" },
  { slug: "delhi", iso31662: "IN-DL", wikidataQid: "Q1353" },
  { slug: "jammu-and-kashmir", iso31662: "IN-JK", wikidataQid: "Q66278313" },
  { slug: "ladakh", iso31662: "IN-LA", wikidataQid: "Q200667" },
  { slug: "lakshadweep", iso31662: "IN-LD", wikidataQid: "Q26927" },
  { slug: "puducherry", iso31662: "IN-PY", wikidataQid: "Q66743" },
];

const BY_SLUG = new Map(ENTRIES.map((e) => [e.slug, e]));

/** Resolve a DB state slug to its catalog entry, or throw UnmappedStateError. */
export function requireIndiaState(connectorId: string, stateSlug: string | null | undefined): IndiaStateEntry {
  const entry = stateSlug ? BY_SLUG.get(stateSlug) : undefined;
  if (!entry) throw new UnmappedStateError(connectorId, stateSlug);
  return entry;
}

/** All catalogued slugs — 28 states + 8 UTs, mirroring the DB seed. */
export function allIndiaStateSlugs(): string[] {
  return ENTRIES.map((e) => e.slug);
}

/** Read-only access for health reporting and tests (defensive copy). */
export function indiaStateEntries(): readonly IndiaStateEntry[] {
  return [...ENTRIES];
}

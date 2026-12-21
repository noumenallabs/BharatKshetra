// Batch gate: the checks every data change must pass before merge.
//
// It judges only what a change adds or edits, against everything already in
// the base, so existing data is not held to the new bar all at once.
//
//   errors    block the merge (provenance, grounding, scope, duplicates, size);
//   warnings  are shown in the report for the reviewer (statistical anomalies).
//
// Rules and thresholds are documented in docs/data/pipeline.md.

import {
  buildCoarseDistrictIndex,
  addToCoarseDistrictIndex,
  calculateGeodesicDistanceMeters,
  findCoarseDuplicateInIndex,
  normalizeTempleNameForMatch,
  type ExistingEntity,
} from "../entity-matcher";
import { nonHinduFaith } from "../faith-scope";
import { namesShrine, nonShrineKind } from "../shrine-scope";
import {
  classifySource,
  distinctiveNameTokens,
  foldTransliteration,
  type SourceSubject,
} from "./source-specificity";
import {
  claimSupported,
  mentionsOpeningHours,
  MIN_QUOTE_CHARS,
  normalizeText,
  type Evidence,
} from "./grounding";

export interface SeedTempleRecord extends SourceSubject {
  slug: string;
  name_local?: string | null;
  district_slug: string;
  state_slug: string;
  latitude: number;
  longitude: number;
  presiding_deity?: string | null;
  summary_en?: string | null;
  historical_claim?: string | null;
  opening_hours?: string | null;
  evidence_level?: string;
  source_url: string;
  official_url?: string | null;
  evidence?: Evidence[];
}

export interface GateConfig {
  /** P5: new records one change may add. */
  maxNewRecords: number;
  /** P2: new records one source URL may back. */
  maxRecordsPerSource: number;
  /** W1: a state is flagged when it gains more than this many records… */
  stateSurgeMinAdded: number;
  /** …and more than this multiple of what it had. */
  stateSurgeRatio: number;
  /** W3: identical summary skeletons beyond this count are flagged as templated. */
  templatedSkeletonMax: number;
  /** G6: one quote on records further apart than this is about one of them at most. */
  sharedQuoteMaxMeters: number;
  /** D1: same-name records closer than this are one temple, whatever their district. */
  duplicateMeters: number;
  /** L2: margin, in degrees, around a state's existing records. */
  stateEnvelopeMarginDeg: number;
  /** L2: states with fewer existing records than this are not checked. */
  stateEnvelopeMinRecords: number;
  /** L1: where a point lies relative to India; omit to skip the check. */
  placeInIndia?: (lat: number, lng: number) => "in" | "border" | "out";
}

export const DEFAULT_GATE_CONFIG: GateConfig = {
  maxNewRecords: 1000,
  maxRecordsPerSource: 5,
  stateSurgeMinAdded: 50,
  stateSurgeRatio: 1,
  templatedSkeletonMax: 20,
  sharedQuoteMaxMeters: 1000,
  duplicateMeters: 500,
  stateEnvelopeMarginDeg: 0.5,
  stateEnvelopeMinRecords: 20,
};

export type FindingCode =
  | "BATCH_TOO_LARGE"
  | "GENERIC_SOURCE"
  | "SOURCE_CONCENTRATION"
  | "UNGROUNDED_CLAIM"
  | "SOURCE_UNREACHABLE"
  | "EVIDENCE_OFF_TOPIC"
  | "SHARED_QUOTE"
  | "EVIDENCE_ELSEWHERE"
  | "SHRINE_UNCONFIRMED"
  | "OUTSIDE_INDIA"
  | "OUTSIDE_STATE"
  | "NOT_A_HINDU_SHRINE"
  | "DUPLICATE"
  | "POSSIBLE_DUPLICATE"
  | "STATE_SURGE"
  | "TEMPLATED_TEXT"
  | "ROUTE_UNSOURCED"
  | "ROUTE_NO_STATE"
  | "ROUTE_UNKNOWN_STOP";

export interface Finding {
  severity: "error" | "warning";
  code: FindingCode;
  message: string;
  slugs?: string[];
}

export interface GateResult {
  findings: Finding[];
  stats: {
    baseRecords: number;
    headRecords: number;
    added: number;
    modified: number;
    addedByState: Record<string, number>;
    addedSourceKinds: Record<string, number>;
  };
}

const key = (r: { state_slug: string; slug: string }) =>
  `${r.state_slug}:${r.slug}`;

/** Factual fields that need evidence when a change sets or alters them. */
const EVIDENCED_FIELDS = ["historical_claim", "opening_hours"] as const;

function factualValue(
  r: SeedTempleRecord,
  field: (typeof EVIDENCED_FIELDS)[number],
): string | null {
  if (field === "historical_claim") {
    const v = r.historical_claim?.trim();
    return v ? v : null;
  }
  if (r.opening_hours?.trim()) return r.opening_hours.trim();
  // Hours written into the summary count as an hours claim.
  return mentionsOpeningHours(r.summary_en)
    ? (r.summary_en ?? "").trim()
    : null;
}

function checkEvidence(
  r: SeedTempleRecord,
  field: (typeof EVIDENCED_FIELDS)[number],
  value: string,
): string | null {
  const ev = (r.evidence ?? []).filter((e) => e.field === field);
  if (ev.length === 0) return `${field} has no evidence quote`;
  for (const e of ev) {
    if (!e.quote || e.quote.trim().length < MIN_QUOTE_CHARS) continue;
    if (!classifySource(e.source_url, r).specific) continue;
    if (claimSupported(value, e.quote).supported) return null;
  }
  const first = ev[0];
  if (!first.quote || first.quote.trim().length < MIN_QUOTE_CHARS) {
    return `${field} evidence quote is shorter than ${MIN_QUOTE_CHARS} characters`;
  }
  const spec = classifySource(first.source_url, r);
  if (!spec.specific)
    return `${field} evidence source is not about this temple: ${spec.reason}`;
  const missing = claimSupported(value, first.quote).missing;
  return `${field} says things its quote does not: ${missing.slice(0, 5).join(", ")}`;
}

/** Name tokens that identify this temple, transliteration-folded. */
function identityTokens(r: SeedTempleRecord): string[] {
  const distinctive = distinctiveNameTokens(r);
  const tokens =
    distinctive.length > 0
      ? distinctive
      : normalizeTempleNameForMatch(r.name_en).filter((t) => t.length >= 3);
  return tokens.map(foldTransliteration);
}

const foldText = (s: string) =>
  foldTransliteration(normalizeText(s).replace(/[^\p{L}\p{N}]+/gu, " "));

function urlText(url: string): string {
  try {
    const u = new URL(url);
    return decodeURIComponent(u.pathname).replace(/[_/-]+/g, " ");
  } catch {
    return "";
  }
}

/**
 * G5: is this evidence about the record? The quote names the temple, or the
 * page does: a Wikipedia article whose title names it, or a URL path that
 * does. A district "places of interest" page quoted about another site is not.
 */
export function evidenceAboutRecord(e: Evidence, r: SeedTempleRecord): boolean {
  const tokens = identityTokens(r);
  if (tokens.length === 0) return true;
  const quote = foldText(e.quote ?? "");
  if (tokens.some((t) => quote.includes(t))) return true;
  const spec = classifySource(e.source_url, r);
  if (spec.kind === "wikipedia_article") return spec.specific;
  const path = foldText(urlText(e.source_url));
  return tokens.some((t) => path.includes(t));
}

/** S2: names that are an event, a place or a landform, not a shrine. */
const NON_SHRINE_SUBJECT =
  /\b(riots?|massacre|attack|bombings?|battle|war|earthquake|flood|cyclone|election|peak|mountain|hills?|river|lake|tree|forest|sanctuary|national park|waterfalls?|district|tehsil|taluka|mandal|block|village|town|city|municipality|railway|station|airport|school|college|university|hospital|museum|stadium|dam|bridge|fort|palace)\b/i;

const STATE_NAMES = new Set([
  "andaman and nicobar islands",
  "andhra pradesh",
  "arunachal pradesh",
  "assam",
  "bihar",
  "chandigarh",
  "chhattisgarh",
  "dadra and nagar haveli and daman and diu",
  "delhi",
  "goa",
  "gujarat",
  "haryana",
  "himachal pradesh",
  "jammu and kashmir",
  "jharkhand",
  "karnataka",
  "kerala",
  "ladakh",
  "lakshadweep",
  "madhya pradesh",
  "maharashtra",
  "manipur",
  "meghalaya",
  "mizoram",
  "nagaland",
  "odisha",
  "puducherry",
  "punjab",
  "rajasthan",
  "sikkim",
  "tamil nadu",
  "telangana",
  "tripura",
  "uttar pradesh",
  "uttarakhand",
  "west bengal",
  "india",
]);

/** Events: never a shrine, even when the name mentions a deity ("Jagannath Rathayatra"). */
const EVENT =
  /\b(riots?|massacre|attack|bombings?|battle|war|earthquake|flood|cyclone|election|festival|rathayatra|ratha yatra|rath yatra|procession|mela)\b(?!\s+memorial)/i;

/** A name that says where it is, outside India ("Tripura Sundari Temple, Nepal"). */
const FOREIGN =
  /,\s*(nepal|pakistan|bangladesh|sri lanka|bhutan|tibet|china|myanmar)\s*$/i;

/** Why a new record's name (or its source's title) is not a shrine, or null. */
export function nonShrineSubject(
  name: string,
  sourceUrl?: string,
): string | null {
  const title = sourceUrl ? urlText(sourceUrl) : "";
  if (FOREIGN.test(name)) return "name places it outside India";
  if (/wikipedia\.org/.test(sourceUrl ?? "") && EVENT.test(title))
    return "source is an article about an event, not a shrine";
  if (namesShrine(name)) return null;
  if (EVENT.test(name)) return "name is an event, not a shrine";
  const m = /^(.+),\s*([^,]+)$/.exec(name.trim());
  if (m && STATE_NAMES.has(m[2].toLowerCase().trim()))
    return 'name is a place ("Town, State"), not a shrine';
  if (NON_SHRINE_SUBJECT.test(name))
    return "name is a place or a landform, not a shrine";
  return null;
}

const SHRINE_WORD =
  /\b(temples?|shrines?|mandir\w*|devasthan\w*|devalay\w*|kovil|koil|place of worship|pilgrimage|deity|deities|idol|sanctum|worshipp?ed)\b/i;

/** S2: a quote that calls the record a shrine, from a quote or page that names it. */
function quoteCallsItAShrine(e: Evidence, r: SeedTempleRecord): boolean {
  if (!SHRINE_WORD.test(e.quote ?? "")) return false;
  const tokens = identityTokens(r);
  const quote = foldText(e.quote ?? "");
  if (tokens.length === 0 || tokens.some((t) => quote.includes(t))) return true;
  const spec = classifySource(e.source_url, r);
  return spec.kind === "wikipedia_article" && spec.specific;
}

/** One record's name words all appear in the other's: the same temple, named more or less fully. */
function sameTemple(a: SeedTempleRecord, b: SeedTempleRecord): boolean {
  const ta = new Set(identityTokens(a));
  const tb = new Set(identityTokens(b));
  if (ta.size === 0 || tb.size === 0) return false;
  const [small, large] = ta.size <= tb.size ? [ta, tb] : [tb, ta];
  return [...small].every((t) => large.has(t));
}

/** D1 key: the name with generic words dropped, run together and folded. */
function duplicateKey(r: SeedTempleRecord): string | null {
  // Numerals stay as written: "Patalesvara II" and "III" are two temples.
  const key = normalizeTempleNameForMatch(r.name_en)
    .map((t) => (/^([ivx]+|\d+)$/.test(t) ? `#${t}#` : foldTransliteration(t)))
    .join("");
  return key.replace(/#[^#]*#/g, "").length >= 4 ? key : null;
}

/** Summary with names and numbers replaced: identical skeletons mean generated boilerplate. */
export function summarySkeleton(r: SeedTempleRecord): string | null {
  const s = r.summary_en?.trim();
  if (!s || s.length < 60) return null;
  return s
    .replace(/\d+(?:[:.,]\d+)?/g, "#")
    .replace(/\b[A-Z][\p{L}'#-]*/gu, "N")
    .replace(/\s+/g, " ")
    .slice(0, 160);
}

function changedFields(
  before: SeedTempleRecord,
  after: SeedTempleRecord,
): Set<string> {
  const fields = new Set<string>();
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of keys) {
    const a = (before as unknown as Record<string, unknown>)[k];
    const b = (after as unknown as Record<string, unknown>)[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) fields.add(k);
  }
  return fields;
}

const entity = (r: SeedTempleRecord): ExistingEntity => ({
  id: key(r),
  name: r.name_en,
  latitude: r.latitude,
  longitude: r.longitude,
});

export function analyzeTempleBatch(
  base: SeedTempleRecord[],
  head: SeedTempleRecord[],
  config: GateConfig = DEFAULT_GATE_CONFIG,
): GateResult {
  const findings: Finding[] = [];
  const baseByKey = new Map(base.map((r) => [key(r), r]));
  const added: SeedTempleRecord[] = [];
  const modified: Array<{
    before: SeedTempleRecord;
    after: SeedTempleRecord;
    fields: Set<string>;
  }> = [];
  for (const r of head) {
    const before = baseByKey.get(key(r));
    if (!before) added.push(r);
    else {
      const fields = changedFields(before, r);
      if (fields.size > 0) modified.push({ before, after: r, fields });
    }
  }

  const perRecord = new Map<FindingCode, Map<string, string[]>>();
  const flag = (code: FindingCode, reason: string, slug: string) => {
    const byReason = perRecord.get(code) ?? new Map<string, string[]>();
    byReason.set(reason, [...(byReason.get(reason) ?? []), slug]);
    perRecord.set(code, byReason);
  };

  // P5 — reviewable size.
  if (added.length > config.maxNewRecords) {
    findings.push({
      severity: "error",
      code: "BATCH_TOO_LARGE",
      message: `${added.length} new records; at most ${config.maxNewRecords} per change. Split by state.`,
    });
  }

  // P1 — every new or re-sourced record cites a source about that temple.
  const addedSourceKinds: Record<string, number> = {};
  const sourceUse = new Map<string, string[]>();
  const sourced = [
    ...added,
    ...modified.filter((m) => m.fields.has("source_url")).map((m) => m.after),
  ];
  for (const r of sourced) {
    const spec = classifySource(r.source_url, r);
    addedSourceKinds[spec.kind] = (addedSourceKinds[spec.kind] ?? 0) + 1;
    if (!spec.specific) {
      const reason = spec.reason
        .replace(/home page of [^,\s]+/, "home page of a site")
        .replace(/"[^"]*"/, "…");
      flag("GENERIC_SOURCE", reason, r.slug);
    }
    sourceUse.set(r.source_url, [
      ...(sourceUse.get(r.source_url) ?? []),
      r.slug,
    ]);
  }

  // P2 — one page cannot vouch for many temples.
  const concentrated = [...sourceUse.entries()]
    .filter(([, slugs]) => slugs.length > config.maxRecordsPerSource)
    .sort((a, b) => b[1].length - a[1].length);
  if (concentrated.length > 0) {
    const records = concentrated.reduce((a, [, slugs]) => a + slugs.length, 0);
    findings.push({
      severity: "error",
      code: "SOURCE_CONCENTRATION",
      message: `${concentrated.length} source URL(s) each back more than ${config.maxRecordsPerSource} new records (${records} records in all). Most used: ${concentrated
        .slice(0, 5)
        .map(([url, slugs]) => `${url} ×${slugs.length}`)
        .join(", ")}.`,
      slugs: concentrated.flatMap(([, slugs]) => slugs),
    });
  }

  // G1–G3 — history and hours need a quote that contains them.
  const evidenceTargets: Array<{
    r: SeedTempleRecord;
    fields: Array<(typeof EVIDENCED_FIELDS)[number]>;
  }> = [
    ...added.map((r) => ({ r, fields: [...EVIDENCED_FIELDS] })),
    ...modified.map((m) => ({
      r: m.after,
      fields: EVIDENCED_FIELDS.filter((f) =>
        f === "opening_hours"
          ? (m.fields.has("opening_hours") || m.fields.has("summary_en")) &&
            factualValue(m.after, f) !== factualValue(m.before, f)
          : m.fields.has(f),
      ),
    })),
  ];
  for (const { r, fields } of evidenceTargets) {
    for (const f of fields) {
      const value = factualValue(r, f);
      if (!value) continue;
      const problem = checkEvidence(r, f, value);
      if (problem)
        flag("UNGROUNDED_CLAIM", problem.replace(/: .*$/, ""), r.slug);
    }
  }

  // S1 — Hindu shrines only.
  for (const r of added) {
    const faith = nonHinduFaith(r.name_en, r.name_local);
    if (faith) flag("NOT_A_HINDU_SHRINE", `name reads as ${faith}`, r.slug);
    const kind = nonShrineKind(r.name_en);
    if (kind)
      flag(
        "NOT_A_HINDU_SHRINE",
        `name reads as a ${kind.replace("_", " ")}`,
        r.slug,
      );
  }

  // S2 — a new record is a shrine, not an event or a place; a name that does
  // not say so needs a quote that does.
  for (const r of added) {
    if (nonHinduFaith(r.name_en, r.name_local)) continue; // already S1
    const subject = nonShrineSubject(r.name_en, r.source_url);
    if (subject) flag("NOT_A_HINDU_SHRINE", subject, r.slug);
    else if (
      !namesShrine(r.name_en) &&
      !(r.evidence ?? []).some((e) => quoteCallsItAShrine(e, r))
    ) {
      flag(
        "SHRINE_UNCONFIRMED",
        "name does not say it is a shrine, and no evidence quote names it as one",
        r.slug,
      );
    }
  }

  // L1, L2 — new records lie in India, and near the rest of their state.
  const envelope = new Map<
    string,
    {
      n: number;
      minLat: number;
      maxLat: number;
      minLng: number;
      maxLng: number;
    }
  >();
  for (const r of base) {
    const e = envelope.get(r.state_slug) ?? {
      n: 0,
      minLat: Infinity,
      maxLat: -Infinity,
      minLng: Infinity,
      maxLng: -Infinity,
    };
    e.n++;
    e.minLat = Math.min(e.minLat, r.latitude);
    e.maxLat = Math.max(e.maxLat, r.latitude);
    e.minLng = Math.min(e.minLng, r.longitude);
    e.maxLng = Math.max(e.maxLng, r.longitude);
    envelope.set(r.state_slug, e);
  }
  const moved = modified
    .filter((m) => m.fields.has("latitude") || m.fields.has("longitude"))
    .map((m) => m.after);
  for (const r of [...added, ...moved]) {
    const placement = config.placeInIndia?.(r.latitude, r.longitude) ?? "in";
    if (placement === "out") {
      flag("OUTSIDE_INDIA", "coordinates are outside India", r.slug);
      continue;
    }
    if (placement === "border") {
      flag(
        "OUTSIDE_STATE",
        "coordinates are on the international border; check which side",
        r.slug,
      );
      continue;
    }
    const e = envelope.get(r.state_slug);
    const m = config.stateEnvelopeMarginDeg;
    if (
      e &&
      e.n >= config.stateEnvelopeMinRecords &&
      (r.latitude < e.minLat - m ||
        r.latitude > e.maxLat + m ||
        r.longitude < e.minLng - m ||
        r.longitude > e.maxLng + m)
    ) {
      flag(
        "OUTSIDE_STATE",
        "coordinates are well outside the state's other records",
        r.slug,
      );
    }
  }

  // G5, G6 — evidence a change adds names its temple, and one quote is not
  // spread over temples in different places.
  const beforeByKey = new Map(modified.map((m) => [key(m.after), m.before]));
  // Keyed by page and quote: boilerplate repeated across Wikipedia's own
  // articles on each temple is fine; one page's sentence on many temples is not.
  const quoteKey = (e: Evidence) =>
    `${e.source_url} ${normalizeText(e.quote ?? "")
      .replace(/\s+/g, " ")
      .trim()}`;
  const quoteUse = new Map<string, SeedTempleRecord[]>();
  for (const r of head) {
    for (const e of r.evidence ?? []) {
      if ((e.quote ?? "").trim().length < MIN_QUOTE_CHARS) continue;
      const q = quoteKey(e);
      quoteUse.set(q, [...(quoteUse.get(q) ?? []), r]);
    }
  }
  const changedKeys = new Set([
    ...added.map(key),
    ...modified.map((m) => key(m.after)),
  ]);
  for (const r of head) {
    if (!changedKeys.has(key(r))) continue;
    const before = beforeByKey.get(key(r));
    const old = new Set((before?.evidence ?? []).map((e) => JSON.stringify(e)));
    for (const e of r.evidence ?? []) {
      if (old.has(JSON.stringify(e))) continue;
      if (!evidenceAboutRecord(e, r)) {
        flag(
          "EVIDENCE_OFF_TOPIC",
          "evidence quote and its page do not name the temple",
          r.slug,
        );
        continue;
      }
      const elsewhere = (quoteUse.get(quoteKey(e)) ?? []).some(
        (o) =>
          key(o) !== key(r) &&
          // A same-named record is the same temple filed twice (a duplicate
          // already in the seeds), not a quote spread over two temples.
          !sameTemple(o, r) &&
          calculateGeodesicDistanceMeters(
            r.latitude,
            r.longitude,
            o.latitude,
            o.longitude,
          ) > config.sharedQuoteMaxMeters,
      );
      if (elsewhere)
        flag(
          "SHARED_QUOTE",
          "one page's quote backs temples in different places",
          r.slug,
        );
    }
  }

  // D1 — no duplicates of what exists or of each other.
  const byDistrict = new Map<
    string,
    ReturnType<typeof buildCoarseDistrictIndex>
  >();
  const dupFlagged = new Set<string>();
  const districtKey = (r: SeedTempleRecord) =>
    `${r.state_slug}:${r.district_slug}`;
  for (const r of head) {
    if (!baseByKey.has(key(r))) continue;
    const dk = districtKey(r);
    const idx = byDistrict.get(dk) ?? buildCoarseDistrictIndex([]);
    addToCoarseDistrictIndex(idx, entity(r));
    byDistrict.set(dk, idx);
  }
  for (const r of added) {
    const dk = districtKey(r);
    const idx = byDistrict.get(dk) ?? buildCoarseDistrictIndex([]);
    const dup = findCoarseDuplicateInIndex(
      { name: r.name_en, latitude: r.latitude, longitude: r.longitude },
      idx,
    );
    if (dup?.tier === "merge") {
      dupFlagged.add(key(r));
      flag(
        "DUPLICATE",
        "same name as a record in the same district, within 500 m",
        `${r.slug} = ${dup.matchedEntityId}`,
      );
    } else if (dup?.tier === "review") {
      flag(
        "POSSIBLE_DUPLICATE",
        "same name as a record in the same district, 500 m–2 km apart",
        `${r.slug} ≈ ${dup.matchedEntityId}`,
      );
    }
    addToCoarseDistrictIndex(idx, entity(r));
    byDistrict.set(dk, idx);
  }

  // D1 by folded name: catches what the district index cannot — the same
  // temple filed under two district slugs ("wadhwan-taluka", "surendranagar")
  // or spelled apart ("Ranakdevi's", "Ranak Devi's").
  const cell = (lat: number, lng: number) =>
    `${Math.floor(lat * 100)}:${Math.floor(lng * 100)}`;
  const grid = new Map<string, SeedTempleRecord[]>();
  const place = (r: SeedTempleRecord) => {
    const c = cell(r.latitude, r.longitude);
    grid.set(c, [...(grid.get(c) ?? []), r]);
  };
  for (const r of head) if (baseByKey.has(key(r))) place(r);
  for (const r of added) {
    const k = dupFlagged.has(key(r)) ? null : duplicateKey(r);
    if (k) {
      const la = Math.floor(r.latitude * 100);
      const lo = Math.floor(r.longitude * 100);
      let match: SeedTempleRecord | undefined;
      for (let dy = -1; dy <= 1 && !match; dy++)
        for (let dx = -1; dx <= 1 && !match; dx++)
          match = (grid.get(`${la + dy}:${lo + dx}`) ?? []).find(
            (o) =>
              duplicateKey(o) === k &&
              calculateGeodesicDistanceMeters(
                r.latitude,
                r.longitude,
                o.latitude,
                o.longitude,
              ) <= config.duplicateMeters,
          );
      if (match)
        flag(
          "DUPLICATE",
          "same name as another record within 500 m",
          `${r.slug} = ${key(match)}`,
        );
    }
    place(r);
  }

  // W1 — growth far beyond what a state had.
  const baseByState: Record<string, number> = {};
  for (const r of base)
    baseByState[r.state_slug] = (baseByState[r.state_slug] ?? 0) + 1;
  const addedByState: Record<string, number> = {};
  for (const r of added)
    addedByState[r.state_slug] = (addedByState[r.state_slug] ?? 0) + 1;
  const surges = Object.entries(addedByState)
    .filter(
      ([s, n]) =>
        n > config.stateSurgeMinAdded &&
        n > (baseByState[s] ?? 0) * config.stateSurgeRatio,
    )
    .map(([s, n]) => `${s} +${n} (had ${baseByState[s] ?? 0})`);
  if (surges.length > 0) {
    findings.push({
      severity: "warning",
      code: "STATE_SURGE",
      message: `States more than doubling: ${surges.join(", ")}. Check these against an independent count.`,
    });
  }

  // W3 — generated boilerplate.
  const skeletons = new Map<string, string[]>();
  for (const r of added) {
    const s = summarySkeleton(r);
    if (s) skeletons.set(s, [...(skeletons.get(s) ?? []), r.slug]);
  }
  const templated = [...skeletons.values()].filter(
    (v) => v.length > config.templatedSkeletonMax,
  );
  if (templated.length > 0) {
    findings.push({
      severity: "warning",
      code: "TEMPLATED_TEXT",
      message: `${templated.reduce((a, v) => a + v.length, 0)} summaries share ${templated.length} identical sentence pattern(s) with only names and numbers swapped.`,
      slugs: templated.flat(),
    });
  }

  const severityOf: Record<string, Finding["severity"]> = {
    POSSIBLE_DUPLICATE: "warning",
    OUTSIDE_STATE: "warning",
  };
  for (const [code, byReason] of perRecord) {
    const total = new Set(
      [...byReason.values()].flat().map((v) => v.split(" ")[0]),
    ).size;
    const reasons = [...byReason.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 5)
      .map(([reason, slugs]) => `${slugs.length}× ${reason}`)
      .join("; ");
    findings.push({
      severity: severityOf[code] ?? "error",
      code,
      message: `${total} record(s): ${reasons}`,
      slugs: [...byReason.values()].flat(),
    });
  }

  return {
    findings,
    stats: {
      baseRecords: base.length,
      headRecords: head.length,
      added: added.length,
      modified: modified.length,
      addedByState,
      addedSourceKinds,
    },
  };
}

// ── Circuits ────────────────────────────────────────────────────────────────

export interface GateRoute {
  slug: string;
  stateSlug?: string;
  sources?: Array<{ title?: string; url: string }>;
  waypoints: Array<{ templeSlug: string }>;
}

/** C1–C3 for circuits a change adds: sourced, in a state, every stop a known temple. */
export function analyzeRouteBatch(
  baseSlugs: Set<string>,
  head: GateRoute[],
  knownTempleSlugs: Set<string>,
  validStates: Set<string>,
): Finding[] {
  const findings: Finding[] = [];
  const added = head.filter((r) => !baseSlugs.has(r.slug));
  const unsourced: string[] = [];
  const noState: string[] = [];
  const unknownStops: string[] = [];
  for (const r of added) {
    const sources = r.sources ?? [];
    const good = sources.some((s) => {
      try {
        const u = new URL(s.url);
        return u.pathname.replace(/\/+$/, "") !== "";
      } catch {
        return false;
      }
    });
    if (!good) unsourced.push(r.slug);
    if (!r.stateSlug || !validStates.has(r.stateSlug)) noState.push(r.slug);
    for (const w of r.waypoints) {
      if (!knownTempleSlugs.has(w.templeSlug))
        unknownStops.push(`${r.slug} → ${w.templeSlug}`);
    }
  }
  if (unsourced.length > 0) {
    findings.push({
      severity: "error",
      code: "ROUTE_UNSOURCED",
      message: `${unsourced.length} new circuit(s) cite no source page showing the route is recognised.`,
      slugs: unsourced,
    });
  }
  if (noState.length > 0) {
    findings.push({
      severity: "error",
      code: "ROUTE_NO_STATE",
      message: `${noState.length} new circuit(s) have no valid stateSlug.`,
      slugs: noState,
    });
  }
  if (unknownStops.length > 0) {
    findings.push({
      severity: "error",
      code: "ROUTE_UNKNOWN_STOP",
      message: `${unknownStops.length} stop(s) name a temple slug that is not in the seed data (exact match required).`,
      slugs: unknownStops,
    });
  }
  return findings;
}

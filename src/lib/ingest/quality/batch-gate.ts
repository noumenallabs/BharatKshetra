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
  findCoarseDuplicateInIndex,
  type ExistingEntity,
} from "../entity-matcher";
import { nonHinduFaith } from "../faith-scope";
import { nonShrineKind } from "../shrine-scope";
import { classifySource, type SourceSubject } from "./source-specificity";
import {
  claimSupported,
  mentionsOpeningHours,
  MIN_QUOTE_CHARS,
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
}

export const DEFAULT_GATE_CONFIG: GateConfig = {
  maxNewRecords: 1000,
  maxRecordsPerSource: 5,
  stateSurgeMinAdded: 50,
  stateSurgeRatio: 1,
  templatedSkeletonMax: 20,
};

export type FindingCode =
  | "BATCH_TOO_LARGE"
  | "GENERIC_SOURCE"
  | "SOURCE_CONCENTRATION"
  | "UNGROUNDED_CLAIM"
  | "SOURCE_UNREACHABLE"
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

  // D1 — no duplicates of what exists or of each other.
  const byDistrict = new Map<
    string,
    ReturnType<typeof buildCoarseDistrictIndex>
  >();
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

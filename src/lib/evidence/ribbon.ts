/**
 * Pure data -> layout model for the evidence ribbon. Maps a temple's history
 * claims onto three lanes (inscription, scholarship, tradition) and a year
 * axis. No React here: the component in components/evidence renders it.
 *
 * Tradition is undated by nature, so it has no spans, only a presence flag and
 * a count. Claims without a resolvable period still count but draw no span.
 */
import { resolvePeriod } from "./periods";

export type RibbonLane = "inscription" | "scholarship" | "tradition";

export interface RibbonHistoryItem {
  kind: string;
  periodLabel?: string | null;
  label?: string;
}

export interface Span {
  start: number;
  end: number;
  label: string;
  count: number;
}

export interface RibbonModel {
  axis: { from: number; to: number; ticks: number[] };
  lanes: {
    inscription: Span[];
    scholarship: Span[];
    tradition: { present: boolean; count: number };
  };
  counts: { inscription: number; scholarship: number; tradition: number };
  undatedCounts: { inscription: number; scholarship: number };
  isEmpty: boolean;
  isUndatedOnly: boolean;
}

const DEFAULT_FROM = 900;
const DEFAULT_TO = 1900;
const TICK_STEP = 200;

export function laneForKind(kind: string): RibbonLane | null {
  switch (kind) {
    case "official_record":
    case "inscription":
      return "inscription";
    case "scholarly_interpretation":
      return "scholarship";
    case "oral_tradition":
      return "tradition";
    default:
      return null;
  }
}

/** Years below zero render as "300 BCE"; zero and above as plain numbers. */
export function formatYear(year: number): string {
  return year < 0 ? `${-year} BCE` : `${year}`;
}

export function spanRange(span: Span): string {
  return `${formatYear(span.start)}–${formatYear(span.end)}`;
}

export function claimsWord(count: number): string {
  return count === 1 ? "1 claim" : `${count} claims`;
}

export function spanTitle(span: Span): string {
  return `${span.label} · ~${spanRange(span)} · ${claimsWord(span.count)}`;
}

/** One-sentence summary used for aria-labels. Never states a claimed date. */
export function describeRibbon(model: RibbonModel): string {
  if (model.isEmpty) return "Evidence timeline: no dated evidence yet.";
  const parts: string[] = [];
  const describe = (name: string, spans: Span[], undatedCount: number) => {
    if (spans.length > 0) {
      const spanSummary = spans
        .map((s) => `${s.label} (${spanRange(s)})`)
        .join(", ");
      parts.push(
        undatedCount > 0
          ? `${name} in ${spanSummary}, plus ${claimsWord(undatedCount)} undated`
          : `${name} in ${spanSummary}`,
      );
      return;
    }
    if (undatedCount > 0) {
      parts.push(`${name}, undated (${claimsWord(undatedCount)})`);
    }
  };
  describe(
    "inscriptions",
    model.lanes.inscription,
    model.undatedCounts.inscription,
  );
  describe(
    "scholarship",
    model.lanes.scholarship,
    model.undatedCounts.scholarship,
  );
  if (model.lanes.tradition.present) {
    parts.push(
      `tradition, undated (${claimsWord(model.lanes.tradition.count)})`,
    );
  }
  return `Evidence timeline: ${parts.join("; ")}.`;
}

function floorTo100(year: number): number {
  return Math.floor(year / 100) * 100;
}

function ceilTo100(year: number): number {
  return Math.ceil(year / 100) * 100;
}

export function buildRibbon(
  history: readonly RibbonHistoryItem[],
  opts: { from?: number; to?: number } = {},
): RibbonModel {
  const counts = { inscription: 0, scholarship: 0, tradition: 0 };
  const merged: Record<"inscription" | "scholarship", Map<string, Span>> = {
    inscription: new Map(),
    scholarship: new Map(),
  };

  for (const item of history) {
    const lane = laneForKind(item.kind);
    if (!lane) continue;
    counts[lane] += 1;
    if (lane === "tradition") continue;

    const period = resolvePeriod(item.periodLabel);
    if (!period) continue;
    const bucket = merged[lane];
    const existing = bucket.get(period.key);
    if (existing) {
      existing.count += 1;
    } else {
      bucket.set(period.key, {
        start: period.start,
        end: period.end,
        label: period.label,
        count: 1,
      });
    }
  }

  const resolved = [
    ...merged.inscription.values(),
    ...merged.scholarship.values(),
  ];
  let from = opts.from ?? DEFAULT_FROM;
  let to = opts.to ?? DEFAULT_TO;
  if (resolved.length > 0) {
    const lo = Math.min(...resolved.map((s) => s.start));
    const hi = Math.max(...resolved.map((s) => s.end));
    if (lo < from) from = floorTo100(lo);
    if (hi > to) to = ceilTo100(hi);
  }

  const clip = (bucket: Map<string, Span>): Span[] =>
    [...bucket.values()]
      .map((s) => ({
        ...s,
        start: Math.max(s.start, from),
        end: Math.min(s.end, to),
      }))
      .filter((s) => s.end > s.start)
      .sort((a, b) => a.start - b.start || a.end - b.end);

  const inscription = clip(merged.inscription);
  const scholarship = clip(merged.scholarship);
  const tradition = { present: counts.tradition > 0, count: counts.tradition };

  const datedInscriptionCount = inscription.reduce(
    (sum, s) => sum + s.count,
    0,
  );
  const datedScholarshipCount = scholarship.reduce(
    (sum, s) => sum + s.count,
    0,
  );
  const undatedCounts = {
    inscription: Math.max(0, counts.inscription - datedInscriptionCount),
    scholarship: Math.max(0, counts.scholarship - datedScholarshipCount),
  };

  const totalClaims =
    counts.inscription + counts.scholarship + counts.tradition;
  const isEmpty = totalClaims === 0;
  const isUndatedOnly =
    !isEmpty &&
    inscription.length === 0 &&
    scholarship.length === 0 &&
    !tradition.present;

  const ticks: number[] = [];
  for (let t = from; t <= to; t += TICK_STEP) ticks.push(t);

  return {
    axis: { from, to, ticks },
    lanes: { inscription, scholarship, tradition },
    counts,
    undatedCounts,
    isEmpty,
    isUndatedOnly,
  };
}

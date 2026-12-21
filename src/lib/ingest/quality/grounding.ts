// Grounding: a field may carry only what its source says.
//
// Every factual field arrives with evidence: the exact span of source text it
// was read from. Two deterministic checks, no model involved:
//
//   1. quoteInSource   the span really occurs in the captured source text;
//   2. claimSupported  the claim's checkable atoms (numbers, years, clock
//                      times, proper names) all occur in that span.
//
// A model can extract and phrase; it cannot add a fact the quote lacks.
// See docs/data/pipeline.md, rules G1–G3.

export interface Evidence {
  /** The record field this evidence backs, e.g. "historical_claim". */
  field: string;
  /** Verbatim span of the source text. */
  quote: string;
  source_url: string;
  /** ISO time the source was fetched. */
  retrieved_at?: string;
  /** sha256 of the captured source text, when a snapshot was stored. */
  snapshot_sha256?: string;
}

export const MIN_QUOTE_CHARS = 20;

/** Folds the differences scraping introduces: Unicode forms, case, quotes, dashes, spacing. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019\u201b\u2032`]/g, "'")
    .replace(/[\u201c\u201d\u201f\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Reduces fetched HTML to visible text so quotes can be matched against it. */
export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

/** Letters and digits only, footnote markers ("[1]", "[citation needed]") removed. */
function squash(text: string): string {
  return normalizeText(
    text.replace(/\[(\d+|[a-z ]+needed|note \d+)\]/gi, " "),
  ).replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * True when the quote occurs in the source text. Compared on letters and
 * digits only, after footnote markers are dropped, so punctuation, spacing and
 * markup differences from scraping do not matter but every word must be there,
 * in order.
 */
export function quoteInSource(quote: string, sourceText: string): boolean {
  if (normalizeText(quote).length < MIN_QUOTE_CHARS) return false;
  const q = squash(quote);
  return q.length > 0 && squash(sourceText).includes(q);
}

const TIME = /\b(\d{1,2})(?::|\.)(\d{2})\s*(a\.?m\.?|p\.?m\.?)?/gi;
const NUMBER = /\b\d+(?:[.,]\d+)?\b/g;
// Capitalized words that are not sentence starts: names of people, dynasties, places, deities.
const PROPER = /(?<![.!?]\s)(?<!^)\b[A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})*/g;
const STOP_PROPER = new Set([
  "The",
  "This",
  "That",
  "Temple",
  "Mandir",
  "Sri",
  "Shri",
  "Shree",
  "Open",
  "Daily",
  "Lord",
  "Goddess",
  "God",
  "Devi",
  "Swamy",
  "Swami",
  "Hindu",
  "Mondays",
  "Monday",
]);

function canonicalTime(h: string, m: string, ampm?: string): string {
  return `${Number(h)}:${m}${ampm ? (ampm[0].toLowerCase() === "a" ? "am" : "pm") : ""}`;
}

/** The parts of a claim a quote must contain for the claim to count as supported. */
export function claimAtoms(claim: string): {
  times: string[];
  numbers: string[];
  names: string[];
} {
  const times = [...claim.matchAll(TIME)].map((m) =>
    canonicalTime(m[1], m[2], m[3]),
  );
  const withoutTimes = claim.replace(TIME, " ");
  const numbers = [...withoutTimes.matchAll(NUMBER)].map((m) =>
    m[0].replace(/,/g, ""),
  );
  const names = [...claim.matchAll(PROPER)]
    .map((m) => m[0])
    .filter((n) => !STOP_PROPER.has(n.split(" ")[0]) || n.includes(" "));
  return { times, numbers, names };
}

export interface SupportResult {
  supported: boolean;
  missing: string[];
}

/**
 * Every number, year and clock time in the claim must occur in the quote, and
 * at least 60% of its proper names: those are exactly what an extractor
 * invents ("founded in 1892 by the Raja of …", "open 6:30 AM–11:00 AM").
 */
export function claimSupported(claim: string, quote: string): SupportResult {
  const atoms = claimAtoms(claim);
  const q = normalizeText(quote);
  const qTimes = new Set(
    [...quote.matchAll(TIME)].map((m) => canonicalTime(m[1], m[2], m[3])),
  );
  const qTimesNoMeridiem = new Set(
    [...qTimes].map((t) => t.replace(/(am|pm)$/, "")),
  );
  const qNumbers = new Set(
    [...quote.replace(TIME, " ").matchAll(NUMBER)].map((m) =>
      m[0].replace(/,/g, ""),
    ),
  );

  const missing: string[] = [];
  for (const t of atoms.times) {
    if (!qTimes.has(t) && !qTimesNoMeridiem.has(t.replace(/(am|pm)$/, "")))
      missing.push(t);
  }
  for (const n of atoms.numbers) if (!qNumbers.has(n)) missing.push(n);
  const missingNames = atoms.names.filter((n) => !q.includes(normalizeText(n)));
  const nameOk =
    atoms.names.length === 0 ||
    missingNames.length <= Math.floor(atoms.names.length * 0.4);
  if (!nameOk) missing.push(...missingNames);
  return { supported: missing.length === 0, missing };
}

/** Clock times in free text: how hours hide inside a summary. */
export function mentionsOpeningHours(text: string | null | undefined): boolean {
  if (!text) return false;
  return (
    /\b\d{1,2}(?::|\.)\d{2}\s*(a\.?m\.?|p\.?m\.?)/i.test(text) ||
    /\b(open|opens|timings?|darshan hours)\b[^.]{0,40}\b\d{1,2}\s*(a\.?m\.?|p\.?m\.?)/i.test(
      text,
    )
  );
}

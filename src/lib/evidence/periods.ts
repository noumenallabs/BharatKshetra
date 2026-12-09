/**
 * Dynasty and period spans used only to place evidence claims on the evidence
 * ribbon. Spans are approximate, drawn from common textbook ranges, and exist
 * for visual placement only. They are never displayed as claimed dates.
 *
 * Negative years are BCE. `end` is the year the period is conventionally
 * closed. `aliases` are matched case-insensitively as whole words inside a
 * claim's period label. Where a bare name is ambiguous (for example
 * "Chalukya") it is assigned to the earliest major line; qualified names
 * ("Western Chalukya") take precedence because longer aliases match first.
 */

export interface PeriodSpan {
  key: string;
  label: string;
  start: number;
  end: number;
  aliases: string[];
}

/** Current year, used as the closing bound of the open-ended modern period. */
const CURRENT_YEAR = 2026;

export const PERIODS: readonly PeriodSpan[] = [
  { key: "maurya", label: "Maurya", start: -322, end: -185, aliases: ["Maurya", "Mauryan", "Mauryas", "Maurya Empire"] },
  { key: "satavahana", label: "Satavahana", start: -100, end: 220, aliases: ["Satavahana", "Satavahanas", "Satavahana", "Andhra Satavahana"] },
  { key: "pallava", label: "Pallava", start: 275, end: 897, aliases: ["Pallava", "Pallavas"] },
  { key: "badami-chalukya", label: "Badami Chalukya", start: 543, end: 753, aliases: ["Badami Chalukya", "Chalukya", "Chalukyas", "Early Chalukya"] },
  { key: "rashtrakuta", label: "Rashtrakuta", start: 753, end: 982, aliases: ["Rashtrakuta", "Rashtrakutas", "Rastrakuta", "Rastrakutas"] },
  { key: "chola", label: "Chola", start: 848, end: 1279, aliases: ["Chola", "Cholas", "Chola Empire", "Imperial Chola", "Imperial Cholas"] },
  { key: "eastern-chalukya", label: "Eastern Chalukya", start: 624, end: 1189, aliases: ["Eastern Chalukya", "Eastern Chalukyas", "Vengi Chalukya"] },
  { key: "western-chalukya", label: "Western Chalukya", start: 973, end: 1189, aliases: ["Western Chalukya", "Western Chalukyas", "Kalyani Chalukya", "Chalukya of Kalyani"] },
  { key: "hoysala", label: "Hoysala", start: 1026, end: 1343, aliases: ["Hoysala", "Hoysalas"] },
  { key: "kakatiya", label: "Kakatiya", start: 1163, end: 1323, aliases: ["Kakatiya", "Kakatiyas"] },
  { key: "pandya", label: "Pandya", start: 1190, end: 1310, aliases: ["Pandya", "Pandyas", "Later Pandya", "Later Pandyas"] },
  { key: "yadava", label: "Yadava (Seuna)", start: 1187, end: 1317, aliases: ["Yadava", "Yadavas", "Seuna", "Seuna Yadava", "Seuva", "Seuvas"] },
  { key: "musunuri-nayaka", label: "Musunuri Nayaka", start: 1325, end: 1368, aliases: ["Musunuri Nayaka", "Musunuri Nayakas"] },
  { key: "reddi", label: "Reddi", start: 1325, end: 1448, aliases: ["Reddi", "Reddis", "Reddy", "Reddys", "Reddi kingdom"] },
  { key: "vijayanagara", label: "Vijayanagara", start: 1336, end: 1646, aliases: ["Vijayanagara", "Vijayanagar", "Vijayanagara Empire", "Vijayanagar Empire"] },
  { key: "gajapati", label: "Gajapati", start: 1434, end: 1541, aliases: ["Gajapati", "Gajapatis", "Gajapati Empire"] },
  { key: "bahmani", label: "Bahmani", start: 1347, end: 1527, aliases: ["Bahmani", "Bahmanis", "Bahmani Sultanate"] },
  { key: "qutb-shahi", label: "Qutb Shahi", start: 1518, end: 1687, aliases: ["Qutb Shahi", "Qutb Shahis", "Qutub Shahi", "Qutbshahi"] },
  { key: "nayaka", label: "Nayaka", start: 1529, end: 1736, aliases: ["Nayaka", "Nayakas", "Nayak", "Madurai Nayaka", "Thanjavur Nayaka"] },
  { key: "maratha", label: "Maratha", start: 1674, end: 1818, aliases: ["Maratha", "Marathas", "Maratha Empire"] },
  { key: "mughal", label: "Mughal", start: 1526, end: 1857, aliases: ["Mughal", "Mughals", "Mughal Empire"] },
  { key: "colonial", label: "British / Colonial", start: 1757, end: 1947, aliases: ["British", "British Raj", "British colonial", "Colonial"] },
  { key: "modern", label: "Modern", start: 1947, end: CURRENT_YEAR, aliases: ["Modern", "Post-independence", "Independent India"] },
];

interface AliasMatcher {
  period: PeriodSpan;
  pattern: RegExp;
  length: number;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Longest aliases are tried first so "Western Chalukya" beats "Chalukya".
const MATCHERS: readonly AliasMatcher[] = PERIODS.flatMap((period) =>
  period.aliases.map((alias) => ({
    period,
    length: alias.length,
    pattern: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(alias)}(?![\\p{L}\\p{N}])`, "iu"),
  })),
).sort((a, b) => b.length - a.length);

const ORDINAL_CENTURY = /(?<![\p{L}\p{N}])(\d{1,2})(?:st|nd|rd|th)\s*(?:c\b\.?|century)/iu;
const CIRCA_YEAR = /(?<![\p{L}\p{N}])c\.?\s*(\d{3,4})(?![\p{L}\p{N}])/iu;
const CE_YEAR = /(?<![\p{L}\p{N}])(\d{3,4})\s*(?:CE|AD)(?![\p{L}\p{N}])/iu;
const BCE_YEAR = /(?<![\p{L}\p{N}])(\d{3,4})\s*BCE?(?![\p{L}\p{N}])/iu;
const BCE_MARK = /\bBCE?\b/i;

function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

function fromCentury(n: number, bce: boolean): PeriodSpan {
  const label = `${n}${ordinalSuffix(n)} century${bce ? " BCE" : ""}`;
  if (bce) {
    return { key: `c:${n}bce`, label, start: -(n * 100), end: -((n - 1) * 100 + 1), aliases: [] };
  }
  const start = (n - 1) * 100;
  return { key: `c:${n}`, label, start, end: start + 99, aliases: [] };
}

function fromYear(year: number): PeriodSpan {
  const label = year < 0 ? `c. ${-year} BCE` : `c. ${year}`;
  return { key: `y:${year}`, label, start: year - 10, end: year + 10, aliases: [] };
}

/**
 * Resolves a free-text period label to an approximate span. Dynasty names win;
 * otherwise an explicit century ("12th century", "12th c.") or year ("c. 1450",
 * "1450 CE") is used. Returns null when nothing resolvable is present.
 */
export function resolvePeriod(label: string | null | undefined): PeriodSpan | null {
  if (!label) return null;
  const text = label.trim();
  if (!text) return null;

  for (const matcher of MATCHERS) {
    if (matcher.pattern.test(text)) return matcher.period;
  }

  const century = ORDINAL_CENTURY.exec(text);
  if (century) {
    const n = Number(century[1]);
    if (n >= 1 && n <= 30) return fromCentury(n, BCE_MARK.test(text));
  }

  const circa = CIRCA_YEAR.exec(text) ?? CE_YEAR.exec(text);
  if (circa) return fromYear(Number(circa[1]));

  const bce = BCE_YEAR.exec(text);
  if (bce) return fromYear(-Number(bce[1]));

  return null;
}

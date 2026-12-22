/**
 * Shared Unicode script detection and BCP-47 language resolution for pan-India
 * temple native-script names (`name_local` / `name_local_lang`).
 */

export type Iso15924Script =
  | "Deva"
  | "Beng"
  | "Guru"
  | "Gujr"
  | "Orya"
  | "Taml"
  | "Telu"
  | "Knda"
  | "Mlym"
  | "Mtei"
  | "Arab"
  | "Tibt"
  | "Latn"
  | "Zyyy";

const INDIC_SCRIPTS = new Set<Iso15924Script>([
  "Deva",
  "Beng",
  "Guru",
  "Gujr",
  "Orya",
  "Taml",
  "Telu",
  "Knda",
  "Mlym",
  "Mtei",
  "Arab",
  "Tibt",
]);

/**
 * Fallback BCP-47 language tag by state/UT slug when a populated `name_local`
 * contains no recognizable script characters (e.g. digits/symbols only).
 */
const STATE_DEFAULT_LANG: Record<string, string> = {
  "andaman-and-nicobar-islands": "hi",
  "andhra-pradesh": "te",
  "arunachal-pradesh": "hi",
  assam: "as",
  bihar: "hi",
  chandigarh: "hi",
  chhattisgarh: "hi",
  "dadra-and-nagar-haveli-and-daman-and-diu": "gu",
  delhi: "hi",
  goa: "kok",
  gujarat: "gu",
  haryana: "hi",
  "himachal-pradesh": "hi",
  "jammu-and-kashmir": "hi",
  jharkhand: "hi",
  karnataka: "kn",
  kerala: "ml",
  ladakh: "bo",
  lakshadweep: "ml",
  "madhya-pradesh": "hi",
  maharashtra: "mr",
  manipur: "mni",
  meghalaya: "en",
  mizoram: "en",
  nagaland: "en",
  odisha: "or",
  puducherry: "ta",
  punjab: "pa",
  rajasthan: "hi",
  sikkim: "ne",
  "tamil-nadu": "ta",
  telangana: "te",
  tripura: "bn",
  "uttar-pradesh": "hi",
  uttarakhand: "hi",
  "west-bengal": "bn",
};

const LANG_TO_SCRIPT: Record<string, Iso15924Script> = {
  te: "Telu",
  hi: "Deva",
  mr: "Deva",
  kok: "Deva",
  ne: "Deva",
  sa: "Deva",
  doi: "Deva",
  ta: "Taml",
  ml: "Mlym",
  kn: "Knda",
  bn: "Beng",
  as: "Beng",
  gu: "Gujr",
  or: "Orya",
  pa: "Guru",
  mni: "Mtei",
  ur: "Arab",
  ks: "Arab",
  bo: "Tibt",
  en: "Latn",
};

function classifyCodePoint(cp: number): Iso15924Script | null {
  // Devanagari + Devanagari Extended / Vedic Extensions
  if (
    (cp >= 0x0900 && cp <= 0x097f) ||
    (cp >= 0xa8e0 && cp <= 0xa8ff) ||
    (cp >= 0x1cd0 && cp <= 0x1cff)
  ) {
    return "Deva";
  }
  // Bengali / Assamese
  if (cp >= 0x0980 && cp <= 0x09ff) return "Beng";
  // Gurmukhi
  if (cp >= 0x0a00 && cp <= 0x0a7f) return "Guru";
  // Gujarati
  if (cp >= 0x0a80 && cp <= 0x0aff) return "Gujr";
  // Odia
  if (cp >= 0x0b00 && cp <= 0x0b7f) return "Orya";
  // Tamil
  if (cp >= 0x0b80 && cp <= 0x0bff) return "Taml";
  // Telugu
  if (cp >= 0x0c00 && cp <= 0x0c7f) return "Telu";
  // Kannada
  if (cp >= 0x0c80 && cp <= 0x0cff) return "Knda";
  // Malayalam
  if (cp >= 0x0d00 && cp <= 0x0d7f) return "Mlym";
  // Meetei Mayek + Meetei Mayek Extensions
  if ((cp >= 0xabc0 && cp <= 0xabff) || (cp >= 0xaae0 && cp <= 0xaaff)) {
    return "Mtei";
  }
  // Arabic / Urdu
  if (cp >= 0x0600 && cp <= 0x06ff) return "Arab";
  // Tibetan
  if (cp >= 0x0f00 && cp <= 0x0fff) return "Tibt";
  // Basic Latin & Latin-1/Extended letters (excluding digits/punctuation)
  if (
    (cp >= 0x0041 && cp <= 0x005a) ||
    (cp >= 0x0061 && cp <= 0x007a) ||
    (cp >= 0x00c0 && cp <= 0x024f) ||
    (cp >= 0x1e00 && cp <= 0x1eff)
  ) {
    return "Latn";
  }
  return null;
}

/**
 * Detects the dominant ISO 15924 script of a native-script temple name.
 * When a string mixes an Indic script with Latin characters (e.g. parenthetical
 * annotations), the dominant Indic script takes precedence over Latin.
 */
export function detectLocalScript(text: string): Iso15924Script {
  const counts = new Map<Iso15924Script, number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    const script = classifyCodePoint(cp);
    if (!script) continue;
    counts.set(script, (counts.get(script) ?? 0) + 1);
  }

  let bestIndic: Iso15924Script | null = null;
  let bestIndicCount = 0;
  for (const [script, count] of counts) {
    if (INDIC_SCRIPTS.has(script) && count > bestIndicCount) {
      bestIndic = script;
      bestIndicCount = count;
    }
  }
  if (bestIndic) return bestIndic;

  if ((counts.get("Latn") ?? 0) > 0) return "Latn";
  return "Zyyy";
}

/**
 * Maps a populated `name_local` string (with optional `stateSlug` for scripts
 * shared by multiple regional languages such as Devanagari and Bengali) to a
 * valid BCP-47 language tag. Returns `null` for null/blank input.
 */
export function detectLocalLang(
  text: string | null | undefined,
  stateSlug?: string | null,
): string | null {
  if (!text) return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const script = detectLocalScript(trimmed);
  const state = stateSlug?.trim().toLowerCase() ?? "";

  switch (script) {
    case "Telu":
      return "te";
    case "Taml":
      return "ta";
    case "Mlym":
      return "ml";
    case "Knda":
      return "kn";
    case "Gujr":
      return "gu";
    case "Orya":
      return "or";
    case "Guru":
      return "pa";
    case "Mtei":
      return "mni";
    case "Arab":
      return "ur";
    case "Tibt":
      return "bo";
    case "Beng":
      return state === "assam" ? "as" : "bn";
    case "Deva":
      if (state === "maharashtra") return "mr";
      if (state === "goa") return "kok";
      if (state === "sikkim") return "ne";
      return "hi";
    case "Latn":
      return "en";
    case "Zyyy":
    default:
      return (state && STATE_DEFAULT_LANG[state]) || "en";
  }
}

/**
 * Maps a BCP-47 language tag (e.g. `te`, `mr`, `ta`, `ml`, `mni`) to its
 * corresponding ISO 15924 script code.
 */
export function langToIso15924Script(
  lang: string | null | undefined,
): Iso15924Script {
  if (!lang) return "Zyyy";
  const base = lang.trim().toLowerCase().split("-")[0];
  return LANG_TO_SCRIPT[base] ?? "Zyyy";
}

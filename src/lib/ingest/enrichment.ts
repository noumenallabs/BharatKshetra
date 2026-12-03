/**
 * Deterministic enrichment for draft temples (Phase 4 of review automation).
 *
 * Two mechanical fills, both high-precision and both landing as draft-status
 * data a curator can still override:
 *   1. Deity-from-name inference against an explicit allow-list token map.
 *      Ambiguous names (tokens hitting 2+ traditions) return null — never guess.
 *   2. Rule-based Roman -> Telugu transliteration for missing Telugu names.
 *      Approximate by design (open/closed-syllable heuristics + exception
 *      lexicon); output is always stored with draft status.
 */

export type TraditionSlug =
  | "ganapati" | "hanuman" | "narasimha" | "rama" | "shakti"
  | "shiva" | "subrahmanya" | "sun" | "vishnu";

// Whole-token map (lowercase, punctuation folded). Compounds are enumerated
// explicitly so "bhramaramba" can never false-hit "rama" via substring.
const DEITY_TOKEN_MAP: Record<string, TraditionSlug> = {
  hanuman: "hanuman", anjaneya: "hanuman", maruti: "hanuman",
  veeranjaneya: "hanuman", abhaya: "hanuman", abhayaanjaneya: "hanuman",
  panchamukha: "hanuman",
  ganesha: "ganapati", ganapati: "ganapati", vinayaka: "ganapati",
  vigneshwara: "ganapati", vigneshwar: "ganapati", pillaiyar: "ganapati",
  shiva: "shiva", siva: "shiva", eshwara: "shiva", eeswara: "shiva",
  eshwar: "shiva", ishwara: "shiva", linga: "shiva", lingam: "shiva",
  lingeshwara: "shiva", nataraja: "shiva", mallikarjuna: "shiva",
  mallikharjuna: "shiva", trikoteswara: "shiva", bhimeshwara: "shiva",
  bhimeswara: "shiva", someshwara: "shiva", someswara: "shiva",
  visweshwara: "shiva", vishweshwara: "shiva", sangameshwara: "shiva",
  kalahasteeswara: "shiva", dakshinamurthy: "shiva", dakshinamurti: "shiva",
  ardhanareeswara: "shiva", parvatheswara: "shiva", brameshwara: "shiva",
  brahmeswara: "shiva", valishwara: "shiva", valiswara: "shiva",
  virabhadra: "shiva", veerabhadra: "shiva", mallayya: "shiva",
  mallanna: "shiva", shivalay: "shiva",
  vishnu: "vishnu", venkateshwara: "vishnu", venkateswara: "vishnu",
  venkatesh: "vishnu", perumal: "vishnu", narayana: "vishnu",
  balaji: "vishnu", srinivasa: "vishnu", govinda: "vishnu",
  govindaraja: "vishnu", govindarajaswamy: "vishnu",
  ranganatha: "vishnu", varadaraja: "vishnu", krishna: "vishnu",
  keshava: "vishnu", chennakeshava: "vishnu",
  vitthala: "vishnu", vithoba: "vishnu", varaha: "vishnu",
  hayagriva: "vishnu", jagannatha: "vishnu", oppiliappan: "vishnu",
  dashavatara: "vishnu", dashavathara: "vishnu",
  rama: "rama", kodandarama: "rama", ram: "rama", sriram: "rama",
  shriram: "rama", ramalayam: "rama", seetharama: "rama", sitarama: "rama",
  ramula: "rama", ramulavari: "rama",
  shivalayam: "shiva", devi: "shakti", amma: "shakti",
  siddhivinayaka: "ganapati", ashtavinayaka: "ganapati",
  gangamma: "shakti", durgamma: "shakti", satyamma: "shakti",
  yellamma: "shakti", maremma: "shakti", peddamma: "shakti",
  mahalakshmi: "shakti", chowdeswari: "shakti", chowdamma: "shakti",
  vasavi: "shakti", kanyaka: "shakti", parameshwari: "shakti",
  kanakachamma: "shakti",
  subrahmanya: "subrahmanya", subramanya: "subrahmanya", murugan: "subrahmanya",
  muruga: "subrahmanya", kartikeya: "subrahmanya", karthikeya: "subrahmanya",
  skanda: "subrahmanya", shanmukha: "subrahmanya", kumara: "subrahmanya",
  narasimha: "narasimha", narasimh: "narasimha", nrusimha: "narasimha",
  narashima: "narasimha", narsimha: "narasimha", narasimhudu: "narasimha",
  yoganarasimha: "narasimha", lakshminarasimha: "narasimha",
  badhrakali: "shakti",
  surya: "sun", suryanarayana: "sun",
  shakti: "shakti", durga: "shakti", parvati: "shakti", parvathi: "shakti",
  amman: "shakti", ammavari: "shakti", amba: "shakti", bhramaramba: "shakti",
  lakshmi: "shakti", saraswati: "shakti", saraswathi: "shakti",
  chamundi: "shakti", meenakshi: "shakti", kamakshi: "shakti",
  visalakshi: "shakti", kanyakumari: "shakti", bhadrakali: "shakti",
  mahakali: "shakti", jogulamba: "shakti", alivelu: "shakti",
  padmavathi: "shakti", padmavati: "shakti", ranganayaki: "shakti",
  andal: "shakti", godadevi: "shakti", santoshi: "shakti", gayatri: "shakti",
  kanakadurga: "shakti", mariamman: "shakti", santoshimata: "shakti",
  annapurna: "shakti", annapoorneshwari: "shakti",
};

export interface DeityInference {
  slug: TraditionSlug;
  matchedToken: string;
}

export interface DeityAmbiguity {
  ambiguous: true;
  slugs: TraditionSlug[];
}

// Whole-token markers of institutions, not shrines: mutts, community halls,
// rest houses, pavilions, hermitages. Names carrying these are skipped —
// a "Vasavi Bhavan" is a hall, and a "Parakala Math" is a monastery whose
// presiding deity cannot be read off the name.
const INSTITUTION_MARKERS = new Set([
  "math", "matham", "mutt", "muth", "bhavan", "bhavanam", "satram", "satramu",
  "sathram", "choultry", "choultries", "hall", "mandap", "mandapam",
  "ashram", "ashramam", "ashramamu",
]);

/**
 * Infers the primary tradition from a temple name. Returns the inference,
 * an ambiguity record (2+ traditions hit — caller must skip), or null
 * (no allow-list token present — caller must skip).
 */
// Telugu-script deity tokens (same semantics as the Roman map).
const DEITY_TOKEN_MAP_TE: Record<string, TraditionSlug> = {
  "శివ": "shiva", "ఈశ్వర": "shiva", "లింగ": "shiva", "నటరాజ": "shiva",
  "మల్లికార్జున": "shiva", "భీమేశ్వర": "shiva", "విరభద్ర": "shiva",
  "వీరభద్ర": "shiva", "విష్ణు": "vishnu", "వెంకటేశ్వర": "vishnu",
  "నారాయణ": "vishnu", "బాలాజీ": "vishnu", "శ్రీనివాస": "vishnu",
  "గోవింద": "vishnu", "రంగనాథ": "vishnu", "కృష్ణ": "vishnu",
  "కేశవ": "vishnu", "రామ": "rama", "కోదండరామ": "rama", "సీతారామ": "rama",
  "హనుమాన్": "hanuman", "ఆంజనేయ": "hanuman", "గణేశ": "ganapati",
  "వినాయక": "ganapati", "దుర్గ": "shakti", "పార్వతి": "shakti",
  "లక్ష్మి": "shakti", "మహాలక్ష్మి": "shakti", "సరస్వతి": "shakti",
  "సుబ్రహ్మణ్య": "subrahmanya", "నరసింహ": "narasimha",
  "సూర్య": "sun", "గంగమ్మ": "shakti", "దుర్గమ్మ": "shakti",
  "ఎల్లమ్మ": "shakti", "సత్యమ్మ": "shakti", "మారెమ్మ": "shakti",
  "పెద్దమ్మ": "shakti", "చౌడేశ్వరి": "shakti", "వాసవి": "shakti",
  "కన్యక": "shakti", "పరమేశ్వరి": "shakti",
};

const INSTITUTION_MARKERS_TE = new Set(["మఠం", "మఠము", "భవనం", "సత్రం", "ఆశ్రమం"]);

export function inferDeityFromName(name: string): DeityInference | DeityAmbiguity | null {
  // Tokenize preserving Telugu script (U+0C00–U+0C7F); Roman tokens lowercase.
  const tokens = (name.toLowerCase().match(/[a-z0-9]+|[\u0c00-\u0c7f]+/g) || []);
  if (tokens.some((t) => INSTITUTION_MARKERS.has(t) || INSTITUTION_MARKERS_TE.has(t))) return null;
  const hits = new Map<TraditionSlug, string>();
  for (const token of tokens) {
    const slug = DEITY_TOKEN_MAP[token] ?? DEITY_TOKEN_MAP_TE[token];
    if (slug && !hits.has(slug)) hits.set(slug, token);
  }
  // "suryanarayana" style single tokens already map directly; nothing further.
  if (hits.size === 0) return null;
  if (hits.size > 1) return { ambiguous: true, slugs: [...hits.keys()] };
  const [[slug, matchedToken]] = [...hits.entries()];
  return { slug, matchedToken };
}

// ── Roman -> Telugu transliteration ─────────────────────────────────────────
// Greedy left-to-right chunker over lowercase Roman. Deterministic and
// approximate: open/closed-syllable heuristics + exception lexicon for the
// most frequent corpus tokens. Output is draft-status only; measured accuracy
// lives in tests/unit/enrichment.test.ts.

// High-frequency tokens where compositional rules fail. Checked first.
const TRANSLITERATION_EXCEPTIONS: Record<string, string> = {
  narayana: "నారాయణ", ravana: "రావణ", madhava: "మాధవ", vamana: "వామన",
  yadava: "యాదవ", kamadhenu: "కామధేనువు", kerala: "కేరళ", karnataka: "కర్ణాటక",
  tamil: "తమిళ్", nadu: "నాడు", pradesh: "ప్రదేశ్", bharat: "భారత్",
  andhra: "ఆంధ్ర", telangana: "తెలంగాణ", krishna: "కృష్ణ", tirupati: "తిరుపతి",
  temple: "టెంపుల్", telugu: "టెలుగు", venkateswara: "వెంకటేశ్వర",
  venkateshwara: "వెంకటేశ్వర", shanti: "శాంతి", shanta: "శాంత",
  kumar: "కుమార్", vishnu: "విష్ణు", vaishnavi: "వైష్ణవి",
  kashmir: "కాశ్మీర్", kashmiri: "కాశ్మీరి", vishwanatha: "విశ్వనాథ",
  vishwanath: "విశ్వనాథ్", alayam: "ఆలయం", aditya: "ఆదిత్య",
  ananda: "ఆనంద", ashram: "ఆశ్రమం", ashramam: "ఆశ్రమం",
  vari: "వారి", ramayana: "రామాయణ", sita: "సీత", gita: "గీత",
  kota: "కోట", tara: "తార", sara: "సారా", mala: "మాల", jwala: "జ్వాల",
  shravana: "శ్రావణ", sravana: "శ్రావణ", maya: "మాయ", kaya: "కాయ",
  chaya: "ఛాయ", rama: "రామ", gopala: "గోపాల", gopal: "గోపాల్",
  eka: "ఏక", varaha: "వరాహ", moha: "మోహ", kripa: "కృప",
  vata: "వట", rasa: "రస", gaja: "గజ", gatha: "గాథ", raja: "రాజ",
  vandana: "వందన", chandan: "చందన్", nandan: "నందన్", bandana: "బంధన",
  kandan: "కందన్", lavana: "లవణ", mandapa: "మండప", mandala: "మండల",
  pandya: "పాండ్య", pandava: "పాండవ", tandava: "తాండవ",
  pantulu: "పంతులు", pantula: "పంతుల", swami: "స్వామి", swamy: "స్వామి",
  suryanarayana: "సూర్యనారాయణ",
  swati: "స్వాతి", lord: "లోర్డ్", shri: "శ్రీ", shree: "శ్రీ", sree: "శ్రీ",
  srishti: "సృష్టి", sristi: "సృష్టి", vedadri: "వేదాద్రి",
  yadadri: "యాదాద్రి", godavari: "గోదావరి",
};

// Roman endings whose final -a truly lengthens (Rama -> రామ, Soma -> సోమ,
// Deva -> దేవ, Dasa -> దాస). Everything else stays short (Shiva -> శివ,
// Radha -> రాధ, Shobha -> శోభ, Mukha -> ముఖ, Konda -> కొండ, Kamala -> కమల).
// Cluster endings take the cluster's short form; the lexicon takes the rest.
const LONG_FINAL_A = /(ma|eva|da|ga|la|va|pa|sa|ba|ka)$/;
const SHORT_FINAL_A_OVERRIDE = /(nda|nta|nja|ncha|rma|rga|rka|mpa|mba|nga|sta|rta|rda|tra|dra|lpa|lda|jna|gya|khya|ddha|rbha|chha|ukha|ikha|naka|taka|kata|uta|sha|anta|ita|ava|iva|una|ala|ara|ada|ana|udha|ekha|aya|dya|tya|rya|sya|nya|mya|hya|gya|jya|kya|pya|bya|vya)$/;

const VOWEL_INDEPENDENT: Record<string, string> = {
  a: "అ", aa: "ఆ", i: "ఇ", ii: "ఈ", u: "ఉ", uu: "ఊ",
  e: "ఎ", ee: "ఏ", ai: "ఐ", o: "ఒ", oo: "ఓ", au: "ఔ",
};

const VOWEL_SIGN: Record<string, string> = {
  aa: "ా", i: "ి", ii: "ీ", u: "ు", uu: "ూ",
  e: "ె", ee: "ే", ai: "ై", o: "ొ", oo: "ో", au: "ౌ",
};

const CONSONANT: Record<string, string> = {
  k: "క", kh: "ఖ", g: "గ", gh: "ఘ", ng: "ఙ",
  c: "చ", ch: "చ", chh: "ఛ", j: "జ", jh: "ఝ",
  t: "త", th: "థ", d: "ద", dh: "ధ", n: "న",
  p: "ప", ph: "ఫ", f: "ఫ", b: "బ", bh: "భ", m: "మ",
  y: "య", r: "ర", l: "ల", v: "వ", w: "వ",
  // "sh" is శ by default (Shiva -> శివ, Keshava -> కేశవ); the ష words
  // (Vishnu, Vaishnavi, …) live in the exception lexicon.
  s: "స", sh: "శ", h: "హ",
  ksh: "క్ష", ksha: "క్షా", jn: "జ్ఞ", jna: "జ్ఞా", x: "క్స్",
};

const VIRAMA = "్";
const ANUSVARA = "ం";

function isVowelStart(s: string, i: number): string | null {
  for (const len of [3, 2, 1]) {
    const chunk = s.slice(i, i + len);
    if (VOWEL_INDEPENDENT[chunk]) return chunk;
  }
  return null;
}

function readConsonant(s: string, i: number): string | null {
  for (const len of [3, 2, 1]) {
    const chunk = s.slice(i, i + len);
    if (CONSONANT[chunk]) return chunk;
  }
  return null;
}

// Reads a vowel chunk including the inherent "a" (sign resolved by callers:
// "" non-final, "ా"/"" final per SHORT_FINAL_A).
function readVowel(s: string, i: number): string | null {
  for (const len of [3, 2, 1]) {
    if (VOWEL_SIGN[s.slice(i, i + len)]) return s.slice(i, i + len);
  }
  if (s[i] === "a") return "a";
  return null;
}

/**
 * Whether a "d" after anusvara-ం is retroflex డ (Konda -> కొండ, Pandu -> పండు)
 * rather than dental ద (Sundara -> సుందర, Mandir -> మందిర్, Chandra -> చంద్ర).
 * Short words retroflex; longer words stay dental; "dh" is always dental.
 */
function retroflexDanda(w: string, dIndex: number): boolean {
  // Word-initial nd syllable for the retroflex stems (pa-/kha-/go-/da-/ta-/ka-).
  if (/^(pa|kha|khu|kho|go|gu|gho|da|du|ta|tu|ka|ku)/.test(w)) return true;
  // Short-word final -nda/-ndu/-ndi (Konda, Pandu); Mukunda stays dental.
  const rest = w.slice(dIndex + 1);
  if (/^(a|u|i|o|e|ai|au)$/.test(rest)) {
    const syllables = (w.match(/[aeiou]+/g) || []).length;
    if (syllables <= 2) return true;
  }
  return false;
}

/**
 * Whether an "n" before "a" is retroflex ణ (Gana -> గణ, Ganesha -> గణేశ)
 * rather than dental న (Vana -> వన, Vandana -> వందన).
 */
function retroflexNa(w: string, i: number): boolean {
  if (w[i] !== "n") return false;
  const stripped = w.slice(0, i).replace(/[aeiou]+$/, "");
  // Ganesha/Ganesh are the common -ne retroflexes (Dinesh/Ramesh stay dental).
  if (w[i + 1] === "e") return /g$/.test(stripped);
  if (w[i + 1] !== "a") return false;
  if (/^r[aeiou]\w*ana$/.test(w)) return true; // Ravana, Ramana
  if (/[^j]runa/.test(w.slice(0, i + 2))) return true; // Varuna, Karuna (not Arjuna)
  if (/ayana/.test(w.slice(Math.max(0, i - 4), i + 1))) return true; // Narayana
  return /(g|j|pr|gu)$/.test(stripped); // Gana, Jnana, Prana
}

/** Resolves the sign for a bare "a" (inherent vowel). */
function aSign(w: string, afterA: number): string {
  if (afterA < w.length) return "";
  if (SHORT_FINAL_A_OVERRIDE.test(w)) return "";
  return LONG_FINAL_A.test(w) ? "ా" : "";
}

/**
 * Full sign resolution for consonant+vowel chunks, shared by the inline
 * (C+v) branch and the open-consonant vowel branch so both lengthen alike.
 */
function signForConsonantVowel(v: string, i: number, cLen: number, w: string): { sign: string; next: number } {
  const afterV = i + cLen + v.length;
  const atWordEnd = afterV >= w.length;
  if (v === "a") {
    if (!atWordEnd) {
      // Reduplicated kinship CaCa lengthens both (Baba -> బాబా).
      const redup = new RegExp(`^${w.slice(i, i + cLen)}a${w.slice(i, i + cLen)}a$`).test(w.slice(i));
      // Pre -ram/-man lengthens (Balram -> బలరామ్).
      const preRam = /^(ram|man)$/.test(w.slice(afterV));
      // ra + m/v/n/dh + a lengthens (Ravana, Radha); raCi/raCu and
      // ra + other consonants stay short (Ravi, Ratha, Rasa).
      const raLong = w.slice(i, i + cLen) === "r" && /^([mvn]|dh)a/.test(w.slice(afterV));
      return { sign: redup || preRam || raLong ? "ా" : "", next: afterV };
    }
    return { sign: aSign(w, afterV), next: afterV };
  }
  let sign = VOWEL_SIGN[v];
  const openSyllable = atWordEnd || /[a-z]/.test(w[afterV] ?? "");
  // Word-final -uta lengthens the u (Duta -> దూత, Suta -> సూత).
  if (v === "u" && /^ta$/.test(w.slice(afterV)) && afterV + 2 >= w.length) {
    return { sign: "ూ", next: afterV };
  }
  // -urya lengthens the u anywhere (Surya -> సూర్య, Suryanarayana).
  if (v === "u" && /^rya/.test(w.slice(afterV))) {
    return { sign: "ూ", next: afterV };
  }
  if ((v === "e" || v === "o") && openSyllable) {
    const second = readConsonant(w, afterV + 1);
    // A following "h" is part of the same aspirate digraph (sh/th/dh/gh),
    // not a closing cluster: Ganesha -> గణేశ, but Venkata stays వెంకట.
    const closedByCluster =
      !!readConsonant(w, afterV) && !!second && second !== "h" && !second.endsWith("h") && !readVowel(w, afterV + 1);
    if (v === "e") sign = closedByCluster || w[afterV] === "r" ? "ె" : "ే";
    if (v === "o") sign = closedByCluster ? "ొ" : "ో";
  }
  return { sign, next: afterV };
}

/** Transliterates one lowercase Roman word to Telugu script. */
export function transliterateWordToTelugu(word: string): string {
  const w = word.toLowerCase();
  if (TRANSLITERATION_EXCEPTIONS[w]) return TRANSLITERATION_EXCEPTIONS[w];
  // X-vari compounds take long వారి (Ramavari -> రామవారి); the river
  // Godavari keeps its short form.
  if (w !== "vari" && w !== "godavari" && w.endsWith("vari") && w.length > 4) {
    return transliterateWordToTelugu(w.slice(0, -4)) + "వారి";
  }
  if (!/^[a-z]+$/.test(w)) return word; // numbers/mixed pass through
  let out = "";
  let i = 0;
  // openConsonant: previous consonant glyph emitted with its inherent "a"
  // unconsumed, so a following consonant forms a conjunct (C+C -> C్C).
  // lastBase: most recent consonant glyph, for the nasal rule (n/m + C -> ం).
  let openConsonant: string | null = null;
  let lastBase: string | null = null;

  const killOpen = () => {
    if (openConsonant) out += VIRAMA;
    openConsonant = null;
  };

  while (i < w.length) {
    const atEnd = (n: number) => i + n >= w.length;

    // Word-final "man" -> మాన్ (Hanuman -> హనుమాన్).
    if (w.startsWith("man", i) && atEnd(3)) {
      if (openConsonant) killOpen();
      out += "మాన్";
      lastBase = null;
      i += 3;
      continue;
    }
    // Word-final "ram" -> రామ్ (Sriram -> శ్రీరామ్), except after a plain
    // "Ci" vowel sign (Mandiram -> మందిరం). ai-unit/sr-unit "i" (Jairam,
    // Sriram) keeps the long form.
    if (w.startsWith("ram", i) && atEnd(3)) {
      if (openConsonant) killOpen();
      const prev = w.slice(0, i);
      const plainI = /[^aeiou]i$/.test(prev) && !/(sai|jai|ai)$/.test(prev) && !/sr(i)?$/.test(prev);
      out += plainI ? "రం" : "రామ్";
      lastBase = null;
      i += 3;
      continue;
    }
    if (w.startsWith("lam", i) && atEnd(3)) {
      if (openConsonant) killOpen();
      out += "లం";
      lastBase = null;
      i += 3;
      continue;
    }
    // Word-final "ai" -> aayi (Sai -> సాయి, Mumbai -> ముంబాయి).
    if (w.startsWith("ai", i) && atEnd(2)) {
      if (openConsonant) { out += "ాయి"; openConsonant = null; }
      else out += "ఆయి";
      lastBase = null;
      i += 2;
      continue;
    }
    // Word-final "le" -> ల్ (Mandir-style -le; Temple is lexical).
    if (w.startsWith("le", i) && atEnd(2)) {
      if (openConsonant) killOpen();
      out += "ల్";
      lastBase = null;
      i += 2;
      continue;
    }
    // Word-final "ur"/"pur" -> ూర్/పూర్ (Belur -> బేలూర్).
    if (w.startsWith("pur", i) && atEnd(3)) {
      if (openConsonant) killOpen();
      out += "పూర్";
      lastBase = null;
      i += 3;
      continue;
    }
    if (w.startsWith("ur", i) && atEnd(2)) {
      if (openConsonant) killOpen();
      out += "ూర్";
      lastBase = null;
      i += 2;
      continue;
    }
    // Nasal + consonant -> anusvara when the previous syllable is complete
    // (Venkata -> వెంకట, Anjaneya -> అంజనేయ, Samba -> సంబ).
    if ((w[i] === "m" || w[i] === "n") && !atEnd(1)) {
      const nxt = readConsonant(w, i + 1);
      if (nxt && ((lastBase && !openConsonant) || /[అ-ఔ]$/.test(out))) {
        out += ANUSVARA;
        openConsonant = null;
        lastBase = null;
        i += 1;
        continue;
      }
    }
    // Word-final "m" -> halant m (Gautam -> గౌతమ్).
    if (w[i] === "m" && atEnd(1)) {
      if (openConsonant) { out += "్మ"; openConsonant = null; }
      else out += "ం";
      lastBase = null;
      i += 1;
      continue;
    }

    const c = readConsonant(w, i);
    if (c) {
      // Retroflex resolutions: Ganesha -> గణేశ (not గనేశ), Konda -> కొండ.
      // A "t" in the same cluster as a preceding anusvara is retroflex ట
      // (Venkata -> వెంకట, Mantra -> మంత్ర); "dh"/"th" stay dental
      // (Gandha -> గంధ, Santha -> సంథ).
      const afterNasal = out.includes(ANUSVARA) ? out.split(ANUSVARA).pop() ?? "" : "";
      const inNasalCluster = out.includes(ANUSVARA) && afterNasal.length <= 2;
      const base =
        c === "n" && retroflexNa(w, i) ? "ణ"
        : c === "d" && out.endsWith(ANUSVARA) && retroflexDanda(w, i) ? "డ"
        : c === "t" && inNasalCluster ? "ట"
        : CONSONANT[c];
      const rest = w.slice(i + c.length);
      // Consonant + "ai": final -> ాయి, mid-word -> ై (Sai vs Sailam).
      // Medial s+ai palatalizes (Srisailam -> శ్రీశైలం); initial Sai keeps స.
      if (rest.startsWith("ai")) {
        if (openConsonant) killOpen();
        const aiEnd = i + c.length + 2 >= w.length;
        const aiBase = c === "s" && i > 0 ? "శ" : base;
        out += aiBase + (aiEnd ? "ాయి" : "ై");
        lastBase = null;
        i += c.length + 2;
        continue;
      }
      // sru -> సృ (Srujana).
      if (c === "s" && rest.startsWith("ru")) {
        if (openConsonant) killOpen();
        out += "సృ";
        lastBase = null;
        i += c.length + 2;
        continue;
      }
      // sr + vowel -> శ్ర + vowel (Sravana -> శ్రావణ, Srisailam -> శ్రీశైలం,
      // Sridevi -> శ్రీదేవి). Srishti-style vocalic-r words are lexical.
      if (c === "s" && rest[0] === "r" && "aeiou".includes(rest[1] ?? "")) {
        if (openConsonant) killOpen();
        const srv: Record<string, string> = { a: "శ్రా", i: "శ్రీ", e: "శ్రే", o: "శ్రో", u: "శ్రు" };
        out += srv[rest[1]];
        lastBase = "శ్ర";
        i += c.length + 2;
        continue;
      }
      // tri -> త్రి (Tripura); kri/gri + sibilant/h -> vocalic ృ (Krishna).
      if ((c === "t" || c === "d") && rest.startsWith("ri")) {
        if (openConsonant) killOpen();
        out += base + "్రి";
        lastBase = null;
        i += c.length + 2;
        continue;
      }
      if ((c === "k" || c === "g") && rest.startsWith("ri") && /^[sh]/.test(rest.slice(2, 3))) {
        if (openConsonant) killOpen();
        out += base + "ృ";
        lastBase = null;
        i += c.length + 2;
        continue;
      }
      if (openConsonant) {
        // C+C conjunct (dharma -> ధర్మ, Lakshmi -> లక్ష్మి, Chandra -> చంద్ర).
        out += VIRAMA;
        openConsonant = null;
      }
      const v = readVowel(w, i + c.length);
      if (v) {
        const { sign, next } = signForConsonantVowel(v, i, c.length, w);
        out += base + sign;
        lastBase = base;
        i = next;
        continue;
      }
      // Bare consonant: stays open for the next chunk to kill.
      out += base;
      openConsonant = base;
      lastBase = base;
      i += c.length;
      continue;
    }

    // Vowel sign attaching to an open consonant (Lakshmi -> లక్ష్మి).
    const vs = readVowel(w, i);
    if (vs && openConsonant) {
      const { sign, next } = signForConsonantVowel(vs, i, 0, w);
      out += sign;
      openConsonant = null;
      i = next;
      continue;
    }

    const vw = isVowelStart(w, i);
    if (vw) {
      if (openConsonant) killOpen();
      out += VOWEL_INDEPENDENT[vw];
      lastBase = null;
      i += vw.length;
      continue;
    }
    // Unknown char: flush and pass through.
    if (openConsonant) killOpen();
    out += w[i];
    lastBase = null;
    i += 1;
  }
  // Trailing open consonant takes halant (Kumar-style -r -> ర్).
  if (openConsonant) out += VIRAMA;
  return out;
}

/** Transliterates a multi-word Roman name, word by word. */
export function transliterateToTelugu(name: string): string {
  return name
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : transliterateWordToTelugu(part)))
    .join("");
}

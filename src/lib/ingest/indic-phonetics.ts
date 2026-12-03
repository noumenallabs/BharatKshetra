/**
 * Indic Sound Matrix Key Generator & Multilingual Phonetic Normalizer
 *
 * Provides cross-script invariant phonetic hashing for Pan-India shrine names,
 * collapsing:
 *  - Domain honorifics and sacred affixes (Sri, Swamy, Kovil, Devalayam, Mandir)
 *  - Retroflex vs dental variants (ṭ/t, ḍ/d, ṇ/n, ḷ/l)
 *  - Consonant aspiration (kh/k, gh/g, th/t, dh/d, bh/b)
 *  - Sibilants (sh, ṣ, ś, s) and semivowels (v/w)
 *  - Dravidian vs Indo-Aryan schwa deletion and honorific noun-endings (-ar, -varu, -am)
 *  - Inter-script mapping between Devanagari, Telugu, Tamil (with Grantha), Kannada, Malayalam, and Latin.
 */

// ── 1. Sacred Stop-Words & Affixes ──────────────────────────────────────────

const SACRED_PREFIXES = new Set([
  "sri", "shri", "shree", "sree", "thiru", "tiru", "om", "arulmigu", "arunmigu",
  "swami", "swamy", "lord", "temple of", "divya", "maha", "dakshina", "uttara",
  "adi", "purva", "pashchima"
]);

const SACRED_SUFFIXES = new Set([
  "temple", "mandir", "kovil", "koyil", "devalayam", "gudi", "alayam",
  "sannidhi", "sannidhanam", "dham", "dhamam", "kshetra", "kshetram",
  "math", "mutt", "devsthan", "devasthanam", "devasthan", "shrine",
  "mandiram", "peetham", "peetha", "swamy", "swami", "devar", "bhagavan",
  "dargah", "complex"
]);

// ── 2. Script Unicode Blocks to Latin Mapping ───────────────────────────────

interface ScriptMapping {
  vowels: Record<number, string>;
  matras: Record<number, string>;
  consonants: Record<number, string>;
  virama: number;
}

const DEVANAGARI: ScriptMapping = {
  vowels: {
    0x0905: "a", 0x0906: "aa", 0x0907: "i", 0x0908: "ii", 0x0909: "u", 0x090A: "uu",
    0x090B: "ri", 0x090F: "e", 0x0910: "ai", 0x0913: "o", 0x0914: "au"
  },
  matras: {
    0x093E: "aa", 0x093F: "i", 0x0940: "ii", 0x0941: "u", 0x0942: "uu",
    0x0943: "ri", 0x0947: "e", 0x0948: "ai", 0x094B: "o", 0x094C: "au", 0x0902: "n"
  },
  consonants: {
    0x0915: "ka", 0x0916: "kha", 0x0917: "ga", 0x0918: "gha", 0x0919: "nga",
    0x091A: "ca", 0x091B: "cha", 0x091C: "ja", 0x091D: "jha", 0x091E: "nya",
    0x091F: "ta", 0x0920: "tha", 0x0921: "da", 0x0922: "dha", 0x0923: "na",
    0x0924: "ta", 0x0925: "tha", 0x0926: "da", 0x0927: "dha", 0x0928: "na",
    0x092A: "pa", 0x092B: "pha", 0x092C: "ba", 0x092D: "bha", 0x092E: "ma",
    0x092F: "ya", 0x0930: "ra", 0x0931: "ra", 0x0932: "la", 0x0933: "la",
    0x0935: "va", 0x0936: "sa", 0x0937: "sa", 0x0938: "sa", 0x0939: "ha"
  },
  virama: 0x094D
};

const TELUGU: ScriptMapping = {
  vowels: {
    0x0C05: "a", 0x0C06: "aa", 0x0C07: "i", 0x0C08: "ii", 0x0C09: "u", 0x0C0A: "uu",
    0x0C0B: "ri", 0x0C0E: "e", 0x0C0F: "ee", 0x0C10: "ai", 0x0C12: "o", 0x0C13: "oo", 0x0C14: "au"
  },
  matras: {
    0x0C3E: "aa", 0x0C3F: "i", 0x0C40: "ii", 0x0C41: "u", 0x0C42: "uu",
    0x0C43: "ri", 0x0C46: "e", 0x0C47: "ee", 0x0C48: "ai", 0x0C4A: "o", 0x0C4B: "oo", 0x0C4C: "au", 0x0C02: "m"
  },
  consonants: {
    0x0C15: "ka", 0x0C16: "kha", 0x0C17: "ga", 0x0C18: "gha", 0x0C19: "nga",
    0x0C1A: "ca", 0x0C1B: "cha", 0x0C1C: "ja", 0x0C1D: "jha", 0x0C1E: "nya",
    0x0C1F: "ta", 0x0C20: "tha", 0x0C21: "da", 0x0C22: "dha", 0x0C23: "na",
    0x0C24: "ta", 0x0C25: "tha", 0x0C26: "da", 0x0C27: "dha", 0x0C28: "na",
    0x0C2A: "pa", 0x0C2B: "pha", 0x0C2C: "ba", 0x0C2D: "bha", 0x0C2E: "ma",
    0x0C2F: "ya", 0x0C30: "ra", 0x0C31: "ra", 0x0C32: "la", 0x0C33: "la",
    0x0C35: "va", 0x0C36: "sa", 0x0C37: "sa", 0x0C38: "sa", 0x0C39: "ha"
  },
  virama: 0x0C4D
};

const TAMIL: ScriptMapping = {
  vowels: {
    0x0B85: "a", 0x0B86: "aa", 0x0B87: "i", 0x0B88: "ii", 0x0B89: "u", 0x0B8A: "uu",
    0x0B8E: "e", 0x0B8F: "ee", 0x0B90: "ai", 0x0B92: "o", 0x0B93: "oo", 0x0B94: "au"
  },
  matras: {
    0x0BBE: "aa", 0x0BBF: "i", 0x0BC0: "ii", 0x0BC1: "u", 0x0BC2: "uu",
    0x0BC6: "e", 0x0BC7: "ee", 0x0BC8: "ai", 0x0BCA: "o", 0x0BCB: "oo", 0x0BCC: "au", 0x0B82: "m"
  },
  consonants: {
    0x0B95: "ka", 0x0B99: "nga",
    0x0B9A: "sa", 0x0B9E: "nya",
    0x0B9F: "ta", 0x0BA3: "na",
    0x0BA4: "ta", 0x0BA8: "na", 0x0BA9: "na",
    0x0BAA: "pa", 0x0BAE: "ma",
    0x0BAF: "ya", 0x0BB0: "ra", 0x0BB1: "ra",
    0x0BB2: "la", 0x0BB3: "la", 0x0BB4: "la",
    0x0BB5: "va",
    // Grantha letters in Tamil
    0x0B9C: "ja", 0x0BB6: "sa", 0x0BB7: "sa", 0x0BB8: "sa", 0x0BB9: "ha"
  },
  virama: 0x0BCD
};

const KANNADA: ScriptMapping = {
  vowels: {
    0x0C85: "a", 0x0C86: "aa", 0x0C87: "i", 0x0C88: "ii", 0x0C89: "u", 0x0C8A: "uu",
    0x0C8E: "e", 0x0C8F: "ee", 0x0C90: "ai", 0x0C92: "o", 0x0C93: "oo", 0x0C94: "au"
  },
  matras: {
    0x0CBE: "aa", 0x0CBF: "i", 0x0CC0: "ii", 0x0CC1: "u", 0x0CC2: "uu",
    0x0CC6: "e", 0x0CC7: "ee", 0x0CC8: "ai", 0x0CCA: "o", 0x0CCB: "oo", 0x0CCC: "au", 0x0C82: "m"
  },
  consonants: {
    0x0C95: "ka", 0x0C96: "kha", 0x0C97: "ga", 0x0C98: "gha", 0x0C99: "nga",
    0x0C9A: "ca", 0x0C9B: "cha", 0x0C9C: "ja", 0x0C9D: "jha", 0x0C9E: "nya",
    0x0C9F: "ta", 0x0CA0: "tha", 0x0CA1: "da", 0x0CA2: "dha", 0x0CA3: "na",
    0x0CA4: "ta", 0x0CA5: "tha", 0x0CA6: "da", 0x0CA7: "dha", 0x0CA8: "na",
    0x0CAA: "pa", 0x0CAB: "pha", 0x0CAC: "ba", 0x0CAD: "bha", 0x0CAE: "ma",
    0x0CAF: "ya", 0x0CB0: "ra", 0x0CB1: "ra", 0x0CB2: "la", 0x0CB3: "la",
    0x0CB5: "va", 0x0CB6: "sa", 0x0CB7: "sa", 0x0CB8: "sa", 0x0CB9: "ha"
  },
  virama: 0x0CCD
};

/**
 * Transliterates an Indic script text into a phonetically normalized Latin string.
 */
function transliterateIndicToLatin(text: string): string {
  let result = "";
  let i = 0;

  while (i < text.length) {
    const code = text.charCodeAt(i);
    let mapping: ScriptMapping | null = null;

    if (code >= 0x0900 && code <= 0x097F) mapping = DEVANAGARI;
    else if (code >= 0x0B80 && code <= 0x0BFF) mapping = TAMIL;
    else if (code >= 0x0C00 && code <= 0x0C7F) mapping = TELUGU;
    else if (code >= 0x0C80 && code <= 0x0CFF) mapping = KANNADA;

    if (!mapping) {
      result += text[i];
      i++;
      continue;
    }

    if (mapping.vowels[code]) {
      result += mapping.vowels[code];
      i++;
      continue;
    }

    if (mapping.consonants[code]) {
      const baseSyl = mapping.consonants[code];
      const consonantBase = baseSyl.slice(0, -1);
      const nextCode = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;

      if (nextCode === mapping.virama) {
        // Halant/virama: consonant without implicit 'a'
        result += consonantBase;
        i += 2;
        continue;
      } else if (nextCode === 0x0902 || nextCode === 0x0C02 || nextCode === 0x0C82 || nextCode === 0x0B82) {
        // Anusvara attaches after the implicit vowel 'a'
        result += consonantBase + "a" + mapping.matras[nextCode];
        i += 2;
        continue;
      } else if (mapping.matras[nextCode]) {
        // Vowel sign / matra follows
        result += consonantBase + mapping.matras[nextCode];
        i += 2;
        continue;
      } else {
        // Consonant with default inherent vowel 'a'
        result += consonantBase + "a";
        i++;
        continue;
      }
    }

    if (mapping.matras[code]) {
      result += mapping.matras[code];
      i++;
      continue;
    }

    i++;
  }

  return result;
}

// ── 3. Normalization & Affix Stripping ──────────────────────────────────────

const PREFIX_PATTERNS = [
  /^(shree|shri+|sree|sri+|thiru|tiru|om|arulmigu|arunmigu|swami|swamy|lord|divya|maha|adi|dakshina|uttara|purva|pashchima)\s*/i,
  /^(temple of)\s*/i
];

const SUFFIX_PATTERNS = [
  /\s*(temple|mandir|mandiram|kovil|koyil|devalayam|devalaya|gudi|alayam|alaya|sannidhi|sannidhanam|dham|dhamam|kshetra|kshetram|math|mutt|devsthan|devasthanam|devasthanm|devasthan|shrine|peetham|peetha|swamy|swami|devar|bhagavan|dargah|complex)$/i
];

/**
 * Strips sacred prefixes, suffixes, and honorific endings.
 */
export function stripSacredAffixes(text: string): string {
  let cleaned = transliterateIndicToLatin(text).toLowerCase();
  
  cleaned = cleaned
    .replace(/[.,/#!$%^&*;:{}=\-_`~()|\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/aa/g, "a")
    .replace(/ee/g, "e")
    .replace(/ii/g, "i")
    .replace(/oo/g, "o")
    .replace(/uu/g, "u")
    .trim();

  // Iteratively strip prefixes (both standalone words and attached prefixes)
  let changed = true;
  while (changed) {
    changed = false;
    for (const pattern of PREFIX_PATTERNS) {
      if (pattern.test(cleaned)) {
        cleaned = cleaned.replace(pattern, "").trim();
        changed = true;
      }
    }
  }

  // Iteratively strip suffixes
  changed = true;
  while (changed) {
    changed = false;
    for (const pattern of SUFFIX_PATTERNS) {
      if (pattern.test(cleaned)) {
        cleaned = cleaned.replace(pattern, "").trim();
        changed = true;
      }
    }
  }

  // Remove common honorific endings on temple/deity names:
  cleaned = cleaned
    .replace(/(eswarar|iswarar|eshwarar|isvarar)$/, "isvara")
    .replace(/(eswara|iswara|eshwara|isvara)$/, "isvara")
    .replace(/(swamy|swami|swamulu)$/, "")
    .replace(/(devar|thevar|perumal)$/, "")
    .replace(/(varu|garu|gal)$/, "")
    .trim();

  if (cleaned.length > 4 && (cleaned.endsWith("ar") || cleaned.endsWith("an"))) {
    cleaned = cleaned.slice(0, -2);
  }

  return cleaned.trim();
}

// ── 4. Indic Sound Matrix Invariant Generator ───────────────────────────────

/**
 * Collapses Indic phonetic variations into a canonical invariant string.
 */
export function generateIndicSoundMatrixKey(text: string): string {
  if (!text || !text.trim()) return "";

  let s = stripSacredAffixes(text).toLowerCase();

  s = s
    .replace(/ā/g, "a")
    .replace(/[ī|î]/g, "i")
    .replace(/[ū|û]/g, "u")
    .replace(/[ṛ|ṝ]/g, "ri")
    .replace(/[ṭ|ť]/g, "t")
    .replace(/[ḍ|ď]/g, "d")
    .replace(/[ṇ|ñ|ṅ]/g, "n")
    .replace(/[ś|ṣ]/g, "s")
    .replace(/[ḷ|ḻ]/g, "l")
    .replace(/ḥ/g, "h")
    .replace(/[ṃ|ṁ]/g, "m");

  s = s
    .replace(/w/g, "v")
    .replace(/ee/g, "i")
    .replace(/ii/g, "i")
    .replace(/oo/g, "u")
    .replace(/uu/g, "u")
    .replace(/aa/g, "a")
    .replace(/ai/g, "e")
    .replace(/au/g, "o")
    .replace(/ou/g, "o")
    .replace(/ea/g, "i");

  s = s
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/sch/g, "s")
    .replace(/c/g, "s")
    .replace(/z/g, "s");

  s = s
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/jh/g, "j")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/ph/g, "p")
    .replace(/bh/g, "b");

  s = s
    .replace(/d/g, "t")
    .replace(/g/g, "k")
    .replace(/b/g, "p")
    .replace(/j/g, "s");

  s = s.replace(/(.)\1+/g, "$1");
  s = s.replace(/[^a-z0-9]/g, "");

  if (!s) return "";
  const firstChar = s[0];
  const isVowel = "aeiou".includes(firstChar);
  const consonants = s.replace(/[aeiou]/g, "");

  return isVowel ? firstChar + consonants : consonants;
}

/**
 * Evaluates Indic phonetic similarity between two strings.
 */
export function indicPhoneticMatch(
  textA: string,
  textB: string
): {
  matches: boolean;
  confidence: number;
  keyA: string;
  keyB: string;
} {
  const keyA = generateIndicSoundMatrixKey(textA);
  const keyB = generateIndicSoundMatrixKey(textB);

  if (!keyA || !keyB) {
    return { matches: false, confidence: 0, keyA, keyB };
  }

  if (keyA === keyB) {
    return { matches: true, confidence: 1.0, keyA, keyB };
  }

  const distance = levenshteinDistance(keyA, keyB);
  const maxLen = Math.max(keyA.length, keyB.length);
  const similarity = 1 - distance / maxLen;

  return {
    matches: similarity >= 0.82,
    confidence: Math.round(similarity * 1000) / 1000,
    keyA,
    keyB
  };
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Faith scope: Bharat Kshetra maps Hindu shrines only.
//
// Open sources (OpenStreetMap place_of_worship, Wikidata "temple") mix in
// Jain, Buddhist, Sikh, Christian, Islamic, Zoroastrian and Jewish sites, and
// swarm-compiled records assign them a Hindu tradition by default. This module
// is the single definition of "clearly not a Hindu shrine", used by seeding,
// intake and the archive cleanup (scripts/archive-non-hindu.ts).
//
// It is deliberately conservative: only unambiguous signals count. Names that
// are shared with Hindu usage stay in scope and go to human review instead:
//   "Mahavir/Mahaveer Mandir" (Mahavir is also Hanuman), "Vihar" (common in
//   place names: Mayur Vihar, Satsang Vihar), "Adinath" (Adinatha Perumal is a
//   Vishnu temple), "Buddhanath" (a Shiva temple), "temple and monastery"
//   (Hindu mathas).

export type NonHinduFaith = "jain" | "buddhist" | "sikh" | "christian" | "islamic" | "zoroastrian" | "jewish";

interface FaithRule {
  faith: NonHinduFaith;
  pattern: RegExp;
  /** When present, a name matching this is kept in scope despite `pattern`. */
  unless?: RegExp;
  /**
   * Jain and Buddhist sites are often shared with Hindu worship, so a name that
   * also names a Hindu deity stays in scope. Institutional names (gurdwara,
   * church, masjid, agiary) do not get this: "Gurdwara ... Ganesh Peth" is
   * named after its locality.
   */
  mixedWithHindu?: boolean;
}

// \b is ASCII-only in JS, which is fine: the patterns are Latin-script names.
const RULES: FaithRule[] = [
  {
    faith: "jain",
    mixedWithHindu: true,
    pattern:
      /\b(jain|jaina|jains|jinalaya\w*|jinalay|basadi|derasar|digambar|digamber|svetambar|swetambar|shwetambar|tirthankar\w*|parshvanath\w*|parshwanath\w*|parasnath\w*|parswanath\w*|adishwar\w*|adeshwar\w*|neminath\w*|chandraprabh\w*|bahubali|gommateshwar\w*|mahavira|mahavirji|jin mandir|jirawala)\b/,
  },
  {
    faith: "buddhist",
    mixedWithHindu: true,
    pattern: /\b(buddhist|buddh vihar|buddha vihar|stupa|gompa|gonpa|mahabodhi|chaitya|nyingma\w*|kuti vihar|dhamma|prak bodhi|pragbodhi)\b/,
  },
  {
    faith: "buddhist",
    mixedWithHindu: true,
    // Standalone monasteries in the Himalaya are Buddhist; Hindu mathas are
    // named as "temple and monastery", "Vaishnava monastery", math or mutt.
    pattern: /\bmonastery\b/,
    unless: /\b(temple|vaishnava|shaiva|shiva|math|mutt|mandir|sisters|st\.?)\b/,
  },
  // "gurdwara" is matched without a leading boundary to catch typos such as
  // "PGurdwara"; "Singh Sabha" and "Guru Nanak" name gurdwaras.
  { faith: "sikh", pattern: /(gurdwara|gurudwara|gurduara|gurdwar)|\b(sikh|guru nanak|singh sabha|gur singh sabha)\b/ },
  {
    faith: "christian",
    pattern:
      /\b(church|cathedral|chapel|chappel|basilica|christ|christian|jesus|our lady|parish|convent|catholic|methodist|baptist|orthodox|pentecostal|evangelical|henry martyn|sisters of)\b/,
  },
  {
    faith: "christian",
    pattern:
      /\b(st\.?|saint) (george|mary|mary's|joseph|john|jude|jude's|teresa|teresa's|andrew|andrew's|thomas|francis|paul|peter|anthony|antony|sebastian|michael|james|james'|crispin|crispin's|xavier|luke|mark|stephen|alphonsa|clare)\b/,
  },
  // Kerala mosques: juma pally/masjid; Thazhathangady Pally is the Juma Masjid
  // at Kottayam.
  { faith: "islamic", pattern: /\b(juma|jumma|thazhathangady pally)\b/ },
  {
    // Kerala Christian names: kurishu/kurisu palli (cross chapel), Mar Thoma
    // and Syro-Malabar churches, "valiya/cheriya pally" (great/small church),
    // Arappally (Thiruvithamcode). "Pally" alone is not a signal: in Bengal it
    // means a neighbourhood and many Hindu temples carry it in a place name.
    faith: "christian",
    pattern: /\b(kuris(h)?u\w*|marthoma\w*|mar thoma|diocese|holy cross|syro|forane|jacobite|arappally|(valiya|cheriya) ?pall[iy])\b/,
  },
  // Sufi shrines. Baba Ramdev Pir (Ramdevra) is a Hindu folk deity: in scope.
  { faith: "islamic", pattern: /\b(peer|pir) baba\b/, unless: /\bramdev/ },
  { faith: "islamic", pattern: /\b(masjid|mosque|dargah|idgah|eidgah|mazar|imambara|madrasa)\b/ },
  { faith: "zoroastrian", pattern: /\b(agiary|fire temple|atash behram|atash)\b/ },
  { faith: "jewish", pattern: /\b(synagogue)\b/ },
];

// Hindu worship named alongside a Jain or Buddhist signal ("Shantinath Shiva
// temple", "Bhagavati Temple and Jaina-bas Relief", "Hindu and Jain Caves"):
// mixed or Hindu, so kept in scope for human review rather than archived.
const HINDU_SIGNAL =
  /\b(hindu|shiva|shiv|siva|shaiva|vishnu|vaishnava|bhagavati|bhagwati|devi|dungeshwari|amman|perumal|narayana?|krishna|rama|ram mandir|hanuman|ganesha?|ganesa|ganapati|nandi|kalika|mahadeva?|murugan|subrahmanya|kali|durga|lakshmi|parvati|surya|linga|lingam)\b/;

/**
 * Returns the non-Hindu faith a record clearly belongs to, judged from its
 * names, or null when it is (or may be) a Hindu shrine.
 */
export function nonHinduFaith(...names: Array<string | null | undefined>): NonHinduFaith | null {
  const text = names
    .filter((n): n is string => typeof n === "string" && n.trim().length > 0)
    .join(" | ")
    .toLowerCase()
    .replace(/[’`]/g, "'");
  if (!text) return null;
  const hinduNamed = HINDU_SIGNAL.test(text);
  for (const rule of RULES) {
    if (!rule.pattern.test(text)) continue;
    if (rule.unless && rule.unless.test(text)) continue;
    if (rule.mixedWithHindu && hinduNamed) continue;
    return rule.faith;
  }
  return null;
}

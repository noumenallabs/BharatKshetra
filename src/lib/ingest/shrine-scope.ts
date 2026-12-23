// Shrine scope: the atlas maps shrines, not the organisations and places that
// open map data tags as places of worship.
//
// OpenStreetMap carries Kolkata Durga Puja committees ("Sarbojanin",
// "Sangha", "21 Pally"), Ganesh and Navratri mandals, clubs, parks, streets
// and the odd hotel or bank as place_of_worship. A puja pandal is seasonal; the
// committee is not a shrine. Conservative by design: any name that also names
// a shrine or a deity stays in scope ("Lake Pally Shiv Mandir"), as do Vaishnava
// prayer houses (Namghar, Hari Sabha) and ghats. The Lingaraj Rest House and
// other "bisrama ghara" are festival halting shrines of a temple deity, not lodges.

export type NonShrineKind = "puja_committee" | "facility";

const SHRINE_SIGNAL =
  /\b(temples?|shrines?|\w*mandir\w*|mondir|\w*kovil|\w*koil|\w*gudi|devalay\w*|\w*alayam|kshetr\w*|kshethr\w*|devasth\w*|devast\w*|dham|math|mutt|\w*peeth\w*|ashram\w*|sevashram\w*|sthal|shrine|\w*kavu|rathas?|\w*ambalam|\w*vinnagaram|mandapa|deul\w*|satra|xatra|than|\w*sthan\w*|\w*namghar|haveli|sannidhi|s[ae]u?nsthan|baithak\w*|bethak\w*|jagya|asthapan|kund\w*|matha|\w*brindavan\w*|\w+linga|lingam\w*|kuti|\w*dol|\w*kalibari|kalabari|tirtha|teerth\w*|muthappan|madappura|akhara|doul|devta|devata|swamy|swami|devi|mata|maa|ma|kali|durga|shiv\w*|siva|hanuman|ganesh\w*|ganapati|vinayak\w*|ram|rama|krishna|vishnu|narayan\w*|lakshmi|laxmi|radha|sai|baba|thakur\w*|mahadev\w*|bhairav\w*|chandi|manasa|manasha|sitala|shitala|tara|jagannath|gopal|balaji|perumal|\w*amman|ayyappa|murugan|sastha|bhagava\w*|bhagwat\w*|guru|madhav\w*|jiu|gouranga|gauranga|chaitanya|nitai|giriraj|girraj|namghar|naamghar|hari ?sabha|harisobha|hari sava|ghaa?t|samadhi|ras ?mancha|lingaraja? rest house|bisrama ghara)\b/;

const PUJA_COMMITTEE =
  /\b(pally|palli|sarbojanin|sarbajanin|sarvajanik|sarvajinik|sarbojonin|sadharan|sangha|samiti|club|committee|pujo|durga puja|durgotsa[bv]|utsav|pandal|association|parishad|sporting|yuvak|yuba|mandal|forum|cha raja)\b/;

const FACILITY =
  /\b(hotel|restaurant|fast foods?|street|road|rest house|guest house|lodge|school|college|hospital|clinic|shop|store|bank|branch|office|bus stand|station|park|market|apartment|housing|society|colony|building|cafe|bakery|petrol|square|circus|nivas|satsang bhawan)\b/;

/**
 * Returns why a record is not a shrine, judged from its name, or null when it
 * is (or may be) a shrine.
 */
export function nonShrineKind(
  name: string | null | undefined,
): NonShrineKind | null {
  const text = (name ?? "").toLowerCase().trim();
  if (!text || SHRINE_SIGNAL.test(text)) return null;
  if (PUJA_COMMITTEE.test(text)) return "puja_committee";
  if (FACILITY.test(text)) return "facility";
  return null;
}

/** Does the name itself say it is a shrine (or name a deity)? */
export function namesShrine(name: string | null | undefined): boolean {
  return SHRINE_SIGNAL.test((name ?? "").toLowerCase());
}

// Shrine scope: the atlas maps shrines, not the organisations and places that
// open map data tags as places of worship.
//
// OpenStreetMap carries Kolkata Durga Puja committees ("Sarbojanin",
// "Sangha", "21 Pally"), Ganesh and Navratri mandals, clubs, parks, streets
// and the odd hotel or bank as place_of_worship. A puja pandal is seasonal; the
// committee is not a shrine. Conservative by design: any name that also names
// a shrine or a deity stays in scope ("Lake Pally Shiv Mandir"), as do Vaishnava
// prayer houses (Namghar, Hari Sabha) and ghats.

export type NonShrineKind = "puja_committee" | "facility";

const SHRINE_SIGNAL =
  /\b(temple|mandir\w*|mondir|kovil|koil|gudi|devalay\w*|\w*alayam|kshetr\w*|kshethr\w*|devasth\w*|dham|math|mutt|peeth\w*|ashram\w*|sevashram\w*|sthal|shrine|kavu|ambalam|swamy|swami|devi|mata|maa|ma|kali|durga|shiv\w*|siva|hanuman|ganesh\w*|ganapati|vinayak\w*|ram|rama|krishna|vishnu|narayan\w*|lakshmi|laxmi|radha|sai|baba|thakur\w*|mahadev\w*|bhairav\w*|chandi|manasa|manasha|sitala|shitala|tara|jagannath|gopal|balaji|perumal|amman|ayyappa|murugan|sastha|bhagava\w*|bhagwat\w*|guru|madhav\w*|jiu|gouranga|gauranga|chaitanya|nitai|giriraj|girraj|namghar|naamghar|hari ?sabha|harisobha|hari sava|ghaa?t|samadhi)\b/;

const PUJA_COMMITTEE =
  /\b(pally|palli|sarbojanin|sarbajanin|sarvajanik|sarvajinik|sarbojonin|sadharan|sangha|samiti|club|committee|pujo|durga puja|durgotsa[bv]|utsav|pandal|association|parishad|sporting|yuvak|yuba|mandal|forum|cha raja)\b/;

const FACILITY =
  /\b(hotel|restaurant|fast foods?|street|road|rest house|guest house|lodge|school|college|hospital|clinic|shop|store|bank|branch|office|bus stand|station|park|market|apartment|housing|society|colony|building|cafe|bakery|petrol|square|circus|nivas|satsang bhawan)\b/;

/**
 * Returns why a record is not a shrine, judged from its name, or null when it
 * is (or may be) a shrine.
 */
export function nonShrineKind(name: string | null | undefined): NonShrineKind | null {
  const text = (name ?? "").toLowerCase().trim();
  if (!text || SHRINE_SIGNAL.test(text)) return null;
  if (PUJA_COMMITTEE.test(text)) return "puja_committee";
  if (FACILITY.test(text)) return "facility";
  return null;
}

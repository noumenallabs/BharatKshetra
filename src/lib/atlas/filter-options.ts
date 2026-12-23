/**
 * Filter options for the atlas (spec 8.3). Values are the ones the temple data and the map's
 * matching already use; labels are plain words in both languages, at equal weight.
 */

export type FilterCategory = "tradition" | "setting" | "facility";

export interface FilterOption {
  value: string;
  en: string;
  te: string;
}

export interface FilterGroup {
  id: string;
  category: FilterCategory;
  en: string;
  te: string;
  options: FilterOption[];
}

/**
 * Traditions and deities are separate labels (spec 11). Both write to the tradition filter until
 * the presiding deity has its own field (rollout phase 3).
 */
export const FILTER_GROUPS: FilterGroup[] = [
  {
    id: "tradition",
    category: "tradition",
    en: "Tradition",
    te: "సంప్రదాయం",
    options: [
      { value: "shiva", en: "Shaiva", te: "శైవ" },
      { value: "vishnu", en: "Vaishnava", te: "వైష్ణవ" },
      { value: "shakti", en: "Shakta", te: "శాక్త" },
      { value: "sun", en: "Saura", te: "సౌర" },
    ],
  },
  {
    id: "deity",
    category: "tradition",
    en: "Deity",
    te: "దైవం",
    options: [
      { value: "ganapati", en: "Ganesha", te: "గణపతి" },
      { value: "hanuman", en: "Hanuman", te: "హనుమాన్" },
      { value: "subrahmanya", en: "Murugan", te: "సుబ్రహ్మణ్య" },
      { value: "narasimha", en: "Narasimha", te: "నరసింహ" },
      { value: "rama", en: "Rama", te: "రామ" },
    ],
  },
  {
    id: "setting",
    category: "setting",
    en: "Setting",
    te: "ప్రదేశం",
    options: [
      { value: "hill", en: "Hill", te: "కొండ" },
      { value: "river", en: "Riverbank", te: "నదీ తీరం" },
      { value: "coast", en: "Coast", te: "సముద్ర తీరం" },
      { value: "town", en: "Town", te: "పట్టణం" },
      { value: "forest", en: "Forest", te: "అడవి" },
    ],
  },
  {
    id: "facility",
    category: "facility",
    en: "For your visit",
    te: "సందర్శనకు",
    options: [
      { value: "annadanam", en: "Annadanam", te: "అన్నదానం" },
      { value: "accommodation", en: "Accommodation", te: "వసతి" },
      {
        value: "step_free_approach",
        en: "Step-free approach",
        te: "మెట్లు లేని దారి",
      },
      { value: "major_festival", en: "Major festival", te: "పెద్ద ఉత్సవం" },
    ],
  },
];

export const OPEN_NOW_FILTER_OPTION: FilterOption = {
  value: "openNow",
  en: "Open now",
  te: "ఇప్పుడు తెరిచి ఉన్నవి",
};

export function filterLabel(
  category: FilterCategory,
  value: string,
  locale: "en" | "te",
): string {
  for (const group of FILTER_GROUPS) {
    if (group.category !== category) continue;
    const hit = group.options.find((o) => o.value === value);
    if (hit) return locale === "te" ? hit.te : hit.en;
  }
  return value;
}

export const TRADITION_FILTER_OPTIONS: FilterOption[] =
  FILTER_GROUPS.find((g) => g.id === "tradition")?.options ?? [];

export const POPULAR_SEARCH_TERMS = [
  "Tirupati",
  "Varanasi",
  "Madurai",
  "Srisailam",
  "Puri",
  "Kedarnath",
  "Hampi",
] as const;

export interface DiscoveryShortcut {
  id: string;
  en: string;
  te: string;
  params: {
    q?: string;
    type?: "temple" | "district" | "route";
    tradition?: string;
    setting?: string;
    state?: string;
  };
}

export const QUICK_DISCOVERY_SHORTCUTS: readonly DiscoveryShortcut[] = [
  {
    id: "shaiva-hill",
    en: "Shaiva Hill Temples",
    te: "శైవ కొండ ఆలయాలు",
    params: { type: "temple", tradition: "shiva", setting: "hill" },
  },
  {
    id: "vaishnava-riverbank",
    en: "Vaishnava Riverbank",
    te: "వైష్ణవ నదీ తీరం",
    params: { type: "temple", tradition: "vishnu", setting: "river" },
  },
  {
    id: "andhra-pradesh",
    en: "Andhra Pradesh",
    te: "ఆంధ్రప్రదేశ్",
    params: { state: "andhra-pradesh" },
  },
  {
    id: "tamil-nadu",
    en: "Tamil Nadu",
    te: "తమిళనాడు",
    params: { state: "tamil-nadu" },
  },
] as const;

export function buildDiscoveryHref(shortcut: DiscoveryShortcut): string {
  const sp = new URLSearchParams();
  if (shortcut.params.q) sp.set("q", shortcut.params.q);
  if (shortcut.params.type) sp.set("type", shortcut.params.type);
  if (shortcut.params.tradition) sp.set("tradition", shortcut.params.tradition);
  if (shortcut.params.setting) sp.set("setting", shortcut.params.setting);
  if (shortcut.params.state) sp.set("state", shortcut.params.state);
  sp.sort();
  const qs = sp.toString();
  return qs ? `/search?${qs}` : "/search";
}

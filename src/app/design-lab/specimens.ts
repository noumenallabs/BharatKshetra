export interface SpecimenTemple {
  id: string;
  name: string;
  telugu: string;
  district: string;
}

export const SPECIMEN_TEMPLES: SpecimenTemple[] = [
  {
    id: "tirupati",
    name: "Tirupati",
    telugu: "తిరుపతి",
    district: "Chittoor",
  },
  {
    id: "srisailam",
    name: "Srisailam",
    telugu: "శ్రీశైలం",
    district: "Nandyal",
  },
  {
    id: "simhachalam",
    name: "Simhachalam",
    telugu: "సింహాచలం",
    district: "Visakhapatnam",
  },
  {
    id: "kanaka-durga",
    name: "Kanaka Durga",
    telugu: "కనక దుర్గ",
    district: "NTR",
  },
];

export const NAV_SECTIONS = [
  { id: "buttons", label: "Buttons" },
  { id: "inputs-combobox", label: "Inputs & Combobox" },
  { id: "filter-chips", label: "Filter Chips" },
  { id: "status-badges", label: "Status Badges" },
  { id: "empty-state", label: "Empty State" },
  { id: "semantic-tokens", label: "Semantic Tokens" },
  { id: "typography", label: "Typography" },
] as const;

export const TOKEN_GROUPS = [
  {
    title: "Surfaces",
    tokens: [
      {
        name: "Canvas",
        cssVar: "--color-canvas",
        role: "Page canvas (--bk-paper)",
      },
      {
        name: "Surface",
        cssVar: "--color-surface",
        role: "Inputs, raised panels, sheets (--bk-paper-raised)",
      },
      {
        name: "Surface Alt",
        cssVar: "--color-surface-alt",
        role: "Sunk wells, map land, table headers (--bk-paper-sunk)",
      },
    ],
  },
  {
    title: "Ink & Rules",
    tokens: [
      {
        name: "Text Primary",
        cssVar: "--color-text-primary",
        role: "Primary ink, primary buttons, frames (--bk-ink)",
      },
      {
        name: "Text Muted",
        cssVar: "--color-text-muted",
        role: "Secondary text, labels, helper copy (--bk-ink-muted)",
      },
      {
        name: "Border",
        cssVar: "--color-border",
        role: "Hairline dividers and row rules (--bk-hairline)",
      },
      {
        name: "Border Hover",
        cssVar: "--color-border-hover",
        role: "Hover borders and stronger rules (--bk-rule-strong)",
      },
      {
        name: "Border Strong",
        cssVar: "--color-border-strong",
        role: "1.5px input frames and outlines (--bk-ink)",
      },
    ],
  },
  {
    title: "Accents & Status",
    tokens: [
      {
        name: "Accent / Focus",
        cssVar: "--color-accent",
        role: "Single kumkum mark, links, 2px focus ring (--bk-kumkum)",
      },
      {
        name: "Accent Strong",
        cssVar: "--color-accent-strong",
        role: "Link hover and pressed mark (--bk-kumkum-deep)",
      },
      {
        name: "Accent Soft",
        cssVar: "--color-accent-soft",
        role: "Destructive hover wash and alert surface",
      },
      {
        name: "Accent Brass",
        cssVar: "--color-accent-brass",
        role: "Rare secondary accent text (--bk-brass)",
      },
      {
        name: "Status Unverified",
        cssVar: "--color-status-unverified",
        role: "Turmeric border for unverified/disputed hours",
      },
      {
        name: "Status Unverified Wash",
        cssVar: "--color-status-unverified-wash",
        role: "Turmeric fill behind ink status text",
      },
    ],
  },
  {
    title: "Map & Evidence",
    tokens: [
      {
        name: "Map River",
        cssVar: "--color-map-river",
        role: "Rivers and coastline stroke (--bk-river)",
      },
      {
        name: "Map Sea",
        cssVar: "--color-map-sea",
        role: "Sea and lakes fill (--bk-sea)",
      },
      {
        name: "Map Water",
        cssVar: "--color-map-water",
        role: "Water labels and verified badge ink (--bk-water-label)",
      },
      {
        name: "Evidence: Inscription",
        cssVar: "--color-ev-inscription",
        role: "Epigraphical and official record marker",
      },
      {
        name: "Evidence: Scholarship",
        cssVar: "--color-ev-scholarship",
        role: "Scholarly interpretation marker",
      },
      {
        name: "Evidence: Tradition",
        cssVar: "--color-ev-tradition",
        role: "Living ritual and oral tradition marker",
      },
    ],
  },
] as const;

export const TYPE_SCALE = [
  {
    step: "display",
    spec: "40px · 1.08 · Tiro Telugu 400",
    className: "font-display text-[2.5rem] leading-[1.08]",
    latin: "Pancharama Kshetras",
    telugu: "పంచారామ క్షేత్రాలు",
  },
  {
    step: "h1",
    spec: "32px · 1.1 · Tiro Telugu 400",
    className: "font-display text-[2rem] leading-[1.1]",
    latin: "Amararama — Amaravati",
    telugu: "అమరారామం — అమరావతి",
  },
  {
    step: "h2",
    spec: "28px · 1.15 · Tiro Telugu 400",
    className: "font-display text-[1.75rem] leading-[1.15]",
    latin: "Draksharama Bhimeswara",
    telugu: "ద్రాక్షారామం భీమేశ్వరాలయం",
  },
  {
    step: "h3",
    spec: "22px · 1.25 · Tiro Telugu 400",
    className: "font-display text-[1.375rem] leading-[1.25]",
    latin: "Visit information & darshan",
    telugu: "దర్శన సమయాలు మరియు సమాచారం",
  },
  {
    step: "lead",
    spec: "18px · 1.4 · Source Sans 3 / Tiro",
    className: "text-[1.125rem] leading-[1.4]",
    latin: "Bhimeswara Swamy Temple, East Godavari",
    telugu: "భీమేశ్వర స్వామి ఆలయం, తూర్పు గోదావరి",
  },
  {
    step: "body-lg",
    spec: "16px · 1.5 · Source Sans 3 400",
    className: "text-[1rem] leading-[1.5]",
    latin:
      "Every historical assertion separates epigraphical record, scholarly interpretation, and oral tradition.",
    telugu:
      "ప్రతి చారిత్రక అంశం శాసన ఆధారాలు, పరిశోధనా విశ్లేషణ మరియు స్థానిక సంప్రదాయాలను విడిగా చూపుతుంది.",
  },
  {
    step: "body",
    spec: "15px · 1.5 · Source Sans 3 400",
    className: "text-[0.9375rem] leading-[1.5]",
    latin:
      "Search a temple, town, deity, or pilgrimage circuit across Andhra Pradesh and India.",
    telugu:
      "ఆంధ్రప్రదేశ్ మరియు భారతదేశంలోని ఆలయాలు, పట్టణాలు లేదా యాత్రా మార్గాలను వెతకండి.",
  },
  {
    step: "small",
    spec: "13px · 1.45 · Source Sans 3 400",
    className: "text-[0.8125rem] leading-[1.45] text-text-muted",
    latin: "Source: Epigraphia Indica Vol. IV · Inscription no. 112",
    telugu: "ఆధారం: శాసన సంకలనం · సంచిక IV",
  },
  {
    step: "caption",
    spec: "12px · 1.4 · Source Sans 3 500 · tabular-nums",
    className: "text-[0.75rem] leading-[1.4] font-medium text-text-muted",
    latin: "16.7931° N, 82.0638° E · 5 stops · 248 km",
    telugu: "అక్షాంశం 16.7931° ఉ · 5 క్షేత్రాలు",
  },
] as const;

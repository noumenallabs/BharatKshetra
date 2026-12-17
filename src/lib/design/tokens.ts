/**
 * Gazetteer for pilgrims design tokens, for code that cannot read CSS
 * variables: MapLibre paint properties, viewport metadata, and HTML strings
 * handed to map popups.
 *
 * Keep these values synchronized with the OKLCH `--bk-*` primitives in
 * src/app/globals.css (verified by tests/unit/design-tokens.test.ts).
 * DOM styles should use semantic `--color-*` CSS variables instead.
 * Spec: docs/design/gazetteer-for-pilgrims.md
 */
export const palette = {
  paper: "#F6F0E4",
  paperRaised: "#FBF8F1",
  paperSunk: "#EFE7D6",
  ink: "#24201B",
  inkMuted: "#5E5548",
  hairline: "#D8CDB8",
  ruleStrong: "#B3A68E",
  kumkum: "#A4233A",
  kumkumDeep: "#7E1A2C",
  brass: "#7A5726",
  turmeric: "#E7A82A",
  turmericWash: "#FBEFD3",
  river: "#7E9C9F",
  sea: "#DCE3DC",
  waterLabel: "#4E6668",
  evInscription: "#475262",
  evScholarship: "#2C5D58",
} as const;

/** Canonical OKLCH primitive definitions matching `:root` in src/app/globals.css. */
export const oklchPalette = {
  paper: "oklch(95.65% 0.0172 84.59)",
  paperRaised: "oklch(97.95% 0.0098 87.47)",
  paperSunk: "oklch(92.97% 0.0242 85.79)",
  ink: "oklch(24.62% 0.0111 73.41)",
  inkMuted: "oklch(45.43% 0.0236 77.08)",
  hairline: "oklch(85.16% 0.0309 83.63)",
  ruleStrong: "oklch(72.97% 0.0367 82.86)",
  kumkum: "oklch(47.53% 0.1637 16.74)",
  kumkumDeep: "oklch(39.38% 0.1338 16.30)",
  brass: "oklch(48.39% 0.0799 72.98)",
  turmeric: "oklch(77.19% 0.1491 79.18)",
  turmericWash: "oklch(95.43% 0.0389 87.56)",
  river: "oklch(67.10% 0.0337 203.89)",
  sea: "oklch(90.85% 0.0120 145.48)",
  waterLabel: "oklch(49.17% 0.0287 202.60)",
  evInscription: "oklch(43.52% 0.0300 257.68)",
  evScholarship: "oklch(44.26% 0.0539 186.70)",
} as const;

/** Returns a hex colour with an alpha channel, for MapLibre paint. */
export function withAlpha(hex: string, alpha: number): string {
  const channel = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `${hex}${channel}`;
}

export const mapPalette = {
  /** Land and the empty map background. */
  land: palette.paperSunk,
  /** Halo behind map labels. */
  labelHalo: withAlpha(palette.paperRaised, 0.96),
  label: palette.ink,
  labelMuted: palette.brass,
  /** Selected pin, selected district and nothing else. */
  selected: palette.kumkum,
  pin: palette.paperRaised,
  pinStroke: palette.ink,
  pinApproximate: withAlpha(palette.paperRaised, 0.25),
  pinApproximateStroke: palette.brass,
  cluster: palette.ink,
  clusterText: palette.paperRaised,
  districtStroke: palette.inkMuted,
  boundary: palette.ink,
  boundaryGlow: palette.brass,
  sovereignTint: palette.paperSunk,
  route: palette.ink,
  /** Temple dots at low zoom, by prominence. */
  prominence: {
    flagship: palette.ink,
    standard: palette.brass,
    other: palette.inkMuted,
  },
  /** Five steps from paper to brass for temple counts per district. */
  choropleth: ["#EFE7D6", "#D2C3AA", "#B49F7E", "#977B52", "#7A5726"],
} as const;

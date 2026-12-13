/**
 * Gazetteer for pilgrims design tokens, for code that cannot read CSS
 * variables: MapLibre paint properties and HTML strings handed to popups.
 *
 * Keep these values identical to the `--bk-*` primitives in
 * src/app/globals.css. DOM styles should use the CSS variables instead.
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

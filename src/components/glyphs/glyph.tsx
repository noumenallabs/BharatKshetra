/**
 * Bharat Kshetra glyph set: one mark per sacred network and one per kind of
 * evidence ("every mark means one thing"). 24-unit grid, 1.6 stroke, round
 * caps and joins. Drawn for the survey-atlas redesign (2026-12-09); see the
 * "Glyph set" board in the design canvas.
 *
 * Decorative by default (aria-hidden). Pass `title` when the glyph is the only
 * thing that names an element, and it becomes an image with that name.
 */
import type { CSSProperties, ReactElement } from "react";

export type GlyphName =
  // sacred networks
  | "jyotirlinga"
  | "divyadesam"
  | "shakti"
  | "temple"
  | "spring"
  // kinds of evidence
  | "inscription"
  | "scholarship"
  | "tradition"
  // interface
  | "search"
  | "route"
  | "save"
  | "share"
  | "back"
  | "close"
  | "locate"
  | "plus"
  | "minus"
  | "arrow"
  | "more"
  | "more-vertical"
  | "map"
  | "filter"
  | "check"
  | "clock";

const dot = (cx: number, cy: number, r: number) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
);

const PATHS: Record<GlyphName, ReactElement> = {
  // Linga on its pitha, spout to the right, light above.
  jyotirlinga: (
    <>
      <path d="M4.5 18h15v2.5h-15z" />
      <path d="M19.5 19.25h3" />
      <path d="M9 18v-8a3 3 0 0 1 6 0v8" />
      <path d="M12 2.5v3" />
      {dot(7, 5.2, 0.9)}
      {dot(17, 5.2, 0.9)}
    </>
  ),
  // Urdhva pundra (Vaishnava namam) on its base, with the srichurnam line.
  divyadesam: (
    <>
      <path d="M7 3.5v8.5a5 5 0 0 0 10 0V3.5" />
      <path d="M9.5 20.5h5" />
      <path d="M12 6.5v8" />
    </>
  ),
  // Downward trikona with an inner yantra triangle and bindu.
  shakti: (
    <>
      <path d="M3.5 5.5h17L12 20.5z" />
      <path d="M7.6 7.9h8.8L12 15.6z" strokeWidth={0.9} />
      {dot(12, 10.4, 2)}
    </>
  ),
  // Stepped vimana with dome and finial: any temple.
  temple: (
    <>
      <path d="M5 20.5h14" />
      <path d="M6.5 20.5 8 15h8l1.5 5.5" />
      <path d="M8.8 15l1.4-4h3.6l1.4 4" />
      <path d="M10.4 11a1.6 1.6 0 0 1 3.2 0" />
      <path d="M12 9.4V6.8" />
      <path d="M11 14.9v-1.9h2v1.9" strokeWidth={1.2} />
    </>
  ),
  // Springs, tanks and tirthas.
  spring: (
    <>
      <path d="M3.5 9.5c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.2 0 2.9 1.2 4.3 0" />
      <path d="M3.5 14c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.2 0 2.9 1.2 4.3 0" />
      <path d="M3.5 18.5c1.4-1.2 2.8-1.2 4.2 0s2.8 1.2 4.3 0 2.8-1.2 4.2 0 2.9 1.2 4.3 0" />
    </>
  ),
  // Copper-plate charter on its seal ring: inscriptions and official records.
  inscription: (
    <>
      <circle cx={12} cy={4.6} r={2} />
      <path d="M4 8h16v12H4z" />
      <path d="M7 12h10M7 15.5h7" />
    </>
  ),
  // Dividers and arc: measured, dated, interpreted.
  scholarship: (
    <>
      <circle cx={12} cy={4.4} r={1.6} />
      <path d="M11.1 5.8 5 20M12.9 5.8 19 20" />
      <path d="M7.4 15.6a7.5 7.5 0 0 0 9.2 0" />
    </>
  ),
  // A lit diya: living and oral tradition.
  tradition: (
    <>
      <path d="M3 14.2h18c-1 3.6-4.6 5.8-9 5.8s-8-2.2-9-5.8z" />
      <path d="M12 3.5c2.1 2.6 2.6 4.6 2.6 6.1a2.6 2.6 0 0 1-5.2 0c0-1.5.5-3.5 2.6-6.1z" />
    </>
  ),
  search: (
    <>
      <circle cx={11} cy={11} r={6.5} />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  route: (
    <>
      <circle cx={6} cy={18} r={2.4} />
      <circle cx={18} cy={6} r={2.4} />
      <path d="M8.4 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.6" />
    </>
  ),
  save: <path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z" />,
  share: (
    <>
      <path d="M12 3.5v12M7.5 8 12 3.5 16.5 8" />
      <path d="M5 13v7.5h14V13" />
    </>
  ),
  back: <path d="m14.5 5-7 7 7 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  locate: (
    <>
      <circle cx={12} cy={12} r={3.5} />
      <path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  arrow: <path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" />,
  more: (
    <>
      {dot(5, 12, 1.3)}
      {dot(12, 12, 1.3)}
      {dot(19, 12, 1.3)}
    </>
  ),
  "more-vertical": (
    <>
      {dot(12, 5, 1.3)}
      {dot(12, 12, 1.3)}
      {dot(12, 19, 1.3)}
    </>
  ),
  map: (
    <>
      <path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (
    <>
      <circle cx={12} cy={12} r={8.5} />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
};

export const NETWORK_GLYPHS = [
  "jyotirlinga",
  "divyadesam",
  "shakti",
  "temple",
] as const;
export const EVIDENCE_GLYPHS = [
  "inscription",
  "scholarship",
  "tradition",
] as const;

export interface GlyphProps {
  name: GlyphName;
  size?: number;
  strokeWidth?: number;
  /** When set, the glyph is exposed to assistive technology with this name. */
  title?: string;
  className?: string;
  style?: CSSProperties;
}

export function Glyph({
  name,
  size = 20,
  strokeWidth = 1.6,
  title,
  className,
  style,
}: GlyphProps) {
  const a11y = title
    ? { role: "img" as const, "aria-label": title }
    : { "aria-hidden": true as const };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      className={className}
      style={style}
      {...a11y}
    >
      {title ? <title>{title}</title> : null}
      {PATHS[name]}
    </svg>
  );
}

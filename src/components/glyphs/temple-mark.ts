/**
 * The one temple mark: a plain tower on a base line. Every temple on the map,
 * in lists and on cards uses this same drawing, so nothing about it has to be
 * kept in sync with temple data. Only two things change how it looks: major
 * shrines (prominence "flagship") draw larger, and the selected temple turns
 * kumkum. Spec: docs/design/revamp-spec.md section 6.
 *
 * 24-unit grid, drawn as 1.5-unit strokes with round caps and joins. The base
 * line sits at y = 20.5; its middle (x = 12) is the temple's exact point.
 */
export const TEMPLE_MARK_PATHS: readonly string[] = [
  // finial
  "M12 3.5v2.2",
  "M10.6 7.1h2.8",
  // tower
  "M7.6 20.5c.3-3.2.7-6.2 1.6-8.6C9.9 9.9 10.8 8.2 12 7.1c1.2 1.1 2.1 2.8 2.8 4.8.9 2.4 1.3 5.4 1.6 8.6",
  // tiers
  "M9.2 11.9h5.6M8.4 15.9h7.2",
  // door
  "M10.9 20.5v-1.7a1.1 1.1 0 0 1 2.2 0v1.7",
  // base line
  "M4 20.5h16",
];

export const TEMPLE_MARK_STROKE = 1.5;
/** Grid y of the base line, where the mark meets its point on the map. */
export const TEMPLE_MARK_BASE_Y = 20.5;
/** Map images crop the grid to y 2..22: the tower plus room for the halo. */
const IMAGE_TOP = 2;
const IMAGE_BOTTOM = 22;

const SVG_NS = "http://www.w3.org/2000/svg";

/** SVG element of the mark, built with DOM calls only (no innerHTML). */
export function createTempleMarkSvg(
  size: number,
  doc: Pick<Document, "createElementNS"> = document,
): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg") as SVGSVGElement;
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", String(TEMPLE_MARK_STROKE));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const d of TEMPLE_MARK_PATHS) {
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

export interface TempleMarkImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Pixel offset that puts the base line, not the image's bottom edge, on the point. */
export function templeMarkAnchorOffset(cssWidth: number): number {
  return ((IMAGE_BOTTOM - TEMPLE_MARK_BASE_Y) * cssWidth) / 24;
}

/**
 * Rasterises the mark for MapLibre `addImage`: an ink (or kumkum) drawing over
 * a paper halo so it reads on any part of the map. Returns null when no 2D
 * canvas is available (server, tests, very old browsers); the map then keeps
 * its dots.
 */
export function drawTempleMarkImage(opts: {
  color: string;
  halo: string;
  cssWidth: number;
  pixelRatio: number;
  strokeScale?: number;
  doc?: Pick<Document, "createElement">;
}): TempleMarkImage | null {
  const doc =
    opts.doc ?? (typeof document !== "undefined" ? document : undefined);
  if (!doc) return null;
  const unit = (opts.cssWidth * opts.pixelRatio) / 24;
  const width = Math.round(24 * unit);
  const height = Math.round((IMAGE_BOTTOM - IMAGE_TOP) * unit);
  const canvas = doc.createElement("canvas") as HTMLCanvasElement;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext?.("2d");
  if (!ctx || typeof Path2D === "undefined") return null;
  ctx.setTransform(unit, 0, 0, unit, 0, -IMAGE_TOP * unit);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const stroke = TEMPLE_MARK_STROKE * (opts.strokeScale ?? 1);
  const paths = TEMPLE_MARK_PATHS.map((d) => new Path2D(d));
  ctx.strokeStyle = opts.halo;
  ctx.lineWidth = stroke + 2.4;
  for (const p of paths) ctx.stroke(p);
  ctx.strokeStyle = opts.color;
  ctx.lineWidth = stroke;
  for (const p of paths) ctx.stroke(p);
  const img = ctx.getImageData(0, 0, width, height);
  return { width, height, data: img.data };
}

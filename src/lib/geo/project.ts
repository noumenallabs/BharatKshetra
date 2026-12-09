/**
 * Lambert Conformal Conic projection for the India survey map.
 *
 * Constants are read from the generated `india-survey-map.json` so the
 * projected pixels line up with the SVG geometry in that file (the JSON is
 * the ground truth). Sphere radius R = 1; pixels live in the W x H frame.
 */
import survey from "./india-survey-map.json";

const DEG = Math.PI / 180;

const { lat1, lat2, lat0, lon0 } = survey.projection;
const { minx, maxy, scale, pad } = survey.projection;

export const MAP_W: number = survey.W;
export const MAP_H: number = survey.H;

const tan = (phi: number) => Math.tan(Math.PI / 4 + phi / 2);

const PHI1 = lat1 * DEG;
const PHI2 = lat2 * DEG;
const PHI0 = lat0 * DEG;
const LAMBDA0 = lon0 * DEG;

const N =
  Math.log(Math.cos(PHI1) / Math.cos(PHI2)) / Math.log(tan(PHI2) / tan(PHI1));
const F = (Math.cos(PHI1) * Math.pow(tan(PHI1), N)) / N;

function rho(phi: number): number {
  return F / Math.pow(tan(phi), N);
}

const RHO0 = rho(PHI0);

/** Project WGS84-style lat/lng (degrees) to SVG pixels in the W x H frame. */
export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const phi = lat * DEG;
  const theta = N * (lng * DEG - LAMBDA0);
  const r = rho(phi);
  const x = r * Math.sin(theta);
  const y = RHO0 - r * Math.cos(theta);
  return {
    x: pad + (x - minx) * scale,
    y: pad + (maxy - y) * scale,
  };
}

/** Convert a pixel point to percentages of the frame (for HTML overlays). */
export function toPercent(p: { x: number; y: number }): { left: number; top: number } {
  return {
    left: (p.x / MAP_W) * 100,
    top: (p.y / MAP_H) * 100,
  };
}

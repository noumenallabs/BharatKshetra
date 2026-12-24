/**
 * Map state in the URL (design spec 4.2).
 *
 * One query format on `/`, `/[state]` and `/[state]/districts/[district]`:
 *
 *   ?@15.82,78.87,9.4z&t=shaiva,shakta&s=hill&p=srisailam-temple
 *
 * Pure functions only: the server reads the same params as the browser, so the first HTML and the
 * page title match the view.
 */

export interface MapCamera {
  lat: number;
  lng: number;
  zoom: number;
  bearing?: number;
  pitch?: number;
}

export interface AtlasUrlState {
  camera: MapCamera | null;
  /** Internal tradition values (`shiva`, `vishnu`, ...). The URL uses the tradition's name (`shaiva`). */
  traditions: string[];
  settings: string[];
  architecture: string[];
  /** Visit features. Not in spec 4.2; kept so the existing filter survives a reload. */
  facilities: string[];
  /** Live IST open-now filter. */
  openNow?: boolean;
  /** Era: one year or a span. Parked in the spec; read and written back unchanged. */
  era: string | null;
  layers: string[];
  /** Selected place, by temple slug. */
  place: string | null;
  circuit: string | null;
  /** Followed sacred river, by slug (spec 5.17). */
  river?: string | null;
  view: string | null;
}

export const EMPTY_ATLAS_STATE: AtlasUrlState = {
  camera: null,
  traditions: [],
  settings: [],
  architecture: [],
  facilities: [],
  openNow: false,
  era: null,
  layers: [],
  place: null,
  circuit: null,
  river: null,
  view: null,
};

/** Internal filter value → URL word. Values not listed are written as they are. */
const TRADITION_TO_URL: Record<string, string> = {
  shiva: "shaiva",
  vishnu: "vaishnava",
  shakti: "shakta",
};
const TRADITION_FROM_URL: Record<string, string> = {
  shaiva: "shiva",
  vaishnava: "vishnu",
  shakta: "shakti",
};

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;
const LIST_MAX = 12;
const ERA_RE = /^-?\d{1,4}(--?\d{1,4})?$/;
const VIEW_RE = /^[a-z]+(:[a-z0-9-]{1,80})?$/;

type ParamRecord = Record<string, string | string[] | undefined>;
type ParamSource = URLSearchParams | ParamRecord;

function entries(source: ParamSource): Array<[string, string]> {
  if (source instanceof URLSearchParams) return Array.from(source.entries());
  const out: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(source)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((x) => out.push([k, x]));
    else out.push([k, v]);
  }
  return out;
}

function firstValue(all: Array<[string, string]>, key: string): string | null {
  const hit = all.find(([k]) => k === key);
  return hit ? hit[1] : null;
}

function list(raw: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const v = part.trim().toLowerCase();
    if (v && SLUG_RE.test(v)) seen.add(v);
    if (seen.size >= LIST_MAX) break;
  }
  return Array.from(seen);
}

function slug(raw: string | null): string | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  return SLUG_RE.test(v) ? v : null;
}

/** Temple ids from old links can be UUIDs; accept them for the legacy `temple` param only. */
const LEGACY_ID_RE = /^[a-z0-9][a-z0-9_-]{0,119}$|^[0-9a-f-]{36}$/i;

/**
 * Parse `15.82,78.87,9.4z` with optional `,30b,45p`. Returns null for anything out of range.
 */
export function parseCamera(raw: string | null | undefined): MapCamera | null {
  if (!raw) return null;
  const parts = raw.replace(/^@/, "").split(",");
  if (parts.length < 3) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  const zoomPart = parts[2];
  if (!/^-?\d+(\.\d+)?z$/.test(zoomPart)) return null;
  const zoom = Number(zoomPart.slice(0, -1));
  if (![lat, lng, zoom].every(Number.isFinite)) return null;
  const inRange =
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && zoom >= 0 && zoom <= 22;
  if (!inRange) return null;
  const camera: MapCamera = { lat, lng, zoom };
  for (const extra of parts.slice(3)) {
    const m = /^(-?\d+(?:\.\d+)?)([bp])$/.exec(extra);
    if (!m) continue;
    const n = Number(m[1]);
    if (m[2] === "b" && n >= -360 && n <= 360) camera.bearing = n;
    if (m[2] === "p" && n >= 0 && n <= 85) camera.pitch = n;
  }
  return camera;
}

/** Fewer decimals when zoomed out: 2 at country scale, 5 at street scale. */
function coordDecimals(zoom: number): number {
  if (zoom < 6) return 2;
  if (zoom < 10) return 3;
  if (zoom < 14) return 4;
  return 5;
}

function trimNumber(n: number, decimals: number): string {
  const fixed = n.toFixed(decimals);
  const trimmed = fixed.includes(".")
    ? fixed.replace(/0+$/, "").replace(/\.$/, "")
    : fixed;
  return trimmed === "-0" ? "0" : trimmed;
}

export function formatCamera(camera: MapCamera): string {
  const d = coordDecimals(camera.zoom);
  const lat = trimNumber(camera.lat, d);
  const lng = trimNumber(camera.lng, d);
  let out = `${lat},${lng},${trimNumber(camera.zoom, 1)}z`;
  const bearing = Math.round(camera.bearing ?? 0);
  const pitch = Math.round(camera.pitch ?? 0);
  if (bearing !== 0 && bearing !== 360 && bearing !== -360)
    out += `,${bearing}b`;
  if (pitch !== 0) out += `,${pitch}p`;
  return out;
}

export function parseAtlasState(source: ParamSource): AtlasUrlState {
  const all = entries(source);

  // `?@15.82,78.87,9.4z` arrives as a key with an empty value; `?@=15.82,...` as key "@".
  let camera: MapCamera | null = null;
  for (const [k, v] of all) {
    if (k === "@") camera = parseCamera(v);
    else if (k.startsWith("@")) camera = parseCamera(k);
    if (camera) break;
  }

  const traditions = list(firstValue(all, "t")).map(
    (v) => TRADITION_FROM_URL[v] ?? v,
  );
  let place = slug(firstValue(all, "p"));
  if (!place) {
    // Links from before the revamp used ?temple=<id or slug>.
    const legacy = firstValue(all, "temple");
    if (legacy && LEGACY_ID_RE.test(legacy.trim()))
      place = legacy.trim().toLowerCase();
  }

  const eraRaw = (firstValue(all, "y") ?? "").trim();
  const era = ERA_RE.test(eraRaw) ? eraRaw : null;

  const viewRaw = (firstValue(all, "v") ?? "").trim();
  const view = VIEW_RE.test(viewRaw) ? viewRaw : null;

  const openRaw = (firstValue(all, "open") ?? firstValue(all, "openNow") ?? "")
    .trim()
    .toLowerCase();
  const openNow = openRaw === "1" || openRaw === "true";

  return {
    camera,
    traditions,
    settings: list(firstValue(all, "s")),
    architecture: list(firstValue(all, "a")),
    facilities: list(firstValue(all, "f")),
    openNow,
    era,
    layers: list(firstValue(all, "l")),
    place,
    circuit: slug(firstValue(all, "c")),
    river: slug(firstValue(all, "r")),
    view,
  };
}

/**
 * Query string for the state, without the leading `?`. Defaults are left out, so the all-India
 * atlas with nothing chosen is just `/`. Keys come in a fixed order so one view has one address.
 */
export function serializeAtlasState(state: AtlasUrlState): string {
  const parts: string[] = [];
  if (state.camera) parts.push(`@${formatCamera(state.camera)}`);
  const push = (key: string, values: string[]) => {
    if (values.length > 0)
      parts.push(`${key}=${values.map(encodeURIComponent).join(",")}`);
  };
  const traditionWords = state.traditions.map((v) => TRADITION_TO_URL[v] ?? v);
  push("t", traditionWords);
  push("s", state.settings);
  push("a", state.architecture);
  push("f", state.facilities);
  if (state.openNow) parts.push("open=1");
  if (state.era) parts.push(`y=${encodeURIComponent(state.era)}`);
  push("l", state.layers);
  if (state.place) parts.push(`p=${encodeURIComponent(state.place)}`);
  if (state.circuit) parts.push(`c=${encodeURIComponent(state.circuit)}`);
  if (state.river) parts.push(`r=${encodeURIComponent(state.river)}`);
  if (state.view)
    parts.push(`v=${encodeURIComponent(state.view).replace(/%3A/gi, ":")}`);
  return parts.join("&");
}

/** Filters only: what a state switch or a share of "this kind of temple" carries along. */
export function filterQuery(state: AtlasUrlState): string {
  return serializeAtlasState({
    ...EMPTY_ATLAS_STATE,
    traditions: state.traditions,
    settings: state.settings,
    architecture: state.architecture,
    facilities: state.facilities,
    openNow: Boolean(state.openNow),
  });
}

type FilterKey =
  "traditions" | "settings" | "architecture" | "facilities" | "openNow";

export function activeFilterCount(
  state: Pick<AtlasUrlState, FilterKey>,
): number {
  return (
    state.traditions.length +
    state.settings.length +
    state.architecture.length +
    state.facilities.length +
    (state.openNow ? 1 : 0)
  );
}

/** Whether moving from `a` to `b` should push a history entry (spec 4.2) or only replace. */
export function isHistoryStep(a: AtlasUrlState, b: AtlasUrlState): boolean {
  const same = (x: string[], y: string[]) =>
    x.length === y.length && x.every((v, i) => v === y[i]);
  return (
    a.place !== b.place ||
    a.circuit !== b.circuit ||
    (a.river ?? null) !== (b.river ?? null) ||
    a.view !== b.view ||
    Boolean(a.openNow) !== Boolean(b.openNow) ||
    !same(a.traditions, b.traditions) ||
    !same(a.settings, b.settings) ||
    !same(a.architecture, b.architecture) ||
    !same(a.facilities, b.facilities)
  );
}

const TRADITION_ADJECTIVE: Record<string, string> = {
  shiva: "Shaiva",
  vishnu: "Vaishnava",
  shakti: "Shakta",
  narasimha: "Narasimha",
  rama: "Rama",
  sun: "Saura",
};

const SETTING_PHRASE: Record<string, string> = {
  hill: "on hills",
  river: "by rivers",
  coast: "on the coast",
  town: "in towns",
  forest: "in forests",
};

function joinAnd(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function joinOr(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

/**
 * A plain title for the view: "Shakta temples on hills, Andhra Pradesh". Null when no filter is
 * set, so the page keeps its own title.
 */
export function describeView(
  state: AtlasUrlState,
  area: string | null,
): string | null {
  const known = (v: string, table: Record<string, string>) =>
    table[v] !== undefined;
  const traditions = state.traditions
    .filter((v) => known(v, TRADITION_ADJECTIVE))
    .map((v) => TRADITION_ADJECTIVE[v]);
  const settings = state.settings
    .filter((v) => known(v, SETTING_PHRASE))
    .map((v) => SETTING_PHRASE[v]);
  if (traditions.length === 0 && settings.length === 0) return null;
  let text =
    traditions.length > 0 ? `${joinAnd(traditions)} temples` : "Temples";
  if (settings.length > 0) text += ` ${joinOr(settings)}`;
  return area ? `${text}, ${area}` : text;
}

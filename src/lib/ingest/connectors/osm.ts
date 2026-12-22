import type { Connector, RawRecord, NormalizedPatch, FetchSession } from "../connector";
import { isLicenseAllowed } from "../registry";
import { hasProcessed, payloadChecksum } from "../idempotency";
import { requireIndiaState } from "../india-states";
import { createModuleLogger } from "../../logger";

const log = createModuleLogger("ingest:osm");

// ── Overpass OSM Mirror Pool ────────────────────────────────────────────────
const OVERPASS_MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
];

// Pagination tuning. Each tick walks grid cells inside the state boundary and
// yields at most `budget` (shard maxPerTick) records. A cell that fills its
// page is subdivided (up to MAX_DEPTH) so dense temple clusters are never
// silently truncated. Progress is an opaque grid cursor — never a timestamp —
// committed incrementally after every settled cell.
const PAGE_SIZE = 50;
// Depth 4 leaves are ~1/256 of a quadrant (single-digit km): dense temple
// towns subdivide this far before the bounded-loss truncation flag applies.
const MAX_DEPTH = 4;

type BBox = [south: number, west: number, north: number, east: number];

interface GridCell {
  b: BBox;
  d: number; // subdivision depth, 0 = initial quadrant
}

interface OsmCursor {
  v: 1;
  iso: string;
  cells: GridCell[];
  idx: number;
  /** True when a max-depth cell still filled its page (visible in health logs). */
  truncated: boolean;
}

/** Derive publish-gate setting slugs from OSM address tags. Conservative:
 *  addr:city/town -> town, addr:village/hamlet -> rural. tourism implies a
 *  visited place -> town (legacy behaviour). Anything else -> undefined
 *  (honest unknown; the gate stays closed rather than guessing). */
/** Canonical tradition slugs for OSM denomination tags. Whole-value match
 *  only: bare "hindu"/"hinduism" names no sampradaya and map to nothing
 *  (honest unknown), as do non-Hindu values mistagged on shrines. */
const DENOMINATION_TRADITION_MAP: Record<string, string> = {
  shaivism: "shiva", shaiva: "shiva", shaivam: "shiva", saivam: "shiva",
  saiva: "shiva", shiva: "shiva",
  vaishnavism: "vishnu", vaishnava: "vishnu", vaishnav: "vishnu",
  gaudiya_vaishnava: "vishnu", gaudiya_vaishnavism: "vishnu",
  shaktism: "shakti", shakta: "shakti", saktha: "shakti", shaktam: "shakti",
  gaanapathyam: "ganapati", ganapatyam: "ganapati",
};
export function deriveTraditionSlugs(tags: Record<string, any>): string[] | undefined {
  const denom = String(tags.denomination || "").toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (!denom) return undefined;
  const slug = DENOMINATION_TRADITION_MAP[denom];
  return slug ? [slug] : undefined;
}

export function deriveSettingSlugs(tags: Record<string, any>): string[] | undefined {
  if (tags["addr:city"] || tags["addr:town"]) return ["town"];
  if (tags["addr:village"] || tags["addr:hamlet"]) return ["rural"];
  if (tags.tourism) return ["town"];
  return undefined;
}

function isValidCell(cell: any): cell is GridCell {
  if (!cell || typeof cell.d !== "number" || !Number.isInteger(cell.d) || cell.d < 0 || cell.d > MAX_DEPTH) return false;
  const b = cell.b;
  if (!Array.isArray(b) || b.length !== 4) return false;
  return b.every((v: any) => typeof v === "number" && Number.isFinite(v));
}

function parseCursor(watermark: string | null, iso: string): OsmCursor | null {
  if (!watermark) return null;
  try {
    const c = JSON.parse(watermark) as OsmCursor;
    if (c?.v !== 1 || c.iso !== iso || !Array.isArray(c.cells) || c.cells.length === 0) return null;
    if (!Number.isInteger(c.idx) || c.idx < 0 || c.idx > c.cells.length) return null;
    if (!c.cells.every(isValidCell)) return null;
    if (typeof c.truncated !== "boolean") return null;
    return c;
  } catch {
    // Legacy timestamp watermarks (pre-pagination) restart as a fresh pass.
    return null;
  }
}

function encodeCursor(c: OsmCursor): string {
  return JSON.stringify(c);
}

function subdivide(cell: GridCell): GridCell[] {
  const [s, w, n, e] = cell.b;
  const midLat = (s + n) / 2;
  const midLng = (w + e) / 2;
  const d = cell.d + 1;
  return [
    { b: [s, w, midLat, midLng], d },
    { b: [s, midLng, midLat, e], d },
    { b: [midLat, w, n, midLng], d },
    { b: [midLat, midLng, n, e], d },
  ];
}

/**
 * Dispatches an Overpass query to the mirror pool with failover.
 */
async function fetchOverpassWithFailover(query: string): Promise<any> {
  const errors: Error[] = [];

  for (const mirror of OVERPASS_MIRRORS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000); // 20s timeout per mirror
    try {
      const res = await fetch(mirror, {
        method: "POST",
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "BharatKshetra/1.0 (https://bharatakshetras.org; ingest-bot)",
        },
        signal: controller.signal,
      });

      if (res.status === 429) {
        // Slot exhaustion on this mirror, try next mirror
        errors.push(new Error(`${mirror} returned HTTP 429 (slot exhausted)`));
        continue;
      }

      if (!res.ok) {
        errors.push(new Error(`${mirror} returned HTTP ${res.status}`));
        continue;
      }

      const json = await res.json();
      return json;
    } catch (err: any) {
      errors.push(new Error(`${mirror} failed: ${err.message}`));
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`All Overpass mirrors failed:\n${errors.map((e) => e.message).join("\n")}`);
}

/** Resolve the live bounding box of the state relation — no static coordinates. */
async function fetchStateBBox(iso: string): Promise<BBox> {
  const query = `[out:json][timeout:30];rel["ISO3166-2"="${iso}"];out bb;`;
  const json = await fetchOverpassWithFailover(query);
  const bounds = (json.elements || [])[0]?.bounds;
  if (!bounds) throw new Error(`OSM state relation ${iso} returned no bounding box`);
  const bbox: BBox = [bounds.minlat, bounds.minlon, bounds.maxlat, bounds.maxlon];
  if (!bbox.every((v) => typeof v === "number" && Number.isFinite(v))) {
    throw new Error(`OSM state relation ${iso} returned an invalid bounding box`);
  }
  return bbox;
}

function initialCells(bbox: BBox): GridCell[] {
  const [s, w, n, e] = bbox;
  const midLat = (s + n) / 2;
  const midLng = (w + e) / 2;
  return [
    { b: [s, w, midLat, midLng], d: 0 },
    { b: [s, midLng, midLat, e], d: 0 },
    { b: [midLat, w, n, midLng], d: 0 },
    { b: [midLat, midLng, n, e], d: 0 },
  ];
}

function toRawRecord(el: any): RawRecord {
  return {
    externalId: `osm:${el.type}/${el.id}`,
    sourceUrl:
      el.type === "node"
        ? `https://www.openstreetmap.org/node/${el.id}`
        : `https://www.openstreetmap.org/${el.type}/${el.id}`,
    license: "ODbL-1.0",
    checksum: String(el.timestamp || el.id),
    fetchedAt: new Date().toISOString(),
    payload: el,
  };
}

export const osmConnector: Connector = {
  id: "osm",
  schedule: { cron: "0 7 * * 1", jitterMs: 30 * 60 * 1000 }, // weekly Mon 07:00 IST jitter
  sourceQuality: "C",
  licenseAllowlist: ["ODbL-1.0"],
  shard: { perState: true, maxPerTick: 50, ratePerSecond: 2 },

  async *fetch(watermark, stateSlug, session?: FetchSession) {
    // Fail loud on unmapped states — never fall back to another state's scope.
    const entry = requireIndiaState("osm", stateSlug);
    // OSM boundary relations use vehicle codes for two states (IN-CG, IN-UK);
    // the catalog carries the exact tag so scoping never silently misses.
    const osmTag = entry.osmIsoTag ?? entry.iso31662;
    const budget = Math.min(session?.budget ?? PAGE_SIZE, PAGE_SIZE);
    const commit = (c: OsmCursor | null) => session?.commit(c ? encodeCursor(c) : null);

    let cursor = parseCursor(watermark, osmTag);
    if (!cursor) {
      const bbox = await fetchStateBBox(osmTag);
      cursor = { v: 1, iso: osmTag, cells: initialCells(bbox), idx: 0, truncated: false };
    }

    const seen = new Set<string>();
    let yielded = 0;

    while (cursor.idx < cursor.cells.length && yielded < budget) {
      const cell = cursor.cells[cursor.idx];
      const [s, w, n, e] = cell.b;
      // Nodes and ways page INDEPENDENTLY (two queries per cell). A single
      // `out center N` fills statement-order — nodes first — so ways in dense
      // cells would starve forever behind node-filled pages (observed: whole
      // coastal districts with 50+ nodes and zero ways). Each type gets a full
      // page; the cell subdivides when either fills.
      const nodeQuery = `[out:json][timeout:45];area["ISO3166-2"="${osmTag}"]->.searchArea;(node["amenity"="place_of_worship"]["religion"="hindu"](area.searchArea)(${s},${w},${n},${e}););out center ${PAGE_SIZE};`;
      const wayQuery = `[out:json][timeout:45];area["ISO3166-2"="${osmTag}"]->.searchArea;(way["amenity"="place_of_worship"]["religion"="hindu"](area.searchArea)(${s},${w},${n},${e}););out center ${PAGE_SIZE};`;

      let elements: any[];
      let nodesFull = false;
      let waysFull = false;
      {
        const [nodeRes, wayRes] = await Promise.allSettled([
          fetchOverpassWithFailover(nodeQuery),
          fetchOverpassWithFailover(wayQuery),
        ]);
        const nodeEls = nodeRes.status === "fulfilled" ? nodeRes.value.elements || [] : [];
        const wayEls = wayRes.status === "fulfilled" ? wayRes.value.elements || [] : [];
        if (nodeRes.status === "rejected" && wayRes.status === "rejected") {
          // Total failure — stop the tick, keep the cursor so the cell retries.
          console.warn(`OSM cell queries failed (idx ${cursor.idx}), cursor retained.`);
          commit(cursor);
          return;
        }
        // Partial failure counts as full for subdivision: timeouts correlate
        // with dense cells, so a failed type subdivides (terminating at max
        // depth with a truncation flag) rather than draining unseen.
        nodesFull = nodeEls.length >= PAGE_SIZE || nodeRes.status === "rejected";
        waysFull = wayEls.length >= PAGE_SIZE || wayRes.status === "rejected";
        elements = [...nodeEls, ...wayEls];
      }

      // Boundary-straddling ways can repeat across sibling cells: dedupe in-tick.
      // Cross-tick replays are absorbed by checksum idempotency downstream.
      const fresh = elements.filter((el) => {
        const id = `osm:${el.type}/${el.id}`;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      // Subdivide FIRST when either FULL page filled: the cell holds more than
      // one page of at least one type, and its children must persist in the
      // cursor even if the tick ends mid-cell below (early stops replay the
      // cell; idempotency skips seen).
      const pageFilled = nodesFull || waysFull;
      if (pageFilled && cell.d < MAX_DEPTH) {
        cursor.cells.splice(cursor.idx, 1, ...subdivide(cell));
        commit({ ...cursor });
      } else if (pageFilled && cell.d >= MAX_DEPTH) {
        // Densest possible cell still overflows: flag for ops visibility and
        // move on. Bounded loss, never silent, never a stall.
        cursor.truncated = true;
        try {
          log.warn(
            {
              connector: "osm",
              bbox: cell.b,
            },
            "ingest osm cell truncated at max depth",
          );
        } catch {}
        cursor.idx++;
        commit({ ...cursor });
      }

      for (const el of fresh) {
        const raw = toRawRecord(el);
        if (!isLicenseAllowed(osmConnector, raw.license)) continue;
        // Skip staged payloads BEFORE yielding: otherwise replays of a full
        // cell burn the whole tick budget on already-seen records, idx never
        // advances, and the grid stalls forever. This MUST use the same
        // checksum the pipeline stages under (payload hash, not the OSM
        // element timestamp): a timestamp-only touch would otherwise look
        // "fresh" here while the pipeline skips it — same livelock, +0/+0
        // forever. The downstream check stays as defense in depth;
        // DB-unavailable fails open (yields) by contract.
        try {
          if (await hasProcessed("osm", raw.externalId, payloadChecksum(el))) continue;
        } catch {}
        yield raw;
        yielded++;
        // Commit every 10 records so an early stop (budget cap, crash) keeps
        // the subdivided grid: the suspended cell replays and idempotency
        // skips what this tick already staged.
        if (yielded % 10 === 0) commit({ ...cursor });
        if (yielded >= budget) break;
      }

      // Cell fully consumed within budget: advance past it.
      if (yielded < budget) {
        // Only correct when the whole cell was consumed: the for-loop above
        // exits early on budget, and a partially consumed cell must replay.
        // We reach here with budget remaining only if fresh[] is exhausted.
        cursor.idx++;
        commit({ ...cursor });
      }
    }

    if (cursor.idx >= cursor.cells.length) {
      // Full pass complete — restart fresh next run so updates are re-detected
      // (unchanged records are skipped by checksum idempotency).
      commit(null);
    }
  },

  normalize(raw) {
    const el: any = raw.payload;
    const tags = el.tags || {};
    const nameEn: string = tags.name || tags["name:en"] || `OSM Hindu shrine ${raw.externalId}`;
    const nameTe: string | null = tags["name:te"] || null;
    const localityEn = tags["addr:city"] || tags["addr:village"] || tags["addr:hamlet"] || undefined;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;

    const traditionSlugs = deriveTraditionSlugs(tags);

    return {
      externalId: raw.externalId,
      nameEn,
      nameTe,
      localityEn,
      latitude: typeof lat === "number" ? lat : undefined,
      longitude: typeof lon === "number" ? lon : undefined,
      pointAccuracy: lat && lon ? "approximate" : "unverified",
      traditionSlugs,
      settingSlugs: deriveSettingSlugs(tags),
      sources: [
        {
          title: `OpenStreetMap ${raw.externalId}`,
          url: raw.sourceUrl,
          license: raw.license,
          qualityLevel: "C",
          type: "osm",
        },
      ],
    } as NormalizedPatch;
  },

  externalId(raw) {
    return raw.externalId;
  },
};

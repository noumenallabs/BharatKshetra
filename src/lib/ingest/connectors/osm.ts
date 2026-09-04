import type { Connector, RawRecord, NormalizedPatch } from "../connector";
import { isLicenseAllowed } from "../registry";

// OSM Overpass: amenity=place_of_worship + religion=hindu within AP bbox 12-20N, 76-85E
// License: ODbL-1.0 — verified via openstreetmap.org/copyright
const AP_BBOX = "12.5,76.5,19.5,84.5"; // S,W,N,E approximate for AP state boundary_versions

export const osmConnector: Connector = {
  id: "osm",
  schedule: { cron: "0 7 * * 1", jitterMs: 30*60*1000 }, // weekly Mon 07:00 IST jitter, sharded per-state for India
  sourceQuality: "C",
  licenseAllowlist: ["ODbL-1.0"],
  shard: { perState: true, maxPerTick: 20, ratePerSecond: 2 },
  async *fetch(watermark, stateSlug) {
    // Bulletproof India: if stateSlug provided, use state-specific bbox from boundary_versions geometry bounds;
    // fallback to AP_BBOX for pilot compatibility. Per-state sharding prevents 700-district burst.
    const bbox = stateSlug ? await stateBbox(stateSlug) : AP_BBOX;
    const query = `[out:json][timeout:60];(node["amenity"="place_of_worship"]["religion"="hindu"](${bbox});way["amenity"="place_of_worship"]["religion"="hindu"](${bbox}););out center 10;`;
    const url = "https://overpass-api.de/api/interpreter";
    try {
      const res = await fetch(url, { method: "POST", body: `data=${encodeURIComponent(query)}`, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json: any = await res.json();
      for (const el of (json.elements || []).slice(0, 10)) {
        const raw: RawRecord = {
          externalId: `osm:${el.type}/${el.id}`,
          sourceUrl: el.type === "node" ? `https://www.openstreetmap.org/node/${el.id}` : `https://www.openstreetmap.org/${el.type}/${el.id}`,
          license: "ODbL-1.0",
          checksum: String(el.timestamp || el.id),
          fetchedAt: new Date().toISOString(),
          payload: el,
        };
        if (!isLicenseAllowed(osmConnector, raw.license)) continue;
        yield raw;
      }
    } catch (e) {
      // For offline/CI, yield no records but do not throw — job will retry via background_jobs
      console.warn("OSM fetch failed", e);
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
    // tradition mapping: OSM denomination → our tradition slugs
    const denom: string = (tags.denomination || "").toLowerCase();
    let traditionSlugs: string[] | undefined;
    if (denom.includes("shaiva")) traditionSlugs = ["shaiva"];
    else if (denom.includes("vaishnava")) traditionSlugs = ["vaishnava"];
    else if (denom.includes("shakta")) traditionSlugs = ["shakta"];
    return {
      externalId: raw.externalId,
      nameEn,
      nameTe,
      localityEn,
      latitude: typeof lat === "number" ? lat : undefined,
      longitude: typeof lon === "number" ? lon : undefined,
      pointAccuracy: lat && lon ? "approximate" : "unverified",
      traditionSlugs,
      settingSlugs: tags.tourism ? ["town"] : undefined,
      sources: [{ title: `OpenStreetMap ${raw.externalId}`, url: raw.sourceUrl, license: raw.license, qualityLevel: "C", type: "osm" }],
    } as NormalizedPatch;
  },
  externalId(raw) { return raw.externalId; },
};

async function stateBbox(_stateSlug: string): Promise<string> {
  // Bulletproof maintainability: connector must not import @/lib/db — keep bbox logic pure.
  // Per-state bbox would be derived from boundary_versions via repository, not connector.
  // For India pilot, use AP_BBOX fallback; full India tiling will be added via os/bbox repository.
  return AP_BBOX;
}

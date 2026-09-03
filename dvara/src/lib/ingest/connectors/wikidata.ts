import type { Connector, RawRecord } from "../connector";
import { isLicenseAllowed } from "../registry";

// Wikidata SPARQL: Hindu temples in Andhra Pradesh via P31 instance of temple + P131 located in AP
const SPARQL = `
SELECT ?item ?itemLabel ?itemDescription ?coord WHERE {
  ?item wdt:P31/wdt:P279* wd:Q44539 .
  ?item wdt:P131* wd:Q1159 .
  OPTIONAL { ?item wdt:P625 ?coord. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,te". }
} LIMIT 10`;

export const wikidataConnector: Connector = {
  id: "wikidata",
  schedule: { cron: "0 19 * * 1", jitterMs: 15*60*1000 }, // weekly Mon 19:00 IST offset from OSM, sharded per-state for India
  sourceQuality: "C",
  licenseAllowlist: ["CC-BY-SA-4.0", "CC0-1.0"],
  shard: { perState: true, maxPerTick: 20, ratePerSecond: 2 },
  async *fetch(watermark, stateSlug) {
    // Bulletproof India: if stateSlug provided, filter SPARQL to that state's QID (P131* Q1159 for AP, else generic India Q668)
    const stateQid = stateSlug ? stateToWikidataQid(stateSlug) : null;
    const sparql = stateQid ? SPARQL.replace("wd:Q1159", `wd:${stateQid}`) : SPARQL.replace("?item wdt:P131* wd:Q1159 .", "?item wdt:P131* wd:Q668 .");
    const url = "https://query.wikidata.org/sparql?query=" + encodeURIComponent(sparql);
    try {
      const res = await fetch(url, { headers: { Accept: "application/sparql-results+json", "User-Agent": "Dvara/1.0 (ingest)" } });
      if (!res.ok) throw new Error(`Wikidata ${res.status}`);
      const json: any = await res.json();
      for (const b of (json.results?.bindings || [])) {
        const qid = (b.item?.value || "").split("/").pop();
        if (!qid) continue;
        const raw: RawRecord = {
          externalId: `wikidata:${qid}`,
          sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
          license: "CC-BY-SA-4.0",
          checksum: b.item?.value || qid,
          fetchedAt: new Date().toISOString(),
          payload: b,
        };
        if (!isLicenseAllowed(wikidataConnector, raw.license)) continue;
        yield raw;
      }
    } catch (e) { console.warn("Wikidata fetch failed", e); }
  },
  normalize(raw) {
    const b: any = raw.payload;
    const labelEn: string = b.itemLabel?.value || raw.externalId;
    const desc: string = b.itemDescription?.value || "";
    // coord like Point(80 16)
    let lat: number | undefined, lon: number | undefined;
    const coord: string = b.coord?.value || "";
    const m = coord.match(/Point\(([^ ]+) ([^ ]+)\)/);
    if (m) { lon = parseFloat(m[1]); lat = parseFloat(m[2]); }
    return {
      externalId: raw.externalId,
      nameEn: labelEn,
      localityEn: undefined,
      latitude: lat,
      longitude: lon,
      pointAccuracy: lat ? "approximate" : "unverified",
      sources: [{ title: `Wikidata ${raw.externalId}`, url: raw.sourceUrl, license: raw.license, qualityLevel: "C", type: "wikidata" }],
      claims: desc ? [{ locale: "en" as const, kind: "scholarly_interpretation", text: desc, confidence: "low" as const, disputed: false }] : undefined,
    };
  },
  externalId(raw) { return raw.externalId; },
};

function stateToWikidataQid(stateSlug: string): string | null {
  const map: Record<string,string> = {
    "andhra-pradesh": "Q1159", "tamil-nadu": "Q1445", "karnataka": "Q1185", "kerala": "Q1186",
    "telangana": "Q677037", "maharashtra": "Q1191", "gujarat": "Q1061", "rajasthan": "Q1437",
    "uttar-pradesh": "Q1498", "madhya-pradesh": "Q1184", "bihar": "Q1165", "west-bengal": "Q1356",
    "odisha": "Q22048", "assam": "Q1164", "punjab": "Q22424", "haryana": "Q1174",
  };
  return map[stateSlug] || null;
}

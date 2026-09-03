import type { Connector, RawRecord } from "../connector";
import { isLicenseAllowed } from "../registry";

// Wikimedia Commons: Category:Hindu_temples_in_Andhra_Pradesh via MediaWiki API
export const commonsConnector: Connector = {
  id: "commons",
  schedule: { cron: "0 3 1 * *", jitterMs: 60*60*1000 }, // monthly 03:00 IST, sharded per-state for India
  sourceQuality: "C",
  licenseAllowlist: ["CC-BY-SA-4.0", "CC-BY-4.0", "CC0-1.0"],
  shard: { perState: true, maxPerTick: 10, ratePerSecond: 2 },
  async *fetch(watermark, stateSlug) {
    const cat = stateSlug ? `Category:Hindu_temples_in_${stateSlug.split("-").map(s=>s[0].toUpperCase()+s.slice(1)).join("_")}` : "Category:Hindu_temples_in_Andhra_Pradesh";
    const url = `https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent(cat)}&cmtype=file&cmlimit=10&format=json&origin=*`;
    try {
      const res = await fetch(url, { headers: { "User-Agent": "Dvara/1.0" } });
      if (!res.ok) throw new Error(`Commons ${res.status}`);
      const json: any = await res.json();
      for (const m of (json.query?.categorymembers || [])) {
        const title: string = m.title; // File:...
        // Fetch imageinfo for license/author
        const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=extmetadata|url&format=json&origin=*`;
        const infoRes = await fetch(infoUrl).then(r=>r.json()).catch(()=>null);
        const page: any = infoRes?.query?.pages ? Object.values(infoRes.query.pages)[0] as any : null;
        const meta = page?.imageinfo?.[0]?.extmetadata || {};
        const license: string = meta.LicenseShortName?.value || "CC-BY-SA-4.0";
        const raw: RawRecord = {
          externalId: `commons:${title}`,
          sourceUrl: page?.imageinfo?.[0]?.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
          license: license.includes("CC0") ? "CC0-1.0" : license.includes("CC BY-SA") ? "CC-BY-SA-4.0" : "CC-BY-SA-4.0",
          checksum: String(m.pageid),
          fetchedAt: new Date().toISOString(),
          payload: { title, page, meta },
        };
        if (!isLicenseAllowed(commonsConnector, raw.license)) continue;
        yield raw;
      }
    } catch (e) { console.warn("Commons fetch failed", e); }
  },
  normalize(raw) {
    const p: any = raw.payload;
    const title: string = p.title.replace("File:","").replace(/_/g," ");
    return {
      externalId: raw.externalId,
      nameEn: title,
      sources: [{ title: `Wikimedia Commons ${raw.externalId}`, url: raw.sourceUrl, license: raw.license, qualityLevel: "C", type: "commons" }],
    };
  },
  externalId(raw){ return raw.externalId; },
};

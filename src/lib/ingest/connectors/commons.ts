import type { Connector, RawRecord, FetchSession } from "../connector";
import { isLicenseAllowed } from "../registry";
import { requireIndiaState } from "../india-states";

const USER_AGENT = "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) ingest-bot";

// Pagination: MediaWiki `cmcontinue` token cursor. A page without a continue
// token ends the pass and the cursor resets, so the next scheduled run
// re-scans for new uploads (unchanged files are skipped by pageid checksum).
const PAGE_SIZE = 50;

interface CommonsCursor {
  v: 1;
  cat: string;
  cmcontinue: string | null;
}

function parseCursor(watermark: string | null, cat: string): CommonsCursor {
  const fresh: CommonsCursor = { v: 1, cat, cmcontinue: null };
  if (!watermark) return fresh;
  try {
    const c = JSON.parse(watermark) as CommonsCursor;
    if (c?.v !== 1 || c.cat !== cat || (c.cmcontinue !== null && typeof c.cmcontinue !== "string")) return fresh;
    return c;
  } catch {
    return fresh;
  }
}

// Wikimedia Commons per-state category via MediaWiki API
export const commonsConnector: Connector = {
  id: "commons",
  schedule: { cron: "0 3 1 * *", jitterMs: 60*60*1000 }, // monthly 03:00 IST, sharded per-state for India
  sourceQuality: "C",
  licenseAllowlist: ["CC-BY-SA-4.0", "CC-BY-4.0", "CC0-1.0"],
  shard: { perState: true, maxPerTick: 50, ratePerSecond: 4 },
  async *fetch(watermark, stateSlug, session?: FetchSession) {
    // Fail loud on unmapped states — never fall back to another state's scope.
    requireIndiaState("commons", stateSlug);
    const cat = `Category:Hindu_temples_in_${(stateSlug as string).split("-").map(s=>s[0].toUpperCase()+s.slice(1)).join("_")}`;
    const cursor = parseCursor(watermark, cat);
    const budget = Math.min(session?.budget ?? PAGE_SIZE, PAGE_SIZE);
    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: cat,
      cmtype: "file",
      cmlimit: String(budget),
      format: "json",
      origin: "*",
    });
    if (cursor.cmcontinue) params.set("cmcontinue", cursor.cmcontinue);
    const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) throw new Error(`Commons ${res.status}`);
      const json: any = await res.json();
      // Commit BEFORE yielding (see wikidata connector): post-loop commits
      // never run when the consumer stops early at its cap. A page with no
      // continue token ends the pass and restarts fresh next run.
      const next: string | null = json.continue?.cmcontinue ?? null;
      session?.commit(next ? JSON.stringify({ v: 1, cat, cmcontinue: next } as CommonsCursor) : null);
      const members: string[] = (json.query?.categorymembers || [])
        .map((m: any) => m?.title)
        .filter((t: any): t is string => typeof t === "string");
      // One batched imageinfo call per page (titles=A|B|…) instead of one HTTP
      // call per file — ~25x fewer requests per tick at the same politeness.
      const pageMap = new Map<string, any>();
      for (let i = 0; i < members.length; i += 50) {
        const batch = members.slice(i, i + 50);
        const infoUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${batch.map(encodeURIComponent).join("|")}&prop=imageinfo&iiprop=extmetadata|url&format=json&formatversion=2&origin=*`;
        const infoRes: any = await fetch(infoUrl, { headers: { "User-Agent": USER_AGENT } }).then(r=>r.json()).catch(()=>null);
        for (const page of (infoRes?.query?.pages || [])) {
          if (page?.title) pageMap.set(page.title, page);
        }
      }
      for (const title of members) {
        const page: any = pageMap.get(title) ?? null;
        const meta = page?.imageinfo?.[0]?.extmetadata || {};
        // Fail closed on license: only explicitly recognized open licenses pass.
        // Unknown or missing LicenseShortName skips the file — defaulting to an
        // allowlisted license would launder restricted images into the catalog.
        const shortName: string = meta.LicenseShortName?.value || "";
        const norm = shortName.replace(/-/g, " ");
        const license: string | null =
          norm.includes("CC0") ? "CC0-1.0"
          : norm.includes("CC BY SA") ? "CC-BY-SA-4.0"
          : /^CC BY(?!.*SA)/.test(norm) ? "CC-BY-4.0"
          : null;
        if (!license) continue;
        const raw: RawRecord = {
          externalId: `commons:${title}`,
          sourceUrl: page?.imageinfo?.[0]?.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
          license,
          checksum: String(page?.pageid ?? title),
          fetchedAt: new Date().toISOString(),
          payload: { title, page, meta },
        };
        if (!isLicenseAllowed(commonsConnector, raw.license)) continue;
        yield raw;
      }
    } catch (e) {
      // Fail closed like the wikidata connector: swallowing the error commits
      // no cursor and the sweep would misread 0/0 as "pass-complete-clean".
      throw new Error(`Commons category fetch failed for ${cat}: ${String((e as any)?.message || e)}`);
    }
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

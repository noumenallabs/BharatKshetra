import type { Connector, RawRecord, FetchSession } from "../connector";
import { requireIndiaState } from "../india-states";

const USER_AGENT = "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) ingest-bot";

// Pagination: MediaWiki `cmcontinue` token cursor, same contract as the
// commons connector. Commit-before-yield; a page with no continue token ends
// the pass and the next run restarts fresh (replays idempotent via checksum).
const PAGE_SIZE = 50;

interface WikipediaCursor {
  v: 1;
  cat: string;
  cmcontinue: string | null;
}

function parseCursor(watermark: string | null, cat: string): WikipediaCursor {
  const fresh: WikipediaCursor = { v: 1, cat, cmcontinue: null };
  if (!watermark) return fresh;
  try {
    const c = JSON.parse(watermark) as WikipediaCursor;
    if (c?.v !== 1 || c.cat !== cat || (c.cmcontinue !== null && typeof c.cmcontinue !== "string")) return fresh;
    return c;
  } catch {
    return fresh;
  }
}

function stateToCategoryPart(stateSlug: string): string {
  return stateSlug.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("_");
}

// Wikipedia per-state temple articles via MediaWiki Action API (free,
// read-only). Article intros become Level-C corroboration claims; entity
// matching in import-process links them to existing drafts as independent
// evidence (or quarantines genuinely new shrines for curator review).
export const wikipediaConnector: Connector = {
  id: "wikipedia",
  schedule: { cron: "0 4 1 * *", jitterMs: 60 * 60 * 1000 }, // monthly 04:00 IST, sharded per-state
  sourceQuality: "C",
  licenseAllowlist: ["CC-BY-SA-4.0"],
  shard: { perState: true, maxPerTick: 50, ratePerSecond: 2 },
  async *fetch(watermark, stateSlug, session?: FetchSession) {
    // Fail loud on unmapped states — never fall back to another state's scope.
    requireIndiaState("wikipedia", stateSlug);
    const cat = `Category:Hindu_temples_in_${stateToCategoryPart(stateSlug as string)}`;
    const cursor = parseCursor(watermark, cat);
    const budget = Math.min(session?.budget ?? PAGE_SIZE, PAGE_SIZE);
    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: cat,
      cmtype: "page",
      cmnamespace: "0",
      cmlimit: String(budget),
      format: "json",
      formatversion: "2",
      origin: "*",
    });
    if (cursor.cmcontinue) params.set("cmcontinue", cursor.cmcontinue);
    const url = `https://en.wikipedia.org/w/api.php?${params.toString()}`;
    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
      const json: any = await res.json();
      // Commit BEFORE yielding: post-loop commits never run when the consumer
      // stops early at its cap.
      const next: string | null = json.continue?.cmcontinue ?? null;
      session?.commit(next ? JSON.stringify({ v: 1, cat, cmcontinue: next } as WikipediaCursor) : null);
      const members: Array<{ pageid: number; title: string }> = (json.query?.categorymembers || [])
        .filter((m: any) => typeof m?.title === "string" && typeof m?.pageid === "number")
        .map((m: any) => ({ pageid: m.pageid, title: m.title }));
      // One batched extracts call per page (pageids=A|B|…) instead of one HTTP
      // call per article — intro text only, plain text, max two sections.
      const introMap = new Map<number, string>();
      const urlMap = new Map<number, string>();
      const coordMap = new Map<number, { lat: number; lon: number }>();
      for (let i = 0; i < members.length; i += 20) {
        const batch = members.slice(i, i + 20);
        const infoUrl =
          `https://en.wikipedia.org/w/api.php?action=query&pageids=${batch.map((m) => m.pageid).join("|")}` +
          `&prop=extracts|info|coordinates&exintro&explaintext&exsectionformat=plain&inprop=url&format=json&formatversion=2&origin=*`;
        const infoRes: any = await fetch(infoUrl, { headers: { "User-Agent": USER_AGENT } })
          .then((r) => r.json())
          .catch(() => null);
        for (const page of infoRes?.query?.pages || []) {
          if (typeof page?.pageid === "number") {
            if (typeof page?.extract === "string" && page.extract.trim()) {
              introMap.set(page.pageid, page.extract.trim().slice(0, 2000));
            }
            if (typeof page?.fullurl === "string") urlMap.set(page.pageid, page.fullurl);
            const coord = page?.coordinates?.[0];
            if (typeof coord?.lat === "number" && typeof coord?.lon === "number") {
              coordMap.set(page.pageid, { lat: coord.lat, lon: coord.lon });
            }
          }
        }
      }
      for (const m of members) {
        const intro = introMap.get(m.pageid);
        // No intro text = stub or redirect with no readable lead; skip rather
        // than ingesting a title-only record with zero corroboration value.
        if (!intro) continue;
        const coord = coordMap.get(m.pageid);
        const raw: RawRecord = {
          externalId: `wikipedia:${m.pageid}`,
          sourceUrl: urlMap.get(m.pageid) || `https://en.wikipedia.org/?curid=${m.pageid}`,
          license: "CC-BY-SA-4.0",
          checksum: `wikipedia:${m.pageid}`,
          fetchedAt: new Date().toISOString(),
          payload: {
            pageid: m.pageid,
            title: m.title,
            intro,
            ...(coord ? { latitude: coord.lat, longitude: coord.lon } : {}),
          },
        };
        yield raw;
      }
    } catch (e) {
      // Fail closed: swallowing the error commits no cursor and the sweep
      // would misread 0/0 as "pass-complete-clean".
      throw new Error(`Wikipedia category fetch failed for ${cat}: ${String((e as any)?.message || e)}`);
    }
  },
  normalize(raw) {
    const p: any = raw.payload;
    const title: string = String(p.title || "").replace(/_/g, " ");
    const hasCoords = typeof p.latitude === "number" && typeof p.longitude === "number";
    return {
      externalId: raw.externalId,
      nameEn: title,
      // Article-level geotag: good enough to place and entity-match, never
      // surveyed precision.
      ...(hasCoords ? { latitude: p.latitude, longitude: p.longitude, pointAccuracy: "approximate" as const } : {}),
      sources: [{ title: `Wikipedia: ${title}`, url: raw.sourceUrl, license: raw.license, qualityLevel: "C", type: "wikipedia" }],
      claims: [
        {
          locale: "en",
          kind: "institutional_publication",
          text: String(p.intro || "").slice(0, 2000),
          confidence: "medium",
        },
      ],
    };
  },
  externalId(raw) {
    return raw.externalId;
  },
};

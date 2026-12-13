import { describe, it, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  allIndiaStateSlugs,
  indiaStateEntries,
  requireIndiaState,
  UnmappedStateError,
} from "../../src/lib/ingest/india-states";
import { WATERMARK_FRESH } from "../../src/lib/ingest/connector";
import {
  parseWikidataInception,
  parseOsmStartDate,
  extractYearEstablished,
  extractEstimatedCentury,
  extractProtectionStatus,
  isPlaceableForQuarantine,
} from "../../src/lib/ingest/jobs/import-process";
import { osmConnector } from "../../src/lib/ingest/connectors/osm";
import { wikidataConnector } from "../../src/lib/ingest/connectors/wikidata";
import { commonsConnector } from "../../src/lib/ingest/connectors/commons";
import { wikipediaConnector } from "../../src/lib/ingest/connectors/wikipedia";

// The 36 DB slugs from src/lib/db/seed.ts "India expansion" (28 states + 8 UTs).
const DB_SLUGS = [
  "andhra-pradesh", "arunachal-pradesh", "assam", "bihar", "chhattisgarh", "goa",
  "gujarat", "haryana", "himachal-pradesh", "jharkhand", "karnataka", "kerala",
  "madhya-pradesh", "maharashtra", "manipur", "meghalaya", "mizoram", "nagaland",
  "odisha", "punjab", "rajasthan", "sikkim", "tamil-nadu", "telangana", "tripura",
  "uttar-pradesh", "uttarakhand", "west-bengal", "andaman-and-nicobar-islands",
  "chandigarh", "dadra-and-nagar-haveli-and-daman-and-diu", "delhi",
  "jammu-and-kashmir", "ladakh", "lakshadweep", "puducherry",
];

const realFetch = globalThis.fetch;

// Resolve network retry backoffs on the next microtask. Leave abort deadlines intact.
beforeEach((t) => {
  if (!("mock" in t)) throw new Error("Test context required");
  const schedule = globalThis.setTimeout;
  t.mock.method(globalThis, "setTimeout", (callback: () => void, ms: number) => {
    if (ms > 0 && ms % 8000 === 0 && ms <= 32000) return queueMicrotask(callback);
    return schedule(callback, ms);
  });
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

function makeSession(watermark: string | null, budget: number) {
  const commits: Array<string | null> = [];
  return {
    session: { watermark, budget, commit: (c: string | null) => { commits.push(c); } },
    commits,
  };
}

async function drain(gen: AsyncIterable<unknown>): Promise<unknown[]> {
  const out: unknown[] = [];
  for await (const r of gen) out.push(r);
  return out;
}

describe("Ingest — India state catalog", () => {
  it("covers all 36 DB states/UTs with unique ISO codes and QIDs", () => {
    const slugs = allIndiaStateSlugs();
    assert.equal(slugs.length, 36);
    for (const s of DB_SLUGS) assert.ok(slugs.includes(s), `catalog missing ${s}`);
    const entries = indiaStateEntries();
    assert.equal(new Set(entries.map((e) => e.slug)).size, 36);
    assert.equal(new Set(entries.map((e) => e.iso31662)).size, 36);
    assert.equal(new Set(entries.map((e) => e.wikidataQid)).size, 36);
    for (const e of entries) {
      assert.match(e.iso31662, /^IN-[A-Z]{2}$/, e.slug);
      assert.match(e.wikidataQid, /^Q\d+$/, e.slug);
    }
  });

  it("resolves known states and throws UnmappedStateError otherwise", () => {
    assert.equal(requireIndiaState("osm", "andhra-pradesh").iso31662, "IN-AP");
    assert.equal(requireIndiaState("wikidata", "tamil-nadu").wikidataQid, "Q1445");
    // The legacy Q1184 collision is resolved: Jharkhand owns Q1184, MP is Q1188.
    assert.equal(requireIndiaState("wikidata", "jharkhand").wikidataQid, "Q1184");
    assert.equal(requireIndiaState("wikidata", "madhya-pradesh").wikidataQid, "Q1188");
    assert.throws(() => requireIndiaState("osm", "atlantis"), UnmappedStateError);
    assert.throws(() => requireIndiaState("osm", null), UnmappedStateError);
    assert.throws(() => requireIndiaState("osm", undefined), UnmappedStateError);
    // Legacy slug without "and-" must not silently resolve to J&K.
    assert.throws(() => requireIndiaState("osm", "jammu-kashmir"), UnmappedStateError);
  });

  it("uses official ISO codes with OSM tag overrides where OSM diverges", () => {
    // Telangana/Odisha corrections: IN-TS and IN-OD are both official and OSM-carried.
    assert.equal(requireIndiaState("osm", "telangana").iso31662, "IN-TS");
    assert.equal(requireIndiaState("osm", "odisha").iso31662, "IN-OD");
    // OSM boundary relations carry vehicle codes for these two states.
    assert.equal(requireIndiaState("osm", "chhattisgarh").osmIsoTag, "IN-CG");
    assert.equal(requireIndiaState("osm", "uttarakhand").osmIsoTag, "IN-UK");
    // Effective OSM tag set must be 36 unique values in IN-XX shape.
    const tags = indiaStateEntries().map((e) => e.osmIsoTag ?? e.iso31662);
    assert.equal(new Set(tags).size, 36);
    for (const t of tags) assert.match(t, /^IN-[A-Z]{2}$/);
  });

  it("exposes the fresh-pass watermark marker", () => {
    assert.equal(WATERMARK_FRESH, "fresh");
  });
});

describe("Ingest — connectors fail loud on unmapped states (no network)", () => {
  it("osm throws before any HTTP request", async () => {
    let calls = 0;
    (globalThis as any).fetch = async () => { calls++; throw new Error("must not fetch"); };
    const { session } = makeSession(null, 50);
    await assert.rejects(drain(osmConnector.fetch(null, "atlantis", session as any)), UnmappedStateError);
    assert.equal(calls, 0);
  });

  it("wikidata throws before any HTTP request", async () => {
    let calls = 0;
    (globalThis as any).fetch = async () => { calls++; throw new Error("must not fetch"); };
    const { session } = makeSession(null, 50);
    await assert.rejects(drain(wikidataConnector.fetch(null, "atlantis", session as any)), UnmappedStateError);
    assert.equal(calls, 0);
  });

  it("commons throws before any HTTP request", async () => {
    let calls = 0;
    (globalThis as any).fetch = async () => { calls++; throw new Error("must not fetch"); };
    const { session } = makeSession(null, 10);
    await assert.rejects(drain(commonsConnector.fetch(null, "atlantis", session as any)), UnmappedStateError);
    assert.equal(calls, 0);
  });
});

describe("Ingest — cursor pagination advances (stubbed HTTP)", () => {
  it("osm walks the grid to completion and restarts fresh", async () => {
    (globalThis as any).fetch = async (url: string, init?: any) => {
      const body: string = decodeURIComponent(init?.body || "");
      if (body.includes("out bb")) {
        return { ok: true, json: async () => ({ elements: [{ bounds: { minlat: 12, minlon: 76, maxlat: 14, maxlon: 78 } }] }) };
      }
      return { ok: true, json: async () => ({ elements: [] }) };
    };
    const { session, commits } = makeSession(null, 50);
    const yielded = await drain(osmConnector.fetch(null, "andhra-pradesh", session as any));
    assert.equal(yielded.length, 0);
    assert.ok(commits.length >= 4, `expected per-cell commits, got ${commits.length}`);
    assert.equal(commits[commits.length - 1], null, "completed pass commits null (fresh restart)");
    // Resuming mid-grid continues from the committed cursor.
    const mid = commits[1];
    assert.ok(typeof mid === "string" && (JSON.parse(mid) as any).idx === 2);
    const { session: s2, commits: c2 } = makeSession(mid, 50);
    const y2 = await drain(osmConnector.fetch(mid, "andhra-pradesh", s2 as any));
    assert.equal(y2.length, 0);
    assert.equal(c2[c2.length - 1], null);
  });

  it("osm subdivides a full cell instead of truncating", async () => {
    (globalThis as any).fetch = async (url: string, init?: any) => {
      const body: string = decodeURIComponent(init?.body || "");
      if (body.includes("out bb")) {
        return { ok: true, json: async () => ({ elements: [{ bounds: { minlat: 12, minlon: 76, maxlat: 14, maxlon: 78 } }] }) };
      }
      const els = Array.from({ length: 50 }, (_, i) => ({ type: "node", id: 1000 + i, lat: 13, lon: 77, tags: { name: `T${i}` }, timestamp: "2026-01-01" }));
      return { ok: true, json: async () => ({ elements: els }) };
    };
    // The connector caps the page at 50; a full 50-cell subdivides instead of
    // truncating, and the subdivided grid persists in the committed cursor.
    const { session, commits } = makeSession(null, 200);
    const yielded = await drain(osmConnector.fetch(null, "andhra-pradesh", session as any));
    assert.ok(yielded.length > 0);
    const last = JSON.parse(commits[commits.length - 1] as string) as any;
    assert.ok(last.cells.length > 4 || last.idx > 0, "grid advanced or subdivided, never truncated silently");
  });

  it("osm pages nodes and ways independently (no type starvation)", async () => {
    (globalThis as any).fetch = async (url: string, init?: any) => {
      const body: string = decodeURIComponent(init?.body || "");
      if (body.includes("out bb")) {
        return { ok: true, json: async () => ({ elements: [{ bounds: { minlat: 12, minlon: 76, maxlat: 14, maxlon: 78 } }] }) };
      }
      // Separate node/way queries: the old union `out center N` filled
      // statement-order (nodes first), starving ways in dense cells. Split
      // paging must issue both queries and yield both types.
      if (body.includes("way[")) {
        const wels = Array.from({ length: 5 }, (_, i) => ({ type: "way", id: 3000 + i, center: { lat: 13, lon: 77 }, tags: { name: `W${i}` }, timestamp: "2026-01-01" }));
        return { ok: true, json: async () => ({ elements: wels }) };
      }
      const els = Array.from({ length: 44 }, (_, i) => ({ type: "node", id: 2000 + i, lat: 13, lon: 77, tags: { name: `N${i}` }, timestamp: "2026-01-01" }));
      return { ok: true, json: async () => ({ elements: els }) };
    };
    const { session } = makeSession(null, 200);
    const yielded = (await drain(osmConnector.fetch(null, "andhra-pradesh", session as any))) as any[];
    const kinds = new Set(yielded.map((r) => r.externalId.split(":")[1].split("/")[0]));
    assert.ok(kinds.has("node"), "nodes yielded");
    assert.ok(kinds.has("way"), "ways yielded from their own page");
    // Neither type filled a page, so the grid advances without subdividing.
    assert.equal(yielded.length, 49);
  });

  it("wikidata advances OFFSET and resets after a short page", async () => {
    const fullPage = Array.from({ length: 50 }, (_, i) => ({
      item: { value: `http://www.wikidata.org/entity/Q${1000 + i}` },
      coord: { value: "Point(80 15)" },
    }));
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("query.wikidata.org")) {
        const offset = Number(new URL(url).searchParams.get("query")?.match(/OFFSET (\d+)/)?.[1] ?? 0);
        const bindings = offset === 0 ? fullPage : [];
        return { ok: true, json: async () => ({ results: { bindings } }) };
      }
      return { ok: true, json: async () => ({ entities: {} }) };
    };
    const { session, commits } = makeSession(null, 50);
    const first = await drain(wikidataConnector.fetch(null, "andhra-pradesh", session as any));
    assert.equal(first.length, 50);
    const c1 = JSON.parse(commits[0] as string) as any;
    assert.equal(c1.offset, 50);
    assert.equal(c1.qid, "Q1159");
    // Second page is short -> cursor resets to 0 for update re-scans.
    const { session: s2, commits: c2 } = makeSession(commits[0], 50);
    const second = await drain(wikidataConnector.fetch(commits[0], "andhra-pradesh", s2 as any));
    assert.equal(second.length, 0);
    assert.equal((JSON.parse(c2[0] as string) as any).offset, 0);
  });

  it("wikidata degrades broad -> mid -> narrow on endpoint timeouts", async () => {
    const midPage = Array.from({ length: 50 }, (_, i) => ({
      item: { value: `http://www.wikidata.org/entity/Q${2000 + i}` },
      coord: { value: "Point(80 15)" },
    }));
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("query.wikidata.org")) {
        const query = new URL(url).searchParams.get("query") || "";
        // Transitive closure times out; single-hop mid tier serves a full page.
        if (query.includes("P279*")) {
          return { ok: false, status: 504, json: async () => ({}) };
        }
        return { ok: true, json: async () => ({ results: { bindings: midPage } }) };
      }
      return { ok: true, json: async () => ({ entities: {} }) };
    };
    const { session, commits } = makeSession(null, 50);
    const yielded = await drain(wikidataConnector.fetch(null, "andhra-pradesh", session as any));
    assert.equal(yielded.length, 50);
    const c = JSON.parse(commits[commits.length - 1] as string) as any;
    // Full mid page advances with the degraded tier recorded in the cursor.
    assert.equal(c.offset, 50);
    assert.equal(c.mode, "mid");
  });

  it("wikidata falls back to direct instances when broad and mid time out", async () => {
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("query.wikidata.org")) {
        const query = new URL(url).searchParams.get("query") || "";
        if (query.includes("P279")) {
          return { ok: false, status: 504, json: async () => ({}) };
        }
        return {
          ok: true,
          json: async () => ({
            results: { bindings: [{ item: { value: "http://www.wikidata.org/entity/Q5" }, coord: { value: "Point(80 15)" } }] },
          }),
        };
      }
      return { ok: true, json: async () => ({ entities: {} }) };
    };
    const { session, commits } = makeSession(null, 50);
    const yielded = await drain(wikidataConnector.fetch(null, "andhra-pradesh", session as any));
    assert.equal(yielded.length, 1);
    const c = JSON.parse(commits[commits.length - 1] as string) as any;
    // Short narrow page ends the pass and retries broad next run (self-heal).
    assert.equal(c.offset, 0);
    assert.equal(c.mode, undefined);
  });

  it("payloadChecksum is the shared pipeline definition (no checksum drift)", async () => {
    // Regression: the OSM pre-yield skip once used the element timestamp while
    // the pipeline staged under sha256(payload) — timestamp-only touches
    // livelocked the grid (+0/+0 forever). Both must use this definition.
    const { payloadChecksum } = await import("../../src/lib/ingest/idempotency");
    const { createHash } = await import("node:crypto");
    const payload = { type: "node", id: 1, timestamp: "2026-09-05T00:00:00Z", tags: { name: "T" } };
    assert.equal(payloadChecksum(payload), createHash("sha256").update(JSON.stringify(payload)).digest("hex"));
    // Timestamp-only touch changes the hash (update path), identical payload does not.
    assert.notEqual(payloadChecksum(payload), payloadChecksum({ ...payload, timestamp: "2026-09-06T00:00:00Z" }));
    assert.equal(payloadChecksum(payload), payloadChecksum(JSON.parse(JSON.stringify(payload))));
  });

  it("wikidata fails closed when SPARQL errors (no fake pass-complete)", async () => {
    // Both broad and narrow forms fail: the connector must throw and commit
    // nothing, so the sweep reports a failed tick — never 0/0 clean.
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("query.wikidata.org")) {
        return { ok: false, status: 502, json: async () => ({}) };
      }
      return { ok: true, json: async () => ({ entities: {} }) };
    };
    const { session, commits } = makeSession(null, 50);
    await assert.rejects(
      drain(wikidataConnector.fetch(null, "andhra-pradesh", session as any)),
      /Wikidata Stage 1 SPARQL failed for Q1159/
    );
    assert.equal(commits.length, 0, "no cursor committed on total SPARQL failure");
  });

  it("commons follows cmcontinue and restarts when the token ends", async () => {
    let infoCalls = 0;
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("list=categorymembers")) {
        const hasToken = url.includes("cmcontinue=");
        return {
          ok: true,
          json: async () => ({
            query: { categorymembers: [{ pageid: 7, title: "File:Temple.jpg" }] },
            ...(hasToken ? {} : { continue: { cmcontinue: "tok123" } }),
          }),
        };
      }
      // formatversion=2 batched imageinfo: pages array carrying titles.
      infoCalls++;
      return {
        ok: true,
        json: async () => ({
          query: { pages: [{ pageid: 7, title: "File:Temple.jpg", imageinfo: [{ descriptionurl: "https://commons.wikimedia.org/wiki/File:Temple.jpg", extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" } } }] }] },
        }),
      };
    };
    const { session, commits } = makeSession(null, 10);
    const first = await drain(commonsConnector.fetch(null, "andhra-pradesh", session as any));
    assert.equal(first.length, 1);
    const c1 = JSON.parse(commits[0] as string) as any;
    assert.equal(c1.cmcontinue, "tok123");
    const { session: s2, commits: c2 } = makeSession(commits[0], 10);
    const second = await drain(commonsConnector.fetch(commits[0], "andhra-pradesh", s2 as any));
    assert.equal(second.length, 1);
    assert.equal(c2[0], null);
    // One batched imageinfo call per category page, not one per file.
    assert.equal(infoCalls, 2);
  });

  it("commons fails closed when the category fetch errors", async () => {
    (globalThis as any).fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    const { session, commits } = makeSession(null, 50);
    await assert.rejects(
      drain(commonsConnector.fetch(null, "andhra-pradesh", session as any)),
      /Commons category fetch failed/
    );
    assert.equal(commits.length, 0, "no cursor committed on category fetch failure");
  });
});

describe("Ingest — fail-closed licenses and cursors", () => {
  it("commons skips files with unknown or missing licenses (never allowlists by default)", async () => {
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("list=categorymembers")) {
        return {
          ok: true,
          json: async () => ({
            query: {
              categorymembers: [
                { pageid: 1, title: "File:Unknown.jpg" },
                { pageid: 2, title: "File:NoMeta.jpg" },
                { pageid: 3, title: "File:Open.jpg" },
              ],
            },
          }),
        };
      }
      // Batched imageinfo (formatversion=2): one call carries all three titles.
      return { ok: true, json: async () => ({
        query: { pages: [
          { pageid: 1, title: "File:Unknown.jpg", imageinfo: [{ descriptionurl: "https://x/1", extmetadata: { LicenseShortName: { value: "All rights reserved" } } }] },
          { pageid: 2, title: "File:NoMeta.jpg", imageinfo: [{}] },
          { pageid: 3, title: "File:Open.jpg", imageinfo: [{ descriptionurl: "https://x/3", extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" } } }] },
        ] },
      }) };
    };
    const { session, commits } = makeSession(null, 10);
    const yielded = await drain(commonsConnector.fetch(null, "andhra-pradesh", session as any)) as any[];
    assert.equal(yielded.length, 1, "only the explicitly licensed file passes");
    assert.equal(yielded[0].license, "CC-BY-SA-4.0");
    assert.equal(commits[commits.length - 1], null, "no continue token restarts fresh");
  });

  it("osm rejects malformed cursors (float idx, empty cells) with a fresh start", async () => {
    let bboxCalls = 0;
    (globalThis as any).fetch = async (url: string, init?: any) => {
      const body: string = decodeURIComponent(init?.body || "");
      if (body.includes("out bb")) {
        bboxCalls++;
        return { ok: true, json: async () => ({ elements: [{ bounds: { minlat: 12, minlon: 76, maxlat: 14, maxlon: 78 } }] }) };
      }
      return { ok: true, json: async () => ({ elements: [] }) };
    };
    const bad = JSON.stringify({ v: 1, iso: "IN-AP", cells: [], idx: 1.5, truncated: false });
    const { session } = makeSession(bad, 50);
    await drain(osmConnector.fetch(bad, "andhra-pradesh", session as any));
    assert.equal(bboxCalls, 1, "malformed cursor restarts from live bbox, never crashes");
  });
});

describe("Ingest — evidence extraction reads connector payloads", () => {
  it("parses Wikidata P571 inception by precision", () => {
    assert.deepEqual(parseWikidataInception({ time: "+1010-00-00T00:00:00Z", precision: 9 }), { year: 1010, century: null });
    assert.deepEqual(parseWikidataInception({ time: "+1200-00-00T00:00:00Z", precision: 7 }), { year: null, century: 13 });
    assert.deepEqual(parseWikidataInception({ time: "-0500-00-00T00:00:00Z", precision: 9 }), { year: null, century: null });
    assert.deepEqual(parseWikidataInception({ time: "+1000-00-00T00:00:00Z", precision: 6 }), { year: null, century: null });
    assert.deepEqual(parseWikidataInception(null), { year: null, century: null });
  });

  it("parses OSM start_date tags without inventing dates", () => {
    assert.deepEqual(parseOsmStartDate("1901"), { year: 1901, century: null });
    assert.deepEqual(parseOsmStartDate("c. 900"), { year: 900, century: null });
    assert.deepEqual(parseOsmStartDate("12th century"), { year: null, century: 12 });
    assert.deepEqual(parseOsmStartDate("300 BCE"), { year: null, century: null });
    assert.deepEqual(parseOsmStartDate("medieval"), { year: null, century: null });
    assert.deepEqual(parseOsmStartDate(undefined), { year: null, century: null });
  });

  it("extracts antiquity from hydrated Wikidata entities", () => {
    const payload = { qid: "Q1", entity: { claims: { P571: [{ mainsnak: { datavalue: { value: { time: "+1010-00-00T00:00:00Z", precision: 9 } } } }] } } };
    assert.equal(extractYearEstablished(payload), 1010);
    const centuryPayload = { qid: "Q2", entity: { claims: { P571: [{ mainsnak: { datavalue: { value: { time: "+1200-00-00T00:00:00Z", precision: 7 } } } }] } } };
    assert.equal(extractEstimatedCentury(centuryPayload), 13);
    assert.equal(extractYearEstablished({ qid: "Q3" }), null);
  });

  it("extracts antiquity and ASI protection from OSM tags", () => {
    assert.equal(extractYearEstablished({ tags: { start_date: "12th century" } }), null);
    assert.equal(extractEstimatedCentury({ tags: { start_date: "12th century" } }), 12);
    assert.equal(extractProtectionStatus({ tags: { "ref:asi": "N-AP-42" } }), "asi_national");
    assert.equal(
      extractProtectionStatus({ tags: { "heritage:operator": "Archaeological Survey of India" } }),
      "asi_national"
    );
    assert.equal(extractProtectionStatus({ tags: { heritage: "yes" } }), null);
    assert.equal(extractProtectionStatus({}), null);
  });

  it("maps Wikidata P1435 designations to protection status", () => {
    const p = (id: string) => ({ entity: { claims: { P1435: [{ mainsnak: { snaktype: "value", datavalue: { value: { id } } } }] } } });
    assert.equal(extractProtectionStatus(p("Q17047513")), "asi_national");
    assert.equal(extractProtectionStatus(p("Q9259")), "asi_national");
    assert.equal(extractProtectionStatus(p("Q17047640")), "state_protected");
    assert.equal(extractProtectionStatus(p("Q67008129")), "state_protected");
    assert.equal(extractProtectionStatus(p("Q99999999")), null);
    assert.equal(
      extractProtectionStatus({ entity: { claims: { P1435: [{ mainsnak: { snaktype: "novalue" } }] } } }),
      null
    );
  });

  it("quarantine placeability rejects unplaceable and generated identities", () => {
    assert.equal(isPlaceableForQuarantine({ latitude: 13.6, longitude: 79.3, nameEn: "Sri Padmavathi Temple" }), true);
    assert.equal(isPlaceableForQuarantine({ latitude: 0, longitude: 0, nameEn: "Real Temple" }), false);
    assert.equal(isPlaceableForQuarantine({ nameEn: "Real Temple" }), false);
    assert.equal(isPlaceableForQuarantine({ latitude: 13.6, longitude: 79.3, nameEn: "OSM Hindu shrine osm:node/1" }), false);
    assert.equal(isPlaceableForQuarantine({ latitude: 13.6, longitude: 79.3, nameEn: "wikidata:Q1" }), false);
    assert.equal(isPlaceableForQuarantine({ latitude: 13.6, longitude: 79.3, nameEn: "Om" }), false);
  });
});

describe("Ingest — normalize never fabricates", () => {
  it("osm with empty tags yields an honest unverified patch", () => {
    const raw: any = {
      externalId: "osm:node/9",
      sourceUrl: "https://www.openstreetmap.org/node/9",
      license: "ODbL-1.0",
      checksum: "9",
      fetchedAt: new Date().toISOString(),
      payload: { type: "node", id: 9 },
    };
    const p = osmConnector.normalize(raw, "andhra-pradesh");
    assert.ok(p.nameEn.includes("osm:node/9"), "generated name must quote its source id");
    assert.equal(p.nameTe, null);
    assert.equal(p.localityEn, undefined);
    assert.equal(p.pointAccuracy, "unverified");
    assert.equal(p.traditionSlugs, undefined);
  });

  it("wikipedia throws before any HTTP request on unmapped state", async () => {
    const { session } = makeSession(null, 10);
    await assert.rejects(drain(wikipediaConnector.fetch(null, "atlantis", session as any)), UnmappedStateError);
  });

  it("wikipedia follows cmcontinue, skips intro-less stubs, and fails closed", async () => {
    (globalThis as any).fetch = async (url: string) => {
      if (url.includes("list=categorymembers")) {
        const hasToken = url.includes("cmcontinue=");
        return {
          ok: true,
          json: async () => ({
            query: { categorymembers: [{ pageid: 11, title: "Test Temple" }, { pageid: 12, title: "Stub Shrine" }] },
            ...(hasToken ? {} : { continue: { cmcontinue: "wtok1" } }),
          }),
        };
      }
      // Batched extracts: only page 11 carries intro text.
      return {
        ok: true,
        json: async () => ({
          query: { pages: [{ pageid: 11, title: "Test Temple", extract: "Test Temple is an ancient shrine.", fullurl: "https://en.wikipedia.org/wiki/Test_Temple" }] },
        }),
      };
    };
    const { session, commits } = makeSession(null, 10);
    const first = (await drain(wikipediaConnector.fetch(null, "andhra-pradesh", session as any))) as any[];
    assert.equal(first.length, 1, "stub without intro must be skipped");
    assert.equal(first[0].externalId, "wikipedia:11");
    assert.equal(first[0].license, "CC-BY-SA-4.0");
    assert.equal(JSON.parse(commits[0] as string).cmcontinue, "wtok1");
    const { session: s2, commits: c2 } = makeSession(commits[0], 10);
    const second = await drain(wikipediaConnector.fetch(commits[0], "andhra-pradesh", s2 as any));
    assert.equal(second.length, 1);
    assert.equal(c2[0], null, "pass ends when the token ends");
  });

  it("wikipedia fails closed when the category fetch errors", async () => {
    (globalThis as any).fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    const { session, commits } = makeSession(null, 50);
    await assert.rejects(
      drain(wikipediaConnector.fetch(null, "andhra-pradesh", session as any)),
      /Wikipedia category fetch failed/
    );
    assert.equal(commits.length, 0, "no cursor committed on category fetch failure");
  });

  it("wikipedia normalize passes article geotag as approximate coords", () => {
    const raw: any = {
      externalId: "wikipedia:11",
      sourceUrl: "https://en.wikipedia.org/wiki/Test_Temple",
      license: "CC-BY-SA-4.0",
      checksum: "wikipedia:11",
      fetchedAt: new Date().toISOString(),
      payload: { pageid: 11, title: "Test Temple", intro: "Intro.", latitude: 15.5, longitude: 79.5 },
    };
    const p = wikipediaConnector.normalize(raw, "andhra-pradesh");
    assert.equal(p.latitude, 15.5);
    assert.equal(p.longitude, 79.5);
    assert.equal(p.pointAccuracy, "approximate");
    const noc: any = { ...raw, payload: { pageid: 12, title: "No Geo", intro: "Intro." } };
    const p2 = wikipediaConnector.normalize(noc, "andhra-pradesh");
    assert.equal(p2.latitude, undefined);
  });

  it("wikipedia normalize emits Level-C source and institutional claim", () => {
    const raw: any = {
      externalId: "wikipedia:11",
      sourceUrl: "https://en.wikipedia.org/wiki/Test_Temple",
      license: "CC-BY-SA-4.0",
      checksum: "wikipedia:11",
      fetchedAt: new Date().toISOString(),
      payload: { pageid: 11, title: "Test Temple", intro: "Test Temple is an ancient shrine." },
    };
    const p = wikipediaConnector.normalize(raw, "andhra-pradesh");
    assert.equal(p.nameEn, "Test Temple");
    assert.equal(p.sources?.[0]?.qualityLevel, "C");
    assert.equal(p.sources?.[0]?.type, "wikipedia");
    assert.equal(p.claims?.[0]?.kind, "institutional_publication");
    assert.ok((p.claims?.[0]?.text || "").includes("ancient shrine"));
  });

  it("wikidata without entity yields no claims and an honest name", () => {
    const raw: any = {
      externalId: "wikidata:Q999",
      sourceUrl: "https://www.wikidata.org/wiki/Q999",
      license: "CC-BY-SA-4.0",
      checksum: "Q999",
      fetchedAt: new Date().toISOString(),
      payload: { qid: "Q999" },
    };
    const p = wikidataConnector.normalize(raw, "andhra-pradesh");
    assert.equal(p.nameEn, "wikidata:Q999");
    assert.equal(p.nameTe, null);
    assert.equal(p.claims, undefined);
    assert.equal(p.pointAccuracy, "unverified");
  });
});

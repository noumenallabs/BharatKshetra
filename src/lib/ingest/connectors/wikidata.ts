import type { Connector, RawRecord, NormalizedPatch, FetchSession } from "../connector";
import { isLicenseAllowed } from "../registry";
import { requireIndiaState } from "../india-states";

// Pagination: SPARQL OFFSET/LIMIT with a stable ORDER BY, cursor = offset.
// A short page ends the pass and the cursor resets to 0, so the next scheduled
// run re-scans for updates (unchanged entities are skipped by checksum
// idempotency on the entity `modified` timestamp).
const PAGE_SIZE = 50;

type SparqlMode = "broad" | "mid" | "narrow";

interface WikidataCursor {
  v: 1;
  qid: string;
  offset: number;
  /** Degraded query tier in use; absent means broad. Legacy `narrow:true` reads as narrow. */
  mode?: SparqlMode;
  /** @deprecated legacy flag, equivalent to mode:"narrow" */
  narrow?: boolean;
}

function cursorMode(c: WikidataCursor): SparqlMode {
  if (c.mode === "mid" || c.mode === "narrow") return c.mode;
  if (c.narrow === true) return "narrow";
  return "broad";
}

function parseCursor(watermark: string | null, qid: string): WikidataCursor {
  if (!watermark) return { v: 1, qid, offset: 0 };
  try {
    const c = JSON.parse(watermark) as WikidataCursor;
    if (c?.v !== 1 || c.qid !== qid) return { v: 1, qid, offset: 0 };
    if (typeof c.offset !== "number" || c.offset < 0 || !Number.isInteger(c.offset)) {
      return { v: 1, qid, offset: 0 };
    }
    return c;
  } catch {
    // Legacy timestamp watermarks (pre-pagination) restart as a fresh pass.
    return { v: 1, qid, offset: 0 };
  }
}

function buildSparql(stateQid: string, mode: SparqlMode, limit: number, offset: number): string {
  // Three cost tiers. Broad (transitive subclass closure) finds deeply-typed
  // temples but regularly exceeds the endpoint budget (HTTP 504 observed, and
  // Karnataka's broad query never fits). Mid (single subclass hop) catches the
  // overwhelmingly common case — items instanced as "Shiva temple" etc., one
  // hop below Hindu temple — at a fraction of broad's cost. Narrow (direct
  // instance-of) answers in seconds but misses subclass-only instances.
  const typeClause =
    mode === "narrow"
      ? "?item wdt:P31 wd:Q44539 ."
      : mode === "mid"
        ? "?item wdt:P31 ?dtype . ?dtype wdt:P279 wd:Q44539 ."
        : "?item wdt:P31/wdt:P279* wd:Q44539 .";
  return `
      SELECT ?item ?coord WHERE {
        ${typeClause}
        ?item wdt:P131* wd:${stateQid} .
        ?item wdt:P625 ?coord .
      } ORDER BY ?item LIMIT ${limit} OFFSET ${offset}
    `;
}

async function runSparql(sparql: string): Promise<any[]> {
  const sparqlUrl = "https://query.wikidata.org/sparql?query=" + encodeURIComponent(sparql);
  // Wikidata Query Service 504s under load: retry transient 5xx/429 with
  // backoff, still fail loud after exhaustion (fail-closed preserved).
  let lastErr = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 90000);
      let res: Response;
      try {
        res = await fetch(sparqlUrl, {
          headers: {
            Accept: "application/sparql-results+json",
            "User-Agent": USER_AGENT,
          },
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
        lastErr = `Wikidata SPARQL returned ${res.status}`;
        await new Promise((r) => setTimeout(r, 8000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`Wikidata SPARQL returned ${res.status}`);
      const json: any = await res.json();
      return json.results?.bindings || [];
    } catch (e: any) {
      lastErr = String(e?.message || e);
      if (/returned 4\d\d/.test(lastErr)) throw e;
      await new Promise((r) => setTimeout(r, 8000 * (attempt + 1)));
    }
  }
  throw new Error(lastErr || "Wikidata SPARQL failed after retries");
}

const USER_AGENT = "BharatKshetra/1.0 (https://bharatakshetras.org; contact@bharatakshetras.org) ingest-bot";

/**
 * Stage 2: Hydrate entity details (multilingual labels, descriptions) in batches of 50 via MediaWiki Action API
 */
async function hydrateWikidataEntities(qids: string[]): Promise<Map<string, any>> {
  const entityMap = new Map<string, any>();
  if (qids.length === 0) return entityMap;

  // Batch up to 50 QIDs per call per MediaWiki API guidelines
  const chunkSize = 50;
  for (let i = 0; i < qids.length; i += chunkSize) {
    const chunk = qids.slice(i, i + chunkSize);
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${chunk.join("|")}&props=labels|descriptions|claims&languages=en|te|ta|hi|kn&format=json`;

    try {
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
      if (!res.ok) continue;
      const data: any = await res.json();
      if (data.entities) {
        for (const [qid, entity] of Object.entries(data.entities)) {
          entityMap.set(qid, entity);
        }
      }
    } catch (e) {
      console.warn("MediaWiki Action API hydration failed for batch:", e);
    }
  }

  return entityMap;
}

export const wikidataConnector: Connector = {
  id: "wikidata",
  schedule: { cron: "0 19 * * 1", jitterMs: 15 * 60 * 1000 }, // weekly Mon 19:00 IST offset
  sourceQuality: "C",
  licenseAllowlist: ["CC-BY-SA-4.0", "CC0-1.0"],
  shard: { perState: true, maxPerTick: 50, ratePerSecond: 2 },

  async *fetch(watermark, stateSlug, session?: FetchSession) {
    // Fail loud on unmapped states — never fall back to another state's scope.
    const entry = requireIndiaState("wikidata", stateSlug);
    const stateQid = entry.wikidataQid;
    const budget = Math.min(session?.budget ?? PAGE_SIZE, PAGE_SIZE);
    const cursor = parseCursor(watermark, stateQid);

    // ── Stage 1: Paged SPARQL query (QIDs + coordinates, stable order) ───────
    const qidList: string[] = [];
    const coordMap = new Map<string, string>();
    let mode = cursorMode(cursor);

    // Degrade broad -> mid -> narrow on endpoint budget errors, recording the
    // tier in the cursor. A completed degraded pass drops the flag so broader
    // coverage self-heals on the next scheduled run.
    const TIERS: SparqlMode[] = ["broad", "mid", "narrow"];
    try {
      let bindings: any[];
      for (;;) {
        try {
          bindings = await runSparql(buildSparql(stateQid, mode, budget, cursor.offset));
          break;
        } catch (tierErr) {
          const next = TIERS[TIERS.indexOf(mode) + 1];
          if (!next) throw tierErr;
          console.warn(`Wikidata ${mode} SPARQL failed, falling back to ${next}:`, tierErr);
          mode = next;
        }
      }

      for (const b of bindings) {
        const qid = (b.item?.value || "").split("/").pop();
        if (!qid) continue;
        qidList.push(qid);
        if (b.coord?.value) {
          coordMap.set(qid, b.coord.value);
        }
      }
    } catch (e) {
      // Fail closed: returning silently here would commit no cursor, and the
      // sweep would read 0/0 at a pass boundary as "pass-complete-clean" —
      // permanently masking the outage as complete coverage. Throw so the
      // tick fails loudly and the next run retries from the last cursor.
      throw new Error(
        `Wikidata Stage 1 SPARQL failed for ${stateQid} (offset ${cursor.offset}): ${String((e as any)?.message || e)}`
      );
    }

    // Commit BEFORE yielding: if the consumer stops early (budget cap), code
    // after the yield loop never runs and the cursor would be lost. A short
    // page ends the pass (offset 0) so the next run re-scans for updates while
    // checksum idempotency skips the unchanged; a completed narrow pass drops
    // the flag so broad coverage self-heals. Records yielded-but-unprocessed
    // after a crash are recovered by that same reset; pulled records are
    // staged idempotently, so replays are harmless.
    const complete = qidList.length < budget;
    const next: WikidataCursor = complete
      ? { v: 1, qid: stateQid, offset: 0 }
      : { v: 1, qid: stateQid, offset: cursor.offset + qidList.length, mode: mode === "broad" ? undefined : mode };
    session?.commit(JSON.stringify(next));

    // ── Stage 2: Hydrate via MediaWiki Action API ────────────────────────────
    const entities = await hydrateWikidataEntities(qidList);

    for (const qid of qidList) {
      const entity = entities.get(qid);
      const coord = coordMap.get(qid);

      const raw: RawRecord = {
        externalId: `wikidata:${qid}`,
        sourceUrl: `https://www.wikidata.org/wiki/${qid}`,
        license: "CC-BY-SA-4.0",
        checksum: entity?.modified || qid,
        fetchedAt: new Date().toISOString(),
        payload: {
          qid,
          coord,
          entity,
        },
      };

      if (!isLicenseAllowed(wikidataConnector, raw.license)) continue;
      yield raw;
    }
    // NOTE: the cursor was already committed before the yield loop above —
    // post-loop commits never run when the consumer stops early at its cap.
  },

  normalize(raw) {
    const payload: any = raw.payload;
    const entity = payload.entity || {};
    const labels = entity.labels || {};
    const descriptions = entity.descriptions || {};

    const nameEn: string = labels.en?.value || labels.te?.value || raw.externalId;
    const nameTe: string | null = labels.te?.value || null;
    const descEn: string = descriptions.en?.value || "";

    // Coordinate parsing: Point(longitude latitude)
    let lat: number | undefined;
    let lon: number | undefined;
    const coordStr: string = payload.coord || "";
    const m = coordStr.match(/Point\(([^ ]+) ([^ ]+)\)/);
    if (m) {
      lon = parseFloat(m[1]);
      lat = parseFloat(m[2]);
    }

    return {
      externalId: raw.externalId,
      nameEn,
      nameTe,
      localityEn: undefined,
      latitude: lat,
      longitude: lon,
      pointAccuracy: lat && lon ? "approximate" : "unverified",
      sources: [
        {
          title: `Wikidata ${raw.externalId}`,
          url: raw.sourceUrl,
          license: raw.license,
          qualityLevel: "C",
          type: "wikidata",
        },
      ],
      claims: wikidataStatementClaims(entity, descEn),
    } as NormalizedPatch;
  },

  externalId(raw) {
    return raw.externalId;
  },
};

export interface StatementClaim {
  locale: "en" | "te";
  kind: string;
  text: string;
  confidence: "high" | "medium" | "low";
  disputed: boolean;
}

/**
 * Sourced claims from a hydrated Wikidata entity. Description first, then
 * admission-relevant statements quoted verbatim with property provenance:
 * P571 inception time values (year/century precision only — BCE and coarse
 * precisions are dropped, never guessed) and P1435 heritage-designation QIDs.
 * Item-valued statements keep their QID (no label lookup) so nothing is
 * asserted beyond what Wikidata states. Exported for unit tests + backfill.
 */
export function wikidataStatementClaims(entity: any, descEn: string): StatementClaim[] | undefined {
  const out: StatementClaim[] = [];
  if (descEn) {
    out.push({
      locale: "en", kind: "scholarly_interpretation", text: descEn,
      confidence: "medium", disputed: false,
    });
  }
  const claims = entity?.claims;
  if (claims && typeof claims === "object") {
    const p571 = Array.isArray(claims.P571) ? claims.P571 : [];
    for (const c of p571) {
      const v = c?.mainsnak?.datavalue?.value;
      if (!v || typeof v.time !== "string") continue;
      if (c?.mainsnak?.snaktype !== "value") continue;
      const m = v.time.match(/^([+-])(\d{1,4})-/);
      if (!m || m[1] === "-") continue; // BCE or malformed
      const year = parseInt(m[2], 10);
      if (!Number.isFinite(year)) continue;
      if (v.precision === 7) {
        out.push({
          locale: "en", kind: "official_record",
          text: `Wikidata inception (P571): ${Math.floor(year / 100) + 1}th century (statement precision: century)`,
          confidence: "low", disputed: false,
        });
      } else if (typeof v.precision === "number" && v.precision >= 9) {
        out.push({
          locale: "en", kind: "official_record",
          text: `Wikidata inception (P571): year ${year}`,
          confidence: "low", disputed: false,
        });
      }
    }
    const p1435 = Array.isArray(claims.P1435) ? claims.P1435 : [];
    for (const c of p1435) {
      const qid = c?.mainsnak?.datavalue?.value?.id;
      if (c?.mainsnak?.snaktype !== "value" || typeof qid !== "string" || !/^Q\d+$/.test(qid)) continue;
      out.push({
        locale: "en", kind: "official_record",
        text: `Wikidata heritage designation (P1435): ${qid}`,
        confidence: "low", disputed: false,
      });
    }
  }
  return out.length > 0 ? out : undefined;
}

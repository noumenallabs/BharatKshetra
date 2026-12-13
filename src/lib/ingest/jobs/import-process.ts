import { getDb } from "@/lib/db";
import { getWatermark, setWatermark } from "../watermark";
import { listConnectors, isLicenseAllowed } from "../registry";
import { WATERMARK_FRESH } from "../connector";
import { allIndiaStateSlugs } from "../india-states";
import { stageCandidate } from "../place-candidate";
import { logStructured } from "@/lib/observability/telemetry";

export async function handleImportProcess(payload: {
  connector: string;
  stateSlug?: string | null;
  traceId?: string;
}) {
  const { isCircuitOpen, recordFailure, recordSuccess } = await import("../circuit-breaker");
  const connector = listConnectors().find((c) => c.id === payload.connector);
  if (!connector) throw new Error(`Unknown connector ${payload.connector}`);

  const traceId = payload.traceId || `ingest:${connector.id}:${payload.stateSlug || "all"}`;
  const states = payload.stateSlug
    ? [payload.stateSlug]
    : connector.shard?.perState
    ? await listStateSlugs()
    : [null];

  let total = 0;
  let failedTotal = 0;

  for (const stateSlug of states) {
    if (isCircuitOpen(connector.id, stateSlug)) {
      logStructured("WARN", "ingest skip: circuit open", { connector: connector.id, stateSlug, traceId });
      failedTotal++;
      continue;
    }

    const watermark = await getWatermark(connector.id, stateSlug);
    let processedInState = 0;
    const failedInState = 0;
    const max = connector.shard?.maxPerTick ?? 50;
    // Connector-owned pagination cursor for this tick. Connectors commit
    // incrementally; whatever was last committed is what the next tick resumes.
    let committed: string | null = null;
    let commitCalled = false;
    const session = {
      watermark,
      budget: max,
      commit: (cursor: string | null) => {
        commitCalled = true;
        committed = cursor;
      },
    };

    try {
      for await (const raw of connector.fetch(watermark, stateSlug, session)) {
        if (!isLicenseAllowed(connector, raw.license)) {
          logStructured("WARN", "ingest skip: license not allowlisted", {
            connector: connector.id,
            stateSlug,
            license: raw.license,
            externalId: raw.externalId,
            traceId,
          });
          continue;
        }

        if (await stageCandidate(connector, raw, stateSlug)) {
          processedInState++;
          total++;
        }

        if (connector.shard?.ratePerSecond) {
          await new Promise((r) => setTimeout(r, 1000 / connector.shard!.ratePerSecond));
        }
      }

      // Persist the connector-owned cursor. A `null` commit (pass complete) or
      // a tick with no commits and no prior watermark restarts fresh next run;
      // otherwise the prior cursor is retained so partial passes resume.
      const nextWatermark = commitCalled ? (committed ?? WATERMARK_FRESH) : (watermark ?? WATERMARK_FRESH);
      await setWatermark(
        connector.id,
        nextWatermark,
        { count: processedInState, failed: failedInState, stateSlug, traceId },
        stateSlug
      );
      logStructured("INFO", "ingest state tick done", {
        connector: connector.id,
        stateSlug,
        processed: processedInState,
        failed: failedInState,
        traceId,
      });
      recordSuccess(connector.id, stateSlug);
    } catch (e: any) {
      failedTotal++;
      recordFailure(connector.id, stateSlug);
      logStructured("ERROR", "ingest state tick failed", {
        connector: connector.id,
        stateSlug,
        error: String(e?.message || e),
        traceId,
      });
      // An explicitly requested single-state run fails visibly; a periodic
      // multi-state sweep continues with the remaining states (the failure is
      // recorded above and retried on the next schedule).
      if (payload.stateSlug) throw e;
    }

    if (payload.stateSlug) break; // single-state manual trigger
  }

  return { totalProcessed: total, totalFailed: failedTotal };
}

export function isPlaceableForQuarantine(patch: {
  latitude?: number;
  longitude?: number;
  nameEn?: string;
}): boolean {
  const { latitude, longitude } = patch;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    (latitude === 0 && longitude === 0)
  ) {
    return false;
  }
  const name = (patch.nameEn || "").trim();
  if (name.length < 3) return false;
  if (/^OSM Hindu shrine\s/i.test(name)) return false;
  if (/^wikidata:/i.test(name)) return false;
  return true;
}

export function parseWikidataInception(value: any): { year: number | null; century: number | null } {
  const none = { year: null, century: null };
  if (!value || typeof value.time !== "string") return none;
  const m = value.time.match(/^([+-])(\d{1,4})-/);
  if (!m || m[1] === "-") return none; // BCE or malformed
  const year = parseInt(m[2], 10);
  if (!Number.isFinite(year)) return none;
  if (value.precision === 7) return { year: null, century: Math.floor(year / 100) + 1 };
  if (typeof value.precision === "number" && value.precision >= 9) return { year, century: null };
  return none;
}

/** First P571 inception value on a hydrated Wikidata entity, if any. */
function wikidataInception(entity: any): { year: number | null; century: number | null } {
  const claims = entity?.claims?.P571;
  if (!Array.isArray(claims)) return { year: null, century: null };
  for (const c of claims) {
    const parsed = parseWikidataInception(c?.mainsnak?.datavalue?.value);
    if (parsed.year != null || parsed.century != null) return parsed;
  }
  return { year: null, century: null };
}

/**
 * OSM start_date tag values ("1901", "c. 900", "12th century"). BCE and vague
 * ranges return null. Exported for unit tests.
 */
export function parseOsmStartDate(value: unknown): { year: number | null; century: number | null } {
  const none = { year: null, century: null };
  if (typeof value !== "string") return none;
  const s = value.trim();
  if (/bce|bc\b/i.test(s)) return none;
  let m = s.match(/(\d{1,2})(?:st|nd|rd|th)\s*century/i);
  if (m) {
    const c = parseInt(m[1], 10);
    return c >= 1 && c <= 21 ? { year: null, century: c } : none;
  }
  m = s.match(/(?:c\.?\s*)?(\d{3,4})\b/);
  if (m) {
    const y = parseInt(m[1], 10);
    return y >= 100 && y <= 2100 ? { year: y, century: null } : none;
  }
  return none;
}

export function extractYearEstablished(payload: any): number | null {
  if (!payload) return null;
  if (typeof payload.yearEstablished === "number") return payload.yearEstablished;
  if (payload.period && /\b(\d{3,4})\s*CE\b/i.test(payload.period)) {
    const m = payload.period.match(/\b(\d{3,4})\s*CE\b/i);
    if (m) return parseInt(m[1], 10);
  }
  // Connector-native shapes: Wikidata P571 inception, OSM start_date tag.
  const inception = wikidataInception(payload.entity);
  if (inception.year != null) return inception.year;
  const tags = payload.tags;
  if (tags && typeof tags === "object") {
    const parsed = parseOsmStartDate(tags.start_date);
    if (parsed.year != null) return parsed.year;
  }
  return null;
}

export function extractEstimatedCentury(payload: any): number | null {
  if (!payload) return null;
  if (typeof payload.estimatedCentury === "number") return payload.estimatedCentury;
  if (payload.period && /(\d{1,2})(?:st|nd|rd|th)\s+century/i.test(payload.period)) {
    const m = payload.period.match(/(\d{1,2})(?:st|nd|rd|th)\s+century/i);
    if (m) return parseInt(m[1], 10);
  }
  const inception = wikidataInception(payload.entity);
  if (inception.century != null) return inception.century;
  const tags = payload.tags;
  if (tags && typeof tags === "object") {
    const parsed = parseOsmStartDate(tags.start_date);
    if (parsed.century != null) return parsed.century;
  }
  return null;
}

export function extractInscriptions(payload: any): any[] | undefined {
  // Only real inscription arrays from the source payload. Manufacturing a
  // "Curated historical attribution" entry from a bare period string fabricates
  // epigraphic evidence — the admission evaluator must see absence as absence.
  if (payload?.inscriptions && Array.isArray(payload.inscriptions)) return payload.inscriptions;
  return undefined;
}

export function extractDynasty(payload: any): string | null {
  return payload?.dynasty || null;
}

/**
 * Wikidata P1435 (heritage designation) QIDs resolved 2026-09 via wbgetentities:
 * national register / UNESCO -> asi_national; state & listed municipal
 * designations -> state_protected. Unknown QIDs map to nothing (never guess).
 */
const WD_HERITAGE_NATIONAL = new Set(["Q9259", "Q17047513", "Q43113623"]);
const WD_HERITAGE_STATE = new Set(["Q17047640", "Q67008129", "Q51368786", "Q38080272", "Q5739200"]);
export function extractProtectionStatus(payload: any): any {
  if (payload?.amarsActCategory || payload?.monumentId?.startsWith("asi:")) {
    return "asi_national";
  }
  const p1435 = payload?.entity?.claims?.P1435;
  if (Array.isArray(p1435)) {
    let state = false;
    for (const c of p1435) {
      const qid = c?.mainsnak?.datavalue?.value?.id;
      if (c?.mainsnak?.snaktype !== "value" || typeof qid !== "string") continue;
      if (WD_HERITAGE_NATIONAL.has(qid)) return "asi_national";
      if (WD_HERITAGE_STATE.has(qid)) state = true;
    }
    if (state) return "state_protected";
  }
  // OSM-native ASI evidence: an ASI monument reference number or an explicit
  // Archaeological Survey operator. A bare heritage=yes tag proves nothing.
  const tags = payload?.tags;
  if (tags && typeof tags === "object") {
    if (typeof tags["ref:asi"] === "string" && tags["ref:asi"].trim()) return "asi_national";
    const op = tags["heritage:operator"];
    if (typeof op === "string" && op.toLowerCase().includes("archaeological survey")) return "asi_national";
  }
  return payload?.protectionStatus || null;
}

export function extractTraditionalCircuits(payload: any): string[] | undefined {
  return payload?.traditionalCircuits || undefined;
}

async function listStateSlugs(): Promise<string[]> {
  try {
    const db: any = getDb();
    const rows = (await db.selectFrom("states").select(["slug"]).execute()) as any[];
    if (rows?.length) return rows.map((r: any) => r.slug);
  } catch {}
  // DB unreachable: fall back to the full catalog, not a hand-picked subset —
  // a partial list silently starves every other state of coverage.
  return allIndiaStateSlugs();
}

import { z } from "zod";

export const RawRecordSchema = z.object({
  externalId: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  license: z.string().min(1),
  checksum: z.string().min(1),
  fetchedAt: z.string(),
  payload: z.unknown(),
});

export type RawRecord = z.infer<typeof RawRecordSchema>;

export const NormalizedPatchSchema = z.object({
  externalId: z.string(),
  canonicalSlug: z.string().optional(),
  nameEn: z.string().min(1),
  nameTe: z.string().nullable().optional(),
  localityEn: z.string().optional(),
  districtSlug: z.string().optional(),
  stateSlug: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  pointAccuracy: z.enum(["precise", "approximate", "unverified"]).optional(),
  traditionSlugs: z.array(z.string()).optional(),
  settingSlugs: z.array(z.string()).optional(),
  sources: z.array(z.object({
    title: z.string(),
    url: z.string().url().optional(),
    license: z.string(),
    qualityLevel: z.enum(["A","B","C","D"]),
    type: z.string(),
  })).optional(),
  claims: z.array(z.object({
    locale: z.enum(["en","te"]),
    kind: z.string(),
    text: z.string(),
    confidence: z.enum(["high","medium","low"]),
    disputed: z.boolean().optional(),
  })).optional(),
});

export type NormalizedPatch = z.infer<typeof NormalizedPatchSchema>;

/**
 * Pagination session handed to `fetch` each tick. The watermark is an opaque,
 * connector-owned cursor string (offset, grid position, continuation token —
 * never a wall-clock timestamp). Connectors commit progress incrementally so
 * an early stop only replays the suspended page (replays are idempotent via
 * checksum). `commit(null)` (or never committing) means "start a fresh pass
 * next tick". Legacy timestamp watermarks fail parsing and also restart fresh.
 */
export interface FetchSession {
  readonly watermark: string | null;
  /** Max records the connector should yield this tick (shard maxPerTick). */
  readonly budget: number;
  commit(cursor: string | null): void;
}

/**
 * Persisted when a connector commits `null` (pass complete) or when no cursor
 * exists yet. Connectors treat this marker — and any unparseable legacy
 * watermark — as "start a fresh pass".
 */
export const WATERMARK_FRESH = "fresh";

export interface Connector {
  id: string; // e.g. osm, wikidata, commons, ap-endowments
  schedule: { cron: string; jitterMs: number }; // Asia/Kolkata, sharded per-state
  sourceQuality: "A" | "B" | "C" | "D";
  licenseAllowlist: string[]; // e.g. ["ODbL-1.0", "CC-BY-SA-4.0", "CC0-1.0"]
  // stateSlug is the India state to ingest (e.g. "andhra-pradesh", "tamil-nadu"); null = global sweep must be state-partitioned
  fetch(watermark: string | null, stateSlug?: string | null, session?: FetchSession): AsyncIterable<RawRecord>;
  normalize(raw: RawRecord, stateSlug?: string | null): NormalizedPatch;
  externalId(raw: RawRecord): string;
  // Bulletproof: each connector declares its India-scale shard key and max batch per tick
  shard?: { perState: boolean; maxPerTick: number; ratePerSecond: number };
}

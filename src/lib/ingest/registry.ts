import type { Connector } from "./connector";
import { RawRecordSchema, NormalizedPatchSchema } from "./connector";
import { osmConnector } from "./connectors/osm";
import { wikidataConnector } from "./connectors/wikidata";
import { commonsConnector } from "./connectors/commons";
import { wikipediaConnector } from "./connectors/wikipedia";
import { apEndowmentsConnector } from "./connectors/ap-endowments";
import { asiConnector } from "./connectors/asi";
import { contemporaryTrustsConnector } from "./connectors/contemporary-trusts";
import { verifiedHeritageConnector } from "./connectors/verified-heritage";

const registry = new Map<string, Connector>();

export function register(connector: Connector): void {
  registry.set(connector.id, connector);
}

function ensureDefaultConnectors(): void {
  if (registry.size === 0) {
    register(osmConnector);
    register(wikidataConnector);
    register(commonsConnector);
    register(wikipediaConnector);
    register(apEndowmentsConnector);
    register(asiConnector);
    register(contemporaryTrustsConnector);
    register(verifiedHeritageConnector);
  }
}

export function listConnectors(): Connector[] {
  ensureDefaultConnectors();
  return Array.from(registry.values());
}

export function getConnector(id: string): Connector | undefined {
  ensureDefaultConnectors();
  return registry.get(id);
}

export function isLicenseAllowed(connector: Connector, license: string): boolean {
  return connector.licenseAllowlist.includes(license);
}

const REJECTED_REASONS: Record<string, string> = {
  "ap-endowments":
    "no dedicated AP Endowments temple dataset with an explicit open license found (data.gov.in discovery 2026-09-01); needs dataset URL + license text + ADR 0005 allowlisting",
};

export function connectorHealth() {
  return listConnectors().map(c => ({
    id: c.id,
    schedule: c.schedule,
    quality: c.sourceQuality,
    licenses: c.licenseAllowlist,
    shard: c.shard ?? null,
    status: c.licenseAllowlist.length === 0 ? "rejected" : "active",
    rejectedReason: c.licenseAllowlist.length === 0 ? (REJECTED_REASONS[c.id] ?? "rejected: no allowlisted license") : null,
  }));
}

// ── Validation (ingest:check gate) ──────────────────────────────────────────

export function validateConnector(c: Connector): string[] {
  const errs: string[] = [];
  if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) errs.push(`${c.id}: id must be kebab-lower`);
  if (!c.schedule?.cron) errs.push(`${c.id}: missing schedule.cron`);
  else {
    const parts = c.schedule.cron.trim().split(/\s+/);
    if (parts.length !== 5) errs.push(`${c.id}: cron must be 5-field (got ${c.schedule.cron})`);
  }
  if (typeof c.schedule.jitterMs !== "number" || c.schedule.jitterMs < 0) errs.push(`${c.id}: jitterMs must be >=0`);
  if (!["A","B","C","D"].includes(c.sourceQuality)) errs.push(`${c.id}: sourceQuality must be A|B|C|D`);
  if (!Array.isArray(c.licenseAllowlist)) errs.push(`${c.id}: licenseAllowlist must be array`);
  // rejected connectors (e.g. ap-endowments) are explicitly allowed to have empty allowlist
  if (c.shard) {
    if (typeof c.shard.perState !== "boolean") errs.push(`${c.id}: shard.perState must be boolean`);
    if (typeof c.shard.maxPerTick !== "number" || c.shard.maxPerTick < 1 || c.shard.maxPerTick > 100) errs.push(`${c.id}: shard.maxPerTick must be 1..100`);
    if (typeof c.shard.ratePerSecond !== "number" || c.shard.ratePerSecond <= 0 || c.shard.ratePerSecond > 10) errs.push(`${c.id}: shard.ratePerSecond must be (0,10]`);
    if (!c.shard.perState) errs.push(`${c.id}: shard.perState must be true for India-scale (maintainability gate)`);
  }
  // Zod shape sanity: try normalizing a synthetic raw
  try {
    RawRecordSchema.parse({ externalId: "test:1", license: c.licenseAllowlist[0] || "CC-BY-SA-4.0", checksum: "abc", fetchedAt: new Date().toISOString(), payload: {} });
  } catch (e:any) {
    errs.push(`${c.id}: RawRecordSchema drift: ${e.message}`);
  }
  // fetch/normalize must be functions
  if (typeof c.fetch !== "function") errs.push(`${c.id}: fetch must be async generator`);
  if (typeof c.normalize !== "function") errs.push(`${c.id}: normalize must be function`);
  if (typeof c.externalId !== "function") errs.push(`${c.id}: externalId must be function`);
  return errs;
}

export function checkAll(): { ok: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (registry.size === 0) {
    warnings.push("registry empty — connectors not yet registered (import them before check)");
  }
  for (const c of listConnectors()) {
    errors.push(...validateConnector(c));
    // warn if active connector never yields (empty allowlist already marks rejected)
    if (c.licenseAllowlist.length === 0) warnings.push(`${c.id}: rejected (empty licenseAllowlist) — Trigger disabled in /admin/ingest`);
  }
  // license drift: only allowlisted licenses may be ODbL-1.0, CC-BY-SA-4.0, CC-BY-4.0, CC0-1.0 until ADR 0005 allowlists Gov open dataset
  const allowedLicenses = new Set(["ODbL-1.0","CC-BY-SA-4.0","CC-BY-4.0","CC0-1.0"]);
  for (const c of listConnectors()) {
    for (const lic of c.licenseAllowlist) {
      if (!allowedLicenses.has(lic)) errors.push(`${c.id}: license ${lic} not in India allowlist (needs ADR)`);
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

// ── CLI: pnpm ingest:check ───────────────────────────────────────────────────
async function runCheck(): Promise<void> {
  // lazy-register known connectors so `tsx src/lib/ingest/registry.ts` alone is sufficient
  try {
    const { osmConnector } = await import("./connectors/osm");
    const { wikidataConnector } = await import("./connectors/wikidata");
    const { commonsConnector } = await import("./connectors/commons");
    const { apEndowmentsConnector } = await import("./connectors/ap-endowments");
    const { asiConnector } = await import("./connectors/asi");
    const { contemporaryTrustsConnector } = await import("./connectors/contemporary-trusts");
    try { register(osmConnector); } catch {}
    try { register(wikidataConnector); } catch {}
    try { register(commonsConnector); } catch {}
    try { register(apEndowmentsConnector); } catch {}
    try { register(asiConnector); } catch {}
    try { register(contemporaryTrustsConnector); } catch {}
  } catch {}
  const { ok, errors, warnings } = checkAll();
  for (const w of warnings) console.warn(`[ingest:check] WARN ${w}`);
  if (!ok) {
    console.error(`[ingest:check] FAILED — ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`[ingest:check] OK — ${registry.size} connector(s) validated (${warnings.length} warning(s))`);
  // also validate Zod schemas themselves haven't drifted
  try {
    NormalizedPatchSchema.parse({ externalId: "test:1", nameEn: "Test Temple" });
  } catch (e:any) {
    console.error(`[ingest:check] NormalizedPatchSchema drift: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("registry.ts") || process.argv[1]?.includes("ingest")) {
  // when invoked via `tsx src/lib/ingest/registry.ts` or `pnpm ingest:check`
  runCheck().catch(e => { console.error(e); process.exit(1); });
}

#!/usr/bin/env tsx
/**
 * Bounded India-scale ingest sweep runner (manual trigger, polite by design).
 *
 * The cron schedules (weekly/monthly) are for steady-state refresh, not for
 * initial coverage. This runner drives explicit `import:process` ticks per
 * connector x state, one tick at a time, and stops a connector/state when a
 * full pass yields nothing new (idempotency) or --max-ticks is reached.
 *
 * Progress is resumable: pagination cursors live in background_jobs via the
 * watermark module, so killing and re-running continues where it stopped.
 *
 * Usage:
 *   pnpm tsx scripts/ingest-sweep.ts --state andhra-pradesh --connectors osm,wikidata,commons
 *   pnpm tsx scripts/ingest-sweep.ts --state all --connectors osm --max-ticks 20
 *   pnpm tsx scripts/ingest-sweep.ts --plan   # print what would run, no writes
 */
import * as fs from "node:fs";
import * as path from "node:path";

// ── Minimal .env.local loader (no new dependencies) ─────────────────────────
function loadEnvLocal(): void {
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    process.env[m[1]] = v;
  }
}
loadEnvLocal();

import { handleImportProcess } from "../src/lib/ingest/jobs/import-process";
import { getWatermark } from "../src/lib/ingest/watermark";
import { WATERMARK_FRESH } from "../src/lib/ingest/connector";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { listConnectors } from "../src/lib/ingest/registry";

const LIVE_CONNECTORS = ["osm", "wikidata", "commons", "wikipedia", "asi", "contemporary-trusts", "verified-heritage"];

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

/** A pass is done when a tick processes nothing and the cursor is at a pass boundary. */
function atPassBoundary(watermark: string | null): boolean {
  if (!watermark || watermark === WATERMARK_FRESH) return true;
  try {
    const c = JSON.parse(watermark);
    if (typeof c.offset === "number") return c.offset === 0;
    if (typeof c.idx === "number" && Array.isArray(c.cells)) return c.idx >= c.cells.length;
    if (c.cmcontinue === null || c.cmcontinue === undefined) return true;
  } catch {
    return true; // unparseable legacy marker restarts fresh = boundary
  }
  return false;
}

async function main(): Promise<void> {
  const planOnly = process.argv.includes("--plan");
  const stateArg = arg("state", "andhra-pradesh") as string;
  const connectors = (arg("connectors", "osm,wikidata,commons") as string).split(",").map((s) => s.trim()).filter(Boolean);
  const maxTicks = Number(arg("max-ticks", "500"));

  for (const id of connectors) {
    if (!LIVE_CONNECTORS.includes(id)) throw new Error(`unknown live connector "${id}" (expected one of ${LIVE_CONNECTORS.join(", ")})`);
  }
  const known = new Set(listConnectors().map((c) => c.id));
  for (const id of connectors) {
    if (!known.has(id)) throw new Error(`connector "${id}" is not registered`);
  }

  const states = stateArg === "all" ? allIndiaStateSlugs() : [stateArg];
  const catalog = new Set(allIndiaStateSlugs());
  for (const s of states) {
    if (!catalog.has(s)) throw new Error(`unknown state slug "${s}" — refusing to guess a scope`);
  }

  console.log(`[sweep] states=${states.length} connectors=${connectors.join(",")} maxTicks=${maxTicks}${planOnly ? " PLAN-ONLY" : ""}`);
  if (planOnly) {
    for (const state of states) for (const id of connectors) console.log(`  would run: ${id} x ${state}`);
    return;
  }

  const summary: Record<string, { processed: number; failed: number; ticks: number; done: string }> = {};
  for (const state of states) {
    for (const id of connectors) {
      const key = `${id} x ${state}`;
      let processed = 0;
      let failed = 0;
      let ticks = 0;
      let done = "max-ticks";
      for (let t = 0; t < maxTicks; t++) {
        ticks++;
        const res = await handleImportProcess({ connector: id, stateSlug: state, traceId: `sweep:${id}:${state}:${t}` });
        processed += res.totalProcessed;
        failed += res.totalFailed;
        const wm = await getWatermark(id, state);
        console.log(`[sweep] ${key} tick=${t} +${res.totalProcessed}/+${res.totalFailed} wm=${String(wm).slice(0, 80)}`);
        if (res.totalProcessed === 0 && res.totalFailed === 0 && atPassBoundary(wm)) {
          done = "pass-complete-clean";
          break;
        }
      }
      summary[key] = { processed, failed, ticks, done };
    }
  }

  console.log("[sweep] SUMMARY");
  for (const [k, v] of Object.entries(summary)) {
    console.log(`  ${k}: processed=${v.processed} failed=${v.failed} ticks=${v.ticks} ${v.done}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("[sweep] FATAL", e);
    process.exit(1);
  });

/**
 * Auto-advance (Phase 6): moves drafts passing EVERY machine gate
 * (scoreTemple().machinePass) to ready_for_editorial_review through the
 * same updateTemple path as the admin drawer (revision + audit per record).
 * Human gates (fact-check, publish) are never touched — the batch endpoint
 * is the single human decision downstream.
 *
 *   pnpm tsx scripts/auto-advance.ts --state all --dry
 *   pnpm tsx scripts/auto-advance.ts --state all --apply
 */
function loadEnvLocal(): void {
  try {
    const fs = require("fs");
    const path = require("path");
    const p = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(p)) return;
    for (const line of fs.readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        let v = m[2];
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        process.env[m[1]] = v;
      }
    }
  } catch { /* ignore */ }
}
loadEnvLocal();

import { runAutoAdvance } from "../src/lib/editorial/auto-advance";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { scoreTemple } from "../src/lib/editorial/review-score";
import { adminCatalogService } from "../src/lib/services/admin_catalog_service";

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

async function main(): Promise<void> {
  const stateArg = arg("state", "all") as string;
  const apply = process.argv.includes("--apply");
  const states = stateArg === "all" ? allIndiaStateSlugs() : [stateArg];
  const catalog = new Set(allIndiaStateSlugs());
  for (const s of states) {
    if (!catalog.has(s)) throw new Error(`unknown state slug "${s}" — refusing to guess a scope`);
  }
  const { drafts, eligible, advanced } = await runAutoAdvance(states, apply);
  console.log(`[advance] mode=${apply ? "APPLY" : "DRY"} drafts=${drafts} eligible=${eligible} advanced=${advanced}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[advance] FATAL", e?.message || e); process.exit(1); });

/**
 * Auto-admission CLI: publishes machine-passing drafts of the configured
 * evidence tiers as the system actor. Dry by default.
 *
 *   pnpm tsx scripts/auto-admission.ts --dry
 *   pnpm tsx scripts/auto-admission.ts --apply --tier source_attributed --limit 50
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

import { runAutoAdmission } from "../src/lib/editorial/auto-admission";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { closeDb } from "../src/lib/db";

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const tierIdx = process.argv.indexOf("--tier");
  const tiers = tierIdx === -1 ? undefined : [process.argv[tierIdx + 1]].filter(Boolean) as any;
  const limitIdx = process.argv.indexOf("--limit");
  const limitPerTier = limitIdx === -1 ? undefined : Number(process.argv[limitIdx + 1]) || undefined;

  const res = await runAutoAdmission(allIndiaStateSlugs(), { apply, limitPerTier, tiers });
  console.log(`[auto-admission] mode=${apply ? "APPLY" : "DRY"} drafts=${res.drafts} candidates=${res.candidates} published=${res.published}`);
  for (const [tier, n] of Object.entries(res.perTier)) console.log(`[auto-admission]   ${tier}: ${n}`);
  for (const f of res.failures.slice(0, 20)) console.log(`[auto-admission]   FAIL ${f.slug}: ${f.error}`);
}

main().then(async () => { await closeDb(); process.exit(0); }).catch((e) => { console.error("[auto-admission] FATAL", e?.message || e); process.exit(1); });

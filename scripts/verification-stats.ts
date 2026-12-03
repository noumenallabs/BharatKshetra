/**
 * Verification stats — read-only metrics summary over the verification layer.
 *
 *   pnpm tsx scripts/verification-stats.ts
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

import { verificationService } from "../src/lib/verification/service";
import { closeDb } from "../src/lib/db";

async function main(): Promise<void> {
  const stats = await verificationService.getStats();
  console.log(`[vstats] scored records: ${stats.total}  average score: ${stats.averageScore}`);
  for (const [status, n] of Object.entries(stats.byStatus)) console.log(`[vstats]   ${status}: ${n}`);
  for (const [tier, n] of Object.entries(stats.byTier)) console.log(`[vstats]   tier ${tier}: ${n}`);
  console.log(`[vstats] disputed: ${stats.disputedCount}  needs_verification: ${stats.needsVerificationCount}`);
}

main().then(async () => { await closeDb().catch(() => {}); process.exit(0); })
  .catch((e) => { console.error("[vstats] FATAL", e?.message || e); process.exit(1); });

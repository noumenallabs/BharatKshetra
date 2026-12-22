/**
 * Verification stats — read-only metrics summary over the verification layer.
 *
 *   pnpm tsx scripts/verification-stats.ts
 */
import "./lib/load-env";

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

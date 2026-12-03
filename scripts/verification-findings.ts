/**
 * Verification findings applier — PUSH side of the agent loop. Reads a
 * findings JSON file produced by the model harness, applies each finding
 * (citations become DRAFT claims + sources; contradictions flag the record),
 * and recomputes the deterministic verification score.
 *
 * Findings JSON shape:
 * {
 *   "agent": "tiny-2b-run-1",
 *   "findings": [
 *     { "templeId": "<uuid>", "kind": "citation",
 *       "text": "Temple's 11th-century origin corroborated by ASI listing",
 *       "sourceUrl": "https://asi.nic.in/..." },
 *     { "templeId": "<uuid>", "kind": "contradiction",
 *       "text": "Official district page dates the temple to 1962, not 1010 CE",
 *       "sourceUrl": "https://..." },
 *     { "templeId": "<uuid>", "kind": "note", "text": "..." }
 *   ]
 * }
 *
 *   pnpm tsx scripts/verification-findings.ts --in /tmp/vfindings.json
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

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

async function main(): Promise<void> {
  const input = arg("in");
  if (!input) throw new Error("need --in <findings.json>");
  const parsed = JSON.parse(require("fs").readFileSync(input, "utf8"));
  const agent = String(parsed.agent || "anonymous-agent");
  const findings = Array.isArray(parsed.findings) ? parsed.findings : [];

  const res = await verificationService.applyFindings(agent, findings);
  console.log(`[vfindings] agent=${agent} applied=${res.applied} rejected=${res.rejected.length}`);
  for (const s of res.scores.slice(0, 20)) {
    console.log(`[vfindings]   ${s.templeId.slice(0, 8)}… ${s.scoreBefore} → ${s.scoreAfter}`);
  }
  for (const r of res.rejected.slice(0, 20)) {
    console.log(`[vfindings]   REJECT ${r.templeId.slice(0, 8)}…: ${r.error}`);
  }
}

main().then(async () => { await closeDb().catch(() => {}); process.exit(0); })
  .catch((e) => { console.error("[vfindings] FATAL", e?.message || e); process.exit(1); });

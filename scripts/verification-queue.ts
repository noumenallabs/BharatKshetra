// Export unsourced places for the draft suggestion queue.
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

async function main() {
  const records = await verificationService.getVerificationQueue({
    limit: Number(arg("limit", "50")), stateSlug: arg("state")
  });
  const output = JSON.stringify({schemaVersion:"2.0",count:records.length,records}, null, 2);
  const out = arg("out");
  if (out) require("node:fs").writeFileSync(out, output);
  else console.log(output);
}

main().catch(error => { console.error(error); process.exitCode=1; }).finally(closeDb);

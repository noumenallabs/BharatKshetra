/**
 * Review-score dry-run report (Phase 5): scores every draft through the
 * machine gates and prints the distribution. ZERO writes — the go/no-go
 * evidence for auto-advance (Phase 6).
 *
 *   pnpm tsx scripts/review-score.ts --state all
 *   pnpm tsx scripts/review-score.ts --state andhra-pradesh --top 20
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
  } catch {}
}
loadEnvLocal();

import { fetchScoredRows, toReviewScoreInput } from "../src/lib/editorial/score-rows";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { scoreTemple, type ReviewScoreInput } from "../src/lib/editorial/review-score";

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

async function main(): Promise<void> {
  const stateArg = arg("state", "all") as string;
  const topN = Number(arg("top", "10"));
  const states = stateArg === "all" ? allIndiaStateSlugs() : [stateArg];
  const catalog = new Set(allIndiaStateSlugs());
  for (const s of states) {
    if (!catalog.has(s)) throw new Error(`unknown state slug "${s}" — refusing to guess a scope`);
  }
  const rows: any[] = await fetchScoredRows(states, "draft");

  const buckets = new Map<string, number>();
  for (let i = 0; i < 10; i++) buckets.set(`${i * 10}-${i * 10 + 9}`, 0);
  const blockerCounts = new Map<string, number>();
  let machinePass = 0;
  const top: Array<{ slug: string; score: number; blockers: string[] }> = [];

  for (const r of rows) {
    const input: ReviewScoreInput = toReviewScoreInput(r);
    const s = scoreTemple(input);
    const bucket = `${Math.min(9, Math.floor(s.score / 10)) * 10}-${Math.min(9, Math.floor(s.score / 10)) * 10 + 9}`;
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    for (const b of s.blockers) blockerCounts.set(b, (blockerCounts.get(b) ?? 0) + 1);
    if (s.machinePass) machinePass++;
    top.push({ slug: r.slug, score: s.score, blockers: s.blockers });
  }
  top.sort((a, b) => b.score - a.score);

  console.log(`[score] drafts=${rows.length} machine-pass=${machinePass} (${(100 * machinePass / Math.max(1, rows.length)).toFixed(1)}%)`);
  console.log(`[score] distribution:`);
  for (const [k, v] of buckets) console.log(`[score]   ${k}: ${v}`);
  console.log(`[score] top blockers:`);
  for (const [k, v] of [...blockerCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
    console.log(`[score]   ${k}: ${v}`);
  }
  console.log(`[score] top-${topN} ready:`);
  for (const t of top.slice(0, topN)) console.log(`[score]   ${t.score} ${t.slug} [${t.blockers.join(",") || "clean"}]`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[score] FATAL", e?.message || e); process.exit(1); });

/**
 * Verification queue exporter — PULL side of the agent loop. Emits a JSON
 * work package a small model harness can iterate: worst-verified records
 * first, with the context the model needs to run web searches.
 *
 *   pnpm tsx scripts/verification-queue.ts --limit 50 --out /tmp/vqueue.json
 *   pnpm tsx scripts/verification-queue.ts --limit 50 --include-drafts --state tamil-nadu
 *   pnpm tsx scripts/verification-queue.ts --backfill   # (re)build metrics for all temples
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
import { getDb, sql } from "../src/lib/db";
import { closeDb } from "../src/lib/db";
import { AUTHORITATIVE_DOMAIN_SUFFIXES, SCORE_WEIGHTS } from "../src/lib/verification/score";

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

const RUNBOOK = "docs/operations/verification-agent-runbook.md";

// Per-tier verification targets: what the orchestrator's search model should
// look for, and concrete query patterns. stateName/district are interpolated
// per record at export time.
const TIER_GUIDANCE: Record<string, { verify: string[]; queries: string[] }> = {
  community_attributed: {
    verify: [
      "EXISTENCE: does a temple by this name exist at/near this location? If you cannot find it at all, submit a contradiction explaining where you looked.",
      "NAME: is the recorded name a stub ('Temple', 'Shrine')? If a proper full name exists, cite the page that names it.",
      "TRADITION: which deity/tradition (Shiva, Vishnu, Devi, etc.)? Cite the page that states it.",
      "HERITAGE: any ASI or state-protected listing, or a plausible founding era? Authoritative domains score higher.",
    ],
    queries: [
      '"{name}" {district} temple',
      '"{name}" {state} temple history',
      '{district} {state} temples list',
    ],
  },
  source_attributed: {
    verify: [
      "DATING: the record claims historical age/dynasty — corroborate or contradict the specific dating with inscriptions, ASI records, or academic sources.",
      "IDENTITY: confirm the temple is the same one the evidence refers to (same location/district).",
      "ADDITIONAL EVIDENCE: inscriptions, protected-monument listings, or scholarly publications add the most trust.",
    ],
    queries: [
      '"{name}" history inscriptions',
      '"{name}" {district} ASI protected monument',
      '"{name}" {state} temple dynasty',
    ],
  },
  governed: {
    verify: [
      "These records passed human editorial review; verify only their weakest claims and visit facts.",
      "TRADITION/VISIT: official temple or endowments-department pages citing deity, timings, or festivals are the most valuable.",
    ],
    queries: ['"{name}" {state} temple official', '"{name}" {district} timings history'],
  },
};

function buildWorkPackage(records: any[]): any {
  return {
    schemaVersion: "1.0",
    runbook: RUNBOOK,
    generatedAt: new Date().toISOString(),
    workflow: [
      "1. Read the runbook before the first run: it defines the score, the rules, and the schema on this page.",
      "2. For each record below: run the suggested queries (and your own), read the sources, decide corroboration vs contradiction.",
      "3. Write one findings JSON file per batch and submit: pnpm tsx scripts/verification-findings.ts --in <file>",
      "4. Re-pull the queue; it never repeats records you already checked (lowest score, least-recently-checked first).",
      "5. Track progress with: pnpm tsx scripts/verification-stats.ts",
    ],
    scoring: {
      base: SCORE_WEIGHTS.tierBase,
      citationPlain: SCORE_WEIGHTS.plainCitation,
      citationAuthoritative: SCORE_WEIGHTS.authoritativeCitation,
      authoritativeDomains: AUTHORITATIVE_DOMAIN_SUFFIXES,
      contradictionPenalty: SCORE_WEIGHTS.contradiction,
      disputedAt: 2,
      statusBands: { needs_verification: "<40", in_progress: "40-64", well_sourced: "65-84", verified: ">=85" },
    },
    findingsSchema: {
      agent: "string, unique per run — audit attribution",
      findings: [
        {
          templeId: "uuid from records[]",
          kind: "citation | contradiction | note",
          text: ">=10 chars, state the SPECIFIC fact the source supports (or disproves)",
          sourceUrl: "required for citation/contradiction — a URL you actually retrieved",
        },
      ],
      example: {
        agent: "orchestrator-1",
        findings: [
          {
            templeId: records[0]?.templeId ?? "<uuid>",
            kind: "citation",
            text: "District tourism portal lists this hilltop Murugan temple; founding attributed to the 12th century.",
            sourceUrl: "https://www.wikidata.org/wiki/Q12345",
          },
        ],
      },
    },
    count: records.length,
    records,
  };
}

async function backfillAll(): Promise<void> {
  const db = getDb();
  const rows: any[] = await sql`SELECT id FROM temples`.execute(db).then((r: any) => r.rows || []);
  let done = 0;
  for (const row of rows) {
    await verificationService.recomputeVerificationScore(row.id);
    done++;
    if (done % 5000 === 0) console.log(`[vqueue] backfilled ${done}/${rows.length}`);
  }
  console.log(`[vqueue] backfill complete: ${done} temples scored`);
}

async function main(): Promise<void> {
  if (process.argv.includes("--backfill")) {
    await backfillAll();
    return;
  }
  const limit = Number(arg("limit", "50")) || 50;
  const maxScore = Number(arg("max-score", "70")) || 70;
  const includeDrafts = process.argv.includes("--include-drafts");
  const stateSlug = arg("state");
  const out = arg("out");

  const queue = await verificationService.getVerificationQueue({ limit, maxScore, includeDrafts, stateSlug });

  const stateTitle = (slug: string) =>
    slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  const enriched = queue.map((r) => {
    const guidance = TIER_GUIDANCE[r.evidenceTier] ?? TIER_GUIDANCE.community_attributed;
    const state = stateTitle(r.stateSlug);
    const district = r.districtName || state;
    return {
      ...r,
      verifyHints: guidance.verify,
      searchHints: guidance.queries.map((q) =>
        q.replace("{name}", r.name).replace("{district}", district).replace("{state}", state)
      ),
    };
  });

  const workPackage = buildWorkPackage(enriched);

  if (out) {
    require("fs").writeFileSync(out, JSON.stringify(workPackage, null, 2));
    console.log(`[vqueue] wrote ${queue.length} records → ${out}`);
  } else {
    console.log(JSON.stringify(workPackage, null, 2));
  }
}

main().then(async () => { await closeDb().catch(() => {}); process.exit(0); })
  .catch((e) => { console.error("[vqueue] FATAL", e?.message || e); process.exit(1); });

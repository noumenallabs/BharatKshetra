/**
 * Data gate (docs/data/pipeline.md): checks what a change adds or edits in the
 * seed data against the base, and fails on any error-level finding.
 *
 *   pnpm data:check                         # against DATA_BASE or origin/main
 *   pnpm data:check -- --base <ref>
 *   pnpm data:check -- --report report.md   # markdown report (also written to
 *                                           # $GITHUB_STEP_SUMMARY when set)
 *   pnpm data:check -- --fetch --sample 50  # online grounding: fetch each
 *                                           # sampled evidence source and check
 *                                           # its quote is really on the page
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import {
  analyzeRouteBatch,
  analyzeTempleBatch,
  type Finding,
  type GateRoute,
  type SeedTempleRecord,
} from "../src/lib/ingest/quality/batch-gate";
import { htmlToText, quoteInSource } from "../src/lib/ingest/quality/grounding";

const SEED_DIR = "src/lib/db/seeds/pass1-urban";
const SWARM = "src/lib/db/seeds/swarm-verified-temples.json";
const ROUTES = "src/data/routes.ts";

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = opt("--base") || process.env.DATA_BASE || "origin/main";
const reportPath = opt("--report");
const fetchMode = args.includes("--fetch");
const sampleSize = Number(opt("--sample") ?? 50);

const git = (...a: string[]) =>
  execFileSync("git", a, { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });

function listAt(ref: string | null, dir: string): string[] {
  if (ref === null) {
    return git("ls-files", "-z", "--", dir)
      .split("\0")
      .filter((p) => p.endsWith(".json"));
  }
  try {
    return git("ls-tree", "-r", "--name-only", "-z", ref, "--", dir)
      .split("\0")
      .filter((p) => p.endsWith(".json"));
  } catch {
    return [];
  }
}

function readAt(ref: string | null, path: string): string | null {
  if (ref === null) {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return null;
    }
  }
  try {
    return git("show", `${ref}:${path}`);
  } catch {
    return null;
  }
}

function recordsAt(ref: string | null): SeedTempleRecord[] {
  const out: SeedTempleRecord[] = [];
  for (const path of [...listAt(ref, SEED_DIR), SWARM]) {
    const text = readAt(ref, path);
    if (!text) continue;
    const parsed = JSON.parse(text);
    const rows = Array.isArray(parsed) ? parsed : (parsed.temples ?? []);
    for (const r of rows) if (r && r.slug && r.state_slug) out.push(r);
  }
  return out;
}

function routeSlugsAt(ref: string): Set<string> {
  const text = readAt(ref, ROUTES) ?? "";
  // Route slugs sit at four spaces of indent; waypoint fields are deeper.
  return new Set([...text.matchAll(/^ {4}slug: "([^"]+)"/gm)].map((m) => m[1]));
}

/** Deterministic sample: the same change always samples the same records. */
function sample<T>(items: T[], n: number, seed: string): T[] {
  const scored = items.map((item, i) => ({
    item,
    h: createHash("sha256").update(`${seed}:${i}`).digest().readUInt32BE(0),
  }));
  return scored
    .sort((a, b) => a.h - b.h)
    .slice(0, n)
    .map((x) => x.item);
}

async function fetchGrounding(
  records: SeedTempleRecord[],
  seed: string,
): Promise<Finding[]> {
  const evidence = records.flatMap((r) =>
    (r.evidence ?? []).map((e) => ({ r, e })),
  );
  const picked = sample(evidence, sampleSize, seed);
  const failures: string[] = [];
  const pages = new Map<string, string | null>();
  for (const { r, e } of picked) {
    if (!pages.has(e.source_url)) {
      try {
        const res = await fetch(e.source_url, {
          headers: { "user-agent": "bharat-kshetra-data-check/1.0" },
          signal: AbortSignal.timeout(20000),
        });
        pages.set(e.source_url, res.ok ? htmlToText(await res.text()) : null);
      } catch {
        pages.set(e.source_url, null);
      }
    }
    const page = pages.get(e.source_url);
    if (page === null || page === undefined)
      failures.push(`${r.slug}: could not fetch ${e.source_url}`);
    else if (!quoteInSource(e.quote, page))
      failures.push(`${r.slug}: ${e.field} quote not found on ${e.source_url}`);
  }
  console.log(
    `Online grounding: ${picked.length - failures.length}/${picked.length} sampled quotes found on their pages.`,
  );
  return failures.length === 0
    ? []
    : [
        {
          severity: "error",
          code: "UNGROUNDED_CLAIM",
          message: `${failures.length} of ${picked.length} sampled evidence quotes are not on their source page.`,
          slugs: failures,
        },
      ];
}

function markdown(
  findings: Finding[],
  stats: ReturnType<typeof analyzeTempleBatch>["stats"],
): string {
  const errors = findings.filter((f) => f.severity === "error");
  const warnings = findings.filter((f) => f.severity === "warning");
  const lines = [
    `## Data gate: ${errors.length === 0 ? "passed" : "failed"}`,
    "",
    `Base \`${base}\`: ${stats.baseRecords} temple records. This change: **${stats.added} added**, ${stats.modified} edited.`,
    "",
  ];
  if (stats.added > 0) {
    lines.push(
      `New records by state: ${Object.entries(stats.addedByState)
        .sort((a, b) => b[1] - a[1])
        .map(([s, n]) => `${s} ${n}`)
        .join(", ")}`,
      "",
      `Sources of new records: ${Object.entries(stats.addedSourceKinds)
        .map(([k, n]) => `${k} ${n}`)
        .join(", ")}`,
      "",
    );
  }
  const section = (title: string, list: Finding[]) => {
    if (list.length === 0) return;
    lines.push(`### ${title}`, "");
    for (const f of list) {
      lines.push(`- **${f.code}**: ${f.message}`);
      if (f.slugs?.length) {
        lines.push(
          `  - e.g. ${f.slugs
            .slice(0, 8)
            .map((s) => `\`${s}\``)
            .join(
              ", ",
            )}${f.slugs.length > 8 ? ` … (+${f.slugs.length - 8})` : ""}`,
        );
      }
    }
    lines.push("");
  };
  section("Errors (block merge)", errors);
  section("Warnings (for the reviewer)", warnings);
  lines.push("Rules: `docs/data/pipeline.md`.");
  return lines.join("\n");
}

async function main() {
  git("rev-parse", "--verify", `${base}^{commit}`);
  const baseRecords = recordsAt(base);
  const headRecords = recordsAt(null);
  const result = analyzeTempleBatch(baseRecords, headRecords);
  const findings = [...result.findings];

  // Circuits added by this change.
  const { ROUTES_DATA } = await import("../src/data/routes");
  const { ALL_MOCK_TEMPLES } = await import("../src/lib/data/mock-temples");
  const known = new Set<string>(headRecords.map((r) => r.slug));
  for (const t of Object.values(ALL_MOCK_TEMPLES) as Array<{
    slug?: string;
    id?: string;
  }>) {
    const s = String(t.slug || t.id || "");
    if (s) known.add(s.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
  }
  findings.push(
    ...analyzeRouteBatch(
      routeSlugsAt(base),
      ROUTES_DATA as unknown as GateRoute[],
      known,
      new Set(allIndiaStateSlugs()),
    ),
  );

  if (fetchMode) {
    const baseKeys = new Set(
      baseRecords.map((r) => `${r.state_slug}:${r.slug}`),
    );
    const changed = headRecords.filter(
      (r) => !baseKeys.has(`${r.state_slug}:${r.slug}`) || r.evidence?.length,
    );
    findings.push(
      ...(await fetchGrounding(changed, git("rev-parse", "HEAD").trim())),
    );
  }

  const report = markdown(findings, result.stats);
  console.log(report);
  if (reportPath) writeFileSync(reportPath, report + "\n");
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + "\n");
  if (findings.some((f) => f.severity === "error")) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});

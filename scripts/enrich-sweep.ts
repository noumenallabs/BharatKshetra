/**
 * Enrichment sweep (Phase 4): deterministic fills for draft temples.
 *
 *   1. Deity-from-name inference (explicit allow-list; ambiguous names skipped)
 *      applied as primaryDeity through updateTemple (tradition link + revision).
 *   2. Telugu transliteration for missing name_te (draft status, via updateTemple).
 *
 * Only touches drafts with NO primary tradition / NO Telugu name; never
 * overwrites curator-set values; skips sub-shrines for deity inference.
 * Dry-run by default; --apply writes. --limit caps records per run.
 *
 *   pnpm tsx scripts/enrich-sweep.ts --state andhra-pradesh --limit 50
 *   pnpm tsx scripts/enrich-sweep.ts --state andhra-pradesh --limit 500 --apply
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

import { getDb } from "../src/lib/db";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { inferDeityFromName, transliterateToTelugu } from "../src/lib/ingest/enrichment";
import { hasSubShrineMarker } from "../src/lib/ingest/entity-matcher";
import { adminCatalogService } from "../src/lib/services/admin_catalog_service";

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

async function main(): Promise<void> {
  const stateArg = arg("state", "andhra-pradesh") as string;
  const apply = process.argv.includes("--apply");
  const limit = Number(arg("limit", "200"));
  const states = stateArg === "all" ? allIndiaStateSlugs() : [stateArg];
  const catalog = new Set(allIndiaStateSlugs());
  for (const s of states) {
    if (!catalog.has(s)) throw new Error(`unknown state slug "${s}" — refusing to guess a scope`);
  }

  const db = getDb();
  let deityFilled = 0;
  let deityAmbiguous = 0;
  let deityUnknown = 0;
  let deitySkippedSubshrine = 0;
  let teFilled = 0;
  let teSkippedNonRoman = 0;
  let applied = 0;

  for (const stateSlug of states) {
    const state = await db.selectFrom("states").select(["id"]).where("slug", "=", stateSlug).executeTakeFirst();
    if (!state) continue;
    // Drafts missing a primary tradition OR missing a Telugu name.
    const rows: any[] = await db
      .selectFrom("temples as t")
      .leftJoin("temple_traditions as tt", (j: any) =>
        (j as any).onRef("tt.temple_id", "=", "t.id").on("tt.is_primary", "=", true as any)
      )
      .select([
        "t.id", "t.canonical_slug as slug", "t.name_en as nameEn", "t.name_te as nameTe",
        "t.shrine_type as shrineType", "tt.tradition_id as traditionId",
      ])
      .where("t.state_id", "=", (state as any).id)
      .where("t.status", "=", "draft")
      .where((eb: any) =>
        eb.or([eb("tt.tradition_id", "is", null), eb.or([eb("t.name_te", "is", null), eb("t.name_te", "=", "")])])
      )
      .orderBy("t.id", "asc")
      .limit(limit)
      .execute();

    for (const r of rows) {
      const updates: any = {};
      // 1. Deity inference — never overwrite, never guess ambiguous, never
      // touch sub-shrines (their deity belongs to the parent context).
      if (!r.traditionId && r.shrineType !== "sub_shrine" && !hasSubShrineMarker(r.nameEn)) {
        const inf = inferDeityFromName(r.nameEn);
        if (inf && !(inf as any).ambiguous) {
          const slug = (inf as { slug: string }).slug;
          updates.primaryDeity = slug[0].toUpperCase() + slug.slice(1);
          deityFilled++;
        } else if (inf && (inf as any).ambiguous) {
          deityAmbiguous++;
        } else {
          deityUnknown++;
        }
      } else if (!r.traditionId) {
        deitySkippedSubshrine++;
      }
      // 2. Telugu transliteration — Telugu-speaking states only; other
      // states need their own script engines (out of scope for this module).
      // Roman-script names only; Telugu/empty names pass through untouched.
      const teluguState = stateSlug === "andhra-pradesh" || stateSlug === "telangana";
      if (!r.nameTe && teluguState) {
        if (/^[A-Za-z\s'.,-]+$/.test(r.nameEn)) {
          const te = transliterateToTelugu(r.nameEn);
          if (te && te !== r.nameEn) {
            updates.name = { te };
            teFilled++;
          }
        } else {
          teSkippedNonRoman++;
        }
      }
      if (Object.keys(updates).length === 0) continue;
      if (!apply) continue;
      // updateTemple writes the revision + audit + tradition link through the
      // same path as the admin drawer — machine edits stay traceable.
      await adminCatalogService.updateTemple(r.slug, updates, { role: "administrator" });
      applied++;
    }
  }

  console.log(`[enrich] states=${states.length} apply=${apply} limit=${limit}`);
  console.log(`[enrich] deity inferred: ${deityFilled} | ambiguous (skipped): ${deityAmbiguous} | no match: ${deityUnknown} | sub-shrine skipped: ${deitySkippedSubshrine}`);
  console.log(`[enrich] telugu filled: ${teFilled} | non-roman skipped: ${teSkippedNonRoman}`);
  console.log(`[enrich] records updated: ${applied}`);
  if (!apply) console.log(`[enrich] DRY-RUN: re-run with --apply to write`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[enrich] FATAL", e?.message || e); process.exit(1); });

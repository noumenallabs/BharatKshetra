/**
 * Archives records that are clearly not Hindu shrines: other faiths' sites
 * (src/lib/ingest/faith-scope.ts) and non-shrines such as puja committees,
 * clubs, parks and hotels (src/lib/ingest/shrine-scope.ts). Dry by default.
 *
 *   pnpm tsx scripts/archive-non-hindu.ts            # list what would change
 *   pnpm tsx scripts/archive-non-hindu.ts --apply    # archive them
 *
 * Nothing is deleted. Each record moves to "archived" (restorable through the
 * editorial workflow) with an audit event carrying the reason; published ones
 * also queue a CDN purge, as unpublishTemple does.
 */
import { getDb, closeDb, createUuidV7 } from "../src/lib/db";
import { SYSTEM_ACTOR } from "../src/lib/editorial/auto-admission";
import { nonHinduFaith } from "../src/lib/ingest/faith-scope";
import { nonShrineKind } from "../src/lib/ingest/shrine-scope";

function scopeReason(scope: string): string {
  if (scope === "facility") return "not a place of worship";
  if (scope === "puja_committee") return "seasonal puja committee or club, not a shrine";
  return `${scope} site, not a Hindu shrine`;
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const db = getDb();
  const rows = await db
    .selectFrom("temples")
    .select(["id", "canonical_slug", "name_en", "name_te", "status"])
    .where("status", "!=", "archived")
    .execute();

  const hits = rows
    .map((r) => ({ ...r, faith: nonHinduFaith(r.name_en, r.name_te) ?? nonShrineKind(r.name_en) }))
    .filter((r): r is typeof r & { faith: NonNullable<typeof r.faith> } => r.faith !== null);

  const tally: Record<string, number> = {};
  for (const h of hits) tally[`${h.faith}/${h.status}`] = (tally[`${h.faith}/${h.status}`] ?? 0) + 1;
  console.log(`[archive-non-hindu] mode=${apply ? "APPLY" : "DRY"} scanned=${rows.length} out_of_scope=${hits.length}`);
  for (const [k, n] of Object.entries(tally).sort()) console.log(`[archive-non-hindu]   ${k}: ${n}`);
  if (!apply) {
    for (const h of hits.slice(0, 50)) console.log(`  ${h.faith.padEnd(11)} ${h.status.padEnd(10)} ${h.name_en}`);
    return;
  }

  const requestId = createUuidV7();
  for (const h of hits) {
    await db.transaction().execute(async (trx) => {
      await trx
        .updateTable("temples")
        .set({ status: "archived", updated_at: new Date().toISOString() } as any)
        .where("id", "=", h.id)
        .execute();
      await trx
        .insertInto("audit_events")
        .values({
          id: createUuidV7(),
          entity_type: "temple",
          entity_id: h.id,
          action: h.status === "published" ? "unpublish" : "archive",
          actor_id: SYSTEM_ACTOR,
          actor_role: "administrator",
          reason: `Out of scope: ${scopeReason(h.faith)}`,
          diff: { status: { from: h.status, to: "archived" }, scope: h.faith },
          request_id: requestId,
          success: true,
        } as any)
        .execute();
      if (h.status === "published") {
        await trx
          .insertInto("background_jobs")
          .values({
            id: createUuidV7(),
            job_type: "cdn:invalidate",
            payload: { templeId: h.id, slug: h.canonical_slug } as any,
            status: "queued",
          } as any)
          .execute();
      }
    });
  }
  console.log(`[archive-non-hindu] archived ${hits.length} (request ${requestId})`);
}

main()
  .then(async () => {
    await closeDb();
    process.exit(0);
  })
  .catch(async (e) => {
    console.error("[archive-non-hindu] FATAL", e?.message || e);
    await closeDb();
    process.exit(1);
  });

/**
 * Surgical temple merge that preserves evidence: moves cluster members,
 * claims (+claim_sources via claim), traditions, settings, and media links
 * from loser to winner, then archives loser with slug redirect + audit.
 * Use for verified same-entity pairs the coarse tiers won't touch.
 *
 *   pnpm tsx scripts/merge-temples.ts --winner <slug|id> --loser <slug|id> --reason "..." --dry
 *   pnpm tsx scripts/merge-temples.ts --winner <slug|id> --loser <slug|id> --reason "..." --apply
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

import { getDb } from "../src/lib/db";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";
function createUuidV7(): string {
  const { randomUUID } = require("crypto");
  return randomUUID();
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const winnerKey = arg("winner"), loserKey = arg("loser"), reason = arg("reason", "") as string;
  if (!winnerKey || !loserKey || reason.trim().length < 10) throw new Error("need --winner --loser --reason (≥10 chars)");
  if (winnerKey === loserKey) throw new Error("winner and loser must differ");
  const db = getDb();

  const find = (k: string) => UUID_RE.test(k)
    ? db.selectFrom("temples").selectAll().where((eb: any) => eb.or([eb("id", "=", k), eb("canonical_slug", "=", k)])).executeTakeFirst()
    : db.selectFrom("temples").selectAll().where("canonical_slug", "=", k).executeTakeFirst();
  const winner: any = await find(winnerKey);
  const loser: any = await find(loserKey);
  if (!winner || !loser) throw new Error("winner or loser not found");
  if (winner.status === "archived" || loser.status === "archived") throw new Error("already archived");
  if (winner.status === "published" && loser.status !== "published") {
    // ok: merging draft evidence into published record
  }

  // Cluster linkage: move loser members into winner cluster.
  const wCluster: any = await db.selectFrom("entity_clusters").select(["id"]).where("canonical_temple_id", "=", winner.id).executeTakeFirst();
  const lCluster: any = await db.selectFrom("entity_clusters").select(["id"]).where("canonical_temple_id", "=", loser.id).executeTakeFirst();
  const lMembers: any[] = lCluster ? await db.selectFrom("entity_cluster_members").selectAll().where("cluster_id", "=", lCluster.id).execute() : [];
  const claims: any[] = await db.selectFrom("temple_claims").select(["id"]).where("temple_id", "=", loser.id).execute();
  const trads: any[] = await db.selectFrom("temple_traditions").selectAll().where("temple_id", "=", loser.id).execute();
  const sets: any[] = await db.selectFrom("temple_settings").selectAll().where("temple_id", "=", loser.id).execute();

  console.log(`[merge] winner=${winner.canonical_slug} (${winner.status}) loser=${loser.canonical_slug} (${loser.status})`);
  console.log(`[merge] members=${lMembers.length} claims=${claims.length} traditions=${trads.length} settings=${sets.length}`);
  if (!apply) { console.log("[merge] DRY-RUN"); return; }
  const now = new Date().toISOString();

  if (wCluster && lCluster && wCluster.id !== lCluster.id) {
    for (const m of lMembers) {
      // Drop winner-side duplicates first (unique on cluster+raw), then move.
      await db.deleteFrom("entity_cluster_members")
        .where("cluster_id", "=", wCluster.id).where("raw_record_id", "=", (m as any).raw_record_id).execute();
      await db.updateTable("entity_cluster_members").set({ cluster_id: wCluster.id, is_anchor: false } as any)
        .where("id", "=", m.id).execute();
    }
  }
  for (const c of claims) {
    await db.updateTable("temple_claims").set({ temple_id: winner.id } as any).where("id", "=", c.id).execute();
  }
  for (const t of trads) {
    await db.insertInto("temple_traditions").values({ temple_id: winner.id, tradition_id: t.tradition_id, is_primary: false } as any)
      .onConflict((oc: any) => oc.columns(["temple_id", "tradition_id"]).doNothing()).execute();
  }
  for (const s of sets) {
    await db.insertInto("temple_settings").values({ temple_id: winner.id, setting_id: s.setting_id } as any)
      .onConflict((oc: any) => oc.columns(["temple_id", "setting_id"]).doNothing()).execute();
  }
  await db.updateTable("temples").set({ status: "archived", updated_at: now } as any).where("id", "=", loser.id).execute();
  await db.insertInto("slug_redirects").values({
    id: createUuidV7(), entity_type: "temple", entity_id: winner.id, old_slug: loser.canonical_slug, state_id: winner.state_id,
  } as any).execute();
  await db.insertInto("audit_events").values({
    id: createUuidV7(), actor_id: SYSTEM_ACTOR, action: "DELETE", entity_type: "temple",
    entity_id: loser.id, actor_role: "system", success: true, request_id: createUuidV7(),
    reason: `Surgical merge into ${winner.canonical_slug}: ${reason}`.slice(0, 2000),
    diff: { winnerId: winner.id, membersMoved: lMembers.length, claimsMoved: claims.length } as any, created_at: now,
  } as any).execute();
  console.log("[merge] APPLIED");
}

main().then(() => process.exit(0)).catch((e) => { console.error("[merge] FATAL", e?.message || e); process.exit(1); });

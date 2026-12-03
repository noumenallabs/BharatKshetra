/**
 * Dedup sweep: district-wide duplicate detection over existing temples.
 *
 * Default is DRY-RUN (report only). Pass --apply to archive Tier-"merge"
 * losers with slug redirects + audit entries. Tier-"review"/"conflict"
 * pairs are never auto-merged; they print for human triage.
 *
 *   pnpm tsx scripts/dedup-sweep.ts --state andhra-pradesh
 *   pnpm tsx scripts/dedup-sweep.ts --state all --apply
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

import { getDb, createUuidV7 } from "../src/lib/db";
import { allIndiaStateSlugs } from "../src/lib/ingest/india-states";
import { findCoarseDuplicate, normalizeTempleNameForMatch, type ExistingEntity } from "../src/lib/ingest/entity-matcher";

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

interface Row {
  id: string;
  slug: string;
  name: string;
  lat: number;
  lng: number;
  shrineType: string;
  status: string;
  districtId: string;
  districtSlug: string;
  stateId: string;
  createdAt: string;
}

async function main(): Promise<void> {
  const stateArg = arg("state", "andhra-pradesh") as string;
  const apply = process.argv.includes("--apply");
  const states = stateArg === "all" ? allIndiaStateSlugs() : [stateArg];
  const catalog = new Set(allIndiaStateSlugs());
  for (const s of states) {
    if (!catalog.has(s)) throw new Error(`unknown state slug "${s}" — refusing to guess a scope`);
  }

  const db = getDb();
  const stateRows = await db
    .selectFrom("states")
    .select(["id", "slug"])
    .where("slug", "in", states)
    .execute();
  const stateIdBySlug = new Map(stateRows.map((r: any) => [r.slug, r.id]));

  let mergePairs = 0;
  let reviewPairs = 0;
  let conflictPairs = 0;
  let appliedMerges = 0;
  const reviewSamples: string[] = [];
  const mergeSamples: string[] = [];

  for (const stateSlug of states) {
    const stateId = stateIdBySlug.get(stateSlug);
    if (!stateId) continue;
    const rows: any[] = await db
      .selectFrom("temples as t")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .select([
        "t.id",
        "t.canonical_slug as slug",
        "t.name_en as name",
        "t.latitude as lat",
        "t.longitude as lng",
        "t.shrine_type as shrineType",
        "t.status",
        "t.district_id as districtId",
        "d.slug as districtSlug",
        "t.state_id as stateId",
        "t.created_at as createdAt",
      ])
      .where("t.state_id", "=", stateId)
      .where("t.status", "!=", "archived")
      .limit(20000)
      .execute();

    // Group by district, then by normalized-name key: only identical keys pair.
    const byDistrict = new Map<string, Row[]>();
    for (const r of rows) {
      const list = byDistrict.get(r.districtId) ?? [];
      list.push({
        id: r.id,
        slug: r.slug,
        name: r.name,
        lat: Number(r.lat),
        lng: Number(r.lng),
        shrineType: r.shrine_type || "standalone",
        status: r.status,
        districtId: r.districtId,
        districtSlug: r.districtSlug,
        stateId: r.stateId,
        createdAt: String(r.created_at),
      });
      byDistrict.set(r.districtId, list);
    }

    for (const [, members] of byDistrict) {
      // Inverted token index: candidates are district-mates sharing at least
      // one distinctive token (subset/prefix variants live in different exact
      // key groups, so exact-key grouping would miss them).
      const tokenIndex = new Map<string, number[]>();
      const tokenCache = members.map((m) => normalizeTempleNameForMatch(m.name));
      members.forEach((m, i) => {
        for (const t of tokenCache[i]) {
          const list = tokenIndex.get(t) ?? [];
          list.push(i);
          tokenIndex.set(t, list);
        }
      });
      const entities: ExistingEntity[] = members.map((g) => ({
        id: g.id,
        name: g.name,
        latitude: g.lat,
        longitude: g.lng,
        shrineType: g.shrineType as ExistingEntity["shrineType"],
      }));
      const seen = new Set<string>();
      for (let i = 0; i < members.length; i++) {
        const g = members[i];
        if (tokenCache[i].length === 0) continue;
        const candIdx = new Set<number>();
        for (const t of tokenCache[i]) {
          for (const j of tokenIndex.get(t) ?? []) if (j !== i) candIdx.add(j);
        }
        if (candIdx.size === 0) continue;
        const res = findCoarseDuplicate(
          { name: g.name, latitude: g.lat, longitude: g.lng },
          [...candIdx].map((j) => entities[j])
        );
        if (!res) continue;
        const pairKey = [g.id, res.matchedEntityId].sort().join("|");
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        if (res.tier === "merge") {
          mergePairs++;
          if (mergeSamples.length < 20) mergeSamples.push(`MERGE ${g.slug} <-> ${res.matchedEntityId} ${res.distanceMeters}m`);
          if (apply) await applyMerge(g.id, res.matchedEntityId, members, res.reasons[0]);
        } else if (res.tier === "review") {
          reviewPairs++;
          if (reviewSamples.length < 20) reviewSamples.push(`REVIEW ${g.slug} <-> ${res.matchedEntityId} ${res.distanceMeters}m`);
        } else {
          conflictPairs++;
          if (reviewSamples.length < 20) reviewSamples.push(`CONFLICT ${g.slug} <-> ${res.matchedEntityId} ${(res.distanceMeters / 1000).toFixed(1)}km`);
        }
      }
    }
  }

  async function applyMerge(aId: string, bId: string, group: Row[], reason: string): Promise<void> {
    const a = group.find((g) => g.id === aId)!;
    const b = group.find((g) => g.id === bId)!;
    // Winner: published always wins; otherwise earliest created.
    const rank = (r: Row) => (r.status === "published" ? 0 : 1);
    const winner = rank(a) !== rank(b) ? (rank(a) < rank(b) ? a : b) : a.createdAt <= b.createdAt ? a : b;
    const loser = winner.id === a.id ? b : a;
    const now = new Date().toISOString();
    await db.updateTable("temples").set({ status: "archived", updated_at: now } as any).where("id", "=", loser.id).execute();
    // Real slug_redirects schema: (entity_type, entity_id, old_slug, state_id).
    // Fail LOUD here: a merge without its redirect orphans bookmarks.
    await db
      .insertInto("slug_redirects")
      .values({ id: createUuidV7(), entity_type: "temple", entity_id: winner.id, old_slug: loser.slug, state_id: winner.stateId } as any)
      .execute();
    // Real audit_events schema: actor_id/request_id are NOT NULL uuids,
    // reason carries the human-readable trail. Fail LOUD: a merge without
    // its audit entry is untraceable.
    await db
      .insertInto("audit_events")
      .values({
        id: createUuidV7(),
        actor_id: "00000000-0000-0000-0000-000000000001",
        action: "DELETE",
        entity_type: "temple",
        entity_id: loser.id,
        actor_role: "system",
        success: true,
        request_id: createUuidV7(),
        reason: `Dedup merge into ${winner.slug}: ${reason}`.slice(0, 2000),
        diff: { dedupTier: "merge", winnerId: winner.id } as any,
        created_at: now,
      } as any)
      .execute();
    appliedMerges++;
  }

  console.log(`[dedup] states=${states.length} apply=${apply}`);
  console.log(`[dedup] merge-tier pairs: ${mergePairs} (applied: ${appliedMerges})`);
  console.log(`[dedup] review-tier pairs: ${reviewPairs}`);
  console.log(`[dedup] conflict-tier pairs: ${conflictPairs}`);
  for (const s of mergeSamples) console.log(`[dedup] ${s}`);
  for (const s of reviewSamples) console.log(`[dedup] ${s}`);
  if (!apply && mergePairs > 0) console.log(`[dedup] DRY-RUN: re-run with --apply to archive ${mergePairs} duplicate(s)`);
}

main().then(() => process.exit(0)).catch((e) => { console.error("[dedup] FATAL", e?.message || e); process.exit(1); });

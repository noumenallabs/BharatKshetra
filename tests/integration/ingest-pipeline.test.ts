import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb } from "../../src/lib/db";
import { sql } from "kysely";
import { handleImportProcess } from "../../src/lib/ingest/jobs/import-process";
import { register } from "../../src/lib/ingest/registry";
import type { Connector, RawRecord } from "../../src/lib/ingest/connector";

const RUN = Date.now().toString(36);

function makeRecord(externalId: string, payload: any): RawRecord {
  return {
    externalId,
    sourceUrl: "https://example.invalid/test",
    license: "CC0-1.0",
    checksum: `test-${externalId}`,
    fetchedAt: new Date().toISOString(),
    payload,
  };
}

// Ephemeral test connector: unique externalIds per run, controlled payloads,
// no dependence on seed data or prior runs. Draft-only by construction.
function testConnector(id: string, records: RawRecord[]): Connector {
  return {
    id,
    schedule: { cron: "0 0 1 1 *", jitterMs: 0 },
    sourceQuality: "C",
    licenseAllowlist: ["CC0-1.0"],
    shard: { perState: true, maxPerTick: 50, ratePerSecond: 10 },
    async *fetch() {
      for (const r of records) yield r;
    },
    normalize(raw) {
      const p: any = raw.payload;
      return {
        externalId: raw.externalId,
        nameEn: p.name,
        nameTe: null,
        localityEn: p.locality,
        latitude: p.lat,
        longitude: p.lng,
        pointAccuracy: "approximate" as const,
        sources: [],
      };
    },
    externalId(raw) {
      return raw.externalId;
    },
  };
}

describe("Ingest pipeline integration (hermetic, self-cleaning)", () => {
  let spot: { lat: number; lng: number };

  before(async () => {
    // Find a point inside Andhra Pradesh with no temples within 600m, so the
    // matcher deterministically creates new entities instead of merging.
    const db: any = getDb();
    const candidates = [
      [14.55, 77.45],
      [15.12, 78.05],
      [16.35, 80.95],
      [17.45, 82.9],
    ];
    for (const [lat, lng] of candidates) {
      const hit: any = await sql`
        SELECT id FROM temples
        WHERE location IS NOT NULL
          AND ST_DWithin(location::geography, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, 600)
        LIMIT 1
      `.execute(db).catch(() => ({ rows: [{}] }));
      if (!hit.rows || hit.rows.length === 0) {
        spot = { lat, lng };
        return;
      }
    }
    throw new Error("no empty test spot found in Andhra Pradesh");
  });

  after(async () => {
    // Remove everything this file created, in FK order — the dev DB is also
    // the usability-review database and must not accumulate test rows.
    const db: any = getDb();
    const like = `%test-int%-${RUN}%`; // RUN sits mid-slug (test-int-<name>-<RUN>[-suffix]), never right after the prefix
    const templeIds: any[] = await db
      .selectFrom("temples")
      .select(["id"])
      .where("canonical_slug", "like", like)
      .execute();
    const ids = templeIds.map((t: any) => t.id);
    const rawIds: any[] = await db
      .selectFrom("raw_records")
      .select(["id"])
      .where("external_id", "like", `test-int-%:${RUN}%`)
      .execute();
    const rids = rawIds.map((r: any) => r.id);
    if (ids.length > 0) {
      const claimIds: any[] = await db.selectFrom("temple_claims").select(["id"]).where("temple_id", "in", ids).execute();
      const cids = claimIds.map((c: any) => c.id);
      if (cids.length > 0) {
        await db.deleteFrom("claim_sources").where("claim_id", "in", cids).execute();
        await db.deleteFrom("temple_claims").where("id", "in", cids).execute();
      }
      await db.deleteFrom("temple_media").where("temple_id", "in", ids).execute();
      await db.deleteFrom("temple_traditions").where("temple_id", "in", ids).execute();
      await db.deleteFrom("temple_settings").where("temple_id", "in", ids).execute();
      const clusters: any[] = await db.selectFrom("entity_clusters").select(["id"]).where("canonical_temple_id", "in", ids).execute();
      const clids = clusters.map((c: any) => c.id);
      if (clids.length > 0) {
        await db.deleteFrom("entity_cluster_members").where("cluster_id", "in", clids).execute();
        await db.deleteFrom("entity_clusters").where("id", "in", clids).execute();
      }
      await db.deleteFrom("temples").where("id", "in", ids).execute();
    }
    if (rids.length > 0) {
      await db.deleteFrom("entity_cluster_members").where("raw_record_id", "in", rids).execute().catch(() => {});
      await db.deleteFrom("raw_record_evaluations").where("raw_record_id", "in", rids).execute();
      await db.deleteFrom("raw_records").where("id", "in", rids).execute();
    }
    // Self-check: cleanup must leave zero rows — fail loudly, never pollute
    // the shared dev/usability-review database silently.
    const leftoverTemples = (await db
      .selectFrom("temples")
      .select([(eb: any) => eb.fn.countAll().as("c")])
      .where("canonical_slug", "like", like)
      .executeTakeFirst() as any)?.c;
    const leftoverRaw = (await db
      .selectFrom("raw_records")
      .select([(eb: any) => eb.fn.countAll().as("c")])
      .where("external_id", "like", `test-int-%:${RUN}%`)
      .executeTakeFirst() as any)?.c;
    assert.equal(Number(leftoverTemples ?? 0), 0, "test temples must be cleaned up");
    assert.equal(Number(leftoverRaw ?? 0), 0, "test raw records must be cleaned up");
    await closeDb().catch(() => {});
  });

  it("admits an evidenced record as a clean draft", async () => {
    const db: any = getDb();
    const name = `Test Int Admitted Kshetram ${RUN}`;
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    register(
      testConnector(`test-int-admit-${RUN}`, [
        makeRecord(`test-int-admit:${RUN}:1`, {
          name,
          locality: "Test Village",
          lat: spot.lat,
          lng: spot.lng,
          period: "11th century CE",
          dynasty: "Chola",
        }),
      ])
    );

    const publishedBefore = Number(
      (await db.selectFrom("temples").select([(eb: any) => eb.fn.countAll().as("c")]).where("status", "=", "published").executeTakeFirst() as any)?.c ?? 0
    );
    const result = await handleImportProcess({ connector: `test-int-admit-${RUN}`, stateSlug: "andhra-pradesh" });
    assert.equal(result.totalProcessed, 1);

    const temple: any = await db
      .selectFrom("temples")
      .selectAll()
      .where("canonical_slug", "like", `${slugBase}%`)
      .executeTakeFirst();
    assert.ok(temple, "admitted record must draft");
    assert.equal(temple.status, "draft");
    assert.equal(temple.admission_track, "heritage_track_a");
    assert.equal(temple.quarantine_reason, null);

    const publishedAfter = Number(
      (await db.selectFrom("temples").select([(eb: any) => eb.fn.countAll().as("c")]).where("status", "=", "published").executeTakeFirst() as any)?.c ?? 0
    );
    assert.equal(publishedAfter, publishedBefore, "ingest must never publish");
  });

  it("quarantines an unevidenced-but-placeable record with reasons attached", async () => {
    const db: any = getDb();
    const name = `Test Int Quarantine Shrine ${RUN}`;
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    register(
      testConnector(`test-int-quar-${RUN}`, [
        makeRecord(`test-int-quar:${RUN}:1`, {
          name,
          locality: "Test Hamlet",
          // Offset from the admitted spot so the two test temples don't merge.
          lat: spot.lat + 0.01,
          lng: spot.lng + 0.01,
        }),
      ])
    );

    const result = await handleImportProcess({ connector: `test-int-quar-${RUN}`, stateSlug: "andhra-pradesh" });
    assert.equal(result.totalProcessed, 1);

    const temple: any = await db
      .selectFrom("temples")
      .selectAll()
      .where("canonical_slug", "like", `${slugBase}%`)
      .executeTakeFirst();
    assert.ok(temple, "placeable record must draft even when admission fails");
    assert.equal(temple.status, "draft");
    assert.equal(temple.admission_track, "undecided");
    assert.ok(
      typeof temple.quarantine_reason === "string" && temple.quarantine_reason.includes("Track A"),
      "quarantine must carry the evaluator reasons"
    );
  });
});

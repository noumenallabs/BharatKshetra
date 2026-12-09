import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb, createUuidV7 } from "../../src/lib/db";
import { sql } from "kysely";
import { handleImportProcess } from "../../src/lib/ingest/jobs/import-process";
import { register } from "../../src/lib/ingest/registry";
import { runAutoAdmission } from "../../src/lib/editorial/auto-admission";
import { runStateActivation } from "../../src/lib/editorial/state-activation";
import { publicCatalogService } from "../../src/lib/services/public-catalog-service";
import { adminCatalogService } from "../../src/lib/services/admin_catalog_service";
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

describe("Automated admission integration (hermetic, self-cleaning)", () => {
  let spot: { lat: number; lng: number };
  let templeId: string | null = null;
  const createdSourceIds: string[] = [];
  let correctionId: string | null = null;

  before(async () => {
    const db: any = getDb();
    const candidates = [
      [13.45, 79.35],
      [14.85, 78.65],
      [16.05, 81.15],
      [18.15, 83.45],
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
    const db: any = getDb();
    const like = `%test-auto%-${RUN}%`;
    const templeRows: any[] = await db.selectFrom("temples").select(["id"]).where("canonical_slug", "like", like).execute();
    const ids = templeRows.map((t: any) => t.id);
    if (ids.length > 0) {
      const claimRows: any[] = await db.selectFrom("temple_claims").select(["id"]).where("temple_id", "in", ids).execute();
      const cids = claimRows.map((c: any) => c.id);
      if (cids.length > 0) {
        await db.deleteFrom("claim_sources").where("claim_id", "in", cids).execute();
        await db.deleteFrom("temple_claims").where("id", "in", cids).execute();
      }
      await db.deleteFrom("correction_submissions").where("temple_id", "in", ids).execute();
      await db.deleteFrom("editorial_reviews").where("record_id", "in", ids).execute();
      await db.deleteFrom("record_revisions").where("entity_id", "in", ids).execute();
      await db.deleteFrom("audit_events").where("entity_id", "in", ids).execute();
      await db.deleteFrom("background_jobs").where("job_type", "in", ["cdn:invalidate", "sitemap:generate", "search:rebuild"]).execute();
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
    if (createdSourceIds.length > 0) {
      await db.deleteFrom("claim_sources").where("source_id", "in", createdSourceIds).execute().catch(() => {});
      await db.deleteFrom("sources").where("id", "in", createdSourceIds).execute();
    }
    const rawRows: any[] = await db.selectFrom("raw_records").select(["id"]).where("external_id", "like", `test-auto-%:${RUN}%`).execute();
    const rids = rawRows.map((r: any) => r.id);
    if (rids.length > 0) {
      await db.deleteFrom("entity_cluster_members").where("raw_record_id", "in", rids).execute().catch(() => {});
      await db.deleteFrom("raw_record_evaluations").where("raw_record_id", "in", rids).execute();
      await db.deleteFrom("raw_records").where("id", "in", rids).execute();
    }
    await closeDb().catch(() => {});
  });

  it("auto-admits an evidenced draft as a source-attributed published record", async () => {
    const db: any = getDb();
    const name = `Test Auto Admission Kshetram ${RUN}`;
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    register(
      testConnector(`test-auto-admit-${RUN}`, [
        makeRecord(`test-auto-admit:${RUN}:1`, {
          name,
          locality: "Auto Test Village",
          lat: spot.lat,
          lng: spot.lng,
          period: "11th century CE",
          dynasty: "Chola",
        }),
      ])
    );

    const result = await handleImportProcess({ connector: `test-auto-admit-${RUN}`, stateSlug: "andhra-pradesh" });
    assert.equal(result.totalProcessed, 1);

    const temple: any = await db
      .selectFrom("temples")
      .selectAll()
      .where("canonical_slug", "like", `${slugBase}%`)
      .executeTakeFirst();
    assert.ok(temple, "ingested record must exist as draft");
    assert.equal(temple.status, "draft");
    assert.equal(temple.evidence_tier, "source_attributed", "Chola-dynasty evidence must tier as source_attributed");
    templeId = temple.id;

    // Top the draft up to a full machine pass: tradition, setting, and a
    // cited, classified claim. (Enrichment sweeps do this in production.)
    const tradition: any = await db.selectFrom("traditions").select(["id"]).where("slug", "=", "shiva").executeTakeFirst();
    const setting: any = await db.selectFrom("settings").select(["id"]).where("slug", "=", "village").executeTakeFirst()
      || await db.selectFrom("settings").select(["id"]).where("slug", "=", "town").executeTakeFirst();
    await db.insertInto("temple_traditions").values({ temple_id: temple.id, tradition_id: tradition.id, is_primary: true } as any).execute();
    if (setting) {
      await db.insertInto("temple_settings").values({ temple_id: temple.id, setting_id: setting.id } as any).execute();
    }
    const sourceId = createUuidV7();
    createdSourceIds.push(sourceId);
    await db.insertInto("sources").values({
      id: sourceId,
      title: "Auto Admission Test Source",
      url: "https://example.invalid/source",
      type: "ingest",
      quality_level: "B",
    } as any).execute();
    const claimId = createUuidV7();
    await db.insertInto("temple_claims").values({
      id: claimId,
      temple_id: temple.id,
      locale: "en",
      kind: "official_record",
      text: "Recorded in the auto-admission integration test.",
      confidence: "medium",
      review_status: "draft",
    } as any).execute();
    await db.insertInto("claim_sources").values({ claim_id: claimId, source_id: sourceId } as any).execute();

    const res = await runAutoAdmission(["andhra-pradesh"], { apply: true, limitPerTier: 500, tiers: ["source_attributed"] });
    assert.ok(res.published >= 1, `expected at least one auto-admission, got ${JSON.stringify(res)}`);

    const published: any = await db.selectFrom("temples").selectAll().where("id", "=", temple.id).executeTakeFirst();
    assert.equal(published.status, "published");
    assert.equal(published.evidence_tier, "source_attributed");
    assert.ok(published.auto_admitted_at, "auto_admitted_at must be stamped");

    const revision: any = await db
      .selectFrom("record_revisions")
      .selectAll()
      .where("entity_type", "=", "temple")
      .where("entity_id", "=", temple.id)
      .orderBy("revision_number", "desc")
      .executeTakeFirst();
    assert.ok(revision, "publish must write an immutable revision snapshot");
    assert.equal(revision.snapshot?.temple?.evidence_tier ?? (revision.snapshot as any)?.temple?.evidence_tier, "source_attributed");
  });

  it("queues a user correction without auto-delisting the published record, and applies it after manual verification", async () => {
    const db: any = getDb();
    assert.ok(templeId, "previous test must have published a temple");
    assert.ok(correctionId === null);

    const submitted = await publicCatalogService.submitCorrection({
      templeId: templeId!,
      templeName: "Auto Admission Test Kshetram",
      submittedBy: "Integration Test",
      email: "test@example.invalid",
      category: "sthala_purana",
      proposedChanges: "The sthala purana recorded here needs correction per the integration test.",
      sourceReferences: "https://example.invalid/correction-source",
      consentGiven: true,
    });
    correctionId = submitted.id;
    assert.ok(correctionId);

    const stillPublished: any = await db.selectFrom("temples").selectAll().where("id", "=", templeId!).executeTakeFirst();
    assert.equal(stillPublished.status, "published", "anonymous correction must NOT auto-delist a published record");

    const approved = await adminCatalogService.updateCorrectionStatus(correctionId, "approved", "verified in integration test", {
      role: "administrator",
      reviewedBy: "integration-admin",
    });
    assert.ok(approved);

    const republished: any = await db.selectFrom("temples").selectAll().where("id", "=", templeId!).executeTakeFirst();
    assert.equal(republished.status, "published", "admin verification must keep the record published");
    assert.equal(republished.evidence_tier, "source_attributed", "tier must persist across the correction cycle");
    assert.match(republished.summary_en, /integration test/, "approved sthala_purana correction must update the summary");

    const closed: any = await db.selectFrom("correction_submissions").selectAll().where("id", "=", correctionId!).executeTakeFirst();
    assert.equal(closed.status, "closed", "correction must close after successful republish");
  });

  it("state activation evaluates without touching already-active states", async () => {
    const res = await runStateActivation({ apply: false });
    assert.ok(res.evaluated >= 0);
    // Andhra Pradesh is active, so it must never be a draft-state candidate.
    assert.ok(!res.progress.some((p) => p.stateSlug === "andhra-pradesh"));
  });
});

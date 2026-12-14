import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb, createUuidV7 } from "../../src/lib/db";
import { verificationService } from "../../src/lib/verification/service";
import { isAuthoritativeUrl } from "../../src/lib/verification/score";

const RUN = Date.now().toString(36);
const AGENT = `test-agent-${RUN}`;

describe("Verification service integration (hermetic, self-cleaning)", () => {
  let templeId: string;
  const claimIds: string[] = [];
  const sourceIds: string[] = [];

  before(async () => {
    const db: any = getDb();
    // Minimal published community temple to verify against.
    const district: any = await db
      .selectFrom("districts as d")
      .innerJoin("states as s", "s.id", "d.state_id")
      .select(["d.id as districtId", "s.id as stateId"])
      .where("s.slug", "=", "andhra-pradesh")
      .limit(1)
      .executeTakeFirst();
    const sourceId = createUuidV7();
    sourceIds.push(sourceId);
    templeId = createUuidV7();
    await db.insertInto("sources").values({
      id: sourceId, title: "v test src", type: "ingest", quality_level: "C",
    } as any).execute();
    await db.insertInto("temples").values({
      id: templeId,
      state_id: district.stateId,
      district_id: district.districtId,
      canonical_slug: `test-verif-${RUN}`,
      status: "published",
      prominence: "standard",
      name_en: `Verification Test Temple ${RUN}`,
      name_en_status: "raw",
      locality_en: "",
      locality_en_status: "raw",
      summary_en: "Verification integration test record.",
      summary_en_status: "raw",
      latitude: 15.5,
      longitude: 78.5,
      point_accuracy: "approximate",
      geohash: "t",
      evidence_tier: "community_attributed",
      location_source_id: sourceId,
    } as any).execute();
  });

  after(async () => {
    const db: any = getDb();
    await db.deleteFrom("verification_events").where("temple_id", "=", templeId).execute();
    await db.deleteFrom("verification_metrics").where("temple_id", "=", templeId).execute();
    if (claimIds.length > 0) {
      await db.deleteFrom("claim_sources").where("claim_id", "in", claimIds).execute();
      await db.deleteFrom("temple_claims").where("id", "in", claimIds).execute();
    }
    // Sources of claims created by the service itself are not in claimIds.
    await db
      .deleteFrom("claim_sources")
      .where("claim_id", "in", db.selectFrom("temple_claims").select("id").where("temple_id", "=", templeId))
      .execute();
    await db.deleteFrom("temple_claims").where("temple_id", "=", templeId).execute();
    if (sourceIds.length > 0) {
      await db.deleteFrom("claim_sources").where("source_id", "in", sourceIds).execute().catch(() => {});
      await db.deleteFrom("sources").where("id", "in", sourceIds).execute();
    }
    await db.deleteFrom("audit_events").where("entity_id", "=", templeId).execute().catch(() => {});
    await db.deleteFrom("background_jobs").where("job_type", "in", ["cdn:invalidate", "sitemap:generate", "search:rebuild"]).execute();
    await db.deleteFrom("temples").where("id", "=", templeId).execute();
    // The place/dossier sync (v014) mirrors every temple into places.
    await db.deleteFrom("public_places").where("id", "=", templeId).execute().catch(() => {});
    await db.deleteFrom("place_names").where("place_id", "=", templeId).execute().catch(() => {});
    await db.deleteFrom("place_external_ids").where("place_id", "=", templeId).execute().catch(() => {});
    await db.deleteFrom("places").where("id", "=", templeId).execute().catch(() => {});
    await closeDb().catch(() => {});
  });

  it("backfills a metrics row with the tier base score", async () => {
    const res = await verificationService.recomputeVerificationScore(templeId);
    assert.equal(res.verification_score, 25, "community tier starts at its base score");
    assert.equal(res.verification_status, "needs_verification");
  });

  it("raises the score for a citation and stores it as a fail-closed draft claim", async () => {
    const db: any = getDb();
    const res = await verificationService.applyFindings(AGENT, [
      {
        templeId,
        kind: "citation",
        text: "Temple existence corroborated by district heritage list.",
        sourceUrl: "https://example.org/heritage-list",
      },
    ]);
    assert.equal(res.applied, 1, JSON.stringify(res.rejected));
    // +3 plain citation AND +5 content bonus: the citation lands as a cited
    // claim, which is real content the scorer rewards.
    assert.equal(res.scores[0].scoreAfter, 33);

    const claim: any = await db
      .selectFrom("temple_claims")
      .selectAll()
      .where("temple_id", "=", templeId)
      .executeTakeFirst();
    assert.ok(claim, "citation must create a claim");
    assert.equal(claim.review_status, "draft", "citation claims must stay fail-closed");
    claimIds.push(claim.id);
  });

  it("weighs authoritative domains higher", async () => {
    const res = await verificationService.applyFindings(AGENT, [
      {
        templeId,
        kind: "citation",
        text: "Listed in the state endowments department portal.",
        sourceUrl: "https://www.wikidata.org/wiki/Q123",
      },
    ]);
    assert.equal(res.applied, 1, JSON.stringify(res.rejected));
    assert.equal(res.scores[0].scoreAfter, 41, "authoritative citation adds +8 on top of 33");
    assert.equal(isAuthoritativeUrl("https://www.wikidata.org/wiki/Q123"), true);
  });

  it("marks the record disputed after repeated contradictions", async () => {
    const res = await verificationService.applyFindings(AGENT, [
      {
        templeId,
        kind: "contradiction",
        text: "Official page dates construction to 1962, contradicting any ancient claim.",
        sourceUrl: "https://example.org/district-page",
      },
      {
        templeId,
        kind: "contradiction",
        text: "Academic survey finds no pre-2000 references to this shrine.",
        sourceUrl: "https://example.org/survey",
      },
    ]);
    assert.equal(res.applied, 2, JSON.stringify(res.rejected));
    assert.ok(res.scores[0].scoreAfter < res.scores[0].scoreBefore, "contradictions must lower the score");

    const metrics: any = await verificationService.getMetricsRow(templeId);
    assert.equal(metrics.contradiction_count, 2);
    assert.equal(metrics.verification_status, "disputed");
  });

  it("excludes disputed records from the verification queue", async () => {
    const queue = await verificationService.getVerificationQueue({ limit: 500, maxScore: 100 });
    assert.ok(!queue.some((q) => q.templeId === templeId), "disputed records must not be re-queued");
  });

  it("rejects malformed findings without blocking the batch", async () => {
    const res = await verificationService.applyFindings(AGENT, [
      { templeId, kind: "citation", text: "short", sourceUrl: "https://example.org/x" },
      { templeId, kind: "citation", text: "No source URL provided for this citation." },
      { templeId: createUuidV7(), kind: "note", text: "Note for a nonexistent temple record." },
    ]);
    assert.equal(res.applied, 0);
    assert.equal(res.rejected.length, 3);
  });
});

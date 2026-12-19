import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb, createUuidV7, sql } from "../../src/lib/db";
import {
  buildScoredRowsQuery,
  fetchScoredRows,
  toReviewScoreInput,
} from "../../src/lib/editorial/score-rows";
import { scoreTemple } from "../../src/lib/editorial/review-score";
import { runAutoAdmission } from "../../src/lib/editorial/auto-admission";
import { buildBatchCertificate } from "../../src/lib/editorial/batch-queue";

const RUN = Date.now().toString(36);
const SLUG_PREFIX = `test-score-page-${RUN}`;

interface PlanNode {
  "Node Type"?: string;
  "Relation Name"?: string;
  "Index Name"?: string;
  "CTE Name"?: string;
  Plans?: PlanNode[];
}

function collectPlanNodes(node: PlanNode, out: PlanNode[] = []): PlanNode[] {
  out.push(node);
  if (Array.isArray(node.Plans)) {
    for (const child of node.Plans) collectPlanNodes(child, out);
  }
  return out;
}

describe("Scoped scoring CTEs, indexes, and keyset pagination (hermetic)", () => {
  const createdTempleIds: string[] = [];
  const createdSourceIds: string[] = [];
  const createdClusterIds: string[] = [];
  const createdRawRecordIds: string[] = [];
  const createdReviewReadyIds: string[] = [];
  let stateId: string;
  let districtId: string;
  let traditionId: string;
  let settingId: string;
  let sourceAId: string;
  let sourceBId: string;
  let sourceDId: string;
  let complexTempleId: string;

  before(async () => {
    const db: any = getDb();
    const state = await db
      .selectFrom("states")
      .select(["id"])
      .where("slug", "=", "andhra-pradesh")
      .executeTakeFirstOrThrow();
    stateId = state.id;

    const district = await db
      .selectFrom("districts")
      .select(["id"])
      .where("state_id", "=", stateId)
      .executeTakeFirstOrThrow();
    districtId = district.id;

    const tradition = await db
      .selectFrom("traditions")
      .select(["id"])
      .executeTakeFirstOrThrow();
    traditionId = tradition.id;

    const setting = await db
      .selectFrom("settings")
      .select(["id"])
      .executeTakeFirstOrThrow();
    settingId = setting.id;

    sourceAId = createUuidV7();
    sourceBId = createUuidV7();
    sourceDId = createUuidV7();
    createdSourceIds.push(sourceAId, sourceBId, sourceDId);

    await db
      .insertInto("sources")
      .values([
        {
          id: sourceAId,
          title: `Score Page Source A ${RUN}`,
          url: "https://example.invalid/source-a",
          type: "official",
          quality_level: "A",
        },
        {
          id: sourceBId,
          title: `Score Page Source B ${RUN}`,
          url: "https://example.invalid/source-b",
          type: "ingest",
          quality_level: "B",
        },
        {
          id: sourceDId,
          title: `Score Page Source D ${RUN}`,
          url: "https://example.invalid/source-d",
          type: "crowd",
          quality_level: "D",
        },
      ])
      .execute();

    // Create 5 drafts across tiers:
    // - 2 source_attributed (one with complex claims/sources/corrections/review/cluster)
    // - 3 community_attributed (all eligible for auto-admission)
    const draftSpecs = [
      {
        slug: `${SLUG_PREFIX}-src-1`,
        tier: "source_attributed",
        complex: true,
      },
      {
        slug: `${SLUG_PREFIX}-src-2`,
        tier: "source_attributed",
        complex: false,
      },
      {
        slug: `${SLUG_PREFIX}-comm-1`,
        tier: "community_attributed",
        complex: false,
      },
      {
        slug: `${SLUG_PREFIX}-comm-2`,
        tier: "community_attributed",
        complex: false,
      },
      {
        slug: `${SLUG_PREFIX}-comm-3`,
        tier: "community_attributed",
        complex: false,
      },
    ];

    for (const spec of draftSpecs) {
      const id = createUuidV7();
      createdTempleIds.push(id);
      if (spec.complex) complexTempleId = id;

      await db
        .insertInto("temples")
        .values({
          id,
          state_id: stateId,
          district_id: districtId,
          canonical_slug: spec.slug,
          name_en: `Score Page Temple ${spec.slug}`,
          locality_en: "Test Village",
          summary_en: "Valid summary for scoring pagination regression test.",
          latitude: 15.12,
          longitude: 79.45,
          geohash: "tef000",
          location_source_id: sourceAId,
          status: "draft",
          prominence: "standard",
          evidence_tier: spec.tier,
        })
        .execute();
    }

    // Populate complexTempleId with:
    // - 1 tradition, 1 setting
    // - Claim 1: classified + cited by sourceA (A), sourceB (B), sourceD (D)
    // - Claim 2: classified + cited by sourceA (A) again -> distinct admissible sources must be 2 (A, B)
    // - Claim 3: classified + uncited -> cited=2, classified=3
    // - Claim 4: unclassified (empty kind) + cited by sourceD (D) -> cited=3, classified=3, admissible=2
    // - 2 open corrections ('new', 'triaged') + 1 closed correction ('closed') -> openCorrectionsCount=2
    // - 1 approved fact_check editorial review -> factCheckApproved=true
    // - 1 entity cluster with 2 connectors ('osm', 'wikidata')
    await db
      .insertInto("temple_traditions")
      .values({
        temple_id: complexTempleId,
        tradition_id: traditionId,
        is_primary: true,
      })
      .execute();
    await db
      .insertInto("temple_settings")
      .values({ temple_id: complexTempleId, setting_id: settingId })
      .execute();

    const c1 = createUuidV7();
    const c2 = createUuidV7();
    const c3 = createUuidV7();
    const c4 = createUuidV7();
    await db
      .insertInto("temple_claims")
      .values([
        {
          id: c1,
          temple_id: complexTempleId,
          locale: "en",
          kind: "official_record",
          text: "Claim 1 with A, B, D sources",
          confidence: "high",
          review_status: "draft",
        },
        {
          id: c2,
          temple_id: complexTempleId,
          locale: "en",
          kind: "epigraphy",
          text: "Claim 2 sharing source A",
          confidence: "high",
          review_status: "approved",
        },
        {
          id: c3,
          temple_id: complexTempleId,
          locale: "en",
          kind: "oral_tradition",
          text: "Claim 3 uncited but classified",
          confidence: "low",
          review_status: "draft",
        },
        {
          id: c4,
          temple_id: complexTempleId,
          locale: "en",
          kind: "",
          text: "Claim 4 cited by D only, unclassified",
          confidence: "low",
          review_status: "draft",
        },
      ])
      .execute();

    await db
      .insertInto("claim_sources")
      .values([
        { claim_id: c1, source_id: sourceAId },
        { claim_id: c1, source_id: sourceBId },
        { claim_id: c1, source_id: sourceDId },
        { claim_id: c2, source_id: sourceAId },
        { claim_id: c4, source_id: sourceDId },
      ])
      .execute();

    await db
      .insertInto("correction_submissions")
      .values([
        {
          id: createUuidV7(),
          temple_id: complexTempleId,
          field: "summary_en",
          suggested_correction: "Open correction 1",
          consent_given: true,
          status: "new",
        },
        {
          id: createUuidV7(),
          temple_id: complexTempleId,
          field: "name_en",
          suggested_correction: "Open correction 2",
          consent_given: true,
          status: "triaged",
        },
        {
          id: createUuidV7(),
          temple_id: complexTempleId,
          field: "locality_en",
          suggested_correction: "Closed correction",
          consent_given: true,
          status: "closed",
        },
      ])
      .execute();

    const revId = createUuidV7();
    await db
      .insertInto("record_revisions")
      .values({
        id: revId,
        entity_type: "temple",
        entity_id: complexTempleId,
        revision_number: 1,
        snapshot: JSON.stringify({}),
        created_by: "00000000-0000-0000-0000-000000000001",
      })
      .execute();
    await db
      .insertInto("editorial_reviews")
      .values({
        id: createUuidV7(),
        record_id: complexTempleId,
        revision_id: revId,
        stage: "fact_check",
        decision: "approved",
        reason: "Verified in pagination regression test",
        reviewed_by: "00000000-0000-0000-0000-000000000001",
      })
      .execute();

    const clusterId = createUuidV7();
    const raw1 = createUuidV7();
    const raw2 = createUuidV7();
    createdClusterIds.push(clusterId);
    createdRawRecordIds.push(raw1, raw2);

    await db
      .insertInto("raw_records")
      .values([
        {
          id: raw1,
          connector_id: "osm",
          external_id: `${SLUG_PREFIX}-raw-1`,
          license: "ODbL-1.0",
          payload_checksum: `${RUN}1`.padEnd(64, "0"),
          raw_payload: JSON.stringify({}),
        },
        {
          id: raw2,
          connector_id: "wikidata",
          external_id: `${SLUG_PREFIX}-raw-2`,
          license: "CC0-1.0",
          payload_checksum: `${RUN}2`.padEnd(64, "0"),
          raw_payload: JSON.stringify({}),
        },
      ])
      .execute();
    await db
      .insertInto("entity_clusters")
      .values({
        id: clusterId,
        canonical_temple_id: complexTempleId,
        centroid_latitude: 15.12,
        centroid_longitude: 79.45,
        resolved_name_en: `Score Page Temple ${SLUG_PREFIX}-src-1`,
      })
      .execute();
    await db
      .insertInto("entity_cluster_members")
      .values([
        {
          id: createUuidV7(),
          cluster_id: clusterId,
          raw_record_id: raw1,
          connector_id: "osm",
          external_id: `${SLUG_PREFIX}-raw-1`,
          match_method: "exact_id",
          match_confidence: 1.0,
        },
        {
          id: createUuidV7(),
          cluster_id: clusterId,
          raw_record_id: raw2,
          connector_id: "wikidata",
          external_id: `${SLUG_PREFIX}-raw-2`,
          match_method: "exact_id",
          match_confidence: 1.0,
        },
      ])
      .execute();

    // Create 3 machine-passing ready_for_editorial_review temples for buildBatchCertificate early-stop test
    for (let i = 1; i <= 3; i++) {
      const id = createUuidV7();
      createdTempleIds.push(id);
      createdReviewReadyIds.push(id);

      await db
        .insertInto("temples")
        .values({
          id,
          state_id: stateId,
          district_id: districtId,
          canonical_slug: `${SLUG_PREFIX}-ready-${i}`,
          name_en: `Ready Batch Temple ${i}`,
          locality_en: "Test Village",
          summary_en: "Ready for editorial review batch test.",
          latitude: 15.2 + i * 0.01,
          longitude: 79.5 + i * 0.01,
          geohash: "tef000",
          location_source_id: sourceAId,
          status: "ready_for_editorial_review",
          prominence: "standard",
          evidence_tier: "governed",
        })
        .execute();

      await db
        .insertInto("temple_traditions")
        .values({ temple_id: id, tradition_id: traditionId, is_primary: true })
        .execute();
      await db
        .insertInto("temple_settings")
        .values({ temple_id: id, setting_id: settingId })
        .execute();

      const claimId = createUuidV7();
      await db
        .insertInto("temple_claims")
        .values({
          id: claimId,
          temple_id: id,
          locale: "en",
          kind: "official_record",
          text: `Ready claim ${i}`,
          confidence: "high",
          review_status: "draft",
        })
        .execute();
      await db
        .insertInto("claim_sources")
        .values({ claim_id: claimId, source_id: sourceAId })
        .execute();

      const cId = createUuidV7();
      const r1 = createUuidV7();
      const r2 = createUuidV7();
      createdClusterIds.push(cId);
      createdRawRecordIds.push(r1, r2);
      await db
        .insertInto("raw_records")
        .values([
          {
            id: r1,
            connector_id: "osm",
            external_id: `${SLUG_PREFIX}-ready-${i}-1`,
            license: "ODbL-1.0",
            payload_checksum: `${RUN}r${i}1`.padEnd(64, "0"),
            raw_payload: JSON.stringify({}),
          },
          {
            id: r2,
            connector_id: "wikidata",
            external_id: `${SLUG_PREFIX}-ready-${i}-2`,
            license: "CC0-1.0",
            payload_checksum: `${RUN}r${i}2`.padEnd(64, "0"),
            raw_payload: JSON.stringify({}),
          },
        ])
        .execute();
      await db
        .insertInto("entity_clusters")
        .values({
          id: cId,
          canonical_temple_id: id,
          centroid_latitude: 15.2 + i * 0.01,
          centroid_longitude: 79.5 + i * 0.01,
          resolved_name_en: `Ready Batch Temple ${i}`,
        })
        .execute();
      await db
        .insertInto("entity_cluster_members")
        .values([
          {
            id: createUuidV7(),
            cluster_id: cId,
            raw_record_id: r1,
            connector_id: "osm",
            external_id: `${SLUG_PREFIX}-ready-${i}-1`,
            match_method: "exact_id",
            match_confidence: 1.0,
          },
          {
            id: createUuidV7(),
            cluster_id: cId,
            raw_record_id: r2,
            connector_id: "wikidata",
            external_id: `${SLUG_PREFIX}-ready-${i}-2`,
            match_method: "exact_id",
            match_confidence: 1.0,
          },
        ])
        .execute();
    }
  });

  after(async () => {
    const db: any = getDb();
    if (createdTempleIds.length > 0) {
      const claims: any[] = await db
        .selectFrom("temple_claims")
        .select(["id"])
        .where("temple_id", "in", createdTempleIds)
        .execute();
      const claimIds = claims.map((c) => c.id);
      if (claimIds.length > 0) {
        await db
          .deleteFrom("claim_sources")
          .where("claim_id", "in", claimIds)
          .execute();
        await db
          .deleteFrom("temple_claims")
          .where("id", "in", claimIds)
          .execute();
      }
      await db
        .deleteFrom("correction_submissions")
        .where("temple_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("editorial_reviews")
        .where("record_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("record_revisions")
        .where("entity_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("audit_events")
        .where("entity_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("background_jobs")
        .where("job_type", "in", [
          "cdn:invalidate",
          "sitemap:generate",
          "search:rebuild",
        ])
        .execute();
      await db
        .deleteFrom("temple_media")
        .where("temple_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("temple_traditions")
        .where("temple_id", "in", createdTempleIds)
        .execute();
      await db
        .deleteFrom("temple_settings")
        .where("temple_id", "in", createdTempleIds)
        .execute();
    }
    if (createdClusterIds.length > 0) {
      await db
        .deleteFrom("entity_cluster_members")
        .where("cluster_id", "in", createdClusterIds)
        .execute();
      await db
        .deleteFrom("entity_clusters")
        .where("id", "in", createdClusterIds)
        .execute();
    }
    if (createdRawRecordIds.length > 0) {
      await db
        .deleteFrom("raw_records")
        .where("id", "in", createdRawRecordIds)
        .execute();
    }
    if (createdTempleIds.length > 0) {
      await db
        .deleteFrom("temples")
        .where("id", "in", createdTempleIds)
        .execute();
    }
    if (createdSourceIds.length > 0) {
      await db
        .deleteFrom("sources")
        .where("id", "in", createdSourceIds)
        .execute();
    }
    await closeDb().catch(() => {});
  });

  it("paginated fetchScoredRows matches unpaginated full-scan results and single-pass claim metrics", async () => {
    const fullScan = await fetchScoredRows(["andhra-pradesh"], "draft");

    // Walk all rows using keyset pagination with pageSize=2
    const paged: any[] = [];
    let afterId: string | undefined;
    while (true) {
      const page = await fetchScoredRows(["andhra-pradesh"], "draft", {
        afterId,
        limit: 2,
      });
      if (page.length === 0) break;
      paged.push(...page);
      afterId = page[page.length - 1].id;
      if (page.length < 2) break;
    }

    assert.equal(
      paged.length,
      fullScan.length,
      "paginated row count must equal full-scan count",
    );
    assert.deepEqual(
      paged.map((r) => scoreTemple(toReviewScoreInput(r))),
      fullScan.map((r) => scoreTemple(toReviewScoreInput(r))),
      "paginated scoring output must match full-scan output identically",
    );

    const complexRow = paged.find((r) => r.id === complexTempleId);
    assert.ok(complexRow, "complex test temple must be present");
    const input = toReviewScoreInput(complexRow);
    assert.equal(input.traditionsCount, 1);
    assert.equal(input.settingsCount, 1);
    assert.equal(
      input.admissibleSourceCount,
      2,
      "must count distinct A/B/C sources once across claims",
    );
    assert.equal(
      input.citedClaimsCount,
      3,
      "must count distinct claims with any source (including D)",
    );
    assert.equal(
      input.classifiedClaimsCount,
      3,
      "must count distinct classified claims (including uncited)",
    );
    assert.equal(
      input.openCorrectionsCount,
      2,
      "must count only open correction statuses",
    );
    assert.equal(
      input.factCheckApproved,
      true,
      "must detect approved fact_check review",
    );
    assert.deepEqual([...input.evidenceConnectors].sort(), ["osm", "wikidata"]);

    // Tier filter check
    const sourceTierOnly = await fetchScoredRows(["andhra-pradesh"], "draft", {
      tiers: ["source_attributed"],
    });
    assert.ok(
      sourceTierOnly.every((r) => r.evidenceTier === "source_attributed"),
      "tiers option must filter inside SQL",
    );
    assert.ok(sourceTierOnly.some((r) => r.id === complexTempleId));

    // Empty guards
    assert.deepEqual(await fetchScoredRows([], "draft"), []);
    assert.deepEqual(
      await fetchScoredRows(["andhra-pradesh"], "draft", { tiers: [] }),
      [],
    );
    assert.deepEqual(
      await fetchScoredRows(["andhra-pradesh"], "draft", { limit: 0 }),
      [],
    );
  });

  it("EXPLAIN plan uses target CTE, single-pass temple_claims, and correction/review indexes", async () => {
    const db = getDb();
    const planJson: any = await db.transaction().execute(async (trx) => {
      // Force nested-loop index eligibility check even on tiny CI tables
      await sql`SET LOCAL enable_seqscan = off`.execute(trx);
      await sql`SET LOCAL enable_hashjoin = off`.execute(trx);
      const q = buildScoredRowsQuery(["andhra-pradesh"], "draft", {
        limit: 50,
      });
      const res: any = await sql`EXPLAIN (FORMAT JSON) ${q}`.execute(trx);
      return res.rows[0]["QUERY PLAN"][0];
    });

    const nodes = collectPlanNodes(planJson.Plan);

    const targetCte = nodes.some((n) => n["CTE Name"] === "target");
    assert.ok(targetCte, "query must use a materialized target CTE");

    const claimsScans = nodes.filter(
      (n) => n["Relation Name"] === "temple_claims",
    );
    assert.equal(
      claimsScans.length,
      1,
      `expected single-pass scan over temple_claims, found ${claimsScans.length}`,
    );

    const idxRows: any[] = await sql`
      SELECT indexname
      FROM pg_indexes
      WHERE indexname IN (
        'idx_correction_submissions_temple_status',
        'idx_editorial_reviews_record_stage_decision_reviewed',
        'idx_temple_claims_temple_id',
        'idx_entity_clusters_canonical_temple_id',
        'idx_temples_status_id'
      )
    `
      .execute(db)
      .then((r: any) => r.rows);
    const idxNames = new Set(idxRows.map((r) => r.indexname));
    assert.ok(
      idxNames.has("idx_correction_submissions_temple_status"),
      "correction_submissions composite index must exist",
    );
    assert.ok(
      idxNames.has("idx_editorial_reviews_record_stage_decision_reviewed"),
      "editorial_reviews composite index must exist",
    );
    assert.ok(
      idxNames.has("idx_temple_claims_temple_id"),
      "temple_claims(temple_id) index must exist",
    );

    const correctionNodes = nodes.filter(
      (n) => n["Relation Name"] === "correction_submissions",
    );
    assert.ok(
      correctionNodes.length > 0,
      "plan must reference correction_submissions",
    );
    assert.ok(
      correctionNodes.every((n) =>
        String(n["Node Type"] || "").includes("Index"),
      ),
      `correction_submissions must use an index scan, got ${JSON.stringify(correctionNodes.map((n) => n["Node Type"]))}`,
    );

    const usesReviewIdx = nodes.some(
      (n) =>
        n["Index Name"] ===
        "idx_editorial_reviews_record_stage_decision_reviewed",
    );
    assert.ok(
      usesReviewIdx,
      "query must use idx_editorial_reviews_record_stage_decision_reviewed on editorial_reviews",
    );
  });

  it("runAutoAdmission counts all candidates in dry-run and stops early at limitPerTier when apply=true", async () => {
    const dryRun = await runAutoAdmission(["andhra-pradesh"], {
      apply: false,
      limitPerTier: 1,
      tiers: ["community_attributed"],
      pageSize: 1,
    });
    assert.ok(
      dryRun.candidates >= 3,
      `dry-run must count all candidates across pages, got ${dryRun.candidates}`,
    );
    assert.equal(dryRun.published, 0);

    const applied = await runAutoAdmission(["andhra-pradesh"], {
      apply: true,
      limitPerTier: 1,
      tiers: ["community_attributed"],
      pageSize: 1,
    });
    assert.equal(
      applied.published,
      1,
      "apply=true must stop at limitPerTier=1",
    );
    assert.equal(applied.perTier.community_attributed, 1);
    assert.ok(
      applied.drafts < dryRun.drafts,
      `apply=true with pageSize=1 should stop before scanning all ${dryRun.drafts} drafts (scanned ${applied.drafts})`,
    );
  });

  it("buildBatchCertificate stops collecting once batchSize passing rows are gathered", async () => {
    const cert = await buildBatchCertificate("ready_for_editorial_review", 2, {
      pageSize: 1,
    });
    assert.equal(cert.count, 2);
    assert.equal(cert.templeIds.length, 2);
  });
});

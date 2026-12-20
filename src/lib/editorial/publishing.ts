import { getDb, createUuidV7, sql } from "@/lib/db";
import { validatePublishingGates, type PublishingGateInput } from "./workflow";
import type { AdminRole } from "@/server/auth/roles";

export interface PublishInput {
  templeId: string;
  actorId: string;
  actorRole: AdminRole;
  expectedRevisionNumber?: number; // If-Match
  reason: string;
  publisherId?: string; // for SoD check
  requestId: string; // audit_events.request_id is NOT NULL
  /** Automated admission path — relaxes fact-check/SoD gates, stamps evidence tier. */
  autoAdmission?: {
    tier: "source_attributed" | "community_attributed";
    confidence?: number;
    reason?: string;
    /** Skip the per-record background_jobs fan-out (batch publisher enqueues its own). */
    deferJobs?: boolean;
  };
}

export interface PublishResult {
  revisionId: string;
  revisionNumber: number;
  publishedAt: string;
}

export async function publishTemple(
  input: PublishInput,
): Promise<PublishResult> {
  if (!input.reason || input.reason.trim().length < 10) {
    throw Object.assign(
      new Error("Mandatory reason (≥10 chars) is required for publish"),
      { code: "VALIDATION_ERROR", field: "reason", status: 400 },
    );
  }

  const db = getDb();

  return await db.transaction().execute(async (trx) => {
    // 1. Load temple draft with lock
    const temple = await trx
      .selectFrom("temples")
      .selectAll()
      .where("id", "=", input.templeId)
      .forUpdate()
      .executeTakeFirst();

    if (!temple) {
      throw Object.assign(new Error(`Temple '${input.templeId}' not found`), {
        code: "NOT_FOUND",
        status: 404,
      });
    }

    // Optimistic concurrency via record_revisions max
    const latestRev = await trx
      .selectFrom("record_revisions")
      .select([sql<number>`coalesce(max(revision_number), 0)`.as("maxRev")])
      .where("entity_type", "=", "temple")
      .where("entity_id", "=", temple.id)
      .executeTakeFirst();
    const maxRev = Number(latestRev?.maxRev ?? 0);
    if (
      input.expectedRevisionNumber != null &&
      input.expectedRevisionNumber !== maxRev
    ) {
      throw Object.assign(
        new Error(
          `Stale revision: expected ${input.expectedRevisionNumber}, current ${maxRev}`,
        ),
        { code: "CONFLICT", status: 412 },
      );
    }

    // 2. Gather gate inputs (traditions/settings/sources/claims/media/corrections)
    const [
      tradRows,
      settingRows,
      sourceRows,
      claims,
      primaryMedia,
      openCorrections,
      factCheckReview,
    ] = await Promise.all([
      trx
        .selectFrom("temple_traditions")
        .selectAll()
        .where("temple_id", "=", temple.id)
        .execute(),
      trx
        .selectFrom("temple_settings")
        .selectAll()
        .where("temple_id", "=", temple.id)
        .execute(),
      // Explicit columns: selectAll() over a join yields empty rows in this
      // kysely version when both tables share column names (id).
      trx
        .selectFrom("claim_sources")
        .innerJoin(
          "temple_claims",
          "temple_claims.id",
          "claim_sources.claim_id",
        )
        .select([
          "claim_sources.claim_id as claim_id",
          "claim_sources.source_id as source_id",
        ])
        .where("temple_claims.temple_id", "=", temple.id)
        .execute(),
      trx
        .selectFrom("temple_claims")
        .selectAll()
        .where("temple_id", "=", temple.id)
        .execute(),
      trx
        .selectFrom("temple_media")
        .innerJoin("media_assets", "media_assets.id", "temple_media.media_id")
        .selectAll("media_assets")
        .where("temple_media.temple_id", "=", temple.id)
        .where("temple_media.is_primary", "=", true)
        .executeTakeFirst(),
      trx
        .selectFrom("correction_submissions")
        .selectAll()
        .where("temple_id", "=", temple.id)
        .where("status", "in", ["new", "triaged", "needs_source", "accepted"])
        .executeTakeFirst(),
      trx
        .selectFrom("editorial_reviews")
        .selectAll()
        .where("record_id", "=", temple.id)
        .where("stage", "=", "fact_check")
        .where("decision", "=", "approved")
        .orderBy("reviewed_at", "desc")
        .executeTakeFirst(),
    ]);

    // Admissible source count: join sources quality_level
    let admissibleCount = 0;
    if (sourceRows.length > 0) {
      const srcIds = [...new Set(sourceRows.map((r: any) => r.source_id))];
      if (srcIds.length > 0) {
        const srcs = await trx
          .selectFrom("sources")
          .select(["id", "quality_level"])
          .where("id", "in", srcIds)
          .execute();
        admissibleCount = srcs.filter((s) => s.quality_level !== "D").length;
        if (
          acceptableFallbackClaimSource(srcs.length, claims.length) &&
          admissibleCount === 0 &&
          srcs.length > 0
        ) {
          // keep as 0 to fail gate per spec: D cannot independently support
        }
      }
    }

    const gateInput: PublishingGateInput = {
      id: temple.id,
      canonical_slug: (temple as any).canonical_slug,
      state_id: (temple as any).state_id,
      district_id: (temple as any).district_id,
      name_en: (temple as any).name_en,
      summary_en: (temple as any).summary_en,
      latitude: (temple as any).latitude,
      longitude: (temple as any).longitude,
      point_accuracy: (temple as any).point_accuracy,
      prominence: (temple as any).prominence,
      quarantineReason: (temple as any).quarantine_reason ?? null,
      traditionsCount: tradRows.length,
      settingsCount: settingRows.length,
      sourceCount: sourceRows.length,
      admissibleSourceCount: admissibleCount,
      hasPrimaryImage: !!primaryMedia,
      primaryMedia: primaryMedia
        ? {
            moderation_status: (primaryMedia as any).moderation_status,
            rights_holder: (primaryMedia as any).rights_holder,
            license: (primaryMedia as any).license,
            alt_text_en: (primaryMedia as any).alt_text_en,
            expires_at: (primaryMedia as any).expires_at,
          }
        : null,
      factCheckApproved: !!factCheckReview,
      hasUnresolvedBlockingCorrection: !!openCorrections,
      claims: claims.map((c: any) => ({
        kind: c.kind,
        review_status: c.review_status,
        hasSource: sourceRows.some((sr: any) => sr.claim_id === c.id),
        hasProvenance: sourceRows.some((sr: any) => sr.claim_id === c.id),
      })),
    };

    const gate = validatePublishingGates(gateInput, {
      authorId:
        (temple as any).location_verified_by ||
        (temple as any).created_by ||
        undefined,
      publisherId: input.publisherId || input.actorId,
      factCheckApproved: !!factCheckReview,
      autoAdmission: input.autoAdmission
        ? { tier: input.autoAdmission.tier }
        : undefined,
    });

    if (!gate.passed) {
      const err: any = new Error(
        `Publishing gates failed: ${gate.blockingIssues.join("; ")}`,
      );
      err.code = "PUBLISHING_GATE_FAILED";
      err.status = 422;
      err.blockingIssues = gate.blockingIssues;
      throw err;
    }

    // 3. Create immutable revision snapshot (full temple row + relations)
    const snapshot = {
      temple: { ...temple },
      traditions: tradRows,
      settings: settingRows,
      claims,
      primaryMedia,
      publishedBy: input.actorId,
      reason: input.reason,
    };

    const revisionId = createUuidV7();
    const nextRevNum = maxRev + 1;

    await trx
      .insertInto("record_revisions")
      .values({
        id: revisionId,
        entity_type: "temple",
        entity_id: temple.id,
        revision_number: nextRevNum,
        snapshot: snapshot as any,
        created_by: input.actorId,
      } as any)
      .execute();

    // 4. Point published pointer + status (auto-admission also stamps the tier)
    const nowIso = new Date().toISOString();
    const publishUpdate: Record<string, unknown> = {
      status: "published",
      published_revision_id: revisionId,
      published_at: nowIso,
      last_reviewed_at: nowIso,
      updated_at: nowIso,
    };
    if (input.autoAdmission) {
      publishUpdate.evidence_tier = input.autoAdmission.tier;
      publishUpdate.auto_admitted_at = nowIso;
      publishUpdate.auto_admission_reason =
        input.autoAdmission.reason ||
        `automated admission (${input.autoAdmission.tier})`;
      if (input.autoAdmission.confidence != null) {
        publishUpdate.admission_confidence = input.autoAdmission.confidence;
      }
    }
    await trx
      .updateTable("temples")
      .set(publishUpdate as any)
      .where("id", "=", temple.id)
      .execute();

    // 5. Append editorial review + audit events
    const reviewId = createUuidV7();
    await trx
      .insertInto("editorial_reviews")
      .values({
        id: reviewId,
        record_id: temple.id,
        revision_id: revisionId,
        stage: "fact_check",
        decision: "approved",
        reason: input.reason,
        blocking_issues: [],
        reviewed_by: input.actorId,
      } as any)
      .execute();

    const auditId = createUuidV7();
    await trx
      .insertInto("audit_events")
      .values({
        id: auditId,
        entity_type: "temple",
        entity_id: temple.id,
        action: "publish",
        actor_id: input.actorId,
        actor_role: input.actorRole,
        diff: { revisionId, revisionNumber: nextRevNum, reason: input.reason },
        request_id: input.requestId,
        success: true,
      } as any)
      .execute();

    // 6. Enqueue background jobs (CDN invalidation, sitemap, search rebuild).
    // Batch publishers can defer this to one fan-out per batch.
    if (!input.autoAdmission?.deferJobs) {
      const jobTypes = ["cdn:invalidate", "sitemap:generate", "search:rebuild"];
      for (const jt of jobTypes) {
        await trx
          .insertInto("background_jobs")
          .values({
            id: createUuidV7(),
            job_type: jt,
            payload: {
              templeId: temple.id,
              revisionId,
              slug: (temple as any).canonical_slug,
            } as any,
            status: "queued",
            attempts: 0,
            max_attempts: 5,
            error_details: null,
          } as any)
          .execute();
      }
    }

    return { revisionId, revisionNumber: nextRevNum, publishedAt: nowIso };
  });
}

function acceptableFallbackClaimSource(_srcLen: number, _claimsLen: number) {
  return true;
}

export async function unpublishTemple(input: {
  templeId: string;
  actorId: string;
  actorRole: AdminRole;
  reason: string;
  requestId: string;
}): Promise<void> {
  if (!input.reason || input.reason.trim().length < 10) {
    throw Object.assign(
      new Error("Mandatory reason (≥10 chars) is required for unpublish"),
      { code: "VALIDATION_ERROR", status: 400 },
    );
  }
  const db = getDb();
  await db.transaction().execute(async (trx) => {
    const temple = await trx
      .selectFrom("temples")
      .selectAll()
      .where("id", "=", input.templeId)
      .forUpdate()
      .executeTakeFirst();
    if (!temple)
      throw Object.assign(new Error(`Temple '${input.templeId}' not found`), {
        code: "NOT_FOUND",
        status: 404,
      });
    if ((temple as any).status !== "published")
      throw Object.assign(new Error(`Temple is not published`), {
        code: "CONFLICT",
        status: 409,
      });

    await trx
      .updateTable("temples")
      .set({ status: "archived", updated_at: new Date().toISOString() } as any)
      .where("id", "=", input.templeId)
      .execute();

    await trx
      .insertInto("audit_events")
      .values({
        id: createUuidV7(),
        entity_type: "temple",
        entity_id: input.templeId,
        action: "unpublish",
        actor_id: input.actorId,
        actor_role: input.actorRole,
        diff: { reason: input.reason },
        request_id: input.requestId,
        success: true,
      } as any)
      .execute();

    await trx
      .insertInto("background_jobs")
      .values({
        id: createUuidV7(),
        job_type: "cdn:invalidate",
        payload: {
          templeId: input.templeId,
          slug: (temple as any).canonical_slug,
        } as any,
        status: "queued",
      } as any)
      .execute();
  });
}

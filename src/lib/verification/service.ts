/**
 * Verification service — the loop for automated verification agents (e.g. a
 * small model running web searches).
 *
 * Contract for agent harnesses:
 *  1. PULL: getVerificationQueue() → prioritized records needing verification.
 *  2. WORK: for each record, search the web and collect findings.
 *  3. PUSH: applyFindings() with citations / contradictions / notes.
 *     - citation → creates a DRAFT claim + source (never publicly visible
 *       until an admin approves) and raises the score; authoritative domains
 *       (gov.in / nic.in / wikidata.org …) weigh more.
 *     - contradiction → lowers the score; ≥2 marks the record disputed and
 *       surfaces it to admins.
 *     - note → small signal, audit trail only.
 *  4. The score itself is never written by agents — it is recomputed
 *     deterministically from DB state + event aggregates (verification/score.ts).
 */
import { getDb, createUuidV7 } from "../db";
import { computeVerificationScore, isAuthoritativeUrl, type EvidenceTier, type VerificationStatus } from "./score";

export interface VerificationQueueItem {
  templeId: string;
  slug: string;
  name: string;
  stateSlug: string;
  districtName: string;
  evidenceTier: EvidenceTier;
  verificationScore: number;
  verificationStatus: VerificationStatus;
  citationCount: number;
  authoritativeCount: number;
  contradictionCount: number;
  lastCheckedAt: string | null;
  summary: string;
}

export interface VerificationFinding {
  templeId: string;
  kind: "citation" | "contradiction" | "note";
  /** What the agent found — required ≥10 chars; for citations should name the fact corroborated. */
  text: string;
  /** Source URL — required for citations and contradictions. */
  sourceUrl?: string;
}

export interface ApplyFindingsResult {
  applied: number;
  rejected: Array<{ templeId: string; error: string }>;
  scores: Array<{ templeId: string; scoreBefore: number; scoreAfter: number }>;
}

export interface VerificationStats {
  total: number;
  byStatus: Record<string, number>;
  byTier: Record<string, number>;
  averageScore: number;
  disputedCount: number;
  needsVerificationCount: number;
}

export class VerificationService {
  /**
   * Records needing verification, worst-first. Published records only by
   * default; includeDrafts adds the content-blocked drafts (they need
   * enrichment, which the same search loop can supply as citations).
   */
  async getVerificationQueue(
    options: { limit?: number; maxScore?: number; includeDrafts?: boolean; stateSlug?: string } = {}
  ): Promise<VerificationQueueItem[]> {
    const db = getDb();
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 500);
    const maxScore = options.maxScore ?? 70;

    const rows: any[] = await db
      .selectFrom("verification_metrics as vm")
      .innerJoin("temples as t", "t.id", "vm.temple_id")
      .innerJoin("districts as d", "d.id", "t.district_id")
      .innerJoin("states as s", "s.id", "t.state_id")
      .select([
        "t.id as templeId",
        "t.canonical_slug as slug",
        "t.name_en as name",
        "t.summary_en as summary",
        "t.evidence_tier as evidenceTier",
        "s.slug as stateSlug",
        "d.name_en as districtName",
        "vm.verification_score as verificationScore",
        "vm.verification_status as verificationStatus",
        "vm.citation_count as citationCount",
        "vm.authoritative_count as authoritativeCount",
        "vm.contradiction_count as contradictionCount",
        "vm.last_checked_at as lastCheckedAt",
      ])
      .where("t.status", "in", options.includeDrafts ? ["published", "draft"] : ["published"])
      .where("vm.verification_score", "<=", maxScore)
      .where("vm.verification_status", "!=", "disputed")
      .$if(Boolean(options.stateSlug), (qb) => qb.where("s.slug", "=", options.stateSlug!))
      .orderBy("vm.verification_score", "asc")
      .orderBy("vm.last_checked_at", "asc")
      .limit(limit)
      .execute();

    return rows.map((r) => ({
      templeId: r.templeId,
      slug: r.slug,
      name: r.name,
      stateSlug: r.stateSlug,
      districtName: r.districtName,
      evidenceTier: r.evidenceTier,
      verificationScore: Number(r.verificationScore),
      verificationStatus: r.verificationStatus,
      citationCount: Number(r.citationCount),
      authoritativeCount: Number(r.authoritativeCount),
      contradictionCount: Number(r.contradictionCount),
      lastCheckedAt: r.lastCheckedAt,
      summary: String(r.summary ?? "").slice(0, 300),
    }));
  }

  /**
   * Apply a batch of agent findings. Per-finding rejection never blocks
   * siblings. Score is recomputed per temple after its findings land.
   */
  async applyFindings(
    agentId: string,
    findings: VerificationFinding[]
  ): Promise<ApplyFindingsResult> {
    const db = getDb();
    const result: ApplyFindingsResult = { applied: 0, rejected: [], scores: [] };

    const byTemple = new Map<string, VerificationFinding[]>();
    for (const f of findings) {
      if (!f || !f.templeId || !["citation", "contradiction", "note"].includes(f.kind)) {
        result.rejected.push({ templeId: f?.templeId ?? "?", error: "invalid finding shape" });
        continue;
      }
      if (!f.text || f.text.trim().length < 10) {
        result.rejected.push({ templeId: f.templeId, error: "text must be ≥10 chars" });
        continue;
      }
      if ((f.kind === "citation" || f.kind === "contradiction") && !f.sourceUrl) {
        result.rejected.push({ templeId: f.templeId, error: `${f.kind} requires sourceUrl` });
        continue;
      }
      const list = byTemple.get(f.templeId) ?? [];
      list.push(f);
      byTemple.set(f.templeId, list);
    }

    for (const [templeId, templeFindings] of byTemple) {
      try {
        const temple: any = await db
          .selectFrom("temples")
          .selectAll()
          .where("id", "=", templeId)
          .executeTakeFirst();
        if (!temple) {
          result.rejected.push({ templeId, error: "temple not found" });
          continue;
        }

        for (const f of templeFindings) {
          let claimId: string | null = null;
          if (f.kind === "citation") {
            // Agent-found corroboration lands as a DRAFT claim with its
            // source — real data, but fail-closed until an admin approves it.
            claimId = await this.createCitationClaim(templeId, f);
          }
          await db.insertInto("verification_events").values({
            id: createUuidV7(),
            temple_id: templeId,
            agent_id: agentId.slice(0, 100),
            kind: f.kind,
            text: f.text.trim().slice(0, 2000),
            source_url: f.sourceUrl ?? null,
            claim_id: claimId,
            score_delta: 0,
            score_after: 0,
          }).execute();
        }

        const before = await this.getMetricsRow(templeId);
        const scoreBefore = before?.verification_score ?? 0;
        const after = await this.recomputeVerificationScore(templeId, agentId);
        result.applied += templeFindings.length;
        result.scores.push({ templeId, scoreBefore, scoreAfter: after.verification_score });
      } catch (e: any) {
        result.rejected.push({ templeId, error: String(e?.message || e).slice(0, 300) });
      }
    }

    return result;
  }

  /**
   * Recompute the persisted score from DB content + event aggregates and
   * update the metrics row. Also the backfill primitive.
   */
  async recomputeVerificationScore(templeId: string, checkedBy?: string): Promise<{
    verification_score: number;
    verification_status: VerificationStatus;
  }> {
    const db = getDb();
    const input = await this.gatherScoreInput(templeId);
    if (!input) throw new Error(`temple ${templeId} not found`);
    const computed = computeVerificationScore(input);

    const existing = await this.getMetricsRow(templeId);
    const rounds = existing ? Number(existing.rounds) + (checkedBy ? 1 : 0) : checkedBy ? 1 : 0;

    const row = {
      temple_id: templeId,
      verification_score: computed.score,
      verification_status: computed.status,
      content_score: computed.contentScore,
      authoritative_count: input.authoritativeCount,
      citation_count: input.plainCitationCount,
      contradiction_count: input.contradictionCount,
      note_count: input.noteCount,
      rounds,
      last_checked_at: checkedBy ? new Date().toISOString() : (existing?.last_checked_at ?? null),
      last_checked_by: checkedBy ?? (existing?.last_checked_by ?? null),
      updated_at: new Date().toISOString(),
    };

    await db
      .insertInto("verification_metrics")
      .values(row as any)
      .onConflict((oc) => oc.column("temple_id").doUpdateSet({
        verification_score: row.verification_score,
        verification_status: row.verification_status,
        content_score: row.content_score,
        authoritative_count: row.authoritative_count,
        citation_count: row.citation_count,
        contradiction_count: row.contradiction_count,
        note_count: row.note_count,
        rounds: row.rounds,
        last_checked_at: row.last_checked_at,
        last_checked_by: row.last_checked_by,
        updated_at: row.updated_at,
      } as any))
      .execute();

    return { verification_score: computed.score, verification_status: computed.status };
  }

  async getMetricsRow(templeId: string): Promise<any> {
    const db = getDb();
    return await db
      .selectFrom("verification_metrics")
      .selectAll()
      .where("temple_id", "=", templeId)
      .executeTakeFirst();
  }

  private async gatherScoreInput(templeId: string): Promise<any | null> {
    const db = getDb();
    const temple: any = await db
      .selectFrom("temples")
      .selectAll()
      .where("id", "=", templeId)
      .executeTakeFirst();
    if (!temple) return null;

    const [traditions, settings, primaryMedia, schedule, events] = await Promise.all([
      db.selectFrom("temple_traditions").select(["temple_id"]).where("temple_id", "=", templeId).execute(),
      db.selectFrom("temple_settings").select(["temple_id"]).where("temple_id", "=", templeId).execute(),
      db
        .selectFrom("temple_media")
        .innerJoin("media_assets", "media_assets.id", "temple_media.media_id")
        .select(["media_assets.id"])
        .where("temple_media.temple_id", "=", templeId)
        .where("temple_media.is_primary", "=", true)
        .execute(),
      db.selectFrom("temple_schedules").select(["temple_id"]).where("temple_id", "=", templeId).execute().catch(() => []),
      db
        .selectFrom("verification_events")
        .select(["kind", "source_url"])
        .where("temple_id", "=", templeId)
        .execute(),
    ]);

    // claim_sources has no temple_id column — scope through temple_claims.
    const citedClaimRow: any = await db
      .selectFrom("claim_sources")
      .innerJoin("temple_claims", "temple_claims.id", "claim_sources.claim_id")
      .select(["claim_sources.claim_id"])
      .where("temple_claims.temple_id", "=", templeId)
      .limit(1)
      .executeTakeFirst();
    const hasCitedClaims = Boolean(citedClaimRow);

    let authoritativeCount = 0;
    let plainCitationCount = 0;
    let contradictionCount = 0;
    let noteCount = 0;
    for (const e of events) {
      if (e.kind === "contradiction") contradictionCount++;
      else if (e.kind === "note") noteCount++;
      else if (isAuthoritativeUrl(e.source_url)) authoritativeCount++;
      else plainCitationCount++;
    }

    return {
      evidenceTier: (temple.evidence_tier ?? "governed") as EvidenceTier,
      hasTraditions: traditions.length > 0,
      hasSettings: settings.length > 0,
      hasCitedClaims,
      hasTeluguName: Boolean(temple.name_te),
      hasPrimaryImage: primaryMedia.length > 0,
      hasSchedule: schedule.length > 0,
      authoritativeCount,
      plainCitationCount,
      contradictionCount,
      noteCount,
    };
  }

  private async createCitationClaim(templeId: string, finding: VerificationFinding): Promise<string> {
    const db = getDb();
    const authoritative = isAuthoritativeUrl(finding.sourceUrl);
    const sourceId = createUuidV7();
    let host: string | null = null;
    try {
      host = new URL(finding.sourceUrl!).hostname;
    } catch {
      host = null;
    }
    await db
      .insertInto("sources")
      .values({
        id: sourceId,
        title: `Web verification: ${host ?? finding.sourceUrl}`,
        url: finding.sourceUrl,
        type: "web_verification",
        quality_level: authoritative ? "B" : "C",
      } as any)
      .execute();

    const claimId = createUuidV7();
    await db
      .insertInto("temple_claims")
      .values({
        id: claimId,
        temple_id: templeId,
        locale: "en",
        kind: "institutional_publication",
        text: finding.text.trim().slice(0, 2000),
        confidence: authoritative ? "medium" : "low",
        review_status: "draft",
      } as any)
      .execute();
    await db
      .insertInto("claim_sources")
      .values({ claim_id: claimId, source_id: sourceId } as any)
      .execute();
    return claimId;
  }

  async getStats(): Promise<VerificationStats> {
    const db = getDb();
    const rows: any[] = await db
      .selectFrom("verification_metrics as vm")
      .innerJoin("temples as t", "t.id", "vm.temple_id")
      .select(["vm.verification_status as status", "t.evidence_tier as tier", "vm.verification_score as score"])
      .execute();

    const byStatus: Record<string, number> = {};
    const byTier: Record<string, number> = {};
    let total = 0;
    let sum = 0;
    let disputedCount = 0;
    let needsVerificationCount = 0;
    for (const r of rows) {
      total++;
      sum += Number(r.score);
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
      byTier[r.tier] = (byTier[r.tier] ?? 0) + 1;
      if (r.status === "disputed") disputedCount++;
      if (r.status === "needs_verification") needsVerificationCount++;
    }
    return {
      total,
      byStatus,
      byTier,
      averageScore: total > 0 ? Math.round((sum / total) * 10) / 10 : 0,
      disputedCount,
      needsVerificationCount,
    };
  }
}

export const verificationService = new VerificationService();

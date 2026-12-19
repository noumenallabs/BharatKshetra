/**
 * Automated admission (system publish path).
 *
 * Removes the human from the pre-publish loop for machine-ingested records:
 * drafts whose evidence tier is source_attributed or community_attributed and
 * that pass every mandatory machine gate are published by the system actor via
 * publishTemple with the autoAdmission option (gates re-checked fail-closed
 * inside the transaction; fact-check approval and flagship SoD are waived
 * there, all other gates still hard-fail).
 *
 * Tier-gate contract:
 * - source_attributed records must pass every content gate (traditions,
 *   settings, cited claims, admissible sources).
 * - community_attributed records are labeled map-pin records: name + location
 *   only. Content gates (tradition/setting/claims/admissible-source/
 *   corroboration) are waived because the public surface renders none of that
 *   content; identity, coordinates, district placement, narrative presence,
 *   and corrections-clear remain mandatory. Quarantine is cleared here as the
 *   explicit community-admission decision (quarantine only marks "below
 *   admission threshold") and the quarantine summary is replaced with honest
 *   community-provenance copy.
 *
 * Human oversight is post-publish: user corrections against auto-admitted
 * records delist them (correction_required) for manual verification, and the
 * governed track remains unchanged for flagships, routes, and human-curated
 * records.
 *
 *   runAutoAdmission(states, { apply: true, limitPerTier: 200 })
 */
import { DEFAULT_SCORE_PAGE_SIZE, fetchScoredRows, toReviewScoreInput } from "./score-rows";
import { scoreTemple } from "./review-score";
import { publishTemple } from "./publishing";
import { getDb, createUuidV7 } from "../db";

export const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000001";

export type AutoAdmissionTier = "source_attributed" | "community_attributed";

export interface AutoAdmissionOptions {
  apply: boolean;
  /** Max records published per tier per run. */
  limitPerTier?: number;
  /** Restrict to a subset of tiers (e.g. T1-only for a careful first rollout). */
  tiers?: AutoAdmissionTier[];
  /** Keyset pagination batch size (defaults to DEFAULT_SCORE_PAGE_SIZE). */
  pageSize?: number;
}

export interface AutoAdmissionResult {
  drafts: number;
  candidates: number;
  published: number;
  perTier: Record<string, number>;
  failures: Array<{ slug: string; error: string }>;
}

/** Machine gates that still hard-fail on the community-pin path. */
const COMMUNITY_MANDATORY_BLOCKERS = new Set([
  "identity",
  "state_district",
  "coordinates",
  "narrative",
  "corrections_clear",
]);

/** Honest public summary for community-attributed pin records. */
function communitySummary(nameEn: string): string {
  return `Community-sourced record for ${nameEn}: name and location collected from open crowd-sourced map data. History, traditions, and visit details are not yet verified — help improve this record via Suggest a correction.`;
}

export async function runAutoAdmission(
  states: string[],
  options: AutoAdmissionOptions
): Promise<AutoAdmissionResult> {
  const { apply, limitPerTier = 200, pageSize = DEFAULT_SCORE_PAGE_SIZE } = options;
  const tiers = options.tiers ?? ["source_attributed", "community_attributed"];
  const result: AutoAdmissionResult = { drafts: 0, candidates: 0, published: 0, perTier: {}, failures: [] };

  const perTierPublished: Record<string, number> = {};
  const batchPublishedSlugs: string[] = [];
  const db = getDb();
  let afterId: string | undefined;

  while (true) {
    const activeTiers = apply
      ? tiers.filter((t) => (perTierPublished[t] ?? 0) < limitPerTier)
      : tiers;
    if (activeTiers.length === 0) break;

    const rows = await fetchScoredRows(states, "draft", {
      afterId,
      limit: pageSize,
      tiers: activeTiers,
    });
    if (rows.length === 0) break;
    result.drafts += rows.length;

    for (const r of rows) {
      const tier = r.evidenceTier as string | undefined;
      if (!tier || tier === "governed" || !tiers.includes(tier as AutoAdmissionTier)) continue;
      const cap = limitPerTier - (perTierPublished[tier] ?? 0);
      if (cap <= 0 && apply) continue;

      const score = scoreTemple(toReviewScoreInput(r));
      // Mandatory blockers per tier. Corroboration is tier-decisioned (see module
      // comment); community pins additionally waive the content gates their
      // public surface never renders, and quarantine is cleared by this path.
      const relaxable =
        tier === "community_attributed"
          ? new Set(["corroboration", "quarantine_clear", "tradition", "setting", "claims_cited", "admissible_source"])
          : new Set(["corroboration"]);
      const blockers = score.blockers.filter((b) => !relaxable.has(b));
      if (blockers.length > 0) continue;
      result.candidates++;

      if (!apply) continue;
      perTierPublished[tier] = (perTierPublished[tier] ?? 0) + 1;

      try {
        const preUpdate: Record<string, unknown> = {
          status: "ready_to_publish",
          updated_at: new Date().toISOString(),
        };
        if (tier === "community_attributed" && r.quarantineReason) {
          // The community-admission decision: quarantine marked "below admission
          // threshold", which is expected for this tier — clear it and replace
          // the "not publishable" quarantine summary with honest provenance copy.
          preUpdate.quarantine_reason = null;
          preUpdate.quarantine_at = null;
          preUpdate.summary_en = communitySummary(r.nameEn ?? "this temple");
        }
        await db
          .updateTable("temples")
          .set(preUpdate as any)
          .where("id", "=", r.id)
          .execute();

        await publishTemple({
          templeId: r.id,
          actorId: SYSTEM_ACTOR,
          actorRole: "administrator",
          publisherId: SYSTEM_ACTOR,
          reason: `automated admission (${tier}): record passing all mandatory machine gates — ${tier === "source_attributed" ? "source-attributed content, citations shown" : "community-attributed map-pin record, no factual history content"}`,
          requestId: createUuidV7(),
          autoAdmission: {
            tier: tier as AutoAdmissionTier,
            confidence: r.admissionConfidence != null ? Number(r.admissionConfidence) : undefined,
            reason: r.autoAdmissionReason,
            deferJobs: true,
          },
        });
        result.published++;
        result.perTier[tier] = (result.perTier[tier] ?? 0) + 1;
        batchPublishedSlugs.push(r.slug);
      } catch (e: any) {
        result.failures.push({ slug: r.slug, error: String(e?.code || e?.message || e).slice(0, 300) });
        // Reset the status bump so the record remains in its pre-run state and
        // the failure is visible in the next dry run.
        await db
          .updateTable("temples")
          .set({ status: "draft", updated_at: new Date().toISOString() } as any)
          .where("id", "=", r.id)
          .where("status", "=", "ready_to_publish")
          .execute();
      }

      if (tiers.every((t) => (perTierPublished[t] ?? 0) >= limitPerTier)) break;
    }

    afterId = rows[rows.length - 1].id;
    if (rows.length < pageSize) break;
  }

  // One deferred fan-out per batch instead of three jobs per record — the
  // worker claims one job per tick, so per-record fan-out on a 20k backlog
  // would take days to drain for no-op tasks.
  if (apply && batchPublishedSlugs.length > 0) {
    // Dynamic import: the worker loads this module in its handlers, so keep
    // the dependency edge one-way at load time.
    const { enqueueJob } = await import("../../worker");
    for (const jt of ["cdn:invalidate", "sitemap:generate", "search:rebuild"]) {
      await enqueueJob(jt, { batch: "auto-admission", count: batchPublishedSlugs.length }, { maxAttempts: 3 });
    }
  }

  return result;
}

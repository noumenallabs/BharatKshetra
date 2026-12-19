/**
 * Batch-queue certificate builder: groups review-ready records into
 * approvable batches with a machine-generated certificate the human
 * approver actually reads: score histogram, gate summary, connector mix,
 * conflict count, plus a random sample with full evidence attached.
 * The certificate is advisory — publish still re-checks every gate per
 * record inside its transaction.
 */
import { randomUUID } from "crypto";
import { getDb } from "../db";
import { DEFAULT_SCORE_PAGE_SIZE, fetchScoredRows, toReviewScoreInput } from "./score-rows";
import { scoreTemple } from "./review-score";

export interface BatchCertificate {
  batchId: string;
  generatedAt: string;
  status: string;
  count: number;
  scoreHist: Record<string, number>;
  blockers: Record<string, number>;
  connectorMix: Record<string, number>;
  openCorrections: number;
  templeIds: string[];
  sample: Array<{
    id: string; slug: string; nameEn: string | null; score: number;
    connectors: string[]; sources: Array<{ title: string; url: string | null; quality: string }>;
    claims: Array<{ kind: string; text: string; confidence: string }>;
    traditions: string[]; settings: string[];
  }>;
}

function createUuidV7(): string {
  return randomUUID();
}

export async function buildBatchCertificate(
  status = "ready_for_editorial_review",
  batchSize = 500,
  options: { pageSize?: number } = {},
): Promise<BatchCertificate> {
  const db = getDb();
  const { allIndiaStateSlugs } = await import("../ingest/india-states");
  const states = allIndiaStateSlugs();
  const pageSize = options.pageSize ?? Math.min(Math.max(batchSize, 100), DEFAULT_SCORE_PAGE_SIZE);
  // Certificate covers machine-passing records; the rest stay queued.
  const passing: Array<{ row: any; s: ReturnType<typeof scoreTemple> }> = [];
  let afterId: string | undefined;

  while (passing.length < batchSize) {
    const rows = await fetchScoredRows(states, status, { afterId, limit: pageSize });
    if (rows.length === 0) break;
    for (const r of rows) {
      const s = scoreTemple(toReviewScoreInput(r));
      if (!s.machinePass) continue;
      passing.push({ row: r, s });
      if (passing.length >= batchSize) break;
    }
    afterId = rows[rows.length - 1].id;
    if (rows.length < pageSize) break;
  }

  const scoreHist: Record<string, number> = {};
  const blockers: Record<string, number> = {};
  const connectorMix: Record<string, number> = {};
  let openCorrections = 0;
  for (const x of passing) {
    const b = `${Math.floor(x.s.score / 10) * 10}s`;
    scoreHist[b] = (scoreHist[b] || 0) + 1;
    for (const bl of x.s.blockers) blockers[bl] = (blockers[bl] || 0) + 1;
    for (const c of x.s.corroboration.connectors) connectorMix[c] = (connectorMix[c] || 0) + 1;
    openCorrections += Number(x.row.openCorrectionsCount || 0);
  }

  // Deterministic sample: every Nth record so approvers see the spread.
  const step = Math.max(1, Math.floor(passing.length / 10));
  const sampled = passing.filter((_, i) => i % step === 0).slice(0, 10);
  const sample = [];
  for (const x of sampled) {
    const t = x.row;
    const claims: any[] = await db.selectFrom("temple_claims").select(["kind", "text", "confidence"])
      .where("temple_id", "=", t.id).limit(8).execute();
    const srcs: any[] = await db.selectFrom("claim_sources as cs")
      .innerJoin("temple_claims as tc", "tc.id", "cs.claim_id")
      .innerJoin("sources as s", "s.id", "cs.source_id")
      .select(["s.title as title", "s.url as url", "s.quality_level as quality"])
      .where("tc.temple_id", "=", t.id).limit(8).execute();
    const trads: any[] = await db.selectFrom("temple_traditions as tt")
      .innerJoin("traditions as tr", "tr.id", "tt.tradition_id")
      .select(["tr.slug as slug"]).where("tt.temple_id", "=", t.id).execute();
    const sets: any[] = await db.selectFrom("temple_settings as ts")
      .innerJoin("settings as st", "st.id", "ts.setting_id")
      .select(["st.slug as slug"]).where("ts.temple_id", "=", t.id).execute();
    sample.push({
      id: t.id, slug: t.slug, nameEn: t.nameEn, score: x.s.score,
      connectors: x.s.corroboration.connectors,
      sources: srcs.map((s: any) => ({ title: s.title, url: s.url, quality: s.quality })),
      claims: claims.map((c: any) => ({ kind: c.kind, text: String(c.text).slice(0, 300), confidence: c.confidence })),
      traditions: trads.map((r: any) => r.slug),
      settings: sets.map((r: any) => r.slug),
    });
  }

  return {
    batchId: createUuidV7(),
    generatedAt: new Date().toISOString(),
    status,
    count: passing.length,
    scoreHist,
    blockers,
    connectorMix,
    openCorrections,
    templeIds: passing.map((x) => x.row.id),
    sample,
  };
}

/**
 * Auto-advance runner (shared by scripts/auto-advance.ts and the nightly
 * pipeline worker task). Advances drafts passing EVERY machine gate to
 * ready_for_editorial_review via updateTemple (revision + audit per record).
 */
import { fetchScoredRows, toReviewScoreInput } from "./score-rows";
import { scoreTemple } from "./review-score";
import { adminCatalogService } from "../services/admin_catalog_service";

export async function runAutoAdvance(states: string[], apply: boolean): Promise<{ drafts: number; eligible: number; advanced: number }> {
  const rows = await fetchScoredRows(states, "draft");
  let eligible = 0, advanced = 0;
  for (const r of rows) {
    const s = scoreTemple(toReviewScoreInput(r));
    if (!s.machinePass) continue;
    eligible++;
    if (!apply) continue;
    const updated = await adminCatalogService.updateTemple(r.slug, { status: "ready_for_editorial_review" } as any, { role: "administrator" });
    if (updated) advanced++;
  }
  return { drafts: rows.length, eligible, advanced };
}

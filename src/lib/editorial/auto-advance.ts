/**
 * Auto-advance runner (shared by scripts/auto-advance.ts and the nightly
 * pipeline worker task). Advances drafts passing EVERY machine gate to
 * ready_for_editorial_review via updateTemple (revision + audit per record).
 */
import { DEFAULT_SCORE_PAGE_SIZE, fetchScoredRows, toReviewScoreInput } from "./score-rows";
import { scoreTemple } from "./review-score";
import { adminCatalogService } from "../services/admin_catalog_service";

export async function runAutoAdvance(
  states: string[],
  apply: boolean,
  options: { pageSize?: number } = {},
): Promise<{ drafts: number; eligible: number; advanced: number }> {
  const pageSize = options.pageSize ?? DEFAULT_SCORE_PAGE_SIZE;
  let afterId: string | undefined;
  let drafts = 0, eligible = 0, advanced = 0;

  while (true) {
    const rows = await fetchScoredRows(states, "draft", { afterId, limit: pageSize });
    if (rows.length === 0) break;
    drafts += rows.length;
    for (const r of rows) {
      const s = scoreTemple(toReviewScoreInput(r));
      if (!s.machinePass) continue;
      eligible++;
      if (!apply) continue;
      const updated = await adminCatalogService.updateTemple(
        r.slug,
        { status: "ready_for_editorial_review" } as any,
        { role: "administrator" },
      );
      if (updated) advanced++;
    }
    afterId = rows[rows.length - 1].id;
    if (rows.length < pageSize) break;
  }

  return { drafts, eligible, advanced };
}

import { getDb } from "@/lib/db";
import { dossierSchema } from "@/lib/domain/dossier";
import * as repository from "@/lib/repositories/dossier";

export class DossierError extends Error {
  constructor(
    public status: 404 | 412 | 422,
    message: string,
  ) {
    super(message);
  }
}

function change(
  id: string,
  expected: number,
  actor: string,
  action: "save" | "review" | "publish" | "unpublish",
  draft?: unknown,
) {
  return getDb()
    .transaction()
    .execute(async (tx) => {
      const current = await repository.lockDossier(tx, id, action === "save");
      if (!current) throw new DossierError(404, "Unknown place or dossier");
      if (current.revision !== expected)
        throw new DossierError(412, "Dossier has changed");
      const next = current.revision + 1;
      if (action === "save") {
        if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
          throw new DossierError(422, "Expected a draft object");
        }
        await repository.writeDraft(tx, id, actor, draft);
        return next;
      }
      if (action === "review") {
        if (
          !current.edited_by ||
          (current.flagship && current.edited_by === actor.toLowerCase())
        ) {
          throw new DossierError(
            422,
            "Flagship review requires an independent reviewer and a saved edit",
          );
        }
        await repository.markReviewed(tx, id, actor);
        return next;
      }
      if (action === "publish") {
        if (
          current.status !== "review" ||
          !current.reviewed_by ||
          !current.edited_by ||
          (current.flagship &&
            (current.edited_by === current.reviewed_by ||
              current.edited_by === actor.toLowerCase()))
        ) {
          throw new DossierError(
            422,
            "Review and separation of duties required",
          );
        }
        const snapshot = dossierSchema.safeParse(current.draft);
        if (!snapshot.success)
          throw new DossierError(
            422,
            "Every claim needs a kind and citation. Check dossier fields.",
          );
        const visit = snapshot.data.visit;
        const now = Date.now();
        if (
          visit &&
          (Date.parse(visit.verified_at) > now ||
            Date.parse(visit.expires_at) <= now)
        ) {
          throw new DossierError(
            422,
            "Visit information needs current verification",
          );
        }
        await repository.projectDossier(tx, id, next, actor, snapshot.data);
      } else if (!(await repository.removeProjection(tx, id))) {
        throw new DossierError(404, "No public dossier");
      }
      await repository.recordPublication(tx, id, next, actor, action);
      return next;
    });
}

export function saveDraft(
  id: string,
  expected: number,
  actor: string,
  draft: unknown,
) {
  return change(id, expected, actor, "save", draft);
}
export function reviewDossier(id: string, expected: number, actor: string) {
  return change(id, expected, actor, "review");
}
export function publishDossier(id: string, expected: number, actor: string) {
  return change(id, expected, actor, "publish");
}
export function unpublishDossier(id: string, expected: number, actor: string) {
  return change(id, expected, actor, "unpublish");
}

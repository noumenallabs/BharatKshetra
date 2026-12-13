import { sql, type Transaction } from "kysely";
import type { DB } from "@/lib/db";
import type { DossierSnapshot } from "@/lib/domain/dossier";

interface DraftRow {
  draft: unknown;
  revision: number;
  status: "draft" | "review";
  flagship: boolean;
  edited_by: string | null;
  reviewed_by: string | null;
}

type Tx = Transaction<DB>;

export async function lockDossier(tx: Tx, id: string, create: boolean) {
  if (create) {
    await sql`INSERT INTO dossiers(place_id) SELECT id FROM places WHERE id=${id}
      ON CONFLICT DO NOTHING`.execute(tx);
  }
  return (
    await sql<DraftRow>`SELECT * FROM dossiers WHERE place_id=${id} FOR UPDATE`.execute(
      tx,
    )
  ).rows[0];
}

export async function writeDraft(
  tx: Tx,
  id: string,
  actor: string,
  draft: object,
) {
  await sql`UPDATE dossiers SET draft=${JSON.stringify(draft)}::jsonb, revision=revision+1,
    status='draft', edited_by=${actor}, reviewed_by=NULL WHERE place_id=${id}`.execute(
    tx,
  );
}

export async function markReviewed(tx: Tx, id: string, actor: string) {
  await sql`UPDATE dossiers SET status='review', reviewed_by=${actor},
    revision=revision+1 WHERE place_id=${id}`.execute(tx);
}

export async function projectDossier(
  tx: Tx,
  id: string,
  revision: number,
  actor: string,
  snapshot: DossierSnapshot,
) {
  await sql`WITH published AS (
    INSERT INTO dossier_revisions(place_id,revision,snapshot,published_by)
      VALUES (${id},${revision},${JSON.stringify(snapshot)}::jsonb,${actor})
      RETURNING place_id,revision,snapshot,published_at
    )
    INSERT INTO public_dossiers SELECT * FROM published
      ON CONFLICT (place_id) DO UPDATE SET revision=excluded.revision,
        snapshot=excluded.snapshot,published_at=excluded.published_at`.execute(
    tx,
  );
}

export async function removeProjection(tx: Tx, id: string) {
  return (
    await sql`DELETE FROM public_dossiers WHERE place_id=${id}`.execute(tx)
  ).numAffectedRows;
}

export async function recordPublication(
  tx: Tx,
  id: string,
  revision: number,
  actor: string,
  action: "publish" | "unpublish",
) {
  await sql`UPDATE dossiers SET revision=${revision},status='draft',reviewed_by=NULL WHERE place_id=${id}`.execute(
    tx,
  );
  await sql`UPDATE catalog_version SET version=version+1 WHERE singleton`.execute(
    tx,
  );
  await sql`INSERT INTO audit_events(id,actor_id,action,entity_type,entity_id,request_id,success,diff)
    VALUES (gen_random_uuid(),${actor},${action},'dossier',${id},gen_random_uuid(),true,
      jsonb_build_object('revision',${revision}::integer))`.execute(tx);
  await sql`INSERT INTO background_jobs(id,job_type,payload)
    VALUES (gen_random_uuid(),'cdn:invalidate',${JSON.stringify({ placeId: id, revision, action })}::jsonb)`.execute(
    tx,
  );
}

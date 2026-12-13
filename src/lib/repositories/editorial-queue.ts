import { sql } from "kysely";
import { getDb } from "@/lib/db";

export async function listPlaces(query: string, page: number) {
  const rows = await sql<{
    id: string;
    primary_name: string;
    slug: string;
    state_slug: string;
    status: string;
    revision: number;
    published: boolean;
  }>`
    SELECT p.id,p.primary_name,p.slug,p.state_slug,coalesce(d.status,'new') AS status,
       coalesce(d.revision,0) AS revision, pd.place_id IS NOT NULL AS published
    FROM places p LEFT JOIN dossiers d ON d.place_id=p.id LEFT JOIN public_dossiers pd ON pd.place_id=p.id
    WHERE p.status='active' AND strpos(lower(p.primary_name),lower(${query})) > 0
    ORDER BY p.primary_name,p.id LIMIT 26 OFFSET ${25 * (page - 1)}`.execute(
    getDb(),
  );
  return rows.rows;
}

export async function readDossier(id: string) {
  return (
    await sql<{
      id: string;
      primary_name: string;
      draft: unknown;
      revision: number;
      status: string;
      published: boolean;
    }>`
    SELECT p.id,p.primary_name,d.draft,coalesce(d.revision,0) AS revision,coalesce(d.status,'new') AS status,
      pd.place_id IS NOT NULL AS published FROM places p LEFT JOIN dossiers d ON d.place_id=p.id
      LEFT JOIN public_dossiers pd ON pd.place_id=p.id WHERE p.id=${id} AND p.status='active'`.execute(
      getDb(),
    )
  ).rows[0];
}

export async function listReports() {
  return (
    await sql<{
      id: string;
      name: string;
      place_id: string | null;
      body: string;
      category: string;
      source_url: string | null;
    }>`
    SELECT c.id,coalesce(p.primary_name,c.reported_name,'Unidentified place') AS name,c.place_id,
      c.suggested_correction AS body,c.field AS category,c.source_url
    FROM correction_submissions c LEFT JOIN places p ON p.id=c.place_id
    WHERE c.status IN ('new','pending','submitted') ORDER BY c.created_at,c.id LIMIT 50`.execute(
      getDb(),
    )
  ).rows;
}

export async function listSuggestions() {
  return (
    await sql<{
      id: string;
      name: string;
      place_id: string | null;
      body: string;
      category: string;
      source_url: string;
    }>`
    SELECT s.id,coalesce(p.primary_name,s.source_name) AS name,s.place_id,s.body,s.kind AS category,s.source_url
    FROM suggested_claims s LEFT JOIN places p ON p.id=s.place_id
    WHERE s.status='draft' ORDER BY s.created_at,s.id LIMIT 50`.execute(getDb())
  ).rows;
}

export async function moderate(
  action: "withdraw" | "dismiss" | "reject",
  id: string,
  actor: string,
) {
  return getDb()
    .transaction()
    .execute(async (tx) => {
      const statements = {
        withdraw: sql`UPDATE places SET status='withdrawn',updated_at=now() WHERE id=${id} AND status='active'`,
        dismiss: sql`UPDATE correction_submissions SET status='rejected' WHERE id=${id} AND status IN ('new','pending','submitted')`,
        reject: sql`UPDATE suggested_claims SET status='rejected' WHERE id=${id} AND status='draft'`,
      };
      if ((await statements[action].execute(tx)).numAffectedRows !== BigInt(1))
        return false;
      const kind = {
        withdraw: "place",
        dismiss: "correction",
        reject: "suggestion",
      }[action];
      await sql`INSERT INTO audit_events(id,actor_id,action,entity_type,entity_id,request_id,success)
      VALUES(gen_random_uuid(),${actor},${action},${kind},${id},gen_random_uuid(),true)`.execute(
        tx,
      );
      return true;
    });
}

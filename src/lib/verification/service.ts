import { sql } from "kysely";
import { z } from "zod";
import { getDb } from "../db";
import { payloadChecksum } from "../ingest/idempotency";

// The existing harness calls this identifier templeId. It now points to the
// registry and accepts only findings backed by independently reviewable URLs.
const findingSchema = z.object({
  templeId: z.uuid(),
  kind: z.enum(["citation","contradiction"]),
  text: z.string().trim().min(10).max(2000),
  sourceUrl: z.httpUrl(),
});

export const verificationService = {
  async getVerificationQueue({limit,stateSlug}:{limit:number; stateSlug?:string}) {
    const result=await sql`SELECT p.id AS "templeId", p.slug, p.primary_name AS name,
      p.state_slug AS "stateSlug", p.district_slug AS "districtSlug", p.source_url AS "sourceUrl"
      FROM public_places p LEFT JOIN public_dossiers d ON d.place_id=p.id
      WHERE d.place_id IS NULL AND ${stateSlug ? sql`p.state_slug=${stateSlug}` : sql`true`}
        AND NOT EXISTS (SELECT FROM suggested_claims s WHERE s.place_id=p.id AND s.status='draft')
      ORDER BY p.slug LIMIT ${z.number().int().min(1).max(1000).parse(limit)}`.execute(getDb());
    return result.rows;
  },
  async applyFindings(agent: string, findings: unknown[]) {
    const source = z.string().trim().min(1).max(100).parse(agent);
    const rejected: {templeId:string; error:string}[] = [];
    let applied=0;
    for (const input of findings) {
      const parsed=findingSchema.safeParse(input);
      if (!parsed.success) {
        rejected.push({templeId:String((input as {templeId?: unknown})?.templeId ?? "?"), error:parsed.error.message});
        continue;
      }
      const {templeId, kind, text, sourceUrl}=parsed.data;
      const fingerprint=payloadChecksum([templeId, kind, text, sourceUrl]);
      const result=await sql<{available:boolean, inserted:boolean}>`WITH target AS (
          SELECT id FROM public_places WHERE id=${templeId}
        ), added AS (
          INSERT INTO suggested_claims (place_id,source_name,source_url,kind,body,fingerprint)
          SELECT id,${source},${sourceUrl},${kind},${text},${fingerprint} FROM target
          ON CONFLICT DO NOTHING RETURNING id
        ) SELECT EXISTS(SELECT FROM target) AS available, EXISTS(SELECT FROM added) AS inserted`.execute(getDb());
      if (!result.rows[0].available) rejected.push({templeId,error:"Unknown or withdrawn place"});
      if (result.rows[0].inserted) applied++;
    }
    return {applied,rejected};
  },
  async getStats() {
    return (await sql`SELECT status,kind,count(*)::int AS count FROM suggested_claims
      GROUP BY status,kind ORDER BY status,kind`.execute(getDb())).rows;
  },
};

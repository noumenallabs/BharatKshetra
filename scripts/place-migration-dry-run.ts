import { closeDb, getDb, sql, type DB } from "../src/lib/db";
import type { Transaction } from "kysely";

// This rehearsal deliberately has no commit mode. It keeps source rows intact,
// preserves IDs, and holds every unreviewed place outside the public projection.
export async function stageLegacy(tx: Transaction<DB>) {
  await sql`CREATE TEMP TABLE IF NOT EXISTS migration_input ON COMMIT DROP AS
    SELECT t.*, s.slug AS state_slug, d.slug AS district_slug,
      count(*) OVER (PARTITION BY t.canonical_slug) AS slug_count
    FROM temples t JOIN states s ON s.id=t.state_id JOIN districts d ON d.id=t.district_id
    WHERE d.state_id=t.state_id AND t.latitude BETWEEN -90 AND 90
      AND t.longitude BETWEEN -180 AND 180 AND btrim(t.canonical_slug)<>'' AND btrim(t.name_en)<>''`.execute(
    tx,
  );
  const places =
    await sql`INSERT INTO places(id,slug,primary_name,geom,state_slug,district_slug,source_name,status)
    SELECT id, canonical_slug, name_en, ST_SetSRID(ST_Point(longitude,latitude),4326),state_slug,district_slug,
      'Legacy registry', 'withdrawn' FROM migration_input WHERE slug_count=1
    ON CONFLICT DO NOTHING`.execute(tx);
  await sql`INSERT INTO place_external_ids(place_id,connector_id,external_id)
    SELECT t.id,'legacy',t.id::text FROM migration_input t JOIN places p ON p.id=t.id AND p.slug=t.canonical_slug
    WHERE p.source_name='Legacy registry' ON CONFLICT DO NOTHING`.execute(tx);
  await sql`INSERT INTO place_names(place_id,locale,script,text,kind,source_name)
    SELECT t.id,n.locale,n.script,n.name,'primary','Legacy registry' FROM migration_input t
    JOIN place_external_ids e ON e.place_id=t.id AND e.connector_id='legacy'
    CROSS JOIN LATERAL (VALUES ('en','Latn',t.name_en),('te','Telu',t.name_te)) n(locale,script,name)
    WHERE btrim(n.name)<>'' ON CONFLICT DO NOTHING`.execute(tx);
  await sql`INSERT INTO place_external_ids(place_id,connector_id,external_id)
    SELECT x.temple_id,'legacy:'||x.authority,x.identifier_value FROM external_identifiers x
    JOIN place_external_ids e ON e.place_id=x.temple_id AND e.connector_id='legacy'
    ON CONFLICT DO NOTHING`.execute(tx);
  const drafts = await sql`INSERT INTO dossiers(place_id,flagship,draft)
    SELECT t.id,t.prominence='flagship', jsonb_build_object('summary',t.summary_en,
      'claims',COALESCE((SELECT jsonb_agg(jsonb_build_object('kind',c.kind,'text',c.text,'citations','[]'::jsonb)
      ORDER BY c.display_order,c.id) FROM temple_claims c WHERE c.temple_id=t.id),'[]'::jsonb))
    FROM migration_input t JOIN place_external_ids e ON e.place_id=t.id AND e.connector_id='legacy'
    WHERE t.evidence_tier='governed' ON CONFLICT DO NOTHING`.execute(tx);
  const diff = await sql<{
    legacy_count: number;
    unresolved: number;
    public_places: number;
    public_dossiers: number;
  }>`SELECT (SELECT count(*) FROM temples) AS legacy_count,
    (SELECT count(*) FROM temples t WHERE NOT EXISTS (SELECT 1 FROM place_external_ids e
      WHERE e.connector_id='legacy' AND e.place_id=t.id)) AS unresolved,
    (SELECT count(*) FROM public_places) AS public_places,
    (SELECT count(*) FROM public_dossiers) AS public_dossiers`.execute(tx);
  return {
    ...diff.rows[0],
    placesAdded: Number(places.numAffectedRows),
    draftsAdded: Number(drafts.numAffectedRows),
  };
}

async function rehearse() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.search ||
    !/_(test|rehearsal)$/.test(url.pathname) ||
    process.env.NODE_ENV === "production"
  ) {
    throw new Error(
      "Use a loopback database ending in _test or _rehearsal, without URL options",
    );
  }
  const rollback = new Error("Rehearsal complete");
  try {
    await getDb()
      .transaction()
      .execute(async (tx) => {
        const first = await stageLegacy(tx);
        const repeat = await stageLegacy(tx);
        console.table({ first, repeat });
        if (repeat.placesAdded || repeat.draftsAdded)
          throw new Error("Non-idempotent conversion");
        throw rollback;
      });
  } catch (error) {
    if (error !== rollback) throw error;
    console.log("Rehearsal rolled back");
  }
}

if (process.argv[1]?.endsWith("place-migration-dry-run.ts")) {
  rehearse()
    .finally(closeDb)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}

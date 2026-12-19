import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

/**
 * Migration v016: Immutable unaccent wrapper and GIN trigram indexes for search.
 *
 * PostgreSQL's built-in `unaccent(text)` is marked STABLE because it depends on
 * `search_path` to resolve the dictionary, which prevents it from being used in
 * index expressions. Wrapping `public.unaccent('public.unaccent', $1)` in an
 * IMMUTABLE SQL function allows GIN `gin_trgm_ops` expression indexes on
 * normalized temple names, localities, and alternate names.
 */
export async function up(db: Kysely<DB>): Promise<void> {
  await sql`
    CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
      RETURNS text
      LANGUAGE sql
      IMMUTABLE
      PARALLEL SAFE
      STRICT
    AS $$
      SELECT public.unaccent('public.unaccent', $1)
    $$;
  `.execute(db);

  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_name_unaccent_trgm
      ON temples USING GIN (immutable_unaccent(name_en) gin_trgm_ops)
      WHERE status = 'published';
  `.execute(db);

  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_locality_unaccent_trgm
      ON temples USING GIN (immutable_unaccent(locality_en) gin_trgm_ops)
      WHERE status = 'published';
  `.execute(db);

  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_name_te_trgm
      ON temples USING GIN (name_te gin_trgm_ops)
      WHERE status = 'published';
  `.execute(db);

  await sql`
    CREATE INDEX IF NOT EXISTS idx_temple_names_text_unaccent_trgm
      ON temple_names USING GIN (immutable_unaccent(text) gin_trgm_ops);
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`DROP INDEX IF EXISTS idx_temple_names_text_unaccent_trgm`.execute(
    db,
  );
  await sql`DROP INDEX IF EXISTS idx_temples_name_te_trgm`.execute(db);
  await sql`DROP INDEX IF EXISTS idx_temples_locality_unaccent_trgm`.execute(
    db,
  );
  await sql`DROP INDEX IF EXISTS idx_temples_name_unaccent_trgm`.execute(db);
  await sql`DROP FUNCTION IF EXISTS public.immutable_unaccent(text)`.execute(
    db,
  );
}

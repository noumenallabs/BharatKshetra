import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

/**
 * Migration v019: Add pan-India `name_local` and `name_local_lang` columns to
 * `temples`, index `name_local` with a partial GIN trigram index for published
 * temples, update `bk_sync_place` to sync local-script names with BCP-47 locale
 * and ISO 15924 script into `place_names`, and backfill existing `name_te` rows.
 */
export async function up(db: Kysely<DB>): Promise<void> {
  await sql`
    ALTER TABLE temples
      ADD COLUMN IF NOT EXISTS name_local TEXT,
      ADD COLUMN IF NOT EXISTS name_local_lang VARCHAR(16);
  `.execute(db);

  await sql`
    CREATE OR REPLACE FUNCTION bk_lang_to_script(lang text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE lower(split_part(btrim(coalesce(lang, '')), '-', 1))
        WHEN 'te' THEN 'Telu'
        WHEN 'hi' THEN 'Deva'
        WHEN 'mr' THEN 'Deva'
        WHEN 'kok' THEN 'Deva'
        WHEN 'ne' THEN 'Deva'
        WHEN 'sa' THEN 'Deva'
        WHEN 'doi' THEN 'Deva'
        WHEN 'ta' THEN 'Taml'
        WHEN 'ml' THEN 'Mlym'
        WHEN 'kn' THEN 'Knda'
        WHEN 'bn' THEN 'Beng'
        WHEN 'as' THEN 'Beng'
        WHEN 'gu' THEN 'Gujr'
        WHEN 'or' THEN 'Orya'
        WHEN 'pa' THEN 'Guru'
        WHEN 'mni' THEN 'Mtei'
        WHEN 'ur' THEN 'Arab'
        WHEN 'ks' THEN 'Arab'
        WHEN 'bo' THEN 'Tibt'
        WHEN 'en' THEN 'Latn'
        ELSE 'Zyyy'
      END
    $$;

    CREATE OR REPLACE FUNCTION bk_sync_place(tid uuid) RETURNS void LANGUAGE plpgsql AS $$
    DECLARE
      t record;
      want_slug text;
    BEGIN
      SELECT tm.id, tm.canonical_slug, tm.name_en, tm.name_te, tm.name_local, tm.name_local_lang,
             tm.status, tm.latitude, tm.longitude, tm.point_accuracy,
             st.slug AS state_slug, d.slug AS district_slug,
             s.title AS source_title, s.url AS source_url,
             (SELECT tr.slug FROM temple_traditions x JOIN traditions tr ON tr.id = x.tradition_id
               WHERE x.temple_id = tm.id ORDER BY x.is_primary DESC, tr.slug LIMIT 1) AS tradition,
             (SELECT se.slug FROM temple_settings y JOIN settings se ON se.id = y.setting_id
               WHERE y.temple_id = tm.id ORDER BY se.slug LIMIT 1) AS setting
        INTO t
        FROM temples tm
        JOIN states st ON st.id = tm.state_id
        LEFT JOIN districts d ON d.id = tm.district_id
        LEFT JOIN sources s ON s.id = tm.location_source_id
       WHERE tm.id = tid;
      IF NOT FOUND OR t.latitude IS NULL OR t.longitude IS NULL THEN
        RETURN;
      END IF;

      want_slug := t.canonical_slug;
      IF EXISTS (SELECT 1 FROM places WHERE slug = want_slug AND id <> t.id) THEN
        want_slug := want_slug || '-' || t.state_slug;
      END IF;

      INSERT INTO places (id, slug, primary_name, geom, accuracy, state_slug, district_slug,
                          tradition, setting, source_name, source_url, source_license, updated_at, status)
      VALUES (
        t.id, want_slug, t.name_en, ST_SetSRID(ST_MakePoint(t.longitude, t.latitude), 4326),
        CASE WHEN t.point_accuracy IN ('verified', 'approximate') THEN t.point_accuracy ELSE 'unverified' END,
        t.state_slug, t.district_slug, t.tradition, t.setting,
        COALESCE(NULLIF(btrim(t.source_title), ''), 'Legacy registry'),
        CASE WHEN t.source_url ~* '^https?://[^/[:space:]]+' THEN t.source_url END,
        CASE WHEN t.source_url ~* '^https?://[^/[:space:]]+' THEN bk_source_license(t.source_url) END,
        now(),
        CASE WHEN t.status = 'published' AND t.source_url ~* '^https?://[^/[:space:]]+'
             THEN 'active' ELSE 'withdrawn' END
      )
      ON CONFLICT (id) DO UPDATE SET
        slug = excluded.slug, primary_name = excluded.primary_name, geom = excluded.geom,
        accuracy = excluded.accuracy, state_slug = excluded.state_slug,
        district_slug = excluded.district_slug, tradition = excluded.tradition,
        setting = excluded.setting, source_name = excluded.source_name,
        source_url = excluded.source_url, source_license = excluded.source_license,
        updated_at = excluded.updated_at, status = excluded.status
      WHERE places.status <> 'merged'
        AND (places.slug, places.primary_name, places.geom, places.accuracy, places.state_slug,
             places.district_slug, places.tradition, places.setting, places.source_name,
             places.source_url, places.source_license, places.status)
        IS DISTINCT FROM
            (excluded.slug, excluded.primary_name, excluded.geom, excluded.accuracy, excluded.state_slug,
             excluded.district_slug, excluded.tradition, excluded.setting, excluded.source_name,
             excluded.source_url, excluded.source_license, excluded.status);

      DELETE FROM place_names WHERE place_id = t.id AND source_name = 'Legacy registry';
      INSERT INTO place_names (place_id, locale, script, text, kind, source_name)
        SELECT t.id, n.locale, n.script, n.name, 'primary', 'Legacy registry'
          FROM (
            VALUES
              ('en', 'Latn', t.name_en),
              ('te', 'Telu', t.name_te),
              (
                COALESCE(NULLIF(btrim(t.name_local_lang), ''), 'und'),
                bk_lang_to_script(t.name_local_lang),
                t.name_local
              )
          ) AS n(locale, script, name)
         WHERE btrim(coalesce(n.name, '')) <> ''
        ON CONFLICT DO NOTHING;

      INSERT INTO place_external_ids (place_id, connector_id, external_id)
        VALUES (t.id, 'legacy', t.id::text) ON CONFLICT DO NOTHING;
      INSERT INTO place_external_ids (place_id, connector_id, external_id)
        SELECT t.id, 'legacy:' || x.authority, x.identifier_value
          FROM external_identifiers x WHERE x.temple_id = t.id
        ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO place_sync_errors (temple_id, error) VALUES (tid, SQLERRM);
    END;
    $$;
  `.execute(db);

  await sql`
    UPDATE temples
       SET name_local = name_te,
           name_local_lang = 'te'
     WHERE name_te IS NOT NULL
       AND btrim(name_te) <> ''
       AND name_local IS NULL;
  `.execute(db);

  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_name_local_trgm
      ON temples USING GIN (name_local gin_trgm_ops)
      WHERE status = 'published';
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`DROP INDEX IF EXISTS idx_temples_name_local_trgm`.execute(db);

  await sql`
    CREATE OR REPLACE FUNCTION bk_sync_place(tid uuid) RETURNS void LANGUAGE plpgsql AS $$
    DECLARE
      t record;
      want_slug text;
    BEGIN
      SELECT tm.id, tm.canonical_slug, tm.name_en, tm.name_te, tm.status, tm.latitude, tm.longitude,
             tm.point_accuracy, st.slug AS state_slug, d.slug AS district_slug,
             s.title AS source_title, s.url AS source_url,
             (SELECT tr.slug FROM temple_traditions x JOIN traditions tr ON tr.id = x.tradition_id
               WHERE x.temple_id = tm.id ORDER BY x.is_primary DESC, tr.slug LIMIT 1) AS tradition,
             (SELECT se.slug FROM temple_settings y JOIN settings se ON se.id = y.setting_id
               WHERE y.temple_id = tm.id ORDER BY se.slug LIMIT 1) AS setting
        INTO t
        FROM temples tm
        JOIN states st ON st.id = tm.state_id
        LEFT JOIN districts d ON d.id = tm.district_id
        LEFT JOIN sources s ON s.id = tm.location_source_id
       WHERE tm.id = tid;
      IF NOT FOUND OR t.latitude IS NULL OR t.longitude IS NULL THEN
        RETURN;
      END IF;

      want_slug := t.canonical_slug;
      IF EXISTS (SELECT 1 FROM places WHERE slug = want_slug AND id <> t.id) THEN
        want_slug := want_slug || '-' || t.state_slug;
      END IF;

      INSERT INTO places (id, slug, primary_name, geom, accuracy, state_slug, district_slug,
                          tradition, setting, source_name, source_url, source_license, updated_at, status)
      VALUES (
        t.id, want_slug, t.name_en, ST_SetSRID(ST_MakePoint(t.longitude, t.latitude), 4326),
        CASE WHEN t.point_accuracy IN ('verified', 'approximate') THEN t.point_accuracy ELSE 'unverified' END,
        t.state_slug, t.district_slug, t.tradition, t.setting,
        COALESCE(NULLIF(btrim(t.source_title), ''), 'Legacy registry'),
        CASE WHEN t.source_url ~* '^https?://[^/[:space:]]+' THEN t.source_url END,
        CASE WHEN t.source_url ~* '^https?://[^/[:space:]]+' THEN bk_source_license(t.source_url) END,
        now(),
        CASE WHEN t.status = 'published' AND t.source_url ~* '^https?://[^/[:space:]]+'
             THEN 'active' ELSE 'withdrawn' END
      )
      ON CONFLICT (id) DO UPDATE SET
        slug = excluded.slug, primary_name = excluded.primary_name, geom = excluded.geom,
        accuracy = excluded.accuracy, state_slug = excluded.state_slug,
        district_slug = excluded.district_slug, tradition = excluded.tradition,
        setting = excluded.setting, source_name = excluded.source_name,
        source_url = excluded.source_url, source_license = excluded.source_license,
        updated_at = excluded.updated_at, status = excluded.status
      WHERE places.status <> 'merged'
        AND (places.slug, places.primary_name, places.geom, places.accuracy, places.state_slug,
             places.district_slug, places.tradition, places.setting, places.source_name,
             places.source_url, places.source_license, places.status)
        IS DISTINCT FROM
            (excluded.slug, excluded.primary_name, excluded.geom, excluded.accuracy, excluded.state_slug,
             excluded.district_slug, excluded.tradition, excluded.setting, excluded.source_name,
             excluded.source_url, excluded.source_license, excluded.status);

      DELETE FROM place_names WHERE place_id = t.id AND source_name = 'Legacy registry';
      INSERT INTO place_names (place_id, locale, script, text, kind, source_name)
        SELECT t.id, n.locale, n.script, n.name, 'primary', 'Legacy registry'
          FROM (VALUES ('en', 'Latn', t.name_en), ('te', 'Telu', t.name_te)) AS n(locale, script, name)
         WHERE btrim(coalesce(n.name, '')) <> ''
        ON CONFLICT DO NOTHING;

      INSERT INTO place_external_ids (place_id, connector_id, external_id)
        VALUES (t.id, 'legacy', t.id::text) ON CONFLICT DO NOTHING;
      INSERT INTO place_external_ids (place_id, connector_id, external_id)
        SELECT t.id, 'legacy:' || x.authority, x.identifier_value
          FROM external_identifiers x WHERE x.temple_id = t.id
        ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO place_sync_errors (temple_id, error) VALUES (tid, SQLERRM);
    END;
    $$;

    DROP FUNCTION IF EXISTS bk_lang_to_script(text);
  `.execute(db);

  await sql`
    ALTER TABLE temples
      DROP COLUMN IF EXISTS name_local_lang,
      DROP COLUMN IF EXISTS name_local;
  `.execute(db);
}

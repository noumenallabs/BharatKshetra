import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

// Step 2 of the place/dossier model: carry every legacy temple into `places`
// and keep it in sync while the legacy tables are still written to.
//
// - Published temples with a source URL become `active`, so the v009 trigger
//   projects them into `public_places`; everything else is `withdrawn`.
// - IDs and slugs are preserved; names and external IDs come across.
// - The license is derived from the source host. Sites with no stated license
//   are recorded as facts cited (name and location), no content reused.
// - Dossiers are not created: no legacy claim is approved for public display
//   today, and a published dossier needs at least one cited claim.
// - A sync failure is logged to place_sync_errors instead of blocking the
//   legacy write that triggered it.
//
// It also repairs launch temples whose location source was deleted by an old
// seed bug, attributing them to the launch gazetteer record below.

export const LAUNCH_GAZETTEER_SOURCE_ID =
  "6b1f0c2e-3d4a-5b6c-8d7e-9f0a1b2c3d4e";

export async function up(db: Kysely<DB>) {
  await sql`
    CREATE TABLE place_sync_errors (
      temple_id uuid NOT NULL, error text NOT NULL, at timestamptz NOT NULL DEFAULT now()
    );

    CREATE FUNCTION bk_source_license(url text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE
        WHEN url ~* '^https?://([a-z0-9-]+\\.)?openstreetmap\\.org/' THEN 'ODbL-1.0'
        WHEN url ~* '^https?://(www\\.)?wikidata\\.org/' THEN 'CC0-1.0'
        WHEN url ~* '^https?://[a-z-]+\\.(m\\.)?wikipedia\\.org/' THEN 'CC BY-SA 4.0'
        WHEN url ~* '^https?://bharat-kshetra\\.vercel\\.app/' THEN 'Bharat Kshetra editorial'
        ELSE 'Facts cited (name, location); no content reused'
      END
    $$;

    CREATE FUNCTION bk_sync_place(tid uuid) RETURNS void LANGUAGE plpgsql AS $$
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

    CREATE FUNCTION bk_sync_place_trigger() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_TABLE_NAME = 'temples' AND TG_OP = 'DELETE' THEN
        -- A deleted temple must not stay public; keep the place, withdrawn.
        UPDATE places SET status = 'withdrawn', updated_at = now()
         WHERE id = OLD.id AND status = 'active';
      ELSIF TG_TABLE_NAME = 'temples' THEN
        PERFORM bk_sync_place(NEW.id);
      ELSE
        PERFORM bk_sync_place(COALESCE(NEW.temple_id, OLD.temple_id));
      END IF;
      RETURN NULL;
    END;
    $$;
    CREATE TRIGGER sync_place AFTER INSERT OR UPDATE OR DELETE ON temples
      FOR EACH ROW EXECUTE FUNCTION bk_sync_place_trigger();
    CREATE TRIGGER sync_place AFTER INSERT OR UPDATE OR DELETE ON temple_traditions
      FOR EACH ROW EXECUTE FUNCTION bk_sync_place_trigger();
    CREATE TRIGGER sync_place AFTER INSERT OR UPDATE OR DELETE ON temple_settings
      FOR EACH ROW EXECUTE FUNCTION bk_sync_place_trigger();

    INSERT INTO sources (id, title, url, type, quality_level, note)
      VALUES ('6b1f0c2e-3d4a-5b6c-8d7e-9f0a1b2c3d4e', 'Bharat Kshetra launch gazetteer',
              'https://bharat-kshetra.vercel.app/methodology', 'official', 'B',
              'Editorially curated launch set; coordinates checked by the editorial team.')
      ON CONFLICT (id) DO NOTHING;
    UPDATE temples SET location_source_id = '6b1f0c2e-3d4a-5b6c-8d7e-9f0a1b2c3d4e'
     WHERE evidence_tier = 'governed'
       AND (location_source_id IS NULL
            OR NOT EXISTS (SELECT 1 FROM sources s WHERE s.id = temples.location_source_id));

    SELECT bk_sync_place(id) FROM temples;
  `.execute(db);
}

export async function down(db: Kysely<DB>) {
  await sql`
    DROP TRIGGER IF EXISTS sync_place ON temple_settings;
    DROP TRIGGER IF EXISTS sync_place ON temple_traditions;
    DROP TRIGGER IF EXISTS sync_place ON temples;
    DROP FUNCTION IF EXISTS bk_sync_place_trigger();
    DROP FUNCTION IF EXISTS bk_sync_place(uuid);
    DROP FUNCTION IF EXISTS bk_source_license(text);
    DELETE FROM public_places WHERE id IN (SELECT place_id FROM place_external_ids WHERE connector_id = 'legacy');
    DELETE FROM place_names WHERE source_name = 'Legacy registry';
    DELETE FROM place_external_ids WHERE place_id IN (SELECT place_id FROM place_external_ids WHERE connector_id = 'legacy');
    DELETE FROM places p WHERE NOT EXISTS (SELECT 1 FROM place_external_ids e WHERE e.place_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM dossiers d WHERE d.place_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM place_names n WHERE n.place_id = p.id);
    DROP TABLE IF EXISTS place_sync_errors;
  `.execute(db);
}

import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

// Additive only. Rehearse legacy conversion separately on an isolated restore.
export async function up(db: Kysely<DB>) {
  await sql`
    CREATE TABLE catalog_version (
      singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
      version bigint NOT NULL DEFAULT 1
    );
    INSERT INTO catalog_version DEFAULT VALUES;
    CREATE TABLE places (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug text NOT NULL UNIQUE CHECK (btrim(slug) <> ''),
      primary_name text NOT NULL CHECK (btrim(primary_name) <> ''),
      geom geometry(Point,4326) NOT NULL CHECK (NOT ST_IsEmpty(geom)
        AND ST_X(geom) BETWEEN -180 AND 180 AND ST_Y(geom) BETWEEN -90 AND 90),
      accuracy text NOT NULL DEFAULT 'unverified' CHECK (accuracy IN ('verified','approximate','unverified')),
      state_slug text NOT NULL, district_slug text, tradition text, setting text,
      source_name text NOT NULL CHECK (btrim(source_name) <> ''),
      source_url text, source_license text,
      updated_at timestamptz NOT NULL DEFAULT now(),
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','merged','withdrawn')),
      CHECK (status <> 'active' OR (source_url IS NOT NULL AND source_url ~* '^https?://[^/[:space:]]+'
        AND source_license IS NOT NULL AND btrim(source_license) <> ''))
    );
    CREATE TABLE place_names (
      place_id uuid REFERENCES places(id) NOT NULL, locale text NOT NULL, script text NOT NULL,
      text text NOT NULL, kind text NOT NULL, source_name text NOT NULL,
      PRIMARY KEY (place_id, locale, script, kind, text)
    );
    CREATE TABLE place_external_ids (
      place_id uuid REFERENCES places(id) NOT NULL, connector_id text NOT NULL, external_id text NOT NULL,
      PRIMARY KEY (connector_id, external_id)
    );
    CREATE TABLE public_places AS SELECT id, slug, primary_name, geom, accuracy, state_slug,
      district_slug, tradition, setting, source_name, source_url, source_license, updated_at
      FROM places WITH NO DATA;
    ALTER TABLE public_places ADD PRIMARY KEY (id), ADD UNIQUE (slug),
      ADD FOREIGN KEY (id) REFERENCES places(id);
    CREATE INDEX public_places_geom ON public_places USING gist (geom);
    CREATE INDEX public_places_browse ON public_places (state_slug, district_slug, slug);
    CREATE TABLE dossiers (
      place_id uuid PRIMARY KEY REFERENCES places(id),
      draft jsonb NOT NULL DEFAULT '{"claims":[]}' CHECK (jsonb_typeof(draft) = 'object'),
      revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review')),
      flagship boolean NOT NULL DEFAULT false,
      edited_by uuid, reviewed_by uuid
    );
    CREATE TABLE dossier_revisions (
      place_id uuid NOT NULL REFERENCES dossiers(place_id),
      revision integer NOT NULL CHECK (revision > 0), snapshot jsonb NOT NULL,
      published_by uuid NOT NULL, published_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (place_id, revision)
    );
    CREATE TABLE public_dossiers (
      place_id uuid PRIMARY KEY REFERENCES public_places(id) ON DELETE CASCADE,
      revision integer NOT NULL, snapshot jsonb NOT NULL, published_at timestamptz NOT NULL,
      FOREIGN KEY (place_id,revision) REFERENCES dossier_revisions(place_id,revision)
    );
    CREATE FUNCTION bk_revision_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'Dossier revisions are immutable'; END;
    $$;
    CREATE TRIGGER immutable_revision BEFORE UPDATE OR DELETE ON dossier_revisions
      FOR EACH ROW EXECUTE FUNCTION bk_revision_immutable();

    CREATE FUNCTION bk_project_place() RETURNS trigger LANGUAGE plpgsql
      SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
    BEGIN
      IF NEW.status = 'active' THEN
        INSERT INTO public.public_places (id,slug,primary_name,geom,accuracy,state_slug,district_slug,
          tradition,setting,source_name,source_url,source_license,updated_at)
          VALUES (NEW.id,NEW.slug,NEW.primary_name,NEW.geom,NEW.accuracy,NEW.state_slug,NEW.district_slug,
            NEW.tradition,NEW.setting,NEW.source_name,NEW.source_url,NEW.source_license,now())
          ON CONFLICT (id) DO UPDATE SET slug=excluded.slug, primary_name=excluded.primary_name,
            geom=excluded.geom, accuracy=excluded.accuracy, state_slug=excluded.state_slug,
            district_slug=excluded.district_slug, tradition=excluded.tradition, setting=excluded.setting,
            source_name=excluded.source_name, source_url=excluded.source_url,
            source_license=excluded.source_license, updated_at=excluded.updated_at;
      ELSIF TG_OP='UPDATE' AND OLD.status='active' THEN
        DELETE FROM public.public_places WHERE id=NEW.id;
      ELSE
        RETURN NEW;
      END IF;
      UPDATE public.catalog_version SET version=version+1;
      RETURN NEW;
    END; $$;
    REVOKE ALL ON FUNCTION bk_project_place() FROM PUBLIC;
    CREATE TRIGGER project_place AFTER INSERT OR UPDATE ON places FOR EACH ROW
      EXECUTE FUNCTION bk_project_place();

    DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='bk_public') THEN CREATE ROLE bk_public NOLOGIN; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='bk_admin') THEN CREATE ROLE bk_admin NOLOGIN; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='bk_worker') THEN CREATE ROLE bk_worker NOLOGIN; END IF;
    END $$;
    GRANT USAGE ON SCHEMA public TO bk_public, bk_admin, bk_worker;
    CREATE VIEW public_states AS SELECT id,code,slug,name_en,name_te FROM states WHERE status='active';
    CREATE VIEW public_districts AS SELECT id,state_id,code,slug,name_en,name_te,centroid_lat,centroid_lng
      FROM districts WHERE status='active' AND state_id IN (SELECT id FROM public_states);
    CREATE VIEW public_redirects AS SELECT r.old_slug,s.slug AS state_slug,p.slug FROM slug_redirects r
      JOIN public_places p ON p.id=r.entity_id JOIN states s ON s.id=r.state_id WHERE r.entity_type='temple';
    GRANT SELECT ON public_states, public_districts, public_redirects TO bk_public;
    GRANT SELECT ON public_places, public_dossiers, catalog_version TO bk_public, bk_admin, bk_worker;
    GRANT SELECT, INSERT ON places, place_names, place_external_ids TO bk_worker, bk_admin;
    GRANT UPDATE ON places, place_names, place_external_ids TO bk_admin;
    GRANT SELECT, INSERT, UPDATE ON dossiers TO bk_admin;
    GRANT SELECT, INSERT ON dossier_revisions TO bk_admin;
    GRANT INSERT, UPDATE, DELETE ON public_dossiers TO bk_admin;
    GRANT UPDATE ON catalog_version TO bk_admin;
    GRANT INSERT ON audit_events, background_jobs TO bk_admin;
  `.execute(db);
}

// Rollback drops only what up() created. Roles are left in place: other
// databases on the same cluster may use them, and they own nothing here.
export async function down(db: Kysely<DB>) {
  await sql`
    DROP VIEW IF EXISTS public_redirects, public_districts, public_states;
    DROP TRIGGER IF EXISTS project_place ON places;
    DROP FUNCTION IF EXISTS bk_project_place();
    DROP TABLE IF EXISTS public_dossiers, dossier_revisions, dossiers;
    DROP FUNCTION IF EXISTS bk_revision_immutable() CASCADE;
    DROP TABLE IF EXISTS public_places, place_external_ids, place_names, places, catalog_version;
    REVOKE ALL ON audit_events, background_jobs FROM bk_admin;
  `.execute(db);
}

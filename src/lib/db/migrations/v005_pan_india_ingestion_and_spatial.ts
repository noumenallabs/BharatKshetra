import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // ── 1. Auto-Sync Location Trigger for Temples ─────────────────────────────
  await sql`
    CREATE OR REPLACE FUNCTION fn_temple_sync_location()
    RETURNS trigger AS $$
    BEGIN
      IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
        NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
        IF NEW.altitude_meters IS NOT NULL THEN
          NEW.location_3d := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude, NEW.altitude_meters), 4326);
        ELSE
          NEW.location_3d := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude, 0.0), 4326);
        END IF;
      ELSE
        NEW.location := NULL;
        NEW.location_3d := NULL;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `.execute(db);

  // ── 2. Extend temples Table with Pan-India & Sacred Metadata ──────────────
  await sql`
    ALTER TABLE temples
      ADD COLUMN IF NOT EXISTS parent_temple_id UUID REFERENCES temples(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS shrine_type TEXT DEFAULT 'standalone'
        CHECK (shrine_type IN ('standalone', 'complex_root', 'sub_shrine', 'sacred_compound_feature')),
      ADD COLUMN IF NOT EXISTS era_category TEXT DEFAULT 'ancient'
        CHECK (era_category IN ('ancient', 'medieval', 'pre_modern', 'contemporary_landmark')),
      ADD COLUMN IF NOT EXISTS admission_track TEXT DEFAULT 'heritage_track_a'
        CHECK (admission_track IN ('heritage_track_a', 'contemporary_track_b')),
      ADD COLUMN IF NOT EXISTS altitude_meters NUMERIC(6, 1),
      ADD COLUMN IF NOT EXISTS spatial_environment TEXT DEFAULT 'plains'
        CHECK (spatial_environment IN ('plains', 'coastal_island', 'river_island', 'cave_subterranean', 'rock_cut', 'mountain_summit', 'dense_forest')),
      ADD COLUMN IF NOT EXISTS cultural_regions TEXT[] DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS linguistic_contexts TEXT[] DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS location_3d geometry(PointZ, 4326);
  `.execute(db);

  await sql`
    DROP TRIGGER IF EXISTS trg_temples_sync_location ON temples;
    CREATE TRIGGER trg_temples_sync_location
    BEFORE INSERT OR UPDATE OF latitude, longitude, altitude_meters ON temples
    FOR EACH ROW EXECUTE FUNCTION fn_temple_sync_location();
  `.execute(db);

  // Online Backfill: sync existing locations
  await sql`
    UPDATE temples 
    SET location = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326),
        location_3d = ST_SetSRID(ST_MakePoint(longitude, latitude, coalesce(altitude_meters, 0.0)), 4326)
    WHERE location IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL;
  `.execute(db);

  // ── 3. High-Performance Spatial Indexes ──────────────────────────────────
  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_location_spgist ON temples USING SPGIST (location);
    CREATE INDEX IF NOT EXISTS idx_temples_location_geog ON temples USING GIST ((location::geography)) WITH (fillfactor = 90);
    CREATE INDEX IF NOT EXISTS idx_temples_location_incs ON temples USING GIST ((ST_Transform(location, 7755))) WITH (fillfactor = 90);
    CREATE INDEX IF NOT EXISTS idx_temples_parent ON temples (parent_temple_id);
    CREATE INDEX IF NOT EXISTS idx_temples_era ON temples (era_category);
  `.execute(db);

  // ── 4. Boundary Tessellation Grid ─────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS district_spatial_grid (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      district_id UUID NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
      state_id UUID NOT NULL REFERENCES states(id) ON DELETE CASCADE,
      geometry_cell geometry(Polygon, 4326) NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_district_grid_cell ON district_spatial_grid USING GIST (geometry_cell);
  `.execute(db);

  // ── 5. Raw Ingestion Vault ────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS raw_records (
      id UUID PRIMARY KEY,
      connector_id TEXT NOT NULL,
      external_id TEXT NOT NULL,
      source_url TEXT,
      license TEXT NOT NULL,
      state_slug TEXT,
      h3_res6_index VARCHAR(15),
      claim_check_url TEXT,
      raw_payload JSONB NOT NULL,
      payload_checksum CHAR(64) NOT NULL,
      admission_status TEXT NOT NULL DEFAULT 'pending',
      admission_track TEXT,
      admission_reasons JSONB,
      fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT uq_raw_records_fetch UNIQUE (connector_id, external_id, payload_checksum)
    );
    CREATE INDEX IF NOT EXISTS idx_raw_records_lookup ON raw_records (connector_id, external_id);
    CREATE INDEX IF NOT EXISTS idx_raw_records_h3 ON raw_records (h3_res6_index);
    CREATE INDEX IF NOT EXISTS idx_raw_records_admission ON raw_records (admission_status, state_slug);

    CREATE TABLE IF NOT EXISTS raw_record_evaluations (
      raw_record_id UUID PRIMARY KEY REFERENCES raw_records(id) ON DELETE CASCADE,
      admission_status TEXT NOT NULL DEFAULT 'pending',
      admission_track TEXT,
      admission_reasons JSONB,
      evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    ) WITH (fillfactor = 85);
    CREATE INDEX IF NOT EXISTS idx_evaluations_status ON raw_record_evaluations (admission_status);
  `.execute(db);

  // ── 6. Entity Clusters & Membership Graph ─────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS entity_clusters (
      id UUID PRIMARY KEY,
      canonical_temple_id UUID REFERENCES temples(id) ON DELETE SET NULL,
      cluster_status TEXT NOT NULL DEFAULT 'provisional',
      confidence_score NUMERIC(4,3) NOT NULL DEFAULT 1.000,
      centroid_latitude DOUBLE PRECISION NOT NULL,
      centroid_longitude DOUBLE PRECISION NOT NULL,
      location geometry(Point, 4326),
      resolved_name_en TEXT NOT NULL,
      resolved_by UUID REFERENCES admin_users(id),
      resolved_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_entity_clusters_location ON entity_clusters USING GIST (location);

    CREATE TABLE IF NOT EXISTS entity_cluster_members (
      id UUID PRIMARY KEY,
      cluster_id UUID NOT NULL REFERENCES entity_clusters(id) ON DELETE CASCADE,
      raw_record_id UUID NOT NULL REFERENCES raw_records(id) ON DELETE CASCADE,
      connector_id TEXT NOT NULL,
      external_id TEXT NOT NULL,
      match_method TEXT NOT NULL,
      match_confidence NUMERIC(4,3) NOT NULL,
      is_anchor BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT uq_cluster_member UNIQUE (cluster_id, raw_record_id)
    );
  `.execute(db);

  // ── 7. Distributed Ingest State & Circuit Breakers ────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS ingest_watermarks (
      connector_id TEXT NOT NULL,
      state_slug TEXT NOT NULL DEFAULT 'global',
      watermark_cursor TEXT NOT NULL,
      records_processed BIGINT NOT NULL DEFAULT 0,
      last_success_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      metadata JSONB,
      PRIMARY KEY (connector_id, state_slug)
    );

    CREATE TABLE IF NOT EXISTS circuit_breakers (
      circuit_key TEXT PRIMARY KEY,
      failure_count INT NOT NULL DEFAULT 0,
      state TEXT NOT NULL DEFAULT 'closed',
      last_failure_at TIMESTAMPTZ,
      opened_at TIMESTAMPTZ,
      cooldown_until TIMESTAMPTZ
    );
  `.execute(db);

  // ── 8. SRE Dead Letter Queue (DLQ) ────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS ingest_dead_letters (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      connector_id TEXT NOT NULL,
      external_id TEXT,
      batch_id UUID,
      raw_payload JSONB NOT NULL,
      error_code TEXT NOT NULL,
      error_message TEXT NOT NULL,
      stack_trace TEXT,
      trace_parent TEXT,
      resolved BOOLEAN NOT NULL DEFAULT false,
      resolved_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_dead_letters_unresolved ON ingest_dead_letters (connector_id, error_code) WHERE NOT resolved;
  `.execute(db);

  // ── 9. Sacred Agama Lineages, Deities & Pilgrimage Circuits ───────────────
  await sql`
    CREATE TABLE IF NOT EXISTS sacred_sampradayas (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_sa TEXT,
      tradition_family TEXT NOT NULL,
      description TEXT,
      primary_agamas TEXT[] DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS sacred_deities (
      id TEXT PRIMARY KEY,
      canonical_name_en TEXT NOT NULL,
      canonical_name_sa TEXT,
      tradition_family TEXT NOT NULL,
      iconography_attributes JSONB,
      consort_deity_id TEXT REFERENCES sacred_deities(id)
    );

    CREATE TABLE IF NOT EXISTS temple_circuit_memberships (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
      circuit_key TEXT NOT NULL,
      canonical_sequence_number INT,
      station_name TEXT NOT NULL,
      scriptural_citation TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT uq_temple_circuit UNIQUE (temple_id, circuit_key)
    );
    CREATE INDEX IF NOT EXISTS idx_circuit_memberships ON temple_circuit_memberships (circuit_key, canonical_sequence_number);
  `.execute(db);

  // ── 10. Temple Governance Profiles & Antiquities ──────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS temple_governance_profiles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
      custody_model TEXT NOT NULL,
      controlling_authority_name TEXT NOT NULL,
      statutory_act_reference TEXT,
      statutory_classification TEXT,
      custodian_title TEXT NOT NULL,
      is_living_temple BOOLEAN NOT NULL DEFAULT true,
      amasr_buffer_zone TEXT DEFAULT 'none',
      deity_juristic_name TEXT,
      rti_applicable BOOLEAN NOT NULL DEFAULT false,
      darshan_booking_official_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT uq_temple_governance UNIQUE (temple_id)
    );

    CREATE TABLE IF NOT EXISTS sacred_antiquities_and_idols (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
      deity_identifier TEXT NOT NULL,
      sculpture_category TEXT NOT NULL,
      material TEXT NOT NULL,
      nmma_accession_id TEXT,
      aat_form_vii_reg_no TEXT,
      theft_status TEXT NOT NULL DEFAULT 'in_situ_secure',
      police_crime_number TEXT,
      spatial_privacy_tier TEXT NOT NULL DEFAULT 'public_exact',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_antiquities_vulnerable ON sacred_antiquities_and_idols (spatial_privacy_tier) WHERE spatial_privacy_tier != 'public_exact';
  `.execute(db);

  // ── 11. Edge Gateway Cache Purge Outbox & Trigger ─────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS edge_cache_purge_outbox (
      id BIGSERIAL PRIMARY KEY,
      surrogate_key TEXT NOT NULL,
      purge_scope TEXT NOT NULL DEFAULT 'tag',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      processed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_purge_outbox_unprocessed ON edge_cache_purge_outbox (id) WHERE processed_at IS NULL;

    CREATE OR REPLACE FUNCTION fn_temple_cache_purge_notify()
    RETURNS trigger AS $$
    BEGIN
      INSERT INTO edge_cache_purge_outbox (surrogate_key, purge_scope)
      VALUES 
        (CONCAT('temple:', NEW.canonical_slug), 'tag'),
        (CONCAT('district:', NEW.district_id), 'tag'),
        ('catalog:all', 'tag');
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_temples_cache_purge ON temples;
    CREATE TRIGGER trg_temples_cache_purge
    AFTER INSERT OR UPDATE OR DELETE ON temples
    FOR EACH ROW EXECUTE FUNCTION fn_temple_cache_purge_notify();
  `.execute(db);

  // ── 12. Mobile Edge Delta Sync Changelog ──────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS sync_changelog (
      sequence_id BIGSERIAL PRIMARY KEY,
      pack_key TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id UUID NOT NULL,
      operation TEXT NOT NULL,
      protobuf_payload BYTEA,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_sync_changelog ON sync_changelog (pack_key, sequence_id);
  `.execute(db);

  // ── 13. Search Chunks Table (Vector or Text Fallback) ─────────────────────
  await sql`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
        CREATE EXTENSION IF NOT EXISTS vector;
        CREATE TABLE IF NOT EXISTS search_chunks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
          chunk_type TEXT NOT NULL,
          entity_reference_id UUID,
          language_code VARCHAR(10) NOT NULL DEFAULT 'mul',
          title_text TEXT NOT NULL,
          chunk_content TEXT NOT NULL,
          search_tsv tsvector GENERATED ALWAYS AS (
            to_tsvector('simple', coalesce(title_text, '') || ' ' || coalesce(chunk_content, ''))
          ) STORED,
          embedding vector(1024) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_search_chunks_hnsw_cosine
          ON search_chunks USING hnsw (embedding vector_cosine_ops)
          WITH (m = 16, ef_construction = 64);
        CREATE INDEX IF NOT EXISTS idx_search_chunks_tsv ON search_chunks USING GIN (search_tsv);
      ELSE
        CREATE TABLE IF NOT EXISTS search_chunks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          temple_id UUID NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
          chunk_type TEXT NOT NULL,
          entity_reference_id UUID,
          language_code VARCHAR(10) NOT NULL DEFAULT 'mul',
          title_text TEXT NOT NULL,
          chunk_content TEXT NOT NULL,
          search_tsv tsvector GENERATED ALWAYS AS (
            to_tsvector('simple', coalesce(title_text, '') || ' ' || coalesce(chunk_content, ''))
          ) STORED,
          embedding REAL[],
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idx_search_chunks_tsv ON search_chunks USING GIN (search_tsv);
      END IF;
    END $$;
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await sql`DROP TRIGGER IF EXISTS trg_temples_cache_purge ON temples;`.execute(db);
  await sql`DROP FUNCTION IF EXISTS fn_temple_cache_purge_notify();`.execute(db);
  await sql`DROP TABLE IF EXISTS edge_cache_purge_outbox CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS search_chunks CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS sync_changelog CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS sacred_antiquities_and_idols CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS temple_governance_profiles CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS temple_circuit_memberships CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS sacred_deities CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS sacred_sampradayas CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS ingest_dead_letters CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS circuit_breakers CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS ingest_watermarks CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS entity_cluster_members CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS entity_clusters CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS raw_record_evaluations CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS raw_records CASCADE;`.execute(db);
  await sql`DROP TABLE IF EXISTS district_spatial_grid CASCADE;`.execute(db);
  await sql`DROP TRIGGER IF EXISTS trg_temples_sync_location ON temples;`.execute(db);
  await sql`DROP FUNCTION IF EXISTS fn_temple_sync_location();`.execute(db);
}

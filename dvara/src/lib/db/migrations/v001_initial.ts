import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // Enable extensions
  await sql`CREATE EXTENSION IF NOT EXISTS postgis`.execute(db);
  await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`.execute(db);
  await sql`CREATE EXTENSION IF NOT EXISTS unaccent`.execute(db);
  await sql`CREATE EXTENSION IF NOT EXISTS citext`.execute(db);

  // ── Geography ────────────────────────────────────────────────────────────

  await db.schema
    .createTable("boundary_versions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("entity_type", "text", (col) => col.notNull())
    .addColumn("entity_id", "uuid", (col) => col.notNull())
    .addColumn("source", "text", (col) => col.notNull())
    .addColumn("license", "text", (col) => col.notNull())
    .addColumn("effective_date", "timestamptz", (col) => col.notNull())
    .addColumn("imported_date", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("checksum", "text", (col) => col.notNull())
    .addColumn("simplification_level", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .addColumn("geometry", sql`geometry(Geometry,4326)`)
    .addColumn("simplified_geometry", sql`geometry(Geometry,4326)`)
    .execute();

  await db.schema
    .createTable("states")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("country_code", "text", (col) => col.notNull().defaultTo("IN"))
    .addColumn("code", "text", (col) => col.notNull().unique())
    .addColumn("slug", "text", (col) => col.notNull().unique())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("name_te", "text")
    .addColumn("name_te_status", "text", (col) =>
      col.defaultTo("draft")
    )
    .addColumn("boundary_version_id", "uuid", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull().defaultTo("draft"))
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("districts")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("state_id", "uuid", (col) => col.notNull().references("states.id"))
    .addColumn("code", "text", (col) => col.notNull())
    .addColumn("slug", "text", (col) => col.notNull())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("name_te", "text")
    .addColumn("name_te_status", "text")
    .addColumn("boundary_version_id", "uuid", (col) => col.notNull())
    .addColumn("centroid_lat", "double precision", (col) => col.notNull())
    .addColumn("centroid_lng", "double precision", (col) => col.notNull())
    .addColumn("display_order", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .addColumn("status", "text", (col) => col.notNull().defaultTo("draft"))
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addUniqueConstraint("uq_district_slug", ["state_id", "slug"])
    .execute();

  await sql`
    SELECT AddGeometryColumn('districts', 'geometry', 4326, 'MULTIPOLYGON', 2);
    SELECT AddGeometryColumn('districts', 'simplified_geometry', 4326, 'MULTIPOLYGON', 2);
  `.execute(db);

  // ── Traditions & Settings ────────────────────────────────────────────────

  await db.schema
    .createTable("traditions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("slug", "text", (col) => col.notNull().unique())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_te", "text")
    .execute();

  await db.schema
    .createTable("settings")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("slug", "text", (col) => col.notNull().unique())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_te", "text")
    .addColumn("icon", "text", (col) => col.notNull())
    .execute();

  // ── Sources ──────────────────────────────────────────────────────────────

  await db.schema
    .createTable("sources")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("title", "text", (col) => col.notNull())
    .addColumn("author", "text")
    .addColumn("publication", "text")
    .addColumn("published_year", "integer")
    .addColumn("url", "text")
    .addColumn("type", "text", (col) => col.notNull())
    .addColumn("quality_level", "text", (col) => col.notNull())
    .addColumn("note", "text")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // ── Temples ──────────────────────────────────────────────────────────────

  await db.schema
    .createTable("temples")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("state_id", "uuid", (col) =>
      col.notNull().references("states.id")
    )
    .addColumn("district_id", "uuid", (col) =>
      col.notNull().references("districts.id")
    )
    .addColumn("canonical_slug", "text", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull().defaultTo("draft"))
    .addColumn("prominence", "text", (col) =>
      col.notNull().defaultTo("standard")
    )
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("name_te", "text")
    .addColumn("name_te_status", "text")
    .addColumn("locality_en", "text", (col) => col.notNull())
    .addColumn("locality_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("locality_te", "text")
    .addColumn("locality_te_status", "text")
    .addColumn("summary_en", "text", (col) => col.notNull())
    .addColumn("summary_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("summary_te", "text")
    .addColumn("summary_te_status", "text")
    .addColumn("latitude", "double precision", (col) => col.notNull())
    .addColumn("longitude", "double precision", (col) => col.notNull())
    .addColumn("point_accuracy", "text", (col) =>
      col.notNull().defaultTo("unverified")
    )
    .addColumn("geohash", "text", (col) => col.notNull())
    .addColumn("address_line", "text")
    .addColumn("postal_code", "text")
    .addColumn("location_source_id", "uuid", (col) => col.notNull())
    .addColumn("location_verified_by", "uuid")
    .addColumn("location_verified_at", "timestamptz")
    .addColumn("published_revision_id", "uuid")
    .addColumn("published_at", "timestamptz")
    .addColumn("last_reviewed_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addUniqueConstraint("uq_temple_slug", ["state_id", "canonical_slug"])
    .execute();

  await sql`
    SELECT AddGeometryColumn('temples', 'location', 4326, 'POINT', 2);
  `.execute(db);

  await db.schema
    .createTable("temple_names")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("kind", "text", (col) => col.notNull())
    .addColumn("text", "text", (col) => col.notNull())
    .addColumn("display_order", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .execute();

  // ── Junction tables ──────────────────────────────────────────────────────

  await db.schema
    .createTable("temple_traditions")
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("tradition_id", "uuid", (col) =>
      col.notNull().references("traditions.id")
    )
    .addColumn("is_primary", "boolean", (col) =>
      col.notNull().defaultTo(false)
    )
    .addPrimaryKeyConstraint("pk_temple_traditions", [
      "temple_id",
      "tradition_id",
    ])
    .execute();

  await db.schema
    .createTable("temple_settings")
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("setting_id", "uuid", (col) =>
      col.notNull().references("settings.id")
    )
    .addPrimaryKeyConstraint("pk_temple_settings", [
      "temple_id",
      "setting_id",
    ])
    .execute();

  // ── Claims ───────────────────────────────────────────────────────────────

  await db.schema
    .createTable("temple_claims")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("kind", "text", (col) => col.notNull())
    .addColumn("period_start", "integer")
    .addColumn("period_end", "integer")
    .addColumn("period_label", "text")
    .addColumn("text", "text", (col) => col.notNull())
    .addColumn("confidence", "text", (col) => col.notNull())
    .addColumn("disputed", "boolean", (col) =>
      col.notNull().defaultTo(false)
    )
    .addColumn("dispute_note", "text")
    .addColumn("display_order", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .addColumn("review_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .execute();

  await db.schema
    .createTable("claim_sources")
    .addColumn("claim_id", "uuid", (col) =>
      col.notNull().references("temple_claims.id")
    )
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .addColumn("detail", "text")
    .addPrimaryKeyConstraint("pk_claim_sources", ["claim_id", "source_id"])
    .execute();

  // ── Schedule ─────────────────────────────────────────────────────────────

  await db.schema
    .createTable("temple_schedules")
    .addColumn("temple_id", "uuid", (col) =>
      col.primaryKey().references("temples.id")
    )
    .addColumn("timezone", "text", (col) =>
      col.notNull().defaultTo("Asia/Kolkata")
    )
    .addColumn("notes_en", "text")
    .addColumn("notes_te", "text")
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .addColumn("verification_status", "text", (col) =>
      col.notNull().defaultTo("stale")
    )
    .addColumn("verified_at", "timestamptz", (col) => col.notNull())
    .addColumn("expires_at", "timestamptz", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("schedule_windows")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("schedule_temple_id", "uuid", (col) =>
      col.notNull().references("temple_schedules.temple_id")
    )
    .addColumn("day_of_week", "integer", (col) => col.notNull())
    .addColumn("opens_at", "text", (col) => col.notNull())
    .addColumn("closes_at", "text", (col) => col.notNull())
    .addColumn("label", "text", (col) => col.notNull().defaultTo("general"))
    .execute();

  await db.schema
    .createTable("schedule_exceptions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("schedule_temple_id", "uuid", (col) =>
      col.notNull().references("temple_schedules.temple_id")
    )
    .addColumn("starts_at", "timestamptz", (col) => col.notNull())
    .addColumn("ends_at", "timestamptz", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull())
    .addColumn("note_en", "text")
    .addColumn("note_te", "text")
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .execute();

  // ── Facilities ───────────────────────────────────────────────────────────

  await db.schema
    .createTable("facility_types")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("slug", "text", (col) => col.notNull().unique())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_te", "text")
    .execute();

  await db.schema
    .createTable("temple_facilities")
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("facility_id", "uuid", (col) =>
      col.notNull().references("facility_types.id")
    )
    .addColumn("status", "text", (col) => col.notNull())
    .addColumn("note_en", "text")
    .addColumn("note_te", "text")
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .addColumn("verified_at", "timestamptz")
    .addPrimaryKeyConstraint("pk_temple_facilities", [
      "temple_id",
      "facility_id",
    ])
    .execute();

  // ── Festivals ────────────────────────────────────────────────────────────

  await db.schema
    .createTable("festivals")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("name_en", "text", (col) => col.notNull())
    .addColumn("name_te", "text")
    .execute();

  await db.schema
    .createTable("temple_festivals")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("festival_id", "uuid", (col) =>
      col.notNull().references("festivals.id")
    )
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("name", "text", (col) => col.notNull())
    .addColumn("description", "text")
    .addColumn("annual_date", "text")
    .addColumn("lunar_date", "text")
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .execute();

  // ── Media ────────────────────────────────────────────────────────────────

  await db.schema
    .createTable("media_assets")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("object_key", "text", (col) => col.notNull().unique())
    .addColumn("mime_type", "text", (col) => col.notNull())
    .addColumn("width", "integer", (col) => col.notNull())
    .addColumn("height", "integer", (col) => col.notNull())
    .addColumn("bytes", "bigint", (col) => col.notNull())
    .addColumn("checksum_sha256", "text", (col) => col.notNull())
    .addColumn("alt_text_en", "text", (col) => col.notNull())
    .addColumn("alt_text_te", "text")
    .addColumn("caption_en", "text")
    .addColumn("caption_te", "text")
    .addColumn("creator", "text")
    .addColumn("source_url", "text")
    .addColumn("rights_holder", "text")
    .addColumn("license", "text", (col) => col.notNull())
    .addColumn("permission_evidence_key", "text")
    .addColumn("expires_at", "timestamptz")
    .addColumn("focal_point_x", "double precision", (col) =>
      col.notNull().defaultTo(0.5)
    )
    .addColumn("focal_point_y", "double precision", (col) =>
      col.notNull().defaultTo(0.5)
    )
    .addColumn("moderation_status", "text", (col) =>
      col.notNull().defaultTo("pending")
    )
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("temple_media")
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("media_id", "uuid", (col) =>
      col.notNull().references("media_assets.id")
    )
    .addColumn("is_primary", "boolean", (col) =>
      col.notNull().defaultTo(false)
    )
    .addColumn("display_order", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .addPrimaryKeyConstraint("pk_temple_media", ["temple_id", "media_id"])
    .execute();

  // ── Specialities & Practices ─────────────────────────────────────────────

  await db.schema
    .createTable("temple_specialities")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("text", "text", (col) => col.notNull())
    .addColumn("display_order", "integer", (col) =>
      col.notNull().defaultTo(0)
    )
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .execute();

  await db.schema
    .createTable("temple_practices")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("name", "text", (col) => col.notNull())
    .addColumn("description", "text", (col) => col.notNull())
    .addColumn("source_id", "uuid", (col) =>
      col.notNull().references("sources.id")
    )
    .execute();

  // ── Sacred Routes ────────────────────────────────────────────────────────

  await db.schema
    .createTable("sacred_routes")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("state_id", "uuid", (col) =>
      col.notNull().references("states.id")
    )
    .addColumn("slug", "text", (col) => col.notNull())
    .addColumn("title_en", "text", (col) => col.notNull())
    .addColumn("title_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("title_te", "text")
    .addColumn("title_te_status", "text")
    .addColumn("summary_en", "text", (col) => col.notNull())
    .addColumn("summary_en_status", "text", (col) =>
      col.notNull().defaultTo("draft")
    )
    .addColumn("summary_te", "text")
    .addColumn("summary_te_status", "text")
    .addColumn("theme", "text", (col) => col.notNull())
    .addColumn("geographic_span", "text", (col) => col.notNull())
    .addColumn("suggested_duration", "text")
    .addColumn("transport_caveat", "text")
    .addColumn("is_illustrative_line", "boolean", (col) =>
      col.notNull().defaultTo(true)
    )
    .addColumn("status", "text", (col) => col.notNull().defaultTo("draft"))
    .addColumn("source_status_label", "text", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addUniqueConstraint("uq_route_slug", ["state_id", "slug"])
    .execute();

  await db.schema
    .createTable("sacred_route_stops")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("route_id", "uuid", (col) =>
      col.notNull().references("sacred_routes.id")
    )
    .addColumn("temple_id", "uuid", (col) =>
      col.notNull().references("temples.id")
    )
    .addColumn("stop_order", "integer", (col) => col.notNull())
    .addColumn("note_en", "text")
    .addColumn("note_te", "text")
    .execute();

  // ── Corrections ──────────────────────────────────────────────────────────

  await db.schema
    .createTable("correction_submissions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) =>
      col.references("temples.id")
    )
    .addColumn("field", "text", (col) => col.notNull())
    .addColumn("suggested_correction", "text", (col) => col.notNull())
    .addColumn("source_url", "text")
    .addColumn("contact_email", "text")
    .addColumn("consent_given", "boolean", (col) =>
      col.notNull().defaultTo(false)
    )
    .addColumn("status", "text", (col) => col.notNull().defaultTo("new"))
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // ── Editorial ────────────────────────────────────────────────────────────

  await db.schema
    .createTable("record_revisions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("record_type", "text", (col) => col.notNull())
    .addColumn("record_id", "uuid", (col) => col.notNull())
    .addColumn("snapshot", "jsonb", (col) => col.notNull())
    .addColumn("created_by", "uuid", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("editorial_reviews")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("record_id", "uuid", (col) => col.notNull())
    .addColumn("revision_id", "uuid", (col) =>
      col.notNull().references("record_revisions.id")
    )
    .addColumn("stage", "text", (col) => col.notNull())
    .addColumn("decision", "text", (col) => col.notNull())
    .addColumn("reason", "text", (col) => col.notNull())
    .addColumn("blocking_issues", "jsonb", (col) =>
      col.notNull().defaultTo(sql`'[]'::jsonb`)
    )
    .addColumn("reviewed_by", "uuid", (col) => col.notNull())
    .addColumn("reviewed_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("audit_events")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("actor_id", "uuid", (col) => col.notNull())
    .addColumn("action", "text", (col) => col.notNull())
    .addColumn("entity_type", "text", (col) => col.notNull())
    .addColumn("entity_id", "uuid", (col) => col.notNull())
    .addColumn("prior_revision_id", "uuid")
    .addColumn("new_revision_id", "uuid")
    .addColumn("reason", "text")
    .addColumn("request_id", "uuid", (col) => col.notNull())
    .addColumn("ip_hash", "text")
    .addColumn("success", "boolean", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // ── Slug redirects ───────────────────────────────────────────────────────

  await db.schema
    .createTable("slug_redirects")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("entity_type", "text", (col) => col.notNull())
    .addColumn("entity_id", "uuid", (col) => col.notNull())
    .addColumn("old_slug", "text", (col) => col.notNull())
    .addColumn("state_id", "uuid", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // ── Admin users ──────────────────────────────────────────────────────────

  await db.schema
    .createTable("admin_users")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("email", "text", (col) => col.notNull().unique())
    .addColumn("name", "text", (col) => col.notNull())
    .addColumn("avatar_url", "text")
    .addColumn("role", "text", (col) =>
      col.notNull().defaultTo("researcher")
    )
    .addColumn("active", "boolean", (col) => col.notNull().defaultTo(true))
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .addColumn("updated_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  await db.schema
    .createTable("admin_sessions")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("user_id", "uuid", (col) =>
      col.notNull().references("admin_users.id")
    )
    .addColumn("expires_at", "timestamptz", (col) => col.notNull())
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // ── Search column ────────────────────────────────────────────────────────

  await sql`
    ALTER TABLE temples
    ADD COLUMN search_document_en tsvector
    GENERATED ALWAYS AS (
      setweight(to_tsvector('english', coalesce(name_en, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(locality_en, '')), 'B') ||
      setweight(to_tsvector('english', coalesce(summary_en, '')), 'C')
    ) STORED;
  `.execute(db);

  // ── Indexes ──────────────────────────────────────────────────────────────

  // Spatial indexes
  await sql`CREATE INDEX idx_temples_location ON temples USING GIST (location)`.execute(db);
  await sql`CREATE INDEX idx_districts_geometry ON districts USING GIST (geometry)`.execute(db);
  await sql`CREATE INDEX idx_districts_centroid ON districts USING GIST (ST_SetSRID(ST_MakePoint(centroid_lng, centroid_lat), 4326))`.execute(db);

  // Full-text search
  await sql`CREATE INDEX idx_temples_search_en ON temples USING GIN (search_document_en)`.execute(db);
  await sql`CREATE INDEX idx_temples_name_trgm ON temples USING GIN (name_en gin_trgm_ops)`.execute(db);

  // Trigram on alternate names
  await sql`CREATE INDEX idx_temple_names_trgm ON temple_names USING GIN (text gin_trgm_ops)`.execute(db);

  // Status-based partial index for published temples
  await sql`CREATE INDEX idx_temples_published ON temples (id) WHERE status = 'published'`.execute(db);

  // Schedule expiry index
  await sql`CREATE INDEX idx_schedules_expires ON temple_schedules (expires_at)`.execute(db);

  // Workflow status
  await sql`CREATE INDEX idx_temples_status_updated ON temples (status, updated_at DESC)`.execute(db);

  // Correction status
  await sql`CREATE INDEX idx_corrections_status ON correction_submissions (status, created_at)`.execute(db);

  // Audit lookup
  await sql`CREATE INDEX idx_audit_entity ON audit_events (entity_type, entity_id, created_at DESC)`.execute(db);

  // District temple count (for choropleth)
  await sql`CREATE INDEX idx_temples_district_published ON temples (district_id, status) WHERE status = 'published'`.execute(db);

  // Slug redirect lookup
  await sql`CREATE INDEX idx_slug_redirects_old ON slug_redirects (state_id, entity_type, old_slug)`.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  // Drop in reverse dependency order
  await db.schema.dropTable("admin_sessions").ifExists().execute();
  await db.schema.dropTable("admin_users").ifExists().execute();
  await db.schema.dropTable("audit_events").ifExists().execute();
  await db.schema.dropTable("editorial_reviews").ifExists().execute();
  await db.schema.dropTable("record_revisions").ifExists().execute();
  await db.schema.dropTable("slug_redirects").ifExists().execute();
  await db.schema.dropTable("correction_submissions").ifExists().execute();
  await db.schema.dropTable("sacred_route_stops").ifExists().execute();
  await db.schema.dropTable("sacred_routes").ifExists().execute();
  await db.schema.dropTable("temple_practices").ifExists().execute();
  await db.schema.dropTable("temple_specialities").ifExists().execute();
  await db.schema.dropTable("temple_media").ifExists().execute();
  await db.schema.dropTable("media_assets").ifExists().execute();
  await db.schema.dropTable("temple_festivals").ifExists().execute();
  await db.schema.dropTable("festivals").ifExists().execute();
  await db.schema.dropTable("temple_facilities").ifExists().execute();
  await db.schema.dropTable("facility_types").ifExists().execute();
  await db.schema.dropTable("schedule_exceptions").ifExists().execute();
  await db.schema.dropTable("schedule_windows").ifExists().execute();
  await db.schema.dropTable("temple_schedules").ifExists().execute();
  await db.schema.dropTable("claim_sources").ifExists().execute();
  await db.schema.dropTable("temple_claims").ifExists().execute();
  await db.schema.dropTable("temple_settings").ifExists().execute();
  await db.schema.dropTable("temple_traditions").ifExists().execute();
  await db.schema.dropTable("temple_names").ifExists().execute();
  await db.schema.dropTable("temples").ifExists().execute();
  await db.schema.dropTable("sources").ifExists().execute();
  await db.schema.dropTable("settings").ifExists().execute();
  await db.schema.dropTable("traditions").ifExists().execute();
  await db.schema.dropTable("districts").ifExists().execute();
  await db.schema.dropTable("states").ifExists().execute();
  await db.schema.dropTable("boundary_versions").ifExists().execute();
}
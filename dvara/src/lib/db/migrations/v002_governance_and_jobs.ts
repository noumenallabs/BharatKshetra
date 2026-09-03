import { sql, type Kysely } from "kysely";
import type { DB } from "@/lib/db";

export async function up(db: Kysely<DB>): Promise<void> {
  // 1. Temple Translations
  await db.schema
    .createTable("temple_translations")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) => col.notNull().references("temples.id").onDelete("cascade"))
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("field_name", "text", (col) => col.notNull())
    .addColumn("translated_text", "text", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull().defaultTo("draft"))
    .addColumn("translated_by", "uuid")
    .addColumn("reviewed_by", "uuid")
    .addColumn("reviewed_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("updated_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint("uq_temple_translation", ["temple_id", "locale", "field_name"])
    .execute();

  // 2. External Identifiers
  await db.schema
    .createTable("external_identifiers")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("temple_id", "uuid", (col) => col.notNull().references("temples.id").onDelete("cascade"))
    .addColumn("authority", "text", (col) => col.notNull())
    .addColumn("identifier_value", "text", (col) => col.notNull())
    .addColumn("url", "text")
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint("uq_external_identifier", ["authority", "identifier_value"])
    .execute();

  // 3. Admin Roles & Permissions
  await db.schema
    .createTable("admin_roles")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("name", "text", (col) => col.notNull().unique())
    .addColumn("description", "text", (col) => col.notNull())
    .addColumn("permissions", sql`text[]`, (col) => col.notNull())
    .execute();

  await db.schema
    .createTable("admin_user_roles")
    .addColumn("user_id", "uuid", (col) => col.notNull().references("admin_users.id").onDelete("cascade"))
    .addColumn("role_id", "uuid", (col) => col.notNull().references("admin_roles.id").onDelete("cascade"))
    .addColumn("granted_by", "uuid", (col) => col.notNull())
    .addColumn("granted_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("pk_admin_user_roles", ["user_id", "role_id"])
    .execute();

  // 4. Import Jobs
  await db.schema
    .createTable("import_jobs")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("created_by", "uuid", (col) => col.notNull())
    .addColumn("source_filename", "text", (col) => col.notNull())
    .addColumn("file_format", "text", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull().defaultTo("pending"))
    .addColumn("total_rows", "integer", (col) => col.notNull().defaultTo(0))
    .addColumn("imported_rows", "integer", (col) => col.notNull().defaultTo(0))
    .addColumn("error_log", "jsonb")
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("completed_at", "timestamptz")
    .execute();

  // 5. Background Jobs Queue
  await db.schema
    .createTable("background_jobs")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("job_type", "text", (col) => col.notNull())
    .addColumn("payload", "jsonb", (col) => col.notNull())
    .addColumn("status", "text", (col) => col.notNull().defaultTo("queued"))
    .addColumn("attempts", "integer", (col) => col.notNull().defaultTo(0))
    .addColumn("max_attempts", "integer", (col) => col.notNull().defaultTo(5))
    .addColumn("error_details", "text")
    .addColumn("scheduled_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("updated_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .execute();

  // 6. Route Translations
  await db.schema
    .createTable("route_translations")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("route_id", "uuid", (col) => col.notNull().references("sacred_routes.id").onDelete("cascade"))
    .addColumn("locale", "text", (col) => col.notNull())
    .addColumn("title", "text", (col) => col.notNull())
    .addColumn("summary", "text")
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("updated_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint("uq_route_translation", ["route_id", "locale"])
    .execute();

  // 7. State Configuration
  await db.schema
    .createTable("state_configs")
    .addColumn("id", "uuid", (col) => col.primaryKey())
    .addColumn("state_id", "uuid", (col) => col.notNull().references("states.id").onDelete("cascade").unique())
    .addColumn("supported_locales", sql`text[]`, (col) => col.notNull())
    .addColumn("default_locale", "text", (col) => col.notNull().defaultTo("en"))
    .addColumn("map_extent", "jsonb", (col) => col.notNull())
    .addColumn("transliteration_rules", "jsonb")
    .addColumn("coverage_threshold", "integer", (col) => col.notNull().defaultTo(2))
    .addColumn("reviewers", "jsonb")
    .addColumn("created_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn("updated_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .execute();

  // 8. Partial & GIN Indexes for Full-Text Search and Spatial Lookups
  await sql`
    CREATE INDEX IF NOT EXISTS idx_temples_published ON temples (id) WHERE status = 'published';
    CREATE INDEX IF NOT EXISTS idx_temples_district_published ON temples (district_id, status) WHERE status = 'published';
    CREATE INDEX IF NOT EXISTS idx_background_jobs_queue ON background_jobs (status, scheduled_at) WHERE status = 'queued';
    CREATE INDEX IF NOT EXISTS idx_correction_status ON correction_submissions (status);
  `.execute(db);
}

export async function down(db: Kysely<DB>): Promise<void> {
  await db.schema.dropTable("state_configs").ifExists().execute();
  await db.schema.dropTable("route_translations").ifExists().execute();
  await db.schema.dropTable("background_jobs").ifExists().execute();
  await db.schema.dropTable("import_jobs").ifExists().execute();
  await db.schema.dropTable("admin_user_roles").ifExists().execute();
  await db.schema.dropTable("admin_roles").ifExists().execute();
  await db.schema.dropTable("external_identifiers").ifExists().execute();
  await db.schema.dropTable("temple_translations").ifExists().execute();
}

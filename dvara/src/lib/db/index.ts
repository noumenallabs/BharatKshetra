import {
  Kysely,
  PostgresDialect,
  sql,
  type ColumnType,
} from "kysely";
import pg from "pg";
import { v7 as uuidv7 } from "uuid";

// ── pg type parsers: int8 (20) and numeric (1700) as JS numbers ─────────────
pg.types.setTypeParser(20, (val: string) => parseInt(val, 10));
pg.types.setTypeParser(1700, (val: string) => parseFloat(val));

// ── Kysely Database Schema Type ──────────────────────────────────────────────

export interface DB {
  _migrations: MigrationTable;
  states: StateTable;
  districts: DistrictTable;
  boundary_versions: BoundaryVersionTable;
  temples: TempleTable;
  temple_names: TempleNameTable;
  temple_translations: TempleTranslationTable;
  external_identifiers: ExternalIdentifierTable;
  traditions: TraditionTable;
  settings: SettingTable;
  temple_traditions: TempleTraditionTable;
  temple_settings: TempleSettingTable;
  temple_claims: TempleClaimTable;
  sources: SourceTable;
  claim_sources: ClaimSourceTable;
  temple_schedules: TempleScheduleTable;
  schedule_windows: ScheduleWindowTable;
  schedule_exceptions: ScheduleExceptionTable;
  facility_types: FacilityTypeTable;
  temple_facilities: TempleFacilityTable;
  festivals: FestivalTable;
  temple_festivals: TempleFestivalTable;
  media_assets: MediaAssetTable;
  temple_media: TempleMediaTable;
  temple_specialities: TempleSpecialityTable;
  temple_practices: TemplePracticeTable;
  sacred_routes: SacredRouteTable;
  sacred_route_stops: SacredRouteStopTable;
  route_translations: RouteTranslationTable;
  correction_submissions: CorrectionSubmissionTable;
  editorial_reviews: EditorialReviewTable;
  record_revisions: RecordRevisionTable;
  audit_events: AuditEventTable;
  slug_redirects: SlugRedirectTable;
  admin_users: AdminUserTable;
  admin_roles: AdminRoleTable;
  admin_user_roles: AdminUserRoleTable;
  admin_sessions: AdminSessionTable;
  import_jobs: ImportJobTable;
  background_jobs: BackgroundJobTable;
  state_configs: StateConfigTable;
}

// ── Table Definitions ────────────────────────────────────────────────────────

export interface MigrationTable {
  id: ColumnType<string, string | undefined, never>;
  name: string;
  checksum: string;
  applied_at: ColumnType<string, never, never>;
  execution_time_ms: number;
}

export interface StateTable {
  id: string;
  country_code: "IN";
  code: string;
  slug: string;
  name_en: string;
  name_en_status: string;
  name_te: string | null;
  name_te_status: string | null;
  boundary_version_id: string;
  status: "draft" | "active" | "archived";
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface DistrictTable {
  id: string;
  state_id: string;
  code: string;
  slug: string;
  name_en: string;
  name_en_status: string;
  name_te: string | null;
  name_te_status: string | null;
  boundary_version_id: string;
  centroid_lat: number;
  centroid_lng: number;
  display_order: number;
  status: "draft" | "active" | "archived";
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface BoundaryVersionTable {
  id: string;
  entity_type: "state" | "district";
  entity_id: string;
  source: string;
  license: string;
  effective_date: string;
  imported_date: ColumnType<string, never, never>;
  checksum: string;
  simplification_level: number;
  geometry: unknown; // PostGIS geometry(Geometry, 4326)
  simplified_geometry: unknown; // PostGIS geometry(Geometry, 4326)
}

export interface TempleTable {
  id: string;
  state_id: string;
  district_id: string;
  canonical_slug: string;
  status: "draft" | "under_review" | "reviewed" | "fact_check_queued" | "fact_checked" | "publish_queued" | "published" | "unpublished" | "needs_revision" | "archived";
  prominence: "flagship" | "standard";
  name_en: string;
  name_en_status: string;
  name_te: string | null;
  name_te_status: string | null;
  locality_en: string;
  locality_en_status: string;
  locality_te: string | null;
  locality_te_status: string | null;
  summary_en: string;
  summary_en_status: string;
  summary_te: string | null;
  summary_te_status: string | null;
  latitude: number;
  longitude: number;
  point_accuracy: string;
  geohash: string;
  address_line: string | null;
  postal_code: string | null;
  location_source_id: string;
  location_verified_by: string | null;
  location_verified_at: string | null;
  published_revision_id: string | null;
  published_at: string | null;
  last_reviewed_at: string | null;
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface TempleNameTable {
  id: string;
  temple_id: string;
  locale: "en" | "te";
  kind: string;
  text: string;
  display_order: number;
}

export interface TraditionTable {
  id: string;
  slug: string;
  name_en: string;
  name_te: string | null;
}

export interface SettingTable {
  id: string;
  slug: string;
  name_en: string;
  name_te: string | null;
  icon: string;
}

export interface TempleTraditionTable {
  temple_id: string;
  tradition_id: string;
  is_primary: boolean;
}

export interface TempleSettingTable {
  temple_id: string;
  setting_id: string;
}

export interface TempleClaimTable {
  id: string;
  temple_id: string;
  locale: "en" | "te";
  kind: string;
  period_start: number | null;
  period_end: number | null;
  period_label: string | null;
  text: string;
  confidence: "high" | "medium" | "low";
  disputed: boolean;
  dispute_note: string | null;
  display_order: number;
  review_status: "draft" | "approved" | "rejected";
}

export interface SourceTable {
  id: string;
  title: string;
  author: string | null;
  publication: string | null;
  published_year: number | null;
  url: string | null;
  type: string;
  quality_level: "A" | "B" | "C" | "D";
  note: string | null;
  created_at: ColumnType<string, never, never>;
}

export interface ClaimSourceTable {
  claim_id: string;
  source_id: string;
  detail: string | null;
}

export interface TempleScheduleTable {
  temple_id: string;
  timezone: "Asia/Kolkata";
  notes_en: string | null;
  notes_te: string | null;
  source_id: string;
  verification_status: "verified" | "stale" | "disputed";
  verified_at: string;
  expires_at: string;
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface ScheduleWindowTable {
  id: string;
  schedule_temple_id: string;
  day_of_week: number;
  opens_at: string;
  closes_at: string;
  label: string;
}

export interface ScheduleExceptionTable {
  id: string;
  schedule_temple_id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  note_en: string | null;
  note_te: string | null;
  source_id: string;
}

export interface FacilityTypeTable {
  id: string;
  slug: string;
  name_en: string;
  name_te: string | null;
}

export interface TempleFacilityTable {
  temple_id: string;
  facility_id: string;
  status: string;
  note_en: string | null;
  note_te: string | null;
  source_id: string;
  verified_at: string | null;
}

export interface FestivalTable {
  id: string;
  name_en: string;
  name_te: string | null;
}

export interface TempleFestivalTable {
  id: string;
  temple_id: string;
  festival_id: string;
  locale: "en" | "te";
  name: string;
  description: string | null;
  annual_date: string | null;
  lunar_date: string | null;
  source_id: string;
}

export interface MediaAssetTable {
  id: string;
  object_key: string;
  mime_type: string;
  width: number;
  height: number;
  bytes: number;
  checksum_sha256: string;
  alt_text_en: string;
  alt_text_te: string | null;
  caption_en: string | null;
  caption_te: string | null;
  creator: string | null;
  source_url: string | null;
  rights_holder: string | null;
  license: "owned" | "cc_by" | "cc_by_sa" | "public_domain" | "permission_granted";
  permission_evidence_key: string | null;
  expires_at: string | null;
  focal_point_x: number;
  focal_point_y: number;
  moderation_status: "pending" | "approved" | "rejected";
  created_at: ColumnType<string, never, never>;
}

export interface TempleMediaTable {
  temple_id: string;
  media_id: string;
  is_primary: boolean;
  display_order: number;
}

export interface TempleSpecialityTable {
  id: string;
  temple_id: string;
  locale: "en" | "te";
  text: string;
  display_order: number;
  source_id: string;
}

export interface TemplePracticeTable {
  id: string;
  temple_id: string;
  locale: "en" | "te";
  name: string;
  description: string;
  source_id: string;
}

export interface SacredRouteTable {
  id: string;
  state_id: string;
  slug: string;
  title_en: string;
  title_te: string | null;
  summary_en: string;
  summary_te: string | null;
  theme: string;
  geographic_span: string;
  suggested_duration: string | null;
  transport_caveat: string | null;
  is_illustrative_line: boolean;
  status: "draft" | "published" | "archived";
  source_status_label: string;
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface SacredRouteStopTable {
  id: string;
  route_id: string;
  temple_id: string;
  stop_order: number;
  note_en: string | null;
  note_te: string | null;
}

export interface RouteTranslationTable {
  id: string;
  route_id: string;
  locale: "en" | "te";
  field: string;
  translation: string;
  status: "draft" | "reviewed" | "approved" | "outdated";
  translator_id: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export interface CorrectionSubmissionTable {
  id: string;
  temple_id: string | null;
  field: string;
  suggested_correction: string;
  source_url: string | null;
  contact_email: string | null;
  consent_given: boolean;
  status: "new" | "triaged" | "needs_source" | "accepted" | "rejected" | "duplicate" | "applied" | "closed";
  created_at: ColumnType<string, never, never>;
}

export interface EditorialReviewTable {
  id: string;
  record_id: string;
  revision_id: string;
  stage: "editorial" | "fact_check" | "translation";
  decision: "approved" | "rejected" | "needs_changes";
  reason: string;
  blocking_issues: string[];
  reviewed_by: string;
  reviewed_at: ColumnType<string, never, never>;
}

export interface RecordRevisionTable {
  id: string;
  entity_type: "temple" | "route" | "claim" | "source";
  entity_id: string;
  revision_number: number;
  snapshot: unknown;
  created_by: string;
  created_at: ColumnType<string, never, never>;
}

export interface AuditEventTable {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor_id: string;
  actor_role: string;
  diff: unknown | null;
  created_at: ColumnType<string, never, never>;
}

export interface SlugRedirectTable {
  id: string;
  source_slug: string;
  target_slug: string;
  entity_type: "temple" | "district" | "route";
  created_at: ColumnType<string, never, never>;
}

export interface AdminUserTable {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  status: "active" | "inactive" | "suspended";
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface AdminRoleTable {
  id: string;
  name: string;
  description: string | null;
}

export interface AdminUserRoleTable {
  user_id: string;
  role_id: string;
}

export interface TempleTranslationTable {
  id: string;
  temple_id: string;
  locale: "en" | "te";
  field: string;
  translation: string;
  status: "draft" | "reviewed" | "approved" | "outdated";
  translator_id: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export interface ExternalIdentifierTable {
  id: string;
  temple_id: string;
  system: "osm" | "wikidata" | "asi" | "endowments_ap";
  identifier: string;
  verified_at: string | null;
}

export interface ImportJobTable {
  id: string;
  created_by: string;
  source_filename: string;
  file_format: "csv" | "json";
  status: "pending" | "processing" | "completed" | "failed";
  total_rows: number;
  imported_rows: number;
  error_log: unknown | null;
  created_at: ColumnType<string, never, never>;
  completed_at: string | null;
}

export interface BackgroundJobTable {
  id: string;
  job_type: string;
  payload: unknown;
  status: "queued" | "processing" | "succeeded" | "failed";
  attempts: number;
  max_attempts: number;
  error_details: string | null;
  scheduled_at: string;
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface StateConfigTable {
  id: string;
  state_id: string;
  supported_locales: string[];
  default_locale: string;
  map_extent: unknown;
  transliteration_rules: unknown;
  coverage_threshold: number;
  reviewers: unknown;
  created_at: ColumnType<string, never, never>;
  updated_at: ColumnType<string, string | undefined, string>;
}

export interface AdminSessionTable {
  id: string;
  user_id: string;
  expires_at: string;
  created_at: ColumnType<string, never, never>;
}

// ── Custom Database Errors ───────────────────────────────────────────────────

export class DatabaseError extends Error {
  override cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "DatabaseError";
    this.cause = cause;
  }
}

export class DatabaseConfigurationError extends DatabaseError {
  constructor(message: string = "DATABASE_URL environment variable is missing or invalid") {
    super(message);
    this.name = "DatabaseConfigurationError";
  }
}

export class DatabaseConnectionError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "DatabaseConnectionError";
  }
}

// ── Global Database Singleton (Next.js HMR Safe) ─────────────────────────────

interface GlobalDbState {
  __dvara_pg_pool__?: pg.Pool;
  __dvara_kysely_db__?: Kysely<DB>;
}

const globalForDb = globalThis as unknown as GlobalDbState;

export function getPool(): pg.Pool {
  if (!globalForDb.__dvara_pg_pool__) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new DatabaseConfigurationError();
    }

    const poolMax = process.env.DB_POOL_MAX ? parseInt(process.env.DB_POOL_MAX, 10) : 20;
    const sslEnabled = process.env.DATABASE_SSL === "true" || process.env.NODE_ENV === "production";

    globalForDb.__dvara_pg_pool__ = new pg.Pool({
      connectionString,
      max: poolMax,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: sslEnabled ? { rejectUnauthorized: false } : false,
    });

    globalForDb.__dvara_pg_pool__.on("error", (err) => {
      console.error("[PostgreSQL Pool Error]", err);
    });
  }

  return globalForDb.__dvara_pg_pool__;
}

export function getDb(): Kysely<DB> {
  if (!globalForDb.__dvara_kysely_db__) {
    const pool = getPool();
    globalForDb.__dvara_kysely_db__ = new Kysely<DB>({
      dialect: new PostgresDialect({ pool }),
    });
  }
  return globalForDb.__dvara_kysely_db__;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__dvara_kysely_db__) {
    await globalForDb.__dvara_kysely_db__.destroy();
    globalForDb.__dvara_kysely_db__ = undefined;
  }
  if (globalForDb.__dvara_pg_pool__) {
    if (!globalForDb.__dvara_pg_pool__.ended) {
      await globalForDb.__dvara_pg_pool__.end();
    }
    globalForDb.__dvara_pg_pool__ = undefined;
  }
}

// ── Database Health Check ────────────────────────────────────────────────────

export interface DatabaseHealthResult {
  healthy: boolean;
  latencyMs: number;
  databaseVersion?: string;
  postgisVersion?: string;
  error?: string;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthResult> {
  const start = performance.now();
  try {
    const db = getDb();
    const result = await sql<{
      alive: number;
      db_version: string;
      postgis_version: string;
    }>`
      SELECT 
        1 as alive,
        version() as db_version,
        PostGIS_Version() as postgis_version
    `.execute(db);

    const row = result.rows[0];
    const latencyMs = Math.round(performance.now() - start);

    if (!row || row.alive !== 1) {
      return {
        healthy: false,
        latencyMs,
        error: "Database returned unexpected probe response",
      };
    }

    return {
      healthy: true,
      latencyMs,
      databaseVersion: row.db_version,
      postgisVersion: row.postgis_version,
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      healthy: false,
      latencyMs,
      error: error instanceof Error ? error.message : "Unknown database connection error",
    };
  }
}

export function createUuidV7(): string {
  return uuidv7();
}

// ── Migration helpers ────────────────────────────────────────────────────────

export { sql };

// ── Seed IDs ─────────────────────────────────────────────────────────────────

export const SEED = {
  stateAp: "0199e0d2-0000-7000-8000-000000000001",
  boundaryVersionAp: "0199e0d2-0000-7000-8000-000000000002",
  // India states 28 + 8 UTs — pilot AP + rest as India expansion (IDs 0199e0d2-0000-7010-8000-...)
  stateArunachal: "0199e0d2-0000-7010-8000-000000000003",
  stateAssam: "0199e0d2-0000-7010-8000-000000000004",
  stateBihar: "0199e0d2-0000-7010-8000-000000000005",
  stateChhattisgarh: "0199e0d2-0000-7010-8000-000000000006",
  stateGoa: "0199e0d2-0000-7010-8000-000000000007",
  stateGujarat: "0199e0d2-0000-7010-8000-000000000008",
  stateHaryana: "0199e0d2-0000-7010-8000-000000000009",
  stateHimachal: "0199e0d2-0000-7010-8000-000000000010",
  stateJharkhand: "0199e0d2-0000-7010-8000-000000000011",
  stateKarnataka: "0199e0d2-0000-7010-8000-000000000012",
  stateKerala: "0199e0d2-0000-7010-8000-000000000013",
  stateMadhyaPradesh: "0199e0d2-0000-7010-8000-000000000014",
  stateMaharashtra: "0199e0d2-0000-7010-8000-000000000015",
  stateManipur: "0199e0d2-0000-7010-8000-000000000016",
  stateMeghalaya: "0199e0d2-0000-7010-8000-000000000017",
  stateMizoram: "0199e0d2-0000-7010-8000-000000000018",
  stateNagaland: "0199e0d2-0000-7010-8000-000000000019",
  stateOdisha: "0199e0d2-0000-7010-8000-000000000020",
  statePunjab: "0199e0d2-0000-7010-8000-000000000021",
  stateRajasthan: "0199e0d2-0000-7010-8000-000000000022",
  stateSikkim: "0199e0d2-0000-7010-8000-000000000023",
  stateTamilNadu: "0199e0d2-0000-7010-8000-000000000024",
  stateTelangana: "0199e0d2-0000-7010-8000-000000000025",
  stateTripura: "0199e0d2-0000-7010-8000-000000000026",
  stateUttarPradesh: "0199e0d2-0000-7010-8000-000000000027",
  stateUttarakhand: "0199e0d2-0000-7010-8000-000000000028",
  stateWestBengal: "0199e0d2-0000-7010-8000-000000000029",
  stateAndaman: "0199e0d2-0000-7010-8000-000000000030",
  stateChandigarh: "0199e0d2-0000-7010-8000-000000000031",
  stateDadra: "0199e0d2-0000-7010-8000-000000000032",
  stateDelhi: "0199e0d2-0000-7010-8000-000000000033",
  stateJammuKashmir: "0199e0d2-0000-7010-8000-000000000034",
  stateLadakh: "0199e0d2-0000-7010-8000-000000000035",
  stateLakshadweep: "0199e0d2-0000-7010-8000-000000000036",
  statePuducherry: "0199e0d2-0000-7010-8000-000000000037",
  traditionVishnu: "0199e0d2-0000-7000-8000-000000000010",
  traditionShiva: "0199e0d2-0000-7000-8000-000000000011",
  traditionShakti: "0199e0d2-0000-7000-8000-000000000012",
  traditionNarasimha: "0199e0d2-0000-7000-8000-000000000013",
  traditionRama: "0199e0d2-0000-7000-8000-000000000014",
  traditionSun: "0199e0d2-0000-7000-8000-000000000015",
  traditionGanapati: "0199e0d2-0000-7000-8000-000000000016",
  traditionHanuman: "0199e0d2-0000-7000-8000-000000000017",
  traditionSubrahmanya: "0199e0d2-0000-7000-8000-000000000018",
  settingHill: "0199e0d2-0000-7000-8000-000000000030",
  settingRiver: "0199e0d2-0000-7000-8000-000000000031",
  settingCoast: "0199e0d2-0000-7000-8000-000000000032",
  settingTown: "0199e0d2-0000-7000-8000-000000000033",
  settingForest: "0199e0d2-0000-7000-8000-000000000034",
  settingCave: "0199e0d2-0000-7000-8000-000000000035",
  settingIsland: "0199e0d2-0000-7000-8000-000000000036",
  settingRural: "0199e0d2-0000-7000-8000-000000000037",
  facilityAnnadanam: "0199e0d2-0000-7000-8000-000000000050",
  facilityAccommodation: "0199e0d2-0000-7000-8000-000000000051",
  facilityStepFree: "0199e0d2-0000-7000-8000-000000000052",
  facilityAccessibleRestroom: "0199e0d2-0000-7000-8000-000000000053",
  facilityMajorFestival: "0199e0d2-0000-7000-8000-000000000054",
  facilityOnlineInfo: "0199e0d2-0000-7000-8000-000000000055",
  facilityPublicTransport: "0199e0d2-0000-7000-8000-000000000056",
  facilityPhotography: "0199e0d2-0000-7000-8000-000000000057",
} as const;
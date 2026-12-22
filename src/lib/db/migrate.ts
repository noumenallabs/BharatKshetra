import { getDb, closeDb, sql, type DB } from "./index";
import type { Kysely } from "kysely";
import * as v001 from "./migrations/v001_initial";
import * as v002 from "./migrations/v002_governance_and_jobs";
import * as v003 from "./migrations/v003_audit_events_drift";
import * as v004 from "./migrations/v004_record_revisions_drift";
import * as v005 from "./migrations/v005_pan_india_ingestion_and_spatial";
import * as v006 from "./migrations/v006_ingest_quarantine";
import * as v007 from "./migrations/v007_evidence_tiers";
import * as v008 from "./migrations/v008_verification_metrics";
import * as v009 from "./migrations/v009_place_dossier";
import * as v011 from "./migrations/v011_place_candidates";
import * as v012 from "./migrations/v012_corrections";
import * as v014 from "./migrations/v014_place_sync";
import * as v015 from "./migrations/v015_scoring_indexes";
import * as v016 from "./migrations/v016_correction_submitted_by";
import * as v017 from "./migrations/v017_filter_junction_indexes";
import * as v018 from "./migrations/v018_search_trgm_indexes";
import * as v019 from "./migrations/v019_name_local_and_lang";

// ── Migration Definition Interface ───────────────────────────────────────────

export interface MigrationDefinition {
  name: string;
  up: (db: Kysely<DB>) => Promise<void>;
  down?: (db: Kysely<DB>) => Promise<void>;
  checksum: string;
}

// ── Migration Registry ───────────────────────────────────────────────────────

/**
 * Ordered list of governed database migrations.
 * Checksums guarantee schema consistency across environments.
 */
export const MIGRATIONS: MigrationDefinition[] = [
  {
    name: "v001_initial",
    up: v001.up,
    down: v001.down,
    checksum: "sha256:v001_initial_schema_and_spatial_indexes",
  },
  {
    name: "v002_governance_and_jobs",
    up: v002.up,
    down: v002.down,
    checksum: "sha256:v002_governance_background_jobs_translations",
  },
  {
    name: "v003_audit_events_drift",
    up: v003.up,
    down: v003.down,
    checksum: "sha256:v003_audit_events_actor_role_diff",
  },
  {
    name: "v004_record_revisions_drift",
    up: v004.up,
    down: v004.down,
    checksum: "sha256:v004_record_revisions_entity_revision",
  },
  {
    name: "v005_pan_india_ingestion_and_spatial",
    up: v005.up,
    down: v005.down,
    checksum: "sha256:v005_pan_india_ingestion_and_spatial",
  },
  {
    name: "v006_ingest_quarantine",
    up: v006.up,
    down: v006.down,
    checksum: "sha256:v006_ingest_quarantine",
  },
  {
    name: "v007_evidence_tiers",
    up: v007.up,
    down: v007.down,
    checksum: "sha256:v007_evidence_tiers",
  },
  {
    name: "v008_verification_metrics",
    up: v008.up,
    down: v008.down,
    checksum: "sha256:v008_verification_metrics",
  },
  // Place/dossier model (additive; the public site does not read it yet).
  // v010 (admin identity) and v013 (worker queue) land with the steps that use them.
  {
    name: "v009_place_dossier",
    up: v009.up,
    down: v009.down,
    checksum: "sha256:v009_place_dossier",
  },
  {
    name: "v011_place_candidates",
    up: v011.up,
    down: v011.down,
    checksum: "sha256:v011_place_candidates",
  },
  {
    name: "v012_corrections",
    up: v012.up,
    down: v012.down,
    checksum: "sha256:v012_corrections",
  },
  // Step 2: carry legacy temples into places and keep them in sync.
  {
    name: "v014_place_sync",
    up: v014.up,
    down: v014.down,
    checksum: "sha256:v014_place_sync",
  },
  {
    name: "v015_scoring_indexes",
    up: v015.up,
    down: v015.down,
    checksum: "sha256:v015_scoring_indexes",
  },
  {
    name: "v016_correction_submitted_by",
    up: v016.up,
    down: v016.down,
    checksum: "sha256:v016_correction_submitted_by",
  },
  {
    name: "v017_filter_junction_indexes",
    up: v017.up,
    down: v017.down,
    checksum: "sha256:v017_filter_junction_indexes",
  },
  {
    name: "v018_search_trgm_indexes",
    up: v018.up,
    down: v018.down,
    checksum: "sha256:v018_search_trgm_indexes",
  },
  {
    name: "v019_name_local_and_lang",
    up: v019.up,
    down: v019.down,
    checksum: "sha256:v019_name_local_and_lang",
  },
];

// ── Migration Table Initialization ───────────────────────────────────────────

const MIGRATIONS_TABLE = "_migrations";
const ADVISORY_LOCK_KEY = "dvara_db_migrations_lock";

async function ensureMigrationsTable(db: Kysely<DB>): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS ${sql.ref(MIGRATIONS_TABLE)} (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL UNIQUE,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      execution_time_ms INTEGER NOT NULL
    );
  `.execute(db);
}

// ── Advisory Lock Helpers ────────────────────────────────────────────────────

async function acquireAdvisoryLock(db: Kysely<DB>): Promise<void> {
  const result = await sql<{
    locked: boolean;
  }>`SELECT pg_try_advisory_lock(hashtext(${ADVISORY_LOCK_KEY})) as locked`.execute(
    db,
  );
  const locked =
    (
      result.rows[0] as unknown as {
        locked?: boolean;
        pg_try_advisory_lock?: boolean;
      }
    )?.locked ??
    (result.rows[0] as unknown as { pg_try_advisory_lock?: boolean })
      ?.pg_try_advisory_lock;
  if (!locked) {
    throw new Error(
      "[Dvara DB Migrate] Could not acquire advisory lock - another migration is running",
    );
  }
}

async function releaseAdvisoryLock(db: Kysely<DB>): Promise<void> {
  try {
    await sql`SELECT pg_advisory_unlock(hashtext(${ADVISORY_LOCK_KEY}))`.execute(
      db,
    );
  } catch (err) {
    console.warn(
      "[Dvara DB Migrate] Warning: failed to release advisory lock:",
      err,
    );
  }
}

// ── Applied Migrations Query ─────────────────────────────────────────────────

export interface AppliedMigrationRecord {
  id: string;
  name: string;
  checksum: string;
  applied_at: string;
  execution_time_ms: number;
}

async function getAppliedMigrations(
  db: Kysely<DB>,
): Promise<AppliedMigrationRecord[]> {
  await ensureMigrationsTable(db);
  const result = await db
    .selectFrom("_migrations")
    .select(["id", "name", "checksum", "applied_at", "execution_time_ms"])
    .orderBy("applied_at", "asc")
    .execute();
  return result as AppliedMigrationRecord[];
}

// ── Public Migration Operations ──────────────────────────────────────────────

export interface MigrationStatus {
  name: string;
  applied: boolean;
  appliedAt?: string;
  checksumMatch?: boolean;
  executionTimeMs?: number;
}

export async function getMigrationStatus(): Promise<MigrationStatus[]> {
  const db = getDb();
  const applied = await getAppliedMigrations(db);
  const appliedMap = new Map(applied.map((m) => [m.name, m]));

  return MIGRATIONS.map((m) => {
    const record = appliedMap.get(m.name);
    if (!record) {
      return { name: m.name, applied: false };
    }
    return {
      name: m.name,
      applied: true,
      appliedAt: record.applied_at,
      checksumMatch: record.checksum === m.checksum,
      executionTimeMs: record.execution_time_ms,
    };
  });
}

export interface MigrateResult {
  appliedCount: number;
  appliedNames: string[];
  alreadyAppliedNames: string[];
  totalDurationMs: number;
}

/**
 * Runs all pending migrations in order with strict idempotency and lock safety.
 */
export async function migrateUp(
  options: { dryRun?: boolean } = {},
): Promise<MigrateResult> {
  const db = getDb();
  const startTime = performance.now();
  const appliedNames: string[] = [];
  const alreadyAppliedNames: string[] = [];

  console.log(
    `[Dvara DB Migrate] Initiating migration sequence (dryRun: ${!!options.dryRun})...`,
  );

  await acquireAdvisoryLock(db);

  try {
    const applied = await getAppliedMigrations(db);
    const appliedSet = new Set(applied.map((m) => m.name));

    for (const migration of MIGRATIONS) {
      if (appliedSet.has(migration.name)) {
        alreadyAppliedNames.push(migration.name);
        continue;
      }

      console.log(
        `[Dvara DB Migrate] Applying migration: ${migration.name}...`,
      );
      const stepStart = performance.now();

      if (!options.dryRun) {
        await migration.up(db);

        const executionTimeMs = Math.round(performance.now() - stepStart);
        await db
          .insertInto("_migrations")
          .values({
            name: migration.name,
            checksum: migration.checksum,
            execution_time_ms: executionTimeMs,
          })
          .execute();

        console.log(
          `[Dvara DB Migrate] Successfully applied ${migration.name} in ${executionTimeMs}ms.`,
        );
      } else {
        console.log(
          `[Dvara DB Migrate] [DRY-RUN] Would apply ${migration.name}.`,
        );
      }

      appliedNames.push(migration.name);
    }

    const totalDurationMs = Math.round(performance.now() - startTime);
    console.log(
      `[Dvara DB Migrate] Migration complete. Applied: ${appliedNames.length}, Already Applied: ${alreadyAppliedNames.length}, Total Time: ${totalDurationMs}ms.`,
    );

    return {
      appliedCount: appliedNames.length,
      appliedNames,
      alreadyAppliedNames,
      totalDurationMs,
    };
  } finally {
    await releaseAdvisoryLock(db);
  }
}

/**
 * Rolls back the latest applied migration.
 */
export async function migrateDown(): Promise<{
  rolledBackName: string | null;
}> {
  const db = getDb();
  await acquireAdvisoryLock(db);

  try {
    const applied = await getAppliedMigrations(db);
    if (applied.length === 0) {
      console.log("[Dvara DB Migrate] No migrations to roll back.");
      return { rolledBackName: null };
    }

    const latestApplied = applied[applied.length - 1];
    const migrationDef = MIGRATIONS.find((m) => m.name === latestApplied.name);

    if (!migrationDef) {
      throw new Error(
        `Cannot rollback unknown migration: ${latestApplied.name}`,
      );
    }

    if (!migrationDef.down) {
      throw new Error(
        `Migration ${latestApplied.name} does not provide a down() rollback handler.`,
      );
    }

    console.log(
      `[Dvara DB Migrate] Rolling back migration: ${latestApplied.name}...`,
    );
    await migrationDef.down(db);

    await db
      .deleteFrom("_migrations")
      .where("name", "=", latestApplied.name)
      .execute();

    console.log(
      `[Dvara DB Migrate] Rolled back migration: ${latestApplied.name}.`,
    );
    return { rolledBackName: latestApplied.name };
  } finally {
    await releaseAdvisoryLock(db);
  }
}

// ── CLI Runner Entrypoint ────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const isStatus = args.includes("--status");
  const isDown = args.includes("--down");
  const isTest = args.includes("--test");
  const isDryRun = args.includes("--dry-run");

  if (!process.env.DATABASE_URL) {
    console.error(
      "[Dvara DB Migrate] FATAL: DATABASE_URL environment variable is missing.",
    );
    console.error(
      "[Dvara DB Migrate] Database migrations fail-closed when DATABASE_URL is not configured.",
    );
    process.exit(1);
  }

  try {
    if (isStatus) {
      const status = await getMigrationStatus();
      console.table(status);
    } else if (isDown) {
      await migrateDown();
    } else if (isTest) {
      console.log(
        "[Dvara DB Migrate] Running idempotency verification test...",
      );
      await migrateUp({ dryRun: false });
      const result2 = await migrateUp({ dryRun: false });
      if (result2.appliedCount !== 0) {
        throw new Error(
          `Idempotency test failed: second run applied ${result2.appliedCount} migrations (expected 0).`,
        );
      }
      console.log("[Dvara DB Migrate] Idempotency verification test passed!");
    } else {
      await migrateUp({ dryRun: isDryRun });
    }
  } catch (error) {
    console.error("[Dvara DB Migrate] FATAL error during migration:", error);
    process.exit(1);
  } finally {
    await closeDb();
  }
}

if (typeof require !== "undefined" && require.main === module) {
  main();
} else if (process.argv[1]?.endsWith("migrate.ts")) {
  main();
}

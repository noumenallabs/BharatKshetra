import { describe, it } from "node:test";
import assert from "node:assert";
import {
  DatabaseConfigurationError,
  DatabaseConnectionError,
  DatabaseError,
  getPool,
  getDb,
  closeDb,
} from "@/lib/db";
import { MIGRATIONS } from "@/lib/db/migrate";

describe("Database Fail-Closed & Connection Configuration", () => {
  it("defines standard database error hierarchies", () => {
    const err = new DatabaseConfigurationError("Config missing");
    assert.ok(err instanceof DatabaseError);
    assert.ok(err instanceof Error);
    assert.strictEqual(err.name, "DatabaseConfigurationError");

    const connErr = new DatabaseConnectionError("Conn failed");
    assert.ok(connErr instanceof DatabaseError);
    assert.strictEqual(connErr.name, "DatabaseConnectionError");
  });

  it("throws DatabaseConfigurationError when DATABASE_URL is unset", () => {
    const prevUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      assert.throws(() => {
        getPool();
      }, DatabaseConfigurationError);
    } finally {
      if (prevUrl) process.env.DATABASE_URL = prevUrl;
    }
  });

  it("registers required migrations in chronological order with checksums", () => {
    assert.ok(MIGRATIONS.length >= 2);
    assert.strictEqual(MIGRATIONS[0].name, "v001_initial");
    assert.ok(MIGRATIONS[0].checksum.length > 0);
    assert.strictEqual(typeof MIGRATIONS[0].up, "function");

    assert.strictEqual(MIGRATIONS[1].name, "v002_governance_and_jobs");
    assert.ok(MIGRATIONS[1].checksum.length > 0);
    assert.strictEqual(typeof MIGRATIONS[1].up, "function");

    const scoringIdxMigration = MIGRATIONS.find((m) => m.name === "v015_scoring_indexes");
    assert.ok(scoringIdxMigration, "v015_scoring_indexes migration should be registered");
    assert.ok(scoringIdxMigration.checksum.length > 0);
    assert.strictEqual(typeof scoringIdxMigration.up, "function");
    assert.strictEqual(typeof scoringIdxMigration.down, "function");

    const correctionSubmittedByMigration = MIGRATIONS.find((m) => m.name === "v016_correction_submitted_by");
    assert.ok(correctionSubmittedByMigration, "v016_correction_submitted_by migration should be registered");
    assert.ok(correctionSubmittedByMigration.checksum.length > 0);
    assert.strictEqual(typeof correctionSubmittedByMigration.up, "function");
    assert.strictEqual(typeof correctionSubmittedByMigration.down, "function");

    const filterIdxMigration = MIGRATIONS.find((m) => m.name === "v017_filter_junction_indexes");
    assert.ok(filterIdxMigration, "v017_filter_junction_indexes migration should be registered");
    assert.ok(filterIdxMigration.checksum.length > 0);
    assert.strictEqual(typeof filterIdxMigration.up, "function");
    assert.strictEqual(typeof filterIdxMigration.down, "function");

    const searchIdxMigration = MIGRATIONS.find((m) => m.name === "v018_search_trgm_indexes");
    assert.ok(searchIdxMigration, "v018_search_trgm_indexes migration should be registered");
    assert.ok(searchIdxMigration.checksum.length > 0);
    assert.strictEqual(typeof searchIdxMigration.up, "function");
    assert.strictEqual(typeof searchIdxMigration.down, "function");
  });

  describe("closeDb() Lifecycle and Pool Teardown", () => {
    it("safely handles closeDb() when no database connection was created", async () => {
      await assert.doesNotReject(async () => {
        await closeDb();
      });
    });

    it("safely and idempotently closes database and pool without double end errors", async () => {
      const prevUrl = process.env.DATABASE_URL;
      process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:5432/dvara_test";

      try {
        const pool = getPool();
        const db = getDb();
        assert.ok(pool);
        assert.ok(db);

        // First close call should close Kysely and pool
        await assert.doesNotReject(async () => {
          await closeDb();
        });

        // Second close call must be safely idempotent and not throw
        await assert.doesNotReject(async () => {
          await closeDb();
        });
      } finally {
        if (prevUrl) {
          process.env.DATABASE_URL = prevUrl;
        } else {
          delete process.env.DATABASE_URL;
        }
      }
    });

    it("safely closes pool when only pool was initialized without Kysely db instance", async () => {
      const prevUrl = process.env.DATABASE_URL;
      process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:5432/dvara_test";

      try {
        const pool = getPool();
        assert.ok(pool);

        await assert.doesNotReject(async () => {
          await closeDb();
        });
      } finally {
        if (prevUrl) {
          process.env.DATABASE_URL = prevUrl;
        } else {
          delete process.env.DATABASE_URL;
        }
      }
    });
  });
});

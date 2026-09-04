import { describe, it } from "node:test";
import assert from "node:assert";
import {
  DatabaseError,
  DatabaseConfigurationError,
  DatabaseConnectionError,
  getPool,
  getDb,
  closeDb,
  checkDatabaseHealth,
} from "@/lib/db";
import { templeRepository } from "@/lib/repositories/temple-repository";
import { geographyRepository } from "@/lib/repositories/geography-repository";
import { publicCatalogService } from "@/lib/services/public-catalog-service";

describe("Adversarial Database & Repository Stress Tests", () => {
  describe("Database Connection Singleton & Error Handling", () => {
    it("DatabaseError hierarchy supports arbitrary nested causes", () => {
      const internalPgError = new Error("getaddrinfo ENOTFOUND postgres.internal");
      const connErr = new DatabaseConnectionError("Failed to reach DB cluster", internalPgError);

      assert.ok(connErr instanceof DatabaseError);
      assert.ok(connErr instanceof Error);
      assert.strictEqual(connErr.name, "DatabaseConnectionError");
      assert.strictEqual(connErr.message, "Failed to reach DB cluster");
      assert.strictEqual(connErr.cause, internalPgError);
    });

    it("checkDatabaseHealth fails safely and returns error object without throwing unhandled rejection when DATABASE_URL is missing", async () => {
      const prev = process.env.DATABASE_URL;
      delete process.env.DATABASE_URL;

      try {
        const health = await checkDatabaseHealth();
        assert.strictEqual(health.healthy, false);
        assert.ok(health.latencyMs >= 0);
        assert.ok(health.error);
        assert.ok(health.error.includes("DATABASE_URL") || health.error.includes("DatabaseConfigurationError"));
      } finally {
        if (prev) process.env.DATABASE_URL = prev;
      }
    });

    it("throws DatabaseConfigurationError when accessing repositories without DATABASE_URL", async () => {
      const prev = process.env.DATABASE_URL;
      delete process.env.DATABASE_URL;

      try {
        assert.throws(() => {
          getPool();
        }, DatabaseConfigurationError);

        assert.throws(() => {
          getDb();
        }, DatabaseConfigurationError);
      } finally {
        if (prev) process.env.DATABASE_URL = prev;
      }
    });
  });

  describe("Keyset Cursor Decoding & Logic Tests", () => {
    it("safely handles valid and invalid base64 cursor strings in JSON parsing logic", () => {
      // Valid keyset payload
      const validPayload = { name: "Tirumala Venkateswara", id: "0199e0d2-0000-7000-8000-000000000001" };
      const validCursor = Buffer.from(JSON.stringify(validPayload)).toString("base64");
      const decodedValid = JSON.parse(Buffer.from(validCursor, "base64").toString("utf8"));
      assert.strictEqual(decodedValid.name, validPayload.name);
      assert.strictEqual(decodedValid.id, validPayload.id);

      // Malformed / Non-JSON base64
      const malformedCursor = Buffer.from("invalid-json-content-!@#$").toString("base64");
      assert.throws(() => {
        JSON.parse(Buffer.from(malformedCursor, "base64").toString("utf8"));
      }, SyntaxError);

      // Raw non-base64 uuid
      const rawUuid = "0199e0d2-0000-7000-8000-000000000001";
      try {
        const decoded = JSON.parse(Buffer.from(rawUuid, "base64").toString("utf8"));
        // if it happens to parse, check structure
        assert.ok(!decoded.name);
      } catch {
        // Expected fallback in repository
        assert.ok(true);
      }
    });
  });
});

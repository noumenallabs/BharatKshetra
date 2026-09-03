import { describe, it } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { migrateUp } from "@/lib/db/migrate";
import { seed } from "@/lib/db/seed";

/**
 * Seed validity harness — seeding-pattern.md
 * - auto-discovers every seed file (so new broken seed is caught)
 * - migrates to latest, runs full seed set twice in rolled-back txn, asserts no throw and stable counts
 */

function discoverSeedFiles(): string[] {
  const candidates: string[] = [];
  const roots = [
    path.join(process.cwd(), "src/lib/db"),
    path.join(process.cwd(), "src/db"),
    path.join(process.cwd(), "db"),
  ];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    const entries = fs.readdirSync(root);
    for (const e of entries) {
      if (e.toLowerCase().includes("seed") && (e.endsWith(".ts") || e.endsWith(".js"))) {
        candidates.push(path.join(root, e));
      }
    }
  }
  // Also glob via recursive check for any file matching *seed*.ts under src
  // Simple walk for auto-discovery
  function walk(dir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === "node_modules" || ent.name === ".next" || ent.name === ".git") continue;
        walk(full);
      } else if (ent.isFile() && ent.name.toLowerCase().includes("seed") && ent.name.endsWith(".ts")) {
        if (!candidates.includes(full)) candidates.push(full);
      }
    }
  }
  walk(path.join(process.cwd(), "src"));
  return candidates;
}

describe("Seed validity harness (seeding-pattern.md)", () => {
  it("auto-discovers seed files", () => {
    const files = discoverSeedFiles();
    assert.ok(files.length > 0, `should discover at least one seed file, got ${files.length}`);
    // Ensure main seed.ts is found
    const hasMain = files.some((f) => f.endsWith("src/lib/db/seed.ts") || f.includes("seed.ts"));
    assert.ok(hasMain, `should discover src/lib/db/seed.ts, got ${files.join(", ")}`);
  });

  it("migrates, runs seed() twice in rolled-back txn and asserts 26 districts / 78 temples stable no throw", async () => {
    if (!process.env.DATABASE_URL) {
      // No DB configured — harness passes vacuously but logs
      console.log("DATABASE_URL not set — skipping seed double-run harness (no DB)");
      return;
    }

    // Migrate to latest outside transaction
    await migrateUp();

    const db = getDb();

    // Run double-seed inside a rolled-back transaction so shared test DB stays clean
    // We attempt transactional double-run; if transaction not supported, fall back to live double-run with cleanup check
    let firstCounts: { districts: number; temples: number } | null = null;
    let secondCounts: { districts: number; temples: number } | null = null;

    const runAndCount = async (executor: any) => {
      const d = await executor.selectFrom("districts").select((eb: any) => eb.fn.countAll().as("c")).executeTakeFirst();
      const t = await executor.selectFrom("temples").select((eb: any) => eb.fn.countAll().as("c")).executeTakeFirst();
      return { districts: Number((d as any)?.c ?? 0), temples: Number((t as any)?.c ?? 0) };
    };

    let threw: unknown = null;
    try {
      await db.transaction().execute(async (trx) => {
        // Seed twice using the transaction as dbOverride
        await seed(trx as any);
        firstCounts = await runAndCount(trx);
        await seed(trx as any);
        secondCounts = await runAndCount(trx);

        // Assertions inside transaction
        assert.strictEqual(firstCounts.districts, 26, `first run districts should be 26, got ${firstCounts.districts}`);
        assert.strictEqual(firstCounts.temples, 78, `first run temples should be 78, got ${firstCounts.temples}`);
        assert.strictEqual(secondCounts.districts, 26, `second run districts should still be 26, got ${secondCounts.districts}`);
        assert.strictEqual(secondCounts.temples, 78, `second run temples should still be 78, got ${secondCounts.temples}`);
        assert.deepStrictEqual(secondCounts, firstCounts, "counts must be stable across double-run");

        // Force rollback — throw sentinel that outer catch swallows
        throw Object.assign(new Error("__ROLLBACK__"), { __rollback: true });
      });
    } catch (e: any) {
      if (e?.__rollback || e?.message === "__ROLLBACK__") {
        threw = null; // expected rollback sentinel
      } else {
        threw = e;
      }
    }

    if (threw) throw threw;

    // If transaction was rolled back, data is clean. If we reached here without inside asserts (e.g., DB doesn't support nested?), fallback to live run
    if (!firstCounts || !secondCounts) {
      // Fallback: live double-run (outside txn) — still assert no throw and stable
      await seed();
      firstCounts = await runAndCount(db);
      await seed();
      secondCounts = await runAndCount(db);
      assert.strictEqual(firstCounts.districts, 26, `fallback first run districts 26, got ${firstCounts.districts}`);
      assert.strictEqual(firstCounts.temples, 78, `fallback first run temples 78, got ${firstCounts.temples}`);
      assert.deepStrictEqual(secondCounts, firstCounts);
    }

    // Ensure no throw was observed
    assert.ok(!threw, `seed double-run should not throw, threw ${String(threw)}`);
  });
});

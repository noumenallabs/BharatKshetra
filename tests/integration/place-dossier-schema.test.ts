import { after, describe, it } from "node:test";
import assert from "node:assert";
import type { PoolClient } from "pg";
import { closeDb, getPool } from "../../src/lib/db";
import { MIGRATIONS } from "../../src/lib/db/migrate";

// Needs a migrated database (DATABASE_URL). Run with `pnpm test:integration`.
// Step 1 of the place/dossier model: the schema and roles exist alongside the
// legacy tables, and the database itself enforces the publication rules.
// Every case runs in a transaction that is rolled back.

async function inTx(fn: (c: PoolClient) => Promise<void>) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await fn(client);
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

async function expectError(c: PoolClient, sqlText: string, pattern: RegExp) {
  await c.query("SAVEPOINT expect_error");
  await assert.rejects(c.query(sqlText), pattern);
  await c.query("ROLLBACK TO SAVEPOINT expect_error");
}

const SOURCED = `'https://www.openstreetmap.org/node/1', 'ODbL-1.0'`;

describe("place/dossier schema (v009, v011, v012)", () => {
  after(() => closeDb());

  it("registers the additive migrations, each with a rollback", () => {
    for (const name of [
      "v009_place_dossier",
      "v011_place_candidates",
      "v012_corrections",
    ]) {
      const m = MIGRATIONS.find((x) => x.name === name);
      assert.ok(m, `${name} registered`);
      assert.strictEqual(typeof m.down, "function", `${name} has down()`);
    }
  });

  it("an active place needs a source URL and license; withdrawn places do not", () =>
    inTx(async (c) => {
      await expectError(
        c,
        `INSERT INTO places (slug, primary_name, geom, state_slug, source_name, status)
         VALUES ('t-unsourced', 'Test', ST_SetSRID(ST_Point(78.9, 16.1), 4326), 'andhra-pradesh', 'Test', 'active')`,
        /check constraint/,
      );
      await c.query(
        `INSERT INTO places (slug, primary_name, geom, state_slug, source_name, status)
         VALUES ('t-withdrawn', 'Test', ST_SetSRID(ST_Point(78.9, 16.1), 4326), 'andhra-pradesh', 'Test', 'withdrawn')`,
      );
    }));

  it("projects active places into public_places and removes them when withdrawn", () =>
    inTx(async (c) => {
      const before = await c.query("SELECT version FROM catalog_version");
      const { rows } = await c.query(
        `INSERT INTO places (slug, primary_name, geom, state_slug, source_name, source_url, source_license)
         VALUES ('t-active', 'Test', ST_SetSRID(ST_Point(78.9, 16.1), 4326), 'andhra-pradesh', 'OSM', ${SOURCED})
         RETURNING id`,
      );
      const id = rows[0].id;
      const pub = await c.query(
        "SELECT slug FROM public_places WHERE id = $1",
        [id],
      );
      assert.strictEqual(pub.rows[0]?.slug, "t-active");
      const mid = await c.query("SELECT version FROM catalog_version");
      assert.ok(
        Number(mid.rows[0].version) > Number(before.rows[0].version),
        "catalog version bumps",
      );

      await c.query("UPDATE places SET status = 'withdrawn' WHERE id = $1", [
        id,
      ]);
      const gone = await c.query("SELECT 1 FROM public_places WHERE id = $1", [
        id,
      ]);
      assert.strictEqual(gone.rowCount, 0);
    }));

  it("published dossier revisions are immutable", () =>
    inTx(async (c) => {
      const { rows } = await c.query(
        `INSERT INTO places (slug, primary_name, geom, state_slug, source_name, source_url, source_license)
         VALUES ('t-rev', 'Test', ST_SetSRID(ST_Point(78.9, 16.1), 4326), 'andhra-pradesh', 'OSM', ${SOURCED})
         RETURNING id`,
      );
      const id = rows[0].id;
      await c.query("INSERT INTO dossiers (place_id) VALUES ($1)", [id]);
      await c.query(
        `INSERT INTO dossier_revisions (place_id, revision, snapshot, published_by)
         VALUES ($1, 1, '{"claims":[]}', gen_random_uuid())`,
        [id],
      );
      await expectError(
        c,
        `UPDATE dossier_revisions SET snapshot = '{}' WHERE place_id = '${id}'`,
        /immutable/,
      );
      await expectError(
        c,
        `DELETE FROM dossier_revisions WHERE place_id = '${id}'`,
        /immutable/,
      );
    }));

  it("bk_public reads only the public projection, never drafts or legacy tables", () =>
    inTx(async (c) => {
      await c.query("SET LOCAL ROLE bk_public");
      await c.query("SELECT count(*) FROM public_places");
      await c.query("SELECT count(*) FROM public_dossiers");
      await c.query("SELECT count(*) FROM public_states");
      for (const table of [
        "places",
        "dossiers",
        "dossier_revisions",
        "temples",
        "record_revisions",
      ]) {
        await expectError(
          c,
          `SELECT 1 FROM ${table} LIMIT 1`,
          /permission denied/,
        );
      }
      await expectError(
        c,
        `INSERT INTO public_places (id, slug, primary_name, geom, accuracy, state_slug, source_name, updated_at)
         VALUES (gen_random_uuid(), 'x', 'x', ST_SetSRID(ST_Point(0, 0), 4326), 'unverified', 'x', 'x', now())`,
        /permission denied/,
      );
    }));

  it("bk_worker can stage candidates but cannot publish", () =>
    inTx(async (c) => {
      await c.query("SET LOCAL ROLE bk_worker");
      await c.query("SELECT count(*) FROM place_candidates");
      await expectError(
        c,
        "UPDATE places SET primary_name = 'x'",
        /permission denied/,
      );
      await expectError(
        c,
        "SELECT 1 FROM dossiers LIMIT 1",
        /permission denied/,
      );
      await expectError(c, "DELETE FROM public_dossiers", /permission denied/);
    }));
});

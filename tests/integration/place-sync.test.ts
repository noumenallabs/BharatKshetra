import { after, describe, it } from "node:test";
import assert from "node:assert";
import type { PoolClient } from "pg";
import { closeDb, getPool } from "../../src/lib/db";

// Needs a migrated, seeded database (DATABASE_URL). Run with `pnpm test:integration`.
// Step 2 of the place/dossier model (v014): legacy temples are mirrored into
// places, and published ones are projected into public_places, as they change.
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

// A seeded launch temple: other test files create and delete their own temples
// concurrently, so never pick one of those.
async function anyTemple(c: PoolClient) {
  const { rows } = await c.query(
    `SELECT t.id, t.canonical_slug, t.state_id, t.district_id FROM temples t
       JOIN places p ON p.id = t.id
      WHERE t.status = 'published' AND p.status = 'active' AND t.evidence_tier = 'governed'
      ORDER BY t.canonical_slug LIMIT 1`,
  );
  assert.ok(
    rows[0],
    "expected a published, synced temple in the seeded database",
  );
  return rows[0] as {
    id: string;
    canonical_slug: string;
    state_id: string;
    district_id: string;
  };
}

describe("legacy temple → place sync (v014)", () => {
  after(() => closeDb());

  it("every published temple with a source URL is public, and nothing failed to sync", async () => {
    const pool = getPool();
    const { rows } = await pool.query(`
      SELECT
        (SELECT count(*) FROM temples t JOIN sources s ON s.id = t.location_source_id
          WHERE t.status = 'published' AND s.url ~* '^https?://') AS sourced,
        (SELECT count(*) FROM public_places pp JOIN temples t ON t.id = pp.id
          WHERE t.status = 'published') AS public,
        (SELECT count(*) FROM public_places pp JOIN temples t ON t.id = pp.id
          WHERE t.status <> 'published') AS leaked,
        (SELECT count(*) FROM place_sync_errors) AS errors`);
    assert.strictEqual(rows[0].public, rows[0].sourced);
    assert.strictEqual(
      Number(rows[0].leaked),
      0,
      "unpublished temples must never be public",
    );
    assert.strictEqual(Number(rows[0].errors), 0);
  });

  it("unpublishing a temple removes it from public_places; republishing restores it", () =>
    inTx(async (c) => {
      const t = await anyTemple(c);
      await c.query("UPDATE temples SET status = 'draft' WHERE id = $1", [
        t.id,
      ]);
      const hidden = await c.query(
        "SELECT 1 FROM public_places WHERE id = $1",
        [t.id],
      );
      assert.strictEqual(hidden.rowCount, 0);
      const place = await c.query("SELECT status FROM places WHERE id = $1", [
        t.id,
      ]);
      assert.strictEqual(place.rows[0].status, "withdrawn");

      await c.query("UPDATE temples SET status = 'published' WHERE id = $1", [
        t.id,
      ]);
      const back = await c.query(
        "SELECT slug FROM public_places WHERE id = $1",
        [t.id],
      );
      assert.strictEqual(back.rows[0]?.slug, t.canonical_slug);
    }));

  it("renames and moves follow the legacy record", () =>
    inTx(async (c) => {
      const t = await anyTemple(c);
      await c.query(
        "UPDATE temples SET name_en = 'Sync Test Name', latitude = 16.5, longitude = 80.5 WHERE id = $1",
        [t.id],
      );
      const { rows } = await c.query(
        "SELECT primary_name, ST_Y(geom) AS lat, ST_X(geom) AS lng FROM public_places WHERE id = $1",
        [t.id],
      );
      assert.deepStrictEqual(rows[0], {
        primary_name: "Sync Test Name",
        lat: 16.5,
        lng: 80.5,
      });
      const names = await c.query(
        "SELECT text FROM place_names WHERE place_id = $1 AND locale = 'en'",
        [t.id],
      );
      assert.deepStrictEqual(
        names.rows.map((r) => r.text),
        ["Sync Test Name"],
      );
    }));

  it("a published temple without a source URL is kept but not public", () =>
    inTx(async (c) => {
      const t = await anyTemple(c);
      const { rows } = await c.query(
        `INSERT INTO sources (id, title, type, quality_level) VALUES (gen_random_uuid(), 'No URL', 'text', 'C')
         RETURNING id`,
      );
      await c.query(
        "UPDATE temples SET location_source_id = $2 WHERE id = $1",
        [t.id, rows[0].id],
      );
      const place = await c.query("SELECT status FROM places WHERE id = $1", [
        t.id,
      ]);
      assert.strictEqual(place.rows[0].status, "withdrawn");
      const pub = await c.query("SELECT 1 FROM public_places WHERE id = $1", [
        t.id,
      ]);
      assert.strictEqual(pub.rowCount, 0);
      const errors = await c.query("SELECT count(*) FROM place_sync_errors");
      assert.strictEqual(Number(errors.rows[0].count), 0);
    }));

  it("deleting a temple withdraws its place instead of leaving it public", () =>
    inTx(async (c) => {
      const t = await anyTemple(c);
      // Clone a published temple so the delete is not blocked by its history.
      const cols = await c.query(
        `SELECT string_agg(quote_ident(column_name), ',' ORDER BY ordinal_position) AS list
           FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'temples' AND is_generated = 'NEVER'`,
      );
      const list = cols.rows[0].list as string;
      const { rows } = await c.query(
        `INSERT INTO temples (${list})
         SELECT ${list} FROM jsonb_populate_record(NULL::temples, (
           SELECT to_jsonb(t) || jsonb_build_object('id', gen_random_uuid(),
             'canonical_slug', 'sync-delete-test', 'published_revision_id', NULL)
             FROM temples t WHERE t.id = $1))
         RETURNING id`,
        [t.id],
      );
      const id = rows[0].id;
      const before = await c.query(
        "SELECT 1 FROM public_places WHERE id = $1",
        [id],
      );
      assert.strictEqual(
        before.rowCount,
        1,
        "the clone is public before the delete",
      );

      await c.query("DELETE FROM temples WHERE id = $1", [id]);
      const place = await c.query("SELECT status FROM places WHERE id = $1", [
        id,
      ]);
      assert.strictEqual(place.rows[0].status, "withdrawn");
      const pub = await c.query("SELECT 1 FROM public_places WHERE id = $1", [
        id,
      ]);
      assert.strictEqual(pub.rowCount, 0);
    }));

  it("licenses follow the source host", () =>
    inTx(async (c) => {
      const cases: Array<[string, string]> = [
        ["https://www.openstreetmap.org/node/1", "ODbL-1.0"],
        ["https://www.wikidata.org/wiki/Q1", "CC0-1.0"],
        ["https://te.wikipedia.org/wiki/X", "CC BY-SA 4.0"],
        [
          "https://bharat-kshetra.vercel.app/methodology",
          "Bharat Kshetra editorial",
        ],
        [
          "https://example.gov.in/temple",
          "Facts cited (name, location); no content reused",
        ],
      ];
      for (const [url, license] of cases) {
        const { rows } = await c.query("SELECT bk_source_license($1) AS l", [
          url,
        ]);
        assert.strictEqual(rows[0].l, license, url);
      }
    }));

  it("syncs non-Telugu name_local and name_local_lang into place_names with ISO 15924 script (v019)", () =>
    inTx(async (c) => {
      const t = await anyTemple(c);
      await c.query(
        "UPDATE temples SET name_local = $2, name_local_lang = $3 WHERE id = $1",
        [t.id, "श्री सिद्धिविनायक मंदिर", "mr"],
      );
      const names = await c.query(
        "SELECT locale, script, text FROM place_names WHERE place_id = $1 AND locale = 'mr'",
        [t.id],
      );
      assert.deepStrictEqual(names.rows, [
        { locale: "mr", script: "Deva", text: "श्री सिद्धिविनायक मंदिर" },
      ]);
    }));
});

import { after, describe, it } from "node:test";
import assert from "node:assert";
import { closeDb, getPool } from "../../src/lib/db";
import { GET_temple, GET_temples } from "../../src/lib/api/public-handlers";

// Needs a migrated, seeded database (DATABASE_URL). Run with `pnpm test:integration`.
// Step 3: public reads require the temple to be in the public projection
// (public_places) as well as published. A published temple whose location
// source has no URL is kept out of public_places by v014, so the public API
// must not serve it. The handlers use their own connections, so this test
// commits its change and restores it in `finally`.

describe("public reads are gated on the public projection", () => {
  after(() => closeDb());

  it("a published temple outside public_places is not listed or served", async () => {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT t.id, t.canonical_slug AS slug, t.location_source_id AS source_id
         FROM temples t JOIN public_places pp ON pp.id = t.id
        WHERE t.status = 'published' AND t.evidence_tier = 'governed'
        ORDER BY t.canonical_slug LIMIT 1`,
    );
    const temple = rows[0] as { id: string; slug: string; source_id: string };
    assert.ok(temple, "expected a public launch temple");

    const before = await GET_temple(
      new Request(`http://localhost/api/v1/temples/${temple.slug}`),
      {
        params: Promise.resolve({ templeSlug: temple.slug }),
      },
    );
    assert.strictEqual(before.status, 200, "served while in the projection");

    const noUrl = await pool.query(
      `INSERT INTO sources (id, title, type, quality_level) VALUES (gen_random_uuid(), 'Gate test (no URL)', 'text', 'C')
       RETURNING id`,
    );
    const noUrlId = noUrl.rows[0].id as string;
    try {
      await pool.query(
        "UPDATE temples SET location_source_id = $2 WHERE id = $1",
        [temple.id, noUrlId],
      );
      const projected = await pool.query(
        "SELECT 1 FROM public_places WHERE id = $1",
        [temple.id],
      );
      assert.strictEqual(
        projected.rowCount,
        0,
        "v014 withdraws it from the projection",
      );

      const detail = await GET_temple(
        new Request(`http://localhost/api/v1/temples/${temple.slug}`),
        {
          params: Promise.resolve({ templeSlug: temple.slug }),
        },
      );
      assert.strictEqual(detail.status, 404);

      const list = await GET_temples(
        new Request(
          `http://localhost/api/v1/temples?search=${encodeURIComponent(temple.slug)}&limit=100`,
        ),
      );
      const json = await list.json();
      const ids = (json.items ?? []).map((i: { id: string }) => i.id);
      assert.ok(!ids.includes(temple.id), "not listed");
    } finally {
      await pool.query(
        "UPDATE temples SET location_source_id = $2 WHERE id = $1",
        [temple.id, temple.source_id],
      );
      await pool.query("DELETE FROM sources WHERE id = $1", [noUrlId]);
    }
    const restored = await pool.query(
      "SELECT 1 FROM public_places WHERE id = $1",
      [temple.id],
    );
    assert.strictEqual(restored.rowCount, 1, "restored to the projection");
  });
});

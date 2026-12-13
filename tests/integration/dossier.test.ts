import { test } from "node:test";
import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { closeDb, getDb, sql } from "../../src/lib/db";
import { closePublicDb, getPublicDb } from "../../src/lib/db/public";
import {
  publishDossier,
  reviewDossier,
  saveDraft,
  unpublishDossier,
} from "../../src/lib/editorial/dossier";
import {
  findPlace,
  browsePlaces,
  sitemapEntries,
  placeTile,
} from "../../src/lib/repositories/public-place";

test(
  "dossier publication is atomic and isolates public readers and workers",
  {
    skip: !process.env.DATABASE_URL,
  },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname.endsWith("_test"),
      "Use an isolated local _test database",
    );
    const db = getDb();
    t.after(async () => {
      await closePublicDb();
      await closeDb();
    });
    const id = randomUUID();
    const editor = randomUUID();
    const reviewer = randomUUID();
    const slug = "dossier-" + id;
    const snapshot = {
      claims: [
        {
          kind: "official_record",
          text: "Reviewed claim",
          citations: [{ title: "Fixture", url: "https://example.org/record" }],
        },
      ],
    };
    await sql`INSERT INTO places(id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
    VALUES (${id},${slug},${slug},ST_SetSRID(ST_Point(78,15),4326),'andhra-pradesh','Fixture',
    'https://example.org/record','CC0')`.execute(db);
    const role = await sql<{
      role: string;
    }>`SELECT current_user AS role`.execute(getPublicDb());
    assert.equal(role.rows[0].role, "bk_public");
    for (const name of ["dossiers", "temples", "dossier_revisions"]) {
      await assert.rejects(
        sql`SELECT 1 FROM ${sql.table(name)} LIMIT 1`.execute(getPublicDb()),
        { code: "42501" },
      );
    }
    await db.transaction().execute(async (tx) => {
      await sql`SET LOCAL ROLE bk_worker`.execute(tx);
      const check = await sql<{
        allowed: boolean;
      }>`SELECT has_table_privilege('public_dossiers','INSERT')
      OR has_table_privilege('dossier_revisions','INSERT') AS allowed`.execute(
        tx,
      );
      assert.equal(check.rows[0].allowed, false);
    });
    assert.equal(await saveDraft(id, 0, editor, { claims: [] }), 1);
    await sql`UPDATE dossiers SET flagship=true WHERE place_id=${id}`.execute(
      db,
    );
    await assert.rejects(reviewDossier(id, 1, editor), { status: 422 });
    assert.equal(await reviewDossier(id, 1, reviewer), 2);
    await assert.rejects(publishDossier(id, 2, reviewer), { status: 422 });
    assert.equal((await findPlace(slug))?.dossier, null);
    assert.equal(await saveDraft(id, 2, editor, snapshot), 3);
    assert.equal(await reviewDossier(id, 3, reviewer), 4);
    await assert.rejects(publishDossier(id, 4, editor), { status: 422 });
    const race = await Promise.allSettled([
      publishDossier(id, 4, reviewer),
      publishDossier(id, 4, reviewer),
    ]);
    assert.equal(
      race.filter((entry) => entry.status === "fulfilled").length,
      1,
    );
    const stale = race.find((entry) => entry.status === "rejected");
    assert.equal(stale?.reason.status, 412);
    const before = await findPlace(slug);
    assert.deepEqual(before?.dossier, snapshot);
    const list = await browsePlaces({ search: slug });
    const tile = await placeTile(8, 183, 117, { search: slug });
    assert.ok(tile.includes(Buffer.from(slug)));
    const sitemap = (await sitemapEntries(50000, 0)).find(
      (row) => row.path === "/temples/" + slug,
    );
    assert.ok(sitemap);
    assert.equal(
      await saveDraft(id, 5, editor, {
        ...snapshot,
        summary: "Unpublished update",
      }),
      6,
    );
    assert.deepEqual(await findPlace(slug), before);
    assert.deepEqual(await browsePlaces({ search: slug }), list);
    assert.deepEqual(await placeTile(8, 183, 117, { search: slug }), tile);
    assert.deepEqual(
      (await sitemapEntries(50000, 0)).find(
        (row) => row.path === "/temples/" + slug,
      ),
      sitemap,
    );
    await assert.rejects(
      sql`UPDATE dossier_revisions SET snapshot='{}' WHERE place_id=${id}`.execute(
        db,
      ),
      /immutable/,
    );
    const events = await sql<{ audit: number; jobs: number }>`SELECT
    (SELECT count(*)::int FROM audit_events WHERE entity_id=${id}) AS audit,
    (SELECT count(*)::int FROM background_jobs WHERE payload->>'placeId'=${id}) AS jobs`.execute(
      db,
    );
    assert.deepEqual(events.rows[0], { audit: 1, jobs: 1 });
    assert.equal(await unpublishDossier(id, 6, reviewer), 7);
    assert.equal((await findPlace(slug))?.dossier, null);
    await sql`UPDATE places SET status='withdrawn' WHERE id=${id}`.execute(db);
    assert.equal(await findPlace(slug), null);
  },
);

test(
  "legacy rehearsal holds unsupported records, reports duplicate slugs and rolls back",
  {
    skip: !process.env.DATABASE_URL,
  },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname.endsWith("_test"),
    );
    const { stageLegacy } =
      await import("../../scripts/place-migration-dry-run");
    const db = getDb();
    t.after(closeDb);
    const slug = "rehearse-" + randomUUID();
    const rollback = new Error("Done");
    await assert.rejects(
      db.transaction().execute(async (tx) => {
        await sql`CREATE TEMP TABLE states ON COMMIT DROP AS SELECT gen_random_uuid() AS id, 'test' AS slug;
      CREATE TEMP TABLE districts ON COMMIT DROP AS SELECT gen_random_uuid() AS id,id AS state_id,'sample' AS slug FROM states;
      CREATE TEMP TABLE temples ON COMMIT DROP AS SELECT gen_random_uuid() AS id, d.state_id,d.id AS district_id,
        'published'::text AS status,'Temporary'::text AS canonical_slug,'Sample' AS name_en,'నమూనా' AS name_te,
        'unreviewed history' AS summary_en,15::float AS latitude,78::float AS longitude,
        'standard' AS prominence,'governed' AS evidence_tier FROM districts d,generate_series(1,3)`.execute(
          tx,
        );
        await sql`UPDATE temples SET canonical_slug=${slug} WHERE id=(SELECT id FROM temples LIMIT 1)`.execute(
          tx,
        );
        const first = await stageLegacy(tx);
        assert.equal(first.placesAdded, 1);
        assert.equal(first.draftsAdded, 1);
        assert.equal(first.unresolved, 2);
        const repeat = await stageLegacy(tx);
        assert.equal(repeat.placesAdded, 0);
        assert.equal(repeat.draftsAdded, 0);
        const staged =
          await sql`SELECT d.status,p.accuracy,p.id=t.id AS preserved,
      EXISTS(SELECT FROM public_places WHERE slug=p.slug) AS visible FROM places p
      JOIN dossiers d ON d.place_id=p.id JOIN temples t ON t.canonical_slug=p.slug WHERE p.slug=${slug}`.execute(
            tx,
          );
        assert.deepEqual(staged.rows, [
          {
            status: "draft",
            accuracy: "unverified",
            preserved: true,
            visible: false,
          },
        ]);
        throw rollback;
      }),
      rollback,
    );
    assert.equal(
      (await sql`SELECT FROM places WHERE slug=${slug}`.execute(db)).rows
        .length,
      0,
    );
  },
);

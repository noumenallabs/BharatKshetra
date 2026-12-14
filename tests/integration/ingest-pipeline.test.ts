import { test } from "node:test";
import assert from "node:assert/strict";
import { getDb, closeDb } from "../../src/lib/db";
import { sql } from "kysely";
import { handleImportProcess } from "../../src/lib/ingest/jobs/import-process";
import { osmConnector } from "../../src/lib/ingest/connectors/osm";
import { stageCandidate } from "../../src/lib/ingest/place-candidate";

const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const local =
  url &&
  ["localhost", "127.0.0.1"].includes(url.hostname) &&
  url.pathname.endsWith("_test");

test(
  "OSM replay, partial feeds and source edits preserve attributed pins without publishing",
  { skip: !local },
  async (t) => {
    const db = getDb();
    const id = Date.now();
    const ids = [`osm:node/${id}`, `osm:way/${id}`];
    const state = "lakshadweep";
    const key = "ingest:watermark:osm:" + state;
    const traceId = crypto.randomUUID();
    const node = {
      id,
      type: "node",
      tags: { name: `Fixture ${id}` },
      lat: 10.56,
      lon: 72.63,
    };
    const way = {
      id,
      type: "way",
      tags: { name: `Fixture way ${id}` },
      center: { lat: 10.57, lon: 72.64 },
    };
    let partial = false;
    t.mock.method(
      globalThis,
      "fetch",
      async (_url: string, init: RequestInit) => {
        const request = decodeURIComponent(String(init.body));
        const elements = request.includes("out bb")
          ? [{ bounds: { minlat: 10, minlon: 72, maxlat: 11, maxlon: 73 } }]
          : request.includes("(node[")
            ? [node]
            : partial
              ? []
              : [way];
        return Response.json({ elements });
      },
    );
    const places = () =>
      sql<{ id: string; primary_name: string; source_license: string }>`
    SELECT p.id,p.primary_name,p.source_license FROM public_places p JOIN place_external_ids e
      ON e.place_id=p.id WHERE e.connector_id='osm' AND external_id=ANY(${ids}::text[]) ORDER BY e.external_id`.execute(
        db,
      );
    try {
      const run = () =>
        handleImportProcess({ connector: "osm", stateSlug: state, traceId });
      assert.deepEqual(await run(), { totalProcessed: 2, totalFailed: 0 });
      const original = (await places()).rows;
      assert.equal(original.length, 2);
      assert.ok(original.every((p) => p.source_license === "ODbL-1.0"));
      assert.deepEqual(await run(), { totalProcessed: 0, totalFailed: 0 });
      partial = true;
      node.tags.name = "Revised name for review";
      assert.equal((await run()).totalProcessed, 1);
      assert.deepEqual((await places()).rows, original);
      const raw = {
        externalId: ids[0],
        sourceUrl: `https://www.openstreetmap.org/node/${id}`,
        license: "ODbL-1.0",
        checksum: "v3",
        fetchedAt: new Date().toISOString(),
        payload: { ...node, lat: 10.58 },
      };
      const results = await Promise.all([
        stageCandidate(osmConnector, raw, state),
        stageCandidate(osmConnector, raw, state),
      ]);
      assert.equal(results.filter(Boolean).length, 1);
      const excluded = {
        ...raw,
        payload: { ...node, tags: { name: "Jama Masjid" } },
      };
      assert.equal(await stageCandidate(osmConnector, excluded, state), false);
      const rejected =
        await sql`SELECT id FROM place_candidates WHERE connector_id='osm' AND external_id=${ids[0]} AND status='rejected'`.execute(
          db,
        );
      assert.equal(rejected.rows.length, 1);
      assert.deepEqual((await places()).rows, original);
      const drafts =
        await sql`SELECT 1 FROM dossiers WHERE place_id=ANY(${original.map((p) => p.id)}::uuid[])`.execute(
          db,
        );
      assert.equal(drafts.rows.length, 0);
    } finally {
      const owned = (await places()).rows.map((p) => p.id);
      await sql`DELETE FROM background_jobs WHERE job_type=${key} AND payload->'lastPayload'->>'traceId'=${traceId}`.execute(
        db,
      );
      await sql`DELETE FROM place_candidates WHERE external_id=ANY(${ids}::text[])`.execute(
        db,
      );
      await sql`DELETE FROM place_external_ids WHERE external_id=ANY(${ids}::text[])`.execute(
        db,
      );
      await sql`UPDATE places SET status='withdrawn' WHERE id=ANY(${owned}::uuid[])`.execute(
        db,
      );
      await sql`DELETE FROM places WHERE id=ANY(${owned}::uuid[])`.execute(db);
      await closeDb();
    }
  },
);

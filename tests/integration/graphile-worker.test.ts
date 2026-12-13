import { test } from "node:test";
import { strict as assert } from "node:assert";
import { runMigrations, runOnce } from "graphile-worker";
import { Client } from "pg";
import { closeDb, getPool } from "../../src/lib/db";
import { tasks } from "../../src/worker";

const url = process.env.DATABASE_URL && new URL(process.env.DATABASE_URL);
const local =
  url &&
  ["localhost", "127.0.0.1"].includes(url.hostname) &&
  url.pathname.endsWith("_test");

test(
  "admin queues one job and Graphile processes it as bk_worker",
  { skip: !local },
  async (t) => {
    const original = process.env.DATABASE_URL!;
    const worker = new URL(original);
    worker.searchParams.set("options", "-c role=bk_worker");
    process.env.DATABASE_URL = worker.toString();
    const pgPool = getPool();
    const owner = new Client({ connectionString: original });
    await owner.connect();
    const id = Date.now();
    const slug = "osm-node-" + id;
    const state = "goa";
    const connector = "osm";
    let jobId: string | undefined;
    t.mock.method(
      globalThis,
      "fetch",
      async (_url: string, init: RequestInit) => {
        const q = decodeURIComponent(String(init.body));
        const elements = q.includes("out bb")
          ? [{ bounds: { minlat: 15, minlon: 73, maxlat: 16, maxlon: 74 } }]
          : q.includes("(node[")
            ? [
                {
                  id,
                  type: "node",
                  tags: { name: "Queue fixture " + id },
                  lat: 15.4,
                  lon: 73.8,
                },
              ]
            : [];
        return Response.json({ elements });
      },
    );
    try {
      await runMigrations({ pgPool });
      assert.equal(
        (await pgPool.query("SELECT current_user")).rows[0].current_user,
        "bk_worker",
      );
      assert.equal(
        (await pgPool.query("SELECT count(*) FROM graphile_worker.jobs"))
          .rows[0].count,
        0,
        "This test requires an isolated empty queue",
      );
      await owner.query("SET ROLE bk_admin");
      const enqueue = async () =>
        (
          await owner.query(
            "SELECT graphile_worker.enqueue_import($1,$2) AS id",
            [connector, state],
          )
        ).rows[0].id;
      jobId = await enqueue();
      assert.equal(await enqueue(), jobId);
      await owner.query("RESET ROLE");
      await runOnce({ pgPool, taskList: tasks });
      const job = await owner.query(
        "SELECT last_error FROM graphile_worker.jobs WHERE id=$1",
        [jobId],
      );
      assert.deepEqual(job.rows, []);
      const pins = await owner.query(
        "SELECT primary_name FROM public_places WHERE slug=$1",
        [slug],
      );
      assert.deepEqual(pins.rows, [{ primary_name: "Queue fixture " + id }]);
    } finally {
      await owner.query("RESET ROLE");
      if (jobId) {
        await owner.query(
          "SELECT graphile_worker.complete_jobs(ARRAY[$1::bigint])",
          [jobId],
        );
        await owner.query(
          "DELETE FROM background_jobs WHERE job_type='ingest:watermark:osm:goa' AND payload->'lastPayload'->>'traceId'=$1",
          [jobId],
        );
      }
      await owner.query("DELETE FROM place_candidates WHERE external_id=$1", [
        "osm:node/" + id,
      ]);
      await owner.query("DELETE FROM place_external_ids WHERE external_id=$1", [
        "osm:node/" + id,
      ]);
      await owner.query("UPDATE places SET status='withdrawn' WHERE slug=$1", [
        slug,
      ]);
      await owner.query("DELETE FROM places WHERE slug=$1", [slug]);
      await owner.end();
      await closeDb();
      process.env.DATABASE_URL = original;
    }
  },
);

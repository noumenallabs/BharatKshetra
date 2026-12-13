import { run, type TaskList } from "graphile-worker";
import { sql } from "kysely";
import { z } from "zod";
import { closeDb, getDb, getPool } from "../lib/db";
import { handleImportProcess } from "../lib/ingest/jobs/import-process";

const importJob = z.object({
  connector: z.string().min(1),
  stateSlug: z.string().min(1).nullish(),
});
export const tasks: TaskList = {
  async import_process(payload, helpers) {
    const result = await handleImportProcess({
      ...importJob.parse(payload),
      traceId: helpers.job.id,
    });
    if (result.totalFailed) throw new Error("One or more source shards failed");
  },
  async pii_purge() {
    await sql`UPDATE correction_submissions SET contact_email=NULL
      WHERE status='closed' AND created_at < now() - interval '180 days'
        AND contact_email IS NOT NULL`.execute(getDb());
  },
};

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.WORKER_DATABASE_URL
  ) {
    throw new Error(
      "WORKER_DATABASE_URL must identify the restricted worker login",
    );
  }
  const connection =
    process.env.WORKER_DATABASE_URL || process.env.DATABASE_URL;
  if (!connection) throw new Error("Worker database connection required");
  const url = new URL(connection);
  // Keep Graphile schema ownership stable across changes of the login account.
  url.searchParams.set("options", "-c role=bk_worker");
  process.env.DATABASE_URL = url.toString();
  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT has_table_privilege(session_user,'public_dossiers','INSERT,UPDATE,DELETE') AS publishes",
  );
  if (rows[0].publishes)
    throw new Error("Worker login has dossier publication rights");
  const runner = await run({ pgPool: pool, taskList: tasks, concurrency: 4 });
  await runner.promise;
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(closeDb);
}

import { createModuleLogger } from "../lib/logger";
import { getDb, createUuidV7 } from "../lib/db";
import {
  backoffMs,
  createWorkerController,
  parseWorkerConfig,
  type JobHandler,
  type WorkerController,
  type WorkerJob,
  type WorkerStore,
} from "./controller";

export {
  backoffMs,
  createWorkerController,
  parseWorkerConfig,
  type JobHandler,
  type WorkerController,
  type WorkerJob,
  type WorkerStore,
};

const log = createModuleLogger("worker");

const registry: Record<string, JobHandler> = {
  "media:derivatives": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "media:derivatives");
  },
  "media:malware_scan": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "media:malware_scan");
  },
  "search:rebuild": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "search:rebuild");
  },
  "schedule:expire": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "schedule:expire");
    const db = getDb();
    const res: any = await db
      .updateTable("temple_schedules")
      .set({ verification_status: "stale" } as any)
      .where("expires_at", "<", new Date().toISOString() as any)
      .where("verification_status", "=", "verified")
      .executeTakeFirst();
    log.info({ updated: (res as any)?.numUpdatedRows ?? 0, traceId: job.id }, "schedule:expire done");
  },
  "freshness:remind": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "freshness:remind");
  },
  "cdn:invalidate": async (payload, job) => {
    log.info({ payload, traceId: job.id }, "cdn:invalidate");
  },
  "sitemap:generate": async (_payload, job) => {
    log.info({ traceId: job.id }, "sitemap:generate");
  },
  "pii:purge": async (_payload, job) => {
    log.info({ traceId: job.id }, "pii:purge — deleting correction emails >180 days closed");
    const db = getDb();
    const res: any = await db
      .updateTable("correction_submissions")
      .set({ contact_email: null } as any)
      .where("status", "=", "closed")
      .where("created_at", "<", new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString() as any)
      .where("contact_email", "is not", null as any)
      .executeTakeFirst();
    log.info({ purged: (res as any)?.numUpdatedRows ?? 0, traceId: job.id }, "pii:purge done");
  },
  "link:check": async (_payload, job) => {
    const { handleLinkCheck } = await import("../lib/ingest/jobs/link-check");
    await handleLinkCheck();
    log.info({ traceId: job.id }, "link:check done");
  },
  "import:process": async (payload: { connector: string; stateSlug?: string | null }, job) => {
    const { handleImportProcess } = await import("../lib/ingest/jobs/import-process");
    await handleImportProcess({ ...payload, traceId: job.id } as any);
  },
  "admission:publish": async (payload: { limitPerTier?: number; tiers?: string[] }, job) => {
    // Automated admission: publish machine-passing drafts of the configured
    // evidence tiers as the system actor (corrections remain the post-publish QA).
    const { allIndiaStateSlugs } = await import("../lib/ingest/india-states");
    const { runAutoAdmission } = await import("../lib/editorial/auto-admission");
    const res = await runAutoAdmission(allIndiaStateSlugs(), {
      apply: true,
      limitPerTier: payload?.limitPerTier ?? 200,
      tiers: payload?.tiers as any,
    });
    log.info({ ...res, failures: res.failures.slice(0, 10), traceId: job.id }, "admission:publish done");
  },
  "pipeline:nightly": async (_payload, job) => {
    // Nightly review pipeline: rescore + auto-advance every machine-passing
    // draft, auto-admit and publish tiered candidates, auto-activate states
    // that met their content bar, then re-enqueue itself +24h
    // (self-perpetuating, no external cron).
    const { allIndiaStateSlugs } = await import("../lib/ingest/india-states");
    const states = allIndiaStateSlugs();
    const { runAutoAdvance } = await import("../lib/editorial/auto-advance");
    const advanceRes = await runAutoAdvance(states, true);
    const { runAutoAdmission } = await import("../lib/editorial/auto-admission");
    const admissionRes = await runAutoAdmission(states, { apply: true });
    const { runStateActivation } = await import("../lib/editorial/state-activation");
    const activationRes = await runStateActivation({ apply: true });
    log.info(
      {
        ...advanceRes,
        admission: { candidates: admissionRes.candidates, published: admissionRes.published, failures: admissionRes.failures.length },
        activation: activationRes,
        traceId: job.id,
      },
      "pipeline:nightly done"
    );
    await enqueueJob("pipeline:nightly", {}, { scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() });
  },
  "import:watermark": async (_payload, job) => { log.info({ traceId: job.id }, "import:watermark tick"); },
};

export async function reapStaleLocks(): Promise<void> {
  let db: any;
  try {
    db = getDb();
  } catch (e: any) {
    log.error({ error: String(e?.message || e) }, "Worker reaper: DB unavailable");
    return;
  }

  // Reap stale processing locks (>15 min) so crashed workers never strand jobs permanently
  const { sql } = await import("kysely");
  await sql`
    UPDATE background_jobs
    SET status = 'queued', updated_at = now()
    WHERE status = 'processing'
      AND updated_at < now() - interval '15 minutes'
  `.execute(db);
}

export async function claimNextJob(): Promise<WorkerJob | null> {
  let db: any;
  try {
    db = getDb();
  } catch (e: any) {
    log.error({ error: String(e?.message || e) }, "Worker tick: DB unavailable");
    return null;
  }

  // Atomic queue claiming with Postgres FOR UPDATE SKIP LOCKED:
  // Eliminates race conditions across concurrent workers completely
  const { sql } = await import("kysely");
  const result: any = await sql`
    UPDATE background_jobs
    SET status = 'processing', attempts = attempts + 1, updated_at = now()
    WHERE id = (
      SELECT id FROM background_jobs
      WHERE status = 'queued' AND scheduled_at <= now()
      ORDER BY scheduled_at ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    RETURNING *
  `.execute(db);

  if (result.rows && result.rows.length > 0) {
    return result.rows[0] as WorkerJob;
  }
  return null;
}

export function createDbWorkerStore(): WorkerStore {
  return {
    reapStaleLocks,
    claimNextJob,
    markSucceeded: async (jobId: string) => {
      const db = getDb();
      await db
        .updateTable("background_jobs")
        .set({ status: "succeeded", error_details: null } as any)
        .where("id", "=", jobId)
        .execute();
    },
    markFailed: async (jobId: string, errorDetails: string) => {
      const db = getDb();
      await db
        .updateTable("background_jobs")
        .set({ status: "failed", error_details: errorDetails } as any)
        .where("id", "=", jobId)
        .execute();
    },
    requeueJob: async (jobId: string, scheduledAt: string, errorDetails: string) => {
      const db = getDb();
      await db
        .updateTable("background_jobs")
        .set({ status: "queued", scheduled_at: scheduledAt as any, error_details: errorDetails } as any)
        .where("id", "=", jobId)
        .execute();
    },
    closeDb: async () => {
      const { closeDb } = await import("../lib/db");
      await closeDb();
    },
  };
}

export async function runWorker(): Promise<WorkerController> {
  const config = parseWorkerConfig();
  const controller = createWorkerController({
    store: createDbWorkerStore(),
    registry,
    ...config,
    onExit: (code) => process.exit(code),
  });

  log.info(
    {
      pollIntervalMs: config.pollIntervalMs,
      maxConcurrency: config.maxConcurrency,
      reaperIntervalMs: config.reaperIntervalMs,
      shutdownTimeoutMs: config.shutdownTimeoutMs,
    },
    "Bharat Kshetra Background Worker started (bounded queue poll, decoupled stale-lock reaper, graceful drain)"
  );

  controller.start();

  const handleSignal = (signal: string) => {
    void controller.shutdown(signal);
  };
  process.on("SIGTERM", () => handleSignal("SIGTERM"));
  process.on("SIGINT", () => handleSignal("SIGINT"));

  return controller;
}

export async function enqueueJob(jobType: string, payload: any, opts?: { scheduledAt?: string; maxAttempts?: number }): Promise<string> {
  const db = getDb();
  const id = createUuidV7();
  await db
    .insertInto("background_jobs")
    .values({
      id,
      job_type: jobType,
      payload: payload as any,
      status: "queued",
      attempts: 0,
      max_attempts: opts?.maxAttempts ?? 5,
      scheduled_at: (opts?.scheduledAt ?? new Date().toISOString()) as any,
    } as any)
    .execute();
  log.info({ jobId: id, jobType, traceId: id }, "Job enqueued");
  return id;
}

const isDirectWorkerEntrypoint =
  (typeof require !== "undefined" && require.main === module) ||
  /(?:^|[/\\])src[/\\]worker[/\\]index\.(?:ts|js|mjs|cjs)$/.test(process.argv[1] ?? "");

if (isDirectWorkerEntrypoint) {
  runWorker().catch((err) => {
    log.error({ error: err instanceof Error ? err.message : String(err) }, "Worker startup failed");
    process.exit(1);
  });
}

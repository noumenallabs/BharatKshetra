import { logStructured } from "../lib/observability/telemetry";
import { getDb, createUuidV7 } from "../lib/db";

type JobHandler = (payload: any, job: { id: string; job_type: string; attempts: number; traceId?: string }) => Promise<void>;

const registry: Record<string, JobHandler> = {
  "media:derivatives": async (payload, job) => {
    logStructured("INFO", "media:derivatives", { payload, traceId: job.id });
  },
  "media:malware_scan": async (payload, job) => {
    logStructured("INFO", "media:malware_scan", { payload, traceId: job.id });
  },
  "search:rebuild": async (payload, job) => {
    logStructured("INFO", "search:rebuild", { payload, traceId: job.id });
  },
  "schedule:expire": async (payload, job) => {
    logStructured("INFO", "schedule:expire", { payload, traceId: job.id });
    const db = getDb();
    const res: any = await db
      .updateTable("temple_schedules")
      .set({ verification_status: "stale" } as any)
      .where("expires_at", "<", new Date().toISOString() as any)
      .where("verification_status", "=", "verified")
      .executeTakeFirst();
    logStructured("INFO", "schedule:expire done", { updated: (res as any)?.numUpdatedRows ?? 0, traceId: job.id });
  },
  "freshness:remind": async (payload, job) => {
    logStructured("INFO", "freshness:remind", { payload, traceId: job.id });
  },
  "cdn:invalidate": async (payload, job) => {
    logStructured("INFO", "cdn:invalidate", { payload, traceId: job.id });
  },
  "sitemap:generate": async (_payload, job) => {
    logStructured("INFO", "sitemap:generate", { traceId: job.id });
  },
  "pii:purge": async (_payload, job) => {
    logStructured("INFO", "pii:purge — deleting correction emails >180 days closed", { traceId: job.id });
    const db = getDb();
    const res: any = await db
      .updateTable("correction_submissions")
      .set({ contact_email: null } as any)
      .where("status", "=", "closed")
      .where("created_at", "<", new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString() as any)
      .where("contact_email", "is not", null as any)
      .executeTakeFirst();
    logStructured("INFO", "pii:purge done", { purged: (res as any)?.numUpdatedRows ?? 0, traceId: job.id });
  },
  "link:check": async (_payload, job) => {
    const { handleLinkCheck } = await import("../lib/ingest/jobs/link-check");
    await handleLinkCheck();
    logStructured("INFO", "link:check done", { traceId: job.id });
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
    logStructured("INFO", "admission:publish done", { ...res, failures: res.failures.slice(0, 10), traceId: job.id });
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
    logStructured("INFO", "pipeline:nightly done", {
      ...advanceRes,
      admission: { candidates: admissionRes.candidates, published: admissionRes.published, failures: admissionRes.failures.length },
      activation: activationRes,
      traceId: job.id,
    });
    await enqueueJob("pipeline:nightly", {}, { scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() });
  },
  "import:watermark": async (_payload, job) => { logStructured("INFO", "import:watermark tick", { traceId: job.id }); },
};

function backoffMs(attempt: number): number {
  return Math.min(1000 * Math.pow(2, attempt), 60 * 60 * 1000);
}

async function tick(): Promise<void> {
  let db: any;
  try {
    db = getDb();
  } catch (e: any) {
    logStructured("ERROR", "Worker tick: DB unavailable", { error: String(e?.message || e) });
    return;
  }

  // Reap stale processing locks (>15 min) so crashed workers never strand jobs permanently
  try {
    const { sql } = await import("kysely");
    await sql`
      UPDATE background_jobs
      SET status = 'queued', updated_at = now()
      WHERE status = 'processing'
        AND updated_at < now() - interval '15 minutes'
    `.execute(db);
  } catch (e: any) {
    logStructured("WARN", "Worker tick: stale-lock reaper failed", { error: String(e?.message || e) });
  }

  // Atomic queue claiming with Postgres FOR UPDATE SKIP LOCKED:
  // Eliminates race conditions across concurrent workers completely
  let claimedRow: any = null;
  try {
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
      claimedRow = result.rows[0];
    }
  } catch (e: any) {
    // Fallback if raw SQL execution encounters table state issues
    logStructured("ERROR", "Worker tick: queue claim failed", { error: String(e?.message || e) });
    return;
  }

  if (!claimedRow) {
    return; // Queue is empty or all jobs are currently claimed by peer workers
  }

  const job = claimedRow;
  const handler = registry[job.job_type];
  if (!handler) {
    logStructured("WARN", `Unknown job_type ${job.job_type}`, { jobId: job.id, traceId: job.id });
    try {
      await db
        .updateTable("background_jobs")
        .set({ status: "failed", error_details: `Unknown job_type ${job.job_type}` } as any)
        .where("id", "=", job.id)
        .execute();
    } catch {}
    return;
  }

    try {
      await handler((job as any).payload, job as any);
      try {
        await db
          .updateTable("background_jobs")
          .set({ status: "succeeded", error_details: null } as any)
          .where("id", "=", job.id)
          .execute();
      } catch (e:any) { logStructured("ERROR", "Failed to mark job succeeded (will retry visibility)", { error: String(e?.message||e), jobId: job.id, traceId: job.id }); }
      logStructured("INFO", `Job ${job.job_type} succeeded`, { jobId: job.id, traceId: job.id });
    } catch (err: any) {
      // attempts was already incremented atomically in the RETURNING UPDATE above
      const attempt = job.attempts ?? 1;
      const max = (job as any).max_attempts ?? 5;
      const errMsg = String(err?.message || err);
      if (attempt >= max) {
        try {
          await db
            .updateTable("background_jobs")
            .set({ status: "failed", error_details: errMsg } as any)
            .where("id", "=", job.id)
            .execute();
        } catch (e:any) { logStructured("ERROR", "Failed to dead-letter job", { error: String(e?.message||e), jobId: job.id }); }
        logStructured("ERROR", `Job ${job.id} dead-lettered after ${attempt} attempts`, { error: errMsg, traceId: job.id, job_type: job.job_type });
      } else {
        const delay = backoffMs(attempt);
        const scheduledAt = new Date(Date.now() + delay).toISOString();
        try {
          await db
            .updateTable("background_jobs")
            .set({ status: "queued", scheduled_at: scheduledAt as any, error_details: errMsg } as any)
            .where("id", "=", job.id)
            .execute();
        } catch (e:any) { logStructured("ERROR", "Failed to requeue job", { error: String(e?.message||e), jobId: job.id }); }
        logStructured("WARN", `Job ${job.id} will retry`, { attempt, max, delayMs: delay, error: errMsg, traceId: job.id, job_type: job.job_type });
      }
    }
}

export async function runWorker(): Promise<void> {
  logStructured("INFO", "Bharat Kshetra Background Worker started (queue poll, stale-lock reaper, graceful shutdown)");
  const pollInterval = Number(process.env.GRAPHILE_WORKER_POLL_INTERVAL || 5000);
  const timer = setInterval(() => {
    tick().catch((err) => logStructured("ERROR", "Worker tick failed", { error: String(err) }));
  }, pollInterval);

  const shutdown = async (signal: string) => {
    logStructured("INFO", `Worker received ${signal}, shutting down gracefully`);
    clearInterval(timer);
    try {
      const { closeDb } = await import("../lib/db");
      await closeDb();
    } catch {}
    process.exit(0);
  };
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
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
  logStructured("INFO", "Job enqueued", { jobId: id, jobType, traceId: id });
  return id;
}

if (require.main === module || process.argv[1]?.includes("worker")) {
  runWorker().catch((err) => {
    logStructured("ERROR", "Worker startup failed", { error: err instanceof Error ? err.message : String(err) });
    process.exit(1);
  });
}

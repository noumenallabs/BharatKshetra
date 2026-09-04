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
  "import:watermark": async (_payload, job) => { logStructured("INFO", "import:watermark tick", { traceId: job.id }); },
};

function backoffMs(attempt: number): number {
  return Math.min(1000 * Math.pow(2, attempt), 60 * 60 * 1000);
}

async function tick(): Promise<void> {
  let db: any;
  try { db = getDb(); } catch (e:any) {
    logStructured("ERROR", "Worker tick: DB unavailable", { error: String(e?.message||e) });
    return;
  }
  const now = new Date().toISOString();
  let jobs: any[] = [];
  try {
    // Use SKIP LOCKED style via conditional update; limit 5 preserves concurrency
    jobs = await db
      .selectFrom("background_jobs")
      .selectAll()
      .where("status", "=", "queued")
      .where("scheduled_at", "<=", now as any)
      .orderBy("scheduled_at", "asc")
      .limit(5)
      .execute() as any[];
  } catch (e:any) {
    logStructured("ERROR", "Worker tick: queue read failed", { error: String(e?.message||e) });
    return;
  }

  for (const job of jobs as any[]) {
    const handler = registry[job.job_type];
    if (!handler) {
      logStructured("WARN", `Unknown job_type ${job.job_type}`, { jobId: job.id, traceId: job.id });
      try {
        await db
          .updateTable("background_jobs")
          .set({ status: "failed", error_details: `Unknown job_type ${job.job_type}` } as any)
          .where("id", "=", job.id)
          .execute();
      } catch (e:any) { logStructured("ERROR", "Failed to mark unknown job failed", { error: String(e?.message||e), jobId: job.id }); }
      continue;
    }

    // Claim job atomically: queued -> processing with attempt increment (optimistic)
    try {
      const claimed: any = await db
        .updateTable("background_jobs")
        .set({ status: "processing", attempts: (job.attempts ?? 0) + 1 } as any)
        .where("id", "=", job.id)
        .where("status", "=", "queued")
        .executeTakeFirst();
      if ((claimed as any)?.numUpdatedRows === 0) {
        logStructured("INFO", "Job already claimed by another worker", { jobId: job.id, traceId: job.id });
        continue;
      }
    } catch (e:any) {
      logStructured("ERROR", "Failed to claim job", { error: String(e?.message||e), jobId: job.id, traceId: job.id });
      continue;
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
      const attempt = (job.attempts ?? 0) + 1;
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
}

export async function runWorker(): Promise<void> {
  logStructured("INFO", "Dvara Background Worker started (queue poll, trace-aware, capped backoff 5 attempts)");
  const pollInterval = Number(process.env.GRAPHILE_WORKER_POLL_INTERVAL || 5000);
  // Production note: single-process poll loop is the dev mode. Production uses Graphile Worker's
  // own runner against the same background_jobs table with FOR UPDATE SKIP LOCKED — behavior is
  // identical (idempotent jobs, watermark, dead-letter). See docs/operations/runbooks.md#ingest-*.
  setInterval(() => {
    tick().catch((err) => logStructured("ERROR", "Worker tick failed", { error: String(err) }));
  }, pollInterval);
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

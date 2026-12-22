import { createModuleLogger } from "../lib/logger";

export interface WorkerJob {
  id: string;
  job_type: string;
  payload: unknown;
  attempts?: number;
  max_attempts?: number;
  traceId?: string;
}

export type JobHandler = (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: any,
  job: { id: string; job_type: string; attempts: number; traceId?: string },
) => Promise<void>;

export interface WorkerTimers {
  setTimeout: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (handle: ReturnType<typeof setTimeout>) => void;
}

export type WorkerLogLevel = "INFO" | "WARN" | "ERROR";

export type WorkerLogger = (
  level: WorkerLogLevel,
  message: string,
  context?: Record<string, unknown>,
) => void;

export interface WorkerStore {
  reapStaleLocks: () => Promise<void>;
  claimNextJob: () => Promise<WorkerJob | null>;
  markSucceeded: (jobId: string) => Promise<void>;
  markFailed: (jobId: string, errorDetails: string) => Promise<void>;
  requeueJob: (
    jobId: string,
    scheduledAt: string,
    errorDetails: string,
  ) => Promise<void>;
  closeDb: () => Promise<void>;
}

export interface WorkerConfig {
  pollIntervalMs: number;
  maxConcurrency: number;
  reaperIntervalMs: number;
  shutdownTimeoutMs: number;
}

export interface WorkerControllerOptions extends Partial<WorkerConfig> {
  store: WorkerStore;
  registry: Record<string, JobHandler>;
  timers?: WorkerTimers;
  now?: () => number;
  log?: WorkerLogger;
  onExit?: (code: number) => void;
}

export interface ShutdownResult {
  signal: string;
  timedOut: boolean;
  remainingInFlight: number;
}

export interface WorkerController {
  start: () => void;
  pollOnce: () => Promise<void>;
  reapOnce: () => Promise<void>;
  shutdown: (signal?: string) => Promise<ShutdownResult>;
  getInFlightCount: () => number;
  isShuttingDown: () => boolean;
}

export const DEFAULT_POLL_INTERVAL_MS = 5000;
export const DEFAULT_MAX_CONCURRENCY = 2;
export const DEFAULT_REAPER_INTERVAL_MS = 60_000;
export const DEFAULT_SHUTDOWN_TIMEOUT_MS = 30_000;

export function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
): number {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.floor(parsed);
}

export function parseWorkerConfig(
  env: Record<string, string | undefined> = process.env,
): WorkerConfig {
  return {
    pollIntervalMs: parsePositiveInt(
      env.GRAPHILE_WORKER_POLL_INTERVAL,
      DEFAULT_POLL_INTERVAL_MS,
    ),
    maxConcurrency: parsePositiveInt(
      env.WORKER_MAX_CONCURRENCY,
      DEFAULT_MAX_CONCURRENCY,
    ),
    reaperIntervalMs: parsePositiveInt(
      env.WORKER_REAPER_INTERVAL_MS,
      DEFAULT_REAPER_INTERVAL_MS,
    ),
    shutdownTimeoutMs: parsePositiveInt(
      env.WORKER_SHUTDOWN_TIMEOUT_MS,
      DEFAULT_SHUTDOWN_TIMEOUT_MS,
    ),
  };
}

export function backoffMs(attempt: number): number {
  return Math.min(1000 * Math.pow(2, attempt), 60 * 60 * 1000);
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

const controllerLog = createModuleLogger("worker:controller");

const defaultWorkerLogger: WorkerLogger = (level, message, context = {}) => {
  if (level === "ERROR") controllerLog.error(context, message);
  else if (level === "WARN") controllerLog.warn(context, message);
  else controllerLog.info(context, message);
};

export function createWorkerController(
  options: WorkerControllerOptions,
): WorkerController {
  const {
    store,
    registry,
    pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
    maxConcurrency = DEFAULT_MAX_CONCURRENCY,
    reaperIntervalMs = DEFAULT_REAPER_INTERVAL_MS,
    shutdownTimeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS,
    timers = {
      setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
      clearTimeout: (handle) => globalThis.clearTimeout(handle),
    },
    now = () => Date.now(),
    log = defaultWorkerLogger,
    onExit,
  } = options;

  const concurrencyLimit = Math.max(1, Math.floor(maxConcurrency));
  const inFlight = new Set<Promise<void>>();
  let started = false;
  let shuttingDown = false;
  let pollTimer: ReturnType<typeof setTimeout> | null = null;
  let reaperTimer: ReturnType<typeof setTimeout> | null = null;
  let activePoll: Promise<void> | null = null;
  let activeReap: Promise<void> | null = null;
  let shutdownPromise: Promise<ShutdownResult> | null = null;

  async function executeJob(job: WorkerJob): Promise<void> {
    const handler = registry[job.job_type];
    if (!handler) {
      log("WARN", `Unknown job_type ${job.job_type}`, {
        jobId: job.id,
        traceId: job.id,
      });
      try {
        await store.markFailed(job.id, `Unknown job_type ${job.job_type}`);
      } catch {
        // Ignore status update errors for unknown job types
      }
      return;
    }

    try {
      await handler(job.payload, {
        id: job.id,
        job_type: job.job_type,
        attempts: job.attempts ?? 1,
        traceId: job.traceId ?? job.id,
      });
      try {
        await store.markSucceeded(job.id);
      } catch (err) {
        log("ERROR", "Failed to mark job succeeded (will retry visibility)", {
          error: errorMessage(err),
          jobId: job.id,
          traceId: job.id,
        });
      }
      log("INFO", `Job ${job.job_type} succeeded`, {
        jobId: job.id,
        traceId: job.id,
      });
    } catch (err) {
      // attempts was already incremented atomically in the RETURNING UPDATE
      const attempt = job.attempts ?? 1;
      const max = job.max_attempts ?? 5;
      const errMsg = errorMessage(err);
      if (attempt >= max) {
        try {
          await store.markFailed(job.id, errMsg);
        } catch (updateErr) {
          log("ERROR", "Failed to dead-letter job", {
            error: errorMessage(updateErr),
            jobId: job.id,
          });
        }
        log("ERROR", `Job ${job.id} dead-lettered after ${attempt} attempts`, {
          error: errMsg,
          traceId: job.id,
          job_type: job.job_type,
        });
      } else {
        const delay = backoffMs(attempt);
        const scheduledAt = new Date(now() + delay).toISOString();
        try {
          await store.requeueJob(job.id, scheduledAt, errMsg);
        } catch (updateErr) {
          log("ERROR", "Failed to requeue job", {
            error: errorMessage(updateErr),
            jobId: job.id,
          });
        }
        log("WARN", `Job ${job.id} will retry`, {
          attempt,
          max,
          delayMs: delay,
          error: errMsg,
          traceId: job.id,
          job_type: job.job_type,
        });
      }
    }
  }

  function pollOnce(): Promise<void> {
    if (shuttingDown) {
      return Promise.resolve();
    }
    if (activePoll) {
      return activePoll;
    }

    const run = (async () => {
      while (!shuttingDown && inFlight.size < concurrencyLimit) {
        let claimed: WorkerJob | null = null;
        try {
          claimed = await store.claimNextJob();
        } catch (err) {
          log("ERROR", "Worker tick: queue claim failed", {
            error: errorMessage(err),
          });
          break;
        }

        if (!claimed) {
          break;
        }

        const task = executeJob(claimed).finally(() => {
          inFlight.delete(task);
        });
        inFlight.add(task);
      }
    })().finally(() => {
      activePoll = null;
    });

    activePoll = run;
    return run;
  }

  function reapOnce(): Promise<void> {
    if (shuttingDown) {
      return Promise.resolve();
    }
    if (activeReap) {
      return activeReap;
    }

    const run = (async () => {
      try {
        await store.reapStaleLocks();
      } catch (err) {
        log("WARN", "Worker reaper: stale-lock reaper failed", {
          error: errorMessage(err),
        });
      }
    })().finally(() => {
      activeReap = null;
    });

    activeReap = run;
    return run;
  }

  function scheduleNextPoll(): void {
    if (!started || shuttingDown) {
      return;
    }
    if (pollTimer !== null) {
      timers.clearTimeout(pollTimer);
    }
    pollTimer = timers.setTimeout(() => {
      pollTimer = null;
      void pollOnce().finally(() => {
        scheduleNextPoll();
      });
    }, pollIntervalMs);
  }

  function scheduleNextReap(): void {
    if (!started || shuttingDown) {
      return;
    }
    if (reaperTimer !== null) {
      timers.clearTimeout(reaperTimer);
    }
    reaperTimer = timers.setTimeout(() => {
      reaperTimer = null;
      void reapOnce().finally(() => {
        scheduleNextReap();
      });
    }, reaperIntervalMs);
  }

  function start(): void {
    if (started || shuttingDown) {
      return;
    }
    started = true;
    scheduleNextPoll();
    scheduleNextReap();
  }

  function shutdown(signal = "SIGTERM"): Promise<ShutdownResult> {
    if (shutdownPromise) {
      return shutdownPromise;
    }

    shuttingDown = true;

    if (pollTimer !== null) {
      timers.clearTimeout(pollTimer);
      pollTimer = null;
    }
    if (reaperTimer !== null) {
      timers.clearTimeout(reaperTimer);
      reaperTimer = null;
    }

    log("INFO", `Worker received ${signal}, shutting down gracefully`, {
      inFlight: inFlight.size,
      shutdownTimeoutMs,
    });

    shutdownPromise = (async () => {
      const drainAll = async () => {
        const pendingLoops: Promise<void>[] = [];
        if (activePoll) pendingLoops.push(activePoll);
        if (activeReap) pendingLoops.push(activeReap);
        if (pendingLoops.length > 0) {
          await Promise.allSettled(pendingLoops);
        }
        if (inFlight.size > 0) {
          await Promise.allSettled(Array.from(inFlight));
        }
      };

      let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
      const timeoutPromise = new Promise<"timeout">((resolve) => {
        timeoutHandle = timers.setTimeout(() => {
          timeoutHandle = null;
          resolve("timeout");
        }, shutdownTimeoutMs);
      });

      const outcome = await Promise.race([
        drainAll().then(() => "drained" as const),
        timeoutPromise,
      ]);

      if (timeoutHandle !== null) {
        timers.clearTimeout(timeoutHandle);
        timeoutHandle = null;
      }

      const timedOut = outcome === "timeout";
      const remainingInFlight = inFlight.size;

      if (timedOut) {
        log("WARN", "Worker shutdown drain timed out", {
          signal,
          shutdownTimeoutMs,
          remainingInFlight,
        });
      }

      try {
        await store.closeDb();
      } catch (err) {
        log("ERROR", "Worker shutdown: closeDb failed", {
          error: errorMessage(err),
        });
      }

      onExit?.(0);

      return {
        signal,
        timedOut,
        remainingInFlight,
      };
    })();

    return shutdownPromise;
  }

  return {
    start,
    pollOnce,
    reapOnce,
    shutdown,
    getInFlightCount: () => inFlight.size,
    isShuttingDown: () => shuttingDown,
  };
}

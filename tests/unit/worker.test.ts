import { describe, it } from "node:test";
import assert from "node:assert";
import {
  backoffMs,
  createWorkerController,
  DEFAULT_MAX_CONCURRENCY,
  DEFAULT_POLL_INTERVAL_MS,
  DEFAULT_REAPER_INTERVAL_MS,
  DEFAULT_SHUTDOWN_TIMEOUT_MS,
  parsePositiveInt,
  parseWorkerConfig,
  type WorkerJob,
  type WorkerLogger,
  type WorkerStore,
  type WorkerTimers,
} from "@/worker/controller";

interface ScheduledTask {
  id: number;
  runAt: number;
  fn: () => void;
  cleared: boolean;
}

class FakeClock {
  nowMs: number;
  private nextId = 1;
  private tasks: ScheduledTask[] = [];

  constructor(startMs = 1_700_000_000_000) {
    this.nowMs = startMs;
  }

  readonly timers: WorkerTimers = {
    setTimeout: (fn: () => void, ms: number) => {
      const task: ScheduledTask = {
        id: this.nextId++,
        runAt: this.nowMs + Math.max(0, ms),
        fn,
        cleared: false,
      };
      this.tasks.push(task);
      return task.id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => {
      const id = handle as unknown as number;
      const found = this.tasks.find((t) => t.id === id);
      if (found) found.cleared = true;
    },
  };

  readonly now = () => this.nowMs;

  pendingCount(): number {
    return this.tasks.filter((t) => !t.cleared).length;
  }

  async flushMicrotasks(rounds = 8): Promise<void> {
    for (let i = 0; i < rounds; i++) {
      await Promise.resolve();
    }
  }

  async advanceBy(ms: number): Promise<void> {
    const target = this.nowMs + ms;
    while (true) {
      await this.flushMicrotasks();
      const due = this.tasks
        .filter((t) => !t.cleared && t.runAt <= target)
        .sort((a, b) => a.runAt - b.runAt || a.id - b.id);
      if (due.length === 0) break;
      const next = due[0];
      next.cleared = true;
      this.nowMs = next.runAt;
      next.fn();
      await this.flushMicrotasks();
    }
    this.nowMs = target;
    await this.flushMicrotasks();
  }
}

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createNoopLogger(): {
  log: WorkerLogger;
  entries: Array<{
    level: string;
    message: string;
    context?: Record<string, unknown>;
  }>;
} {
  const entries: Array<{
    level: string;
    message: string;
    context?: Record<string, unknown>;
  }> = [];
  const log: WorkerLogger = (level, message, context) => {
    entries.push({ level, message, context });
  };
  return { log, entries };
}

function createMockStore(overrides: Partial<WorkerStore> = {}): WorkerStore {
  return {
    reapStaleLocks: async () => {},
    claimNextJob: async () => null,
    markSucceeded: async () => {},
    markFailed: async () => {},
    requeueJob: async () => {},
    closeDb: async () => {},
    ...overrides,
  };
}

describe("Worker Configuration & Backoff Helpers", () => {
  it("defaults WORKER_MAX_CONCURRENCY safely below DB_POOL_MAX (20)", () => {
    const cfg = parseWorkerConfig({});
    assert.strictEqual(cfg.maxConcurrency, DEFAULT_MAX_CONCURRENCY);
    assert.strictEqual(cfg.maxConcurrency, 2);
    assert.ok(cfg.maxConcurrency < 20);
    assert.strictEqual(cfg.pollIntervalMs, DEFAULT_POLL_INTERVAL_MS);
    assert.strictEqual(cfg.reaperIntervalMs, DEFAULT_REAPER_INTERVAL_MS);
    assert.strictEqual(cfg.shutdownTimeoutMs, DEFAULT_SHUTDOWN_TIMEOUT_MS);
  });

  it("parses valid environment overrides and falls back on invalid values", () => {
    const valid = parseWorkerConfig({
      GRAPHILE_WORKER_POLL_INTERVAL: "2500",
      WORKER_MAX_CONCURRENCY: "4",
      WORKER_REAPER_INTERVAL_MS: "90000",
      WORKER_SHUTDOWN_TIMEOUT_MS: "15000",
    });
    assert.deepStrictEqual(valid, {
      pollIntervalMs: 2500,
      maxConcurrency: 4,
      reaperIntervalMs: 90_000,
      shutdownTimeoutMs: 15_000,
    });

    assert.strictEqual(parsePositiveInt(undefined, 7), 7);
    assert.strictEqual(parsePositiveInt("", 7), 7);
    assert.strictEqual(parsePositiveInt("0", 7), 7);
    assert.strictEqual(parsePositiveInt("-3", 7), 7);
    assert.strictEqual(parsePositiveInt("not-a-number", 7), 7);
    assert.strictEqual(parsePositiveInt("3.9", 7), 3);
  });

  it("computes exponential backoff capped at 1 hour", () => {
    assert.strictEqual(backoffMs(1), 2000);
    assert.strictEqual(backoffMs(2), 4000);
    assert.strictEqual(backoffMs(3), 8000);
    assert.strictEqual(backoffMs(20), 60 * 60 * 1000);
  });
});

describe("Worker Controller — Concurrency Capping & Pool Safety", () => {
  it("caps concurrent handlers at maxConcurrency under a 20-job slow backlog with zero pool timeouts", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    const backlog: WorkerJob[] = Array.from({ length: 20 }, (_, i) => ({
      id: `job-${i + 1}`,
      job_type: "link:check",
      payload: { index: i + 1 },
      attempts: 1,
      max_attempts: 5,
    }));

    const POOL_MAX = 20;
    let activePoolConnections = 0;
    let peakPoolConnections = 0;
    let connectionTimeoutErrors = 0;

    const withPoolConn = async <T>(fn: () => Promise<T>): Promise<T> => {
      activePoolConnections += 1;
      peakPoolConnections = Math.max(
        peakPoolConnections,
        activePoolConnections,
      );
      if (activePoolConnections > POOL_MAX) {
        connectionTimeoutErrors += 1;
        activePoolConnections -= 1;
        throw new Error("connectionTimeoutMillis exceeded");
      }
      try {
        return await fn();
      } finally {
        activePoolConnections -= 1;
      }
    };

    let activeHandlers = 0;
    let peakHandlers = 0;
    let claimCallsWhileFull = 0;
    const succeeded: string[] = [];

    const maxConcurrency = 2;
    const pollIntervalMs = 5000;
    const jobDurationMs = 12_000; // > 2x pollIntervalMs

    const store = createMockStore({
      claimNextJob: async () =>
        withPoolConn(async () => {
          if (activeHandlers >= maxConcurrency) {
            claimCallsWhileFull += 1;
          }
          return backlog.shift() ?? null;
        }),
      markSucceeded: async (jobId) =>
        withPoolConn(async () => {
          succeeded.push(jobId);
        }),
    });

    const controller = createWorkerController({
      store,
      registry: {
        "link:check": async () => {
          activeHandlers += 1;
          peakHandlers = Math.max(peakHandlers, activeHandlers);
          try {
            // Simulate a slow handler holding a DB connection longer than pollIntervalMs
            await withPoolConn(
              () =>
                new Promise<void>((resolve) => {
                  clock.timers.setTimeout(resolve, jobDurationMs);
                }),
            );
          } finally {
            activeHandlers -= 1;
          }
        },
      },
      pollIntervalMs,
      maxConcurrency,
      reaperIntervalMs: 60_000,
      timers: clock.timers,
      now: clock.now,
      log,
    });

    controller.start();

    // Advance enough simulated time for all 20 jobs (10 batches * ~15s) to finish
    await clock.advanceBy(200_000);

    assert.strictEqual(succeeded.length, 20);
    assert.strictEqual(peakHandlers, maxConcurrency);
    assert.strictEqual(claimCallsWhileFull, 0);
    assert.strictEqual(connectionTimeoutErrors, 0);
    assert.ok(peakPoolConnections <= maxConcurrency + 1);
    assert.strictEqual(controller.getInFlightCount(), 0);

    await controller.shutdown("SIGTERM");
  });
});

describe("Worker Controller — Decoupled Stale-Lock Reaper", () => {
  it("runs stale-lock reaper on its dedicated cadence rather than on every claim tick", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    let claimCount = 0;
    let reapCount = 0;

    const store = createMockStore({
      claimNextJob: async () => {
        claimCount += 1;
        return null;
      },
      reapStaleLocks: async () => {
        reapCount += 1;
      },
    });

    const controller = createWorkerController({
      store,
      registry: {},
      pollIntervalMs: 5000,
      reaperIntervalMs: 60_000,
      timers: clock.timers,
      now: clock.now,
      log,
    });

    controller.start();

    // Advance 60 seconds: 12 poll ticks, 1 reaper tick
    await clock.advanceBy(60_000);
    assert.strictEqual(claimCount, 12);
    assert.strictEqual(reapCount, 1);

    // Advance another 60 seconds: 24 poll ticks, 2 reaper ticks
    await clock.advanceBy(60_000);
    assert.strictEqual(claimCount, 24);
    assert.strictEqual(reapCount, 2);

    await controller.shutdown("SIGTERM");
  });

  it("logs warning and continues scheduling if reaper query fails", async () => {
    const clock = new FakeClock();
    const { log, entries } = createNoopLogger();

    let reapAttempts = 0;
    const store = createMockStore({
      reapStaleLocks: async () => {
        reapAttempts += 1;
        if (reapAttempts === 1) {
          throw new Error("transient reap error");
        }
      },
    });

    const controller = createWorkerController({
      store,
      registry: {},
      pollIntervalMs: 5000,
      reaperIntervalMs: 60_000,
      timers: clock.timers,
      now: clock.now,
      log,
    });

    controller.start();
    await clock.advanceBy(120_000);

    assert.strictEqual(reapAttempts, 2);
    assert.ok(
      entries.some(
        (e) =>
          e.level === "WARN" && e.message.includes("stale-lock reaper failed"),
      ),
    );

    await controller.shutdown("SIGTERM");
  });
});

describe("Worker Controller — Retry Backoff, Dead-Letter & Error Parity", () => {
  it("requeues failing jobs with exponential backoff when attempts < max_attempts", async () => {
    const clock = new FakeClock(1_700_000_000_000);
    const { log } = createNoopLogger();

    const requeued: Array<{
      jobId: string;
      scheduledAt: string;
      errorDetails: string;
    }> = [];
    const failed: Array<{ jobId: string; errorDetails: string }> = [];

    const jobs: WorkerJob[] = [
      {
        id: "retry-job-1",
        job_type: "import:process",
        payload: { connector: "osm" },
        attempts: 2,
        max_attempts: 5,
      },
    ];

    const store = createMockStore({
      claimNextJob: async () => jobs.shift() ?? null,
      requeueJob: async (jobId, scheduledAt, errorDetails) => {
        requeued.push({ jobId, scheduledAt, errorDetails });
      },
      markFailed: async (jobId, errorDetails) => {
        failed.push({ jobId, errorDetails });
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        "import:process": async () => {
          throw new Error("upstream 503");
        },
      },
      timers: clock.timers,
      now: clock.now,
      log,
    });

    await controller.pollOnce();
    await clock.flushMicrotasks();

    assert.strictEqual(failed.length, 0);
    assert.strictEqual(requeued.length, 1);
    assert.strictEqual(requeued[0].jobId, "retry-job-1");
    assert.strictEqual(requeued[0].errorDetails, "upstream 503");
    assert.strictEqual(
      requeued[0].scheduledAt,
      new Date(1_700_000_000_000 + backoffMs(2)).toISOString(),
    );
  });

  it("dead-letters jobs once attempts >= max_attempts and marks unknown job_types failed", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    const requeued: string[] = [];
    const failed: Array<{ jobId: string; errorDetails: string }> = [];

    const jobs: WorkerJob[] = [
      {
        id: "dead-job-1",
        job_type: "admission:publish",
        payload: {},
        attempts: 5,
        max_attempts: 5,
      },
      {
        id: "unknown-job-1",
        job_type: "nonexistent:task",
        payload: {},
        attempts: 1,
        max_attempts: 5,
      },
    ];

    const store = createMockStore({
      claimNextJob: async () => jobs.shift() ?? null,
      requeueJob: async (jobId) => {
        requeued.push(jobId);
      },
      markFailed: async (jobId, errorDetails) => {
        failed.push({ jobId, errorDetails });
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        "admission:publish": async () => {
          throw new Error("permanent failure");
        },
      },
      maxConcurrency: 2,
      timers: clock.timers,
      now: clock.now,
      log,
    });

    await controller.pollOnce();
    await clock.flushMicrotasks();

    assert.strictEqual(requeued.length, 0);
    assert.deepStrictEqual(failed, [
      { jobId: "dead-job-1", errorDetails: "permanent failure" },
      {
        jobId: "unknown-job-1",
        errorDetails: "Unknown job_type nonexistent:task",
      },
    ]);
  });

  it("handles claim and status-update store errors without crashing the loop", async () => {
    const clock = new FakeClock();
    const { log, entries } = createNoopLogger();

    let call = 0;
    const store = createMockStore({
      claimNextJob: async () => {
        call += 1;
        if (call === 1) throw new Error("db claim failed");
        if (call === 2) {
          return {
            id: "j-ok",
            job_type: "media:derivatives",
            payload: {},
            attempts: 1,
            max_attempts: 5,
          };
        }
        return null;
      },
      markSucceeded: async () => {
        throw new Error("db update failed");
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        "media:derivatives": async () => {},
      },
      pollIntervalMs: 5000,
      timers: clock.timers,
      now: clock.now,
      log,
    });

    controller.start();
    await clock.advanceBy(10_000);

    assert.ok(entries.some((e) => e.message.includes("queue claim failed")));
    assert.ok(
      entries.some((e) => e.message.includes("Failed to mark job succeeded")),
    );

    await controller.shutdown("SIGTERM");
  });
});

describe("Worker Controller — Graceful Shutdown Drain & Signal Safety", () => {
  it("stops new claims immediately, drains in-flight jobs to succeeded, then closes DB and exits", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    const job1Gate = createDeferred<void>();
    const job2Gate = createDeferred<void>();
    const events: string[] = [];

    const jobs: WorkerJob[] = [
      {
        id: "j1",
        job_type: "slow",
        payload: { n: 1 },
        attempts: 1,
        max_attempts: 5,
      },
      {
        id: "j2",
        job_type: "slow",
        payload: { n: 2 },
        attempts: 1,
        max_attempts: 5,
      },
      {
        id: "j3",
        job_type: "slow",
        payload: { n: 3 },
        attempts: 1,
        max_attempts: 5,
      },
    ];

    let closeDbCalls = 0;
    const exitCodes: number[] = [];

    const store = createMockStore({
      claimNextJob: async () => {
        const next = jobs.shift() ?? null;
        if (next) events.push(`claim:${next.id}`);
        return next;
      },
      markSucceeded: async (jobId) => {
        events.push(`succeeded:${jobId}`);
      },
      closeDb: async () => {
        closeDbCalls += 1;
        events.push("closeDb");
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        slow: async (payload: { n: number }) => {
          if (payload.n === 1) await job1Gate.promise;
          if (payload.n === 2) await job2Gate.promise;
        },
      },
      pollIntervalMs: 5000,
      maxConcurrency: 2,
      shutdownTimeoutMs: 30_000,
      timers: clock.timers,
      now: clock.now,
      log,
      onExit: (code) => {
        exitCodes.push(code);
        events.push(`exit:${code}`);
      },
    });

    controller.start();
    // First poll claims j1 and j2 (fills concurrency cap 2); j3 stays queued
    await clock.advanceBy(5000);
    assert.strictEqual(controller.getInFlightCount(), 2);
    assert.strictEqual(jobs.length, 1);

    // Initiate graceful shutdown
    const shutdownPromise = controller.shutdown("SIGTERM");
    await clock.flushMicrotasks();

    assert.strictEqual(controller.isShuttingDown(), true);
    // DB must NOT be closed while j1 and j2 are still running
    assert.strictEqual(closeDbCalls, 0);
    assert.strictEqual(exitCodes.length, 0);

    // Advancing timers must NOT claim j3
    await clock.advanceBy(10_000);
    assert.strictEqual(jobs.length, 1);
    assert.strictEqual(closeDbCalls, 0);

    // Complete both active jobs
    job1Gate.resolve();
    job2Gate.resolve();

    const result = await shutdownPromise;
    assert.deepStrictEqual(result, {
      signal: "SIGTERM",
      timedOut: false,
      remainingInFlight: 0,
    });
    assert.strictEqual(closeDbCalls, 1);
    assert.deepStrictEqual(exitCodes, [0]);
    assert.strictEqual(clock.pendingCount(), 0);

    // Verify strict ordering: both succeeded BEFORE closeDb BEFORE exit
    const closeIdx = events.indexOf("closeDb");
    const exitIdx = events.indexOf("exit:0");
    assert.ok(events.indexOf("succeeded:j1") < closeIdx);
    assert.ok(events.indexOf("succeeded:j2") < closeIdx);
    assert.ok(closeIdx < exitIdx);
    assert.ok(!events.includes("claim:j3"));
  });

  it("enforces WORKER_SHUTDOWN_TIMEOUT_MS when an in-flight job hangs", async () => {
    const clock = new FakeClock();
    const { log, entries } = createNoopLogger();

    const neverResolves = createDeferred<void>();
    let closeDbCalls = 0;
    const exitCodes: number[] = [];

    const jobs: WorkerJob[] = [
      {
        id: "hung-job",
        job_type: "hung",
        payload: {},
        attempts: 1,
        max_attempts: 5,
      },
    ];

    const store = createMockStore({
      claimNextJob: async () => jobs.shift() ?? null,
      closeDb: async () => {
        closeDbCalls += 1;
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        hung: async () => {
          await neverResolves.promise;
        },
      },
      pollIntervalMs: 5000,
      shutdownTimeoutMs: 15_000,
      timers: clock.timers,
      now: clock.now,
      log,
      onExit: (code) => exitCodes.push(code),
    });

    controller.start();
    await clock.advanceBy(5000);
    assert.strictEqual(controller.getInFlightCount(), 1);

    const shutdownPromise = controller.shutdown("SIGTERM");
    await clock.advanceBy(14_999);
    assert.strictEqual(closeDbCalls, 0);

    await clock.advanceBy(1);
    const result = await shutdownPromise;

    assert.deepStrictEqual(result, {
      signal: "SIGTERM",
      timedOut: true,
      remainingInFlight: 1,
    });
    assert.strictEqual(closeDbCalls, 1);
    assert.deepStrictEqual(exitCodes, [0]);
    assert.ok(
      entries.some(
        (e) =>
          e.level === "WARN" && e.message.includes("shutdown drain timed out"),
      ),
    );
  });

  it("handles repeated SIGTERM and SIGINT signals safely without calling closeDb twice", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    const gate = createDeferred<void>();
    let closeDbCalls = 0;
    let exitCalls = 0;

    const jobs: WorkerJob[] = [
      {
        id: "j-dup",
        job_type: "slow",
        payload: {},
        attempts: 1,
        max_attempts: 5,
      },
    ];

    const store = createMockStore({
      claimNextJob: async () => jobs.shift() ?? null,
      closeDb: async () => {
        closeDbCalls += 1;
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        slow: async () => {
          await gate.promise;
        },
      },
      pollIntervalMs: 5000,
      shutdownTimeoutMs: 30_000,
      timers: clock.timers,
      now: clock.now,
      log,
      onExit: () => {
        exitCalls += 1;
      },
    });

    controller.start();
    await clock.advanceBy(5000);

    const first = controller.shutdown("SIGTERM");
    const second = controller.shutdown("SIGINT");
    const third = controller.shutdown("SIGTERM");

    assert.strictEqual(first, second);
    assert.strictEqual(second, third);

    gate.resolve();
    const [r1, r2, r3] = await Promise.all([first, second, third]);

    assert.strictEqual(closeDbCalls, 1);
    assert.strictEqual(exitCalls, 1);
    assert.strictEqual(r1.timedOut, false);
    assert.strictEqual(r2.timedOut, false);
    assert.strictEqual(r3.timedOut, false);
  });

  it("waits for an in-progress claimNextJob to finish and drains the newly claimed job on shutdown", async () => {
    const clock = new FakeClock();
    const { log } = createNoopLogger();

    const claimGate = createDeferred<WorkerJob | null>();
    const jobGate = createDeferred<void>();
    const events: string[] = [];

    const store = createMockStore({
      claimNextJob: () => claimGate.promise,
      markSucceeded: async (id) => {
        events.push(`succeeded:${id}`);
      },
      closeDb: async () => {
        events.push("closeDb");
      },
    });

    const controller = createWorkerController({
      store,
      registry: {
        midclaim: async () => {
          events.push("handler:start");
          await jobGate.promise;
          events.push("handler:end");
        },
      },
      timers: clock.timers,
      now: clock.now,
      log,
    });

    // Start a poll whose DB claim is still in flight
    const pollPromise = controller.pollOnce();
    await clock.flushMicrotasks();

    // Shutdown arrives mid-claim
    const shutdownPromise = controller.shutdown("SIGTERM");
    await clock.flushMicrotasks();
    assert.deepStrictEqual(events, []);

    // Claim resolves with a job that Postgres already marked 'processing'
    claimGate.resolve({
      id: "mid-1",
      job_type: "midclaim",
      payload: {},
      attempts: 1,
      max_attempts: 5,
    });
    await pollPromise;
    await clock.flushMicrotasks();

    // Handler must be running and DB must still be open
    assert.deepStrictEqual(events, ["handler:start"]);

    jobGate.resolve();
    const res = await shutdownPromise;
    assert.strictEqual(res.timedOut, false);
    assert.deepStrictEqual(events, [
      "handler:start",
      "handler:end",
      "succeeded:mid-1",
      "closeDb",
    ]);
  });
});

describe("Worker Controller — Default Module Logger", () => {
  it("routes INFO, WARN, and ERROR through createModuleLogger('worker:controller') when no custom log is supplied", async () => {
    const clock = new FakeClock();
    const captured: Array<{
      stream: string;
      payload: Record<string, unknown>;
    }> = [];
    const origLog = console.log;
    const origWarn = console.warn;
    const origError = console.error;

    const capture = (stream: string) => (line: unknown) => {
      if (typeof line === "string") {
        captured.push({ stream, payload: JSON.parse(line) });
      }
    };

    console.log = capture("log");
    console.warn = capture("warn");
    console.error = capture("error");

    try {
      const jobs: WorkerJob[] = [
        { id: "ok-1", job_type: "ok", payload: {} },
        { id: "unk-1", job_type: "missing", payload: {} },
      ];
      let claimIdx = 0;

      const store = createMockStore({
        claimNextJob: async () => {
          if (claimIdx < jobs.length) return jobs[claimIdx++];
          if (claimIdx === jobs.length) {
            claimIdx++;
            throw new Error("claim boom");
          }
          return null;
        },
      });

      const controller = createWorkerController({
        store,
        registry: {
          ok: async () => {},
        },
        timers: clock.timers,
        now: clock.now,
        maxConcurrency: 3,
      });

      await controller.pollOnce();
      await clock.flushMicrotasks();

      const infoEntry = captured.find(
        (e) => e.stream === "log" && e.payload.message === "Job ok succeeded",
      );
      const warnEntry = captured.find(
        (e) =>
          e.stream === "warn" &&
          e.payload.message === "Unknown job_type missing",
      );
      const errorEntry = captured.find(
        (e) =>
          e.stream === "error" &&
          e.payload.message === "Worker tick: queue claim failed",
      );

      assert.ok(infoEntry, "expected INFO log entry");
      assert.strictEqual(infoEntry.payload.module, "worker:controller");
      assert.strictEqual(infoEntry.payload.level, "info");
      assert.strictEqual(infoEntry.payload.jobId, "ok-1");

      assert.ok(warnEntry, "expected WARN log entry");
      assert.strictEqual(warnEntry.payload.module, "worker:controller");
      assert.strictEqual(warnEntry.payload.level, "warn");
      assert.strictEqual(warnEntry.payload.jobId, "unk-1");

      assert.ok(errorEntry, "expected ERROR log entry");
      assert.strictEqual(errorEntry.payload.module, "worker:controller");
      assert.strictEqual(errorEntry.payload.level, "error");
      assert.strictEqual(errorEntry.payload.error, "claim boom");
    } finally {
      console.log = origLog;
      console.warn = origWarn;
      console.error = origError;
    }
  });
});

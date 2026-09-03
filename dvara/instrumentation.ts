/**
 * OpenTelemetry + Sentry instrumentation hook — merged with startup auto-seed.
 * Runs once on server startup when `experimental.instrumentationHook` is enabled.
 * Project-local only; no secrets are imported. OTel and Sentry are activated
 * only when their DSN / endpoint env vars are present, and all imports are
 * dynamic so the app builds even before `pino` / `@sentry/nextjs` / OTel are installed.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // 1) Sentry server config (no-op if SENTRY_DSN is unset or SDK not installed)
    try {
      await import("./sentry.server.config");
    } catch {
      // SDK not installed yet or config error — continue without Sentry
    }

    // 2) Lightweight OTel Node SDK bootstrap — only when OTLP endpoint configured
    const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
    const serviceName = process.env.OTEL_SERVICE_NAME ?? "dvara-web";
    if (otlpEndpoint) {
      try {
        // webpackIgnore: these are optional peer deps — resolving them at build
        // time would emit "Module not found" warnings. Ignored imports fail at
        // runtime instead and are caught below, so the app runs without OTel.
        const { NodeSDK } = await import(/* webpackIgnore: true */ "@opentelemetry/sdk-node" as string);
        const { getNodeAutoInstrumentations } = await import(
          /* webpackIgnore: true */ "@opentelemetry/auto-instrumentations-node" as string
        );
        const { OTLPTraceExporter } = await import(
          /* webpackIgnore: true */ "@opentelemetry/exporter-trace-otlp-http" as string
        );
        const { resourceFromAttributes } = await import(
          /* webpackIgnore: true */ "@opentelemetry/resources" as string
        );
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        let semconv: Record<string, string> = {};
        try {
          semconv = await import(
            /* webpackIgnore: true */ "@opentelemetry/semantic-conventions" as string
          ).then(
            (m: Record<string, unknown>) =>
              (m.SEMRESATTRS_SERVICE_NAME
                ? { serviceName: m.SEMRESATTRS_SERVICE_NAME as string }
                : {}) as Record<string, string>
          );
        } catch {
          // semconv optional
        }

        const traceExporter = new OTLPTraceExporter({
          url: otlpEndpoint.endsWith("/v1/traces")
            ? otlpEndpoint
            : `${otlpEndpoint.replace(/\/$/, "")}/v1/traces`,
          headers: parseOtlpHeaders(process.env.OTEL_EXPORTER_OTLP_HEADERS),
        });

        const sdk = new NodeSDK({
          resource: resourceFromAttributes({
            [semconv.serviceName ?? "service.name"]: serviceName,
          }),
          traceExporter,
          instrumentations: [getNodeAutoInstrumentations()],
        });

        sdk.start();
      } catch {
        // OTel SDK not installed — tracing is still provided by Sentry if configured.
      }
    }

    // 3) Startup auto-seed: if districts count is 0, seed the database with verified launch content.
    // Runs only in nodejs runtime and when DATABASE_URL is set; never during edge or build.
    if (!process.env.DATABASE_URL) {
      try {
        const { createModuleLogger } = await import("@/lib/logger");
        createModuleLogger("startup").info("DATABASE_URL not set — skipping auto-seed check");
      } catch {
        console.log("[startup] DATABASE_URL not set — skipping auto-seed check");
      }
    } else {
      try {
        const { getDb } = await import("@/lib/db");
        const { seed } = await import("@/lib/db/seed");
        let log: any = null;
        try {
          const { createModuleLogger } = await import("@/lib/logger");
          log = createModuleLogger("startup");
        } catch {
          log = null;
        }
        const db = getDb();
        const row = await db
          .selectFrom("districts")
          .select((eb) => eb.fn.countAll().as("count"))
          .executeTakeFirst();
        const count = Number((row as any)?.count ?? 0);
        if (count === 0) {
          if (log) log.info("districts count 0 — seeding database...");
          else console.log("[startup] districts count 0 — seeding database...");
          await seed();
          if (log) log.info("auto-seed complete");
          else console.log("[startup] auto-seed complete");
        } else {
          if (log) log.info({ count }, `districts count ${count} — seed not needed`);
          else console.log(`[startup] districts count ${count} — seed not needed`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        try {
          const { createModuleLogger } = await import("@/lib/logger");
          createModuleLogger("startup").warn({ err: msg }, "auto-seed check failed");
        } catch {
          console.warn("[startup] auto-seed check failed:", msg);
        }
      }
    }
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    try {
      await import("./sentry.server.config");
    } catch {
      // edge runtime: no-op without SDK
    }
  }
}

function parseOtlpHeaders(
  raw: string | undefined
): Record<string, string> | undefined {
  if (!raw) return undefined;
  const out: Record<string, string> = {};
  for (const pair of raw.split(",")) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k && v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

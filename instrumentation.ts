/**
 * OpenTelemetry + Sentry instrumentation hook. It never writes to the database:
 * seeding is an explicit `pnpm db:seed`, not a side effect of a server start.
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

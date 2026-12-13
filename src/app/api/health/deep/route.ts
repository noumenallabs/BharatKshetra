import { NextResponse } from "next/server";
import { getPublicDb } from "@/lib/db/public";
import { sql, checkDatabaseHealth, createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
function getTraceHeaders(req: Request): Record<string, string> {
  const h: Record<string, string> = {};
  const tp = req.headers.get("traceparent");
  if (tp) h["traceparent"] = tp;
  const bg = req.headers.get("baggage");
  if (bg) h["baggage"] = bg;
  return h;
}

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") || createUuidV7();
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:health:deep", { requestId });
  const start = performance.now();
  try {
    const db = getPublicDb();

    const probes = Promise.all([
      checkDatabaseHealth(),
      sql<{
        count: number;
      }>`SELECT count(*)::int AS count FROM public_districts`
        .execute(db)
        .then((r) => r.rows[0]),
      sql<{ count: number }>`SELECT count(*)::int AS count FROM public_places`
        .execute(db)
        .then((r) => r.rows[0]),
      sql<{ count: number }>`SELECT count(*)::int AS count FROM public_states`
        .execute(db)
        .then((r) => r.rows[0]),
    ]);

    const timeout = new Promise<never>((_, reject) => {
      const signal = AbortSignal.timeout(2000);
      signal.addEventListener("abort", () =>
        reject(new Error("Database probe timed out after 2000ms")),
      );
    });

    const [health, districtsRow, templesRow, statesRow] = await Promise.race([
      probes,
      timeout,
    ]);

    const latencyMs = Math.round(performance.now() - start);

    const districts = districtsRow?.count != null ? districtsRow.count : null;
    const temples = templesRow?.count != null ? templesRow.count : null;
    const states = statesRow?.count != null ? statesRow.count : null;

    const alive = health.healthy;

    const healthy =
      alive && districts !== null && temples !== null && states !== null;
    if (healthy)
      log.info(
        {
          route: "GET /api/health/deep",
          statusCode: 200,
          durationMs: latencyMs,
        },
        "deep health ok",
      );
    else
      log.warn(
        {
          route: "GET /api/health/deep",
          statusCode: 200,
          durationMs: latencyMs,
        },
        "deep degraded",
      );

    return NextResponse.json(
      {
        status: healthy ? "ok" : "degraded",
        timestamp: new Date().toISOString(),
        latencyMs,
        database: { alive },
        counts: {
          districts: districts ?? 0,
          temples: temples ?? 0,
          states: states ?? 0,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
          "x-request-id": requestId,
          ...traceHeaders,
        },
      },
    );
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    log.error(
      {
        err: error,
        route: "GET /api/health/deep",
        statusCode: 503,
        durationMs: latencyMs,
      },
      "deep health failed",
    );
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        latencyMs,
        error: "Database check unavailable",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "x-request-id": requestId,
          ...traceHeaders,
        },
      },
    );
  }
}

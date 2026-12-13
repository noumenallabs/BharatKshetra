import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
import { createUuidV7 } from "@/lib/db";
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
  const log = createModuleLogger("api:ready", { requestId });
  const start = Date.now();
  const dbHealth = await checkDatabaseHealth();
  const checks = {
    database: dbHealth.healthy ? "ok" : "fail",
    worker: "unknown",
  };
  const isReady = dbHealth.healthy;
  if (isReady)
    log.info(
      {
        route: "GET /api/ready",
        statusCode: 200,
        durationMs: Date.now() - start,
      },
      "ready ok",
    );
  else
    log.warn(
      {
        route: "GET /api/ready",
        statusCode: 503,
        durationMs: Date.now() - start,
      },
      "not ready",
    );
  return NextResponse.json(
    {
      status: isReady ? "ready" : "not_ready",
      checks: {
        database: {
          status: checks.database,
          latencyMs: dbHealth.latencyMs,
          error: dbHealth.error || undefined,
          version: dbHealth.databaseVersion,
          postgis: dbHealth.postgisVersion,
        },
        worker: { status: checks.worker },
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: isReady ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
        "x-request-id": requestId,
        ...traceHeaders,
      },
    },
  );
}

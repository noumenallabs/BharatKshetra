import { NextResponse } from "next/server";
import { getDb, sql } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:health:ready", { requestId });
  tagSentry(requestId);
  const start = performance.now();
  try {
    const db = getDb();
    const probe = sql`SELECT 1 as alive`.execute(db);
    const timeout = new Promise<never>((_, reject) => {
      const signal = AbortSignal.timeout(2000);
      signal.addEventListener("abort", () => reject(new Error("Database probe timed out after 2000ms")));
    });
    await Promise.race([probe, timeout]);
    const latencyMs = Math.round(performance.now() - start);
    log.info({ route:"GET /api/health/ready", statusCode:200, durationMs: latencyMs }, "ready ok");
    return NextResponse.json(
      {
        status: "ok",
        ready: true,
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store", "x-request-id": requestId, ...traceHeaders } }
    );
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    const message = error instanceof Error ? error.message : "Unknown readiness error";
    log.error({ err: error, route:"GET /api/health/ready", statusCode:503, durationMs: latencyMs }, "not ready");
    captureSentry(error);
    return NextResponse.json(
      {
        status: "error",
        ready: false,
        latencyMs,
        error: message,
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store", "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

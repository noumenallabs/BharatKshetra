import { NextResponse } from "next/server";
import { getDb, sql, createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") || createUuidV7();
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

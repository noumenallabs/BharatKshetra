import { NextResponse } from "next/server";
import { getDb, checkDatabaseHealth, createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") || createUuidV7();
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:health:deep", { requestId });
  tagSentry(requestId);
  const start = performance.now();
  try {
    const db = getDb();

    const probes = Promise.all([
      checkDatabaseHealth(),
      db.selectFrom("districts").select((eb) => eb.fn.countAll().as("count")).executeTakeFirst(),
      db.selectFrom("temples").select((eb) => eb.fn.countAll().as("count")).executeTakeFirst(),
      db.selectFrom("states").select((eb) => eb.fn.countAll().as("count")).executeTakeFirst(),
    ]);

    const timeout = new Promise<never>((_, reject) => {
      const signal = AbortSignal.timeout(2000);
      signal.addEventListener("abort", () => reject(new Error("Database probe timed out after 2000ms")));
    });

    const [health, districtsRow, templesRow, statesRow] = await Promise.race([probes, timeout]);

    const latencyMs = Math.round(performance.now() - start);

    const districts = districtsRow?.count != null ? Number((districtsRow as any).count) : null;
    const temples = templesRow?.count != null ? Number((templesRow as any).count) : null;
    const states = statesRow?.count != null ? Number((statesRow as any).count) : null;

    const alive = health.healthy;

    const healthy = alive && districts !== null && temples !== null && states !== null;
    if (healthy) log.info({ route:"GET /api/health/deep", statusCode:200, durationMs: latencyMs }, "deep health ok");
    else log.warn({ route:"GET /api/health/deep", statusCode:200, durationMs: latencyMs }, "deep degraded");

    return NextResponse.json(
      {
        status: healthy ? "ok" : "degraded",
        timestamp: new Date().toISOString(),
        latencyMs,
        database: { alive },
        counts: { districts: districts ?? 0, temples: temples ?? 0, states: states ?? 0 },
      },
      { headers: { "Cache-Control": "no-store", "x-request-id": requestId, ...traceHeaders } }
    );
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    const message = error instanceof Error ? error.message : "Unknown deep health error";
    log.error({ err: error, route:"GET /api/health/deep", statusCode:503, durationMs: latencyMs }, "deep health failed");
    captureSentry(error);
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        latencyMs,
        error: message,
      },
      { status: 503, headers: { "Cache-Control": "no-store", "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

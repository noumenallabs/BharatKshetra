import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }
import { requireAdminSession, requirePermission, getRequestIdForGuard } from "@/lib/auth/guards";
import { getDb, sql } from "@/lib/db";

/**
 * GET pipeline-health: the system reporting on itself. Cheap aggregates only:
 * temple counts by workflow status, per-connector raw vault freshness,
 * worker job outcomes (24h), and the current review-queue depth.
 */
export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if ("response" in auth) return auth.response;
  const perm = requirePermission(auth.session, "temple:fact_check", request);
  if (perm) return perm.response;

  const requestId = getRequestIdForGuard(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:admin:pipeline-health", { requestId });
  tagSentry(requestId);
  const _start = Date.now();

  try {
    const db = getDb();
    const byStatus: any[] = await db.selectFrom("temples").select(["status", sql`count(*)::int`.as("n")])
      .groupBy("status").execute();
    const vault: any[] = await sql`
      SELECT connector_id AS "connector", COUNT(*)::int AS raws, MAX(fetched_at) AS "latestFetch"
      FROM raw_records GROUP BY 1 ORDER BY 2 DESC
    `.execute(db).then((r: any) => r.rows || []);
    const jobs: any[] = await sql`
      SELECT job_type AS "job", status, COUNT(*)::int AS n, MAX(updated_at) AS "latest"
      FROM background_jobs WHERE updated_at > now() - interval '24 hours'
      GROUP BY 1, 2 ORDER BY 1, 2
    `.execute(db).then((r: any) => r.rows || []);
    const dead: any[] = await db.selectFrom("background_jobs")
      .select(["job_type as job", "error_details as error", "updated_at as at"])
      .where("status", "=", "failed").orderBy("updated_at", "desc").limit(10).execute();
    const queue: any = await db.selectFrom("temples").select([sql`count(*)::int`.as("n")])
      .where("status", "=", "ready_for_editorial_review" as any).executeTakeFirst();

    const data = {
      generatedAt: new Date().toISOString(),
      templesByStatus: Object.fromEntries(byStatus.map((r: any) => [r.status, Number(r.n)])),
      reviewQueueDepth: Number((queue as any)?.n ?? 0),
      vault,
      jobsLast24h: jobs,
      deadLetters: dead,
    };
    log.info({ route: "GET pipeline-health", statusCode: 200, durationMs: Date.now() - _start }, "health ok");
    return NextResponse.json({ success: true, data }, { status: 200, headers: { "x-request-id": requestId, ...traceHeaders } });
  } catch (err) {
    captureSentry(err);
    log.error({ err, route: "GET pipeline-health", statusCode: 500 }, "handler failed");
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Health check failed.", requestId } },
      { status: 500, headers: { "x-request-id": requestId, ...traceHeaders } }
    );
  }
}

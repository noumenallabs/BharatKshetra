import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function captureSentry(err: unknown){ try{ const S=eval("require")("@sentry/nextjs") as any; S.captureException?.(err);}catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }

function getRequestId(request?: Request) { return request?.headers.get("x-request-id") || createUuidV7(); }

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:states:list", { requestId });
  tagSentry(requestId);
  const start = Date.now();
  try {
    const db: any = getDb();
    const rows = await db.selectFrom("states").select(["id","slug","code","name_en","status"]).orderBy("name_en").execute().catch(()=>[]);
    const data = rows.map((r:any)=> ({ id:r.id, slug:r.slug, code:r.code, name:{en:r.name_en}, status:r.status }));
    // Deterministic weak ETag so browser/CDN conditional requests return 304 Not Modified
    const etag = `W/"states-${data.length}-${data.map((s: any) => s.slug).join(",").length}"`;
    if (request.headers.get("if-none-match") === etag) {
      log.info({ route:"GET /api/v1/states", statusCode:304, durationMs: Date.now()-start }, "not modified");
      return new Response(null, { status:304, headers:{ ETag:etag, "Cache-Control":"public, max-age=300, s-maxage=3600, stale-while-revalidate=86400", "x-request-id": requestId, ...traceHeaders }});
    }
    log.info({ route:"GET /api/v1/states", statusCode:200, durationMs: Date.now()-start, count: data.length }, "request ok");
    return NextResponse.json({ success:true, data, meta:{ total:data.length }}, { headers:{ ETag:etag, "x-request-id": requestId, "Cache-Control":"public, max-age=300, s-maxage=3600, stale-while-revalidate=86400", ...traceHeaders }});
  } catch (e:any) {
    log.error({ err: e, route:"GET /api/v1/states", statusCode:500, durationMs: Date.now()-start }, "handler failed");
    captureSentry(e);
    return NextResponse.json({ error:{ code:"INTERNAL_ERROR", message:e?.message||"failed", requestId }}, { status:500, headers:{ "x-request-id": requestId, ...traceHeaders }});
  }
}

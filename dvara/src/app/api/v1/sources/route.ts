import { NextResponse } from "next/server";
import { createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";
function tagSentry(requestId: string){ try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId); S.setContext?.("request",{id:requestId}); }catch{} }
function getTraceHeaders(req: Request): Record<string,string>{ const h: Record<string,string>={}; const tp=req.headers.get("traceparent"); if(tp) h["traceparent"]=tp; const bg=req.headers.get("baggage"); if(bg) h["baggage"]=bg; return h; }

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") || createUuidV7();
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:sources", { requestId });
  tagSentry(requestId);
  log.warn({ route:"GET /api/v1/sources", statusCode:404 }, "public sources decommissioned");
  return NextResponse.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "Public collection access for sources is decommissioned. Access is restricted to admin endpoints.",
        requestId,
      },
    },
    {
      status: 404,
      headers: {
        "x-request-id": requestId,
        ...traceHeaders,
      },
    }
  );
}

import { NextResponse } from "next/server";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";
import { createModuleLogger } from "@/lib/logger";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:sources", { requestId });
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

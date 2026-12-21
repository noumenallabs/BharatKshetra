import { NextResponse } from "next/server";
import { getRequestId, getTraceHeaders } from "@/lib/api/request-context";
import { createModuleLogger } from "@/lib/logger";

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("api:public:media", { requestId });
  log.warn({ route:"GET /api/v1/media", statusCode:404 }, "public media decommissioned");
  return NextResponse.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "Public collection access for media is decommissioned. Access is restricted to admin endpoints.",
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

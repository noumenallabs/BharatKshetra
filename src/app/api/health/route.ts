import { NextResponse } from "next/server";
import { createModuleLogger } from "@/lib/logger";

export async function GET(request: Request) {
  const requestId = request.headers.get("x-request-id") || "health";
  const log = createModuleLogger("api:health", { requestId });
  // tag sentry if active
  try{ const S=eval("require")("@sentry/nextjs") as any; S.setTag?.("requestId",requestId);}catch{}
  log.info({ route:"GET /api/health", statusCode:200 }, "health ok");
  return NextResponse.json(
    {
      status: "ok",
      service: "dvara-web",
      timestamp: new Date().toISOString(),
      version: process.env.NEXT_PUBLIC_SITE_VERSION || "0.1.0",
    },
    {
      headers: { "Cache-Control": "no-store", "x-request-id": requestId },
    }
  );
}

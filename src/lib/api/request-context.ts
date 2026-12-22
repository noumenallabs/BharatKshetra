import { createUuidV7 } from "@/lib/db";

export function getRequestId(request?: Request): string {
  return request?.headers.get("x-request-id") || createUuidV7();
}

export function getTraceHeaders(request?: Request): Record<string, string> {
  const headers: Record<string, string> = {};
  const traceparent = request?.headers.get("traceparent");
  if (traceparent) headers["traceparent"] = traceparent;
  const baggage = request?.headers.get("baggage");
  if (baggage) headers["baggage"] = baggage;
  return headers;
}

export type MapErrorSeverity = "transient" | "rate_limit" | "fatal";

export interface MapErrorClassification {
  severity: MapErrorSeverity;
  shouldResetStyle: boolean;
}

/**
 * Resolve a valid navigation URL for a district link.
 * Always returns a navigable path so no-script district lists never fall back to inert spans.
 */
export function districtHref(
  stateSlug: string | null | undefined,
  districtSlug: string,
): string {
  if (stateSlug && stateSlug !== "all" && stateSlug !== "pan-india") {
    return `/${encodeURIComponent(stateSlug)}/districts/${encodeURIComponent(districtSlug)}`;
  }
  return `/?district=${encodeURIComponent(districtSlug)}`;
}

/**
 * Classify MapLibre runtime errors so transient tile/API failures keep the map mounted
 * with a retryable notice instead of tearing down the canvas or leaking raw error text.
 */
export function classifyMapError(e: unknown): MapErrorClassification {
  const err = e as {
    error?: { message?: string; status?: number; name?: string };
    status?: number;
    message?: string;
    name?: string;
  };
  const status = err?.error?.status ?? err?.status;
  const rawMessage = err?.error?.message ?? err?.message ?? String(e ?? "");
  const name = err?.error?.name ?? err?.name ?? "";
  const lower = rawMessage.toLowerCase();

  if (
    status === 429 ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  ) {
    return { severity: "rate_limit", shouldResetStyle: false };
  }

  const isStyleHost =
    lower.includes("openfreemap") || lower.includes("liberty");

  if (
    (typeof status === "number" && status >= 400) ||
    name === "AJAXError" ||
    lower.includes("ajaxerror") ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("internal server error") ||
    lower.includes("service unavailable") ||
    lower.includes("bad gateway") ||
    lower.includes("gateway timeout") ||
    lower.includes("/api/v1/") ||
    lower.includes("pmtiles") ||
    lower.includes("carto") ||
    lower.includes("openstreetmap") ||
    isStyleHost ||
    lower.includes("range") ||
    lower.includes("404") ||
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("504")
  ) {
    return { severity: "transient", shouldResetStyle: isStyleHost };
  }

  return { severity: "fatal", shouldResetStyle: false };
}

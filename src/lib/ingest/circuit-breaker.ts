import { createModuleLogger } from "@/lib/logger";

const log = createModuleLogger("ingest:circuit-breaker");

// Bulletproof circuit breaker — per-connector, per-state, backed by background_jobs error rate concept
// In-memory bucket with sliding window; distributed alarm is via CloudWatch DvaraIngestFailedRate.

export interface Bucket {
  failures: number[];
  openedAt: number | null;
}

const buckets = new Map<string, Bucket>();
const FAILURE_THRESHOLD = 5; // 5 failures in window
const OPEN_MS = 15 * 60 * 1000; // 15m open
const WINDOW_MS = 60 * 60 * 1000; // 1h

export function circuitKey(connector: string, stateSlug?: string | null): string {
  return `${connector}:${stateSlug||"global"}`;
}

function now(): number { return Date.now(); }

function prune(b: Bucket): void {
  const cutoff = now() - WINDOW_MS;
  b.failures = b.failures.filter(t => t > cutoff);
}

export function recordFailure(connector: string, stateSlug?: string | null): void {
  const k = circuitKey(connector, stateSlug);
  const b = buckets.get(k) || { failures: [], openedAt: null };
  prune(b);
  b.failures.push(now());
  if (b.failures.length >= FAILURE_THRESHOLD && !b.openedAt) {
    b.openedAt = now();
    try { log.warn({ connector, stateSlug, failures: b.failures.length }, "circuit breaker OPEN"); } catch {}
  }
  buckets.set(k, b);
}

export function recordSuccess(connector: string, stateSlug?: string | null): void {
  const k = circuitKey(connector, stateSlug);
  const prev = buckets.get(k);
  if (prev?.openedAt) {
    try { log.info({ connector, stateSlug }, "circuit breaker CLOSED"); } catch {}
  }
  buckets.delete(k);
}

export function isCircuitOpen(connector: string, stateSlug?: string | null): boolean {
  const b = buckets.get(circuitKey(connector, stateSlug));
  if (!b?.openedAt) {
    if (b) prune(b);
    // also check if still over threshold without openedAt (edge)
    if (b && b.failures.length >= FAILURE_THRESHOLD) {
      b.openedAt = now();
      return true;
    }
    return false;
  }
  if (now() - b.openedAt > OPEN_MS) {
    buckets.delete(circuitKey(connector, stateSlug));
    return false;
  }
  return true;
}

export function shouldThrottle(connector: string, stateSlug?: string | null): boolean {
  return isCircuitOpen(connector, stateSlug);
}

export function circuitSnapshot(): Record<string, { open: boolean; failures: number; openedAt: number | null }> {
  const out: Record<string, { open: boolean; failures: number; openedAt: number | null }> = {};
  for (const [k, b] of buckets.entries()) {
    prune(b);
    out[k] = { open: !!b.openedAt && (now() - (b.openedAt as number) <= OPEN_MS), failures: b.failures.length, openedAt: b.openedAt };
  }
  return out;
}

export function _resetForTests(): void { buckets.clear(); }

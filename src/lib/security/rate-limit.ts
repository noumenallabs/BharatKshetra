import { isIP } from "node:net";
type Bucket = { tokens: number; resetAt: number };

const MAX_IN_MEMORY_BUCKETS = 10_000;
const buckets = new Map<string, Bucket>();

export interface RateLimit {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSec?: number;
}

export const LIMITS: Record<string, RateLimit> = {
  search: { limit: 60, windowMs: 60_000 },
  public_read: { limit: 300, windowMs: 60_000 },
  corrections: { limit: 5, windowMs: 60 * 60_000 },
  upload: { limit: 30, windowMs: 60 * 60_000 },
  admin_write: { limit: 120, windowMs: 60_000 },
};

function pruneExpiredBuckets(now: number): void {
  if (buckets.size < MAX_IN_MEMORY_BUCKETS) return;
  for (const [k, v] of buckets) {
    if (v.resetAt <= now) buckets.delete(k);
  }
  // Hard cap: evict oldest entries if still above ceiling
  if (buckets.size >= MAX_IN_MEMORY_BUCKETS) {
    const excess = buckets.size - Math.floor(MAX_IN_MEMORY_BUCKETS * 0.8);
    let removed = 0;
    for (const k of buckets.keys()) {
      buckets.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(
  clientKey: string,
  limit: RateLimit,
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now);

  let b = buckets.get(clientKey);
  if (!b || b.resetAt <= now) {
    b = { tokens: limit.limit, resetAt: now + limit.windowMs };
    buckets.set(clientKey, b);
  }
  if (b.tokens > 0) {
    b.tokens -= 1;
    return { allowed: true, remaining: b.tokens, resetAt: b.resetAt };
  }
  return {
    allowed: false,
    remaining: 0,
    resetAt: b.resetAt,
    retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

/**
 * PostgreSQL-backed rate limiter (shared across ECS tasks & restarts).
 * Falls back to bounded in-memory limiter if DB is unavailable (e.g., isolated unit tests).
 */
export async function checkRateLimitPersistent(
  clientKey: string,
  limit: RateLimit,
): Promise<RateLimitResult> {
  try {
    const { getDb, sql } = await import("@/lib/db");
    const db = getDb();
    const nowMs = Date.now();
    const windowEnd = new Date(nowMs + limit.windowMs).toISOString();

    const res = await sql<{ hits: number; reset_at: string }>`
      INSERT INTO rate_limit_buckets (bucket_key, hits, reset_at)
      VALUES (${clientKey}, 1, ${windowEnd}::timestamptz)
      ON CONFLICT (bucket_key) DO UPDATE SET
        hits = CASE
          WHEN rate_limit_buckets.reset_at <= NOW() THEN 1
          ELSE rate_limit_buckets.hits + 1
        END,
        reset_at = CASE
          WHEN rate_limit_buckets.reset_at <= NOW() THEN ${windowEnd}::timestamptz
          ELSE rate_limit_buckets.reset_at
        END
      RETURNING hits, reset_at
    `.execute(db);

    const row = res.rows[0];
    if (!row) throw new Error("No rate limit result");

    const resetAtMs = new Date(row.reset_at).getTime();
    const hits = Number(row.hits);
    if (hits <= limit.limit) {
      return {
        allowed: true,
        remaining: Math.max(0, limit.limit - hits),
        resetAt: resetAtMs,
      };
    }

    return {
      allowed: false,
      remaining: 0,
      resetAt: resetAtMs,
      retryAfterSec: Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000)),
    };
  } catch (error) {
    if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
      throw error;
    return checkRateLimit(clientKey, limit);
  }
}

export function rateLimitHeaders(
  remaining: number,
  limit: number,
  resetAt: number,
): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.floor(resetAt / 1000)),
  };
}

// Configure only a header overwritten by a trusted ingress on every request.
export function clientIpFromRequest(request: Request): string {
  const header = process.env.TRUSTED_CLIENT_IP_HEADER;
  const address = header ? request.headers.get(header)?.trim() : undefined;
  return address && isIP(address) ? address : "unknown";
}

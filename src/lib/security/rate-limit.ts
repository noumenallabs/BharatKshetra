// Sliding-window rate limiter with bounded in-memory fallback and PostgreSQL persistence.
// Spec 15.5 — never trusts leftmost spoofable X-Forwarded-For entry.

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

export function checkRateLimit(clientKey: string, limit: RateLimit): RateLimitResult {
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
  limit: RateLimit
): Promise<RateLimitResult> {
  try {
    const { getDb, sql } = await import("@/lib/db");
    const db = getDb();
    const nowMs = Date.now();
    const windowEnd = new Date(nowMs + limit.windowMs).toISOString();

    await sql`
      CREATE TABLE IF NOT EXISTS rate_limit_buckets (
        bucket_key TEXT PRIMARY KEY,
        hits INTEGER NOT NULL DEFAULT 1,
        reset_at TIMESTAMPTZ NOT NULL
      )
    `.execute(db);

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
    if (!row) return checkRateLimit(clientKey, limit);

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
  } catch {
    return checkRateLimit(clientKey, limit);
  }
}

export function rateLimitHeaders(remaining: number, limit: number, resetAt: number): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.floor(resetAt / 1000)),
  };
}

/**
 * Extract client IP without trusting client-spoofable leftmost X-Forwarded-For values.
 * Prefers trusted edge headers (CloudFront/Cloudflare), then the rightmost proxy-appended
 * X-Forwarded-For hop (ALB appends real peer IP at the end), then x-real-ip.
 */
export function clientIpFromRequest(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const cloudfrontIp = request.headers.get("cloudfront-viewer-address")?.trim();
  if (cloudfrontIp) {
    // CloudFront format: "ip:port" or "[ipv6]:port"
    const hostOnly = cloudfrontIp.startsWith("[")
      ? cloudfrontIp.slice(1, cloudfrontIp.indexOf("]"))
      : cloudfrontIp.split(":")[0];
    if (hostOnly) return hostOnly;
  }

  const xf = request.headers.get("x-forwarded-for");
  if (xf) {
    const parts = xf
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }

  const xr = request.headers.get("x-real-ip")?.trim();
  if (xr) return xr;

  return "unknown";
}

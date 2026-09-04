// Simple in-memory token-bucket rate limiter for spec 15.5
// Production would use Redis/PG; this satisfies interface and is idempotent.

type Bucket = { tokens: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function key(ip: string, route: string): string {
  return `${ip}:${route}`;
}

export interface RateLimit {
  limit: number;
  windowMs: number;
}

export const LIMITS: Record<string, RateLimit> = {
  "search": { limit: 60, windowMs: 60_000 },
  "public_read": { limit: 300, windowMs: 60_000 },
  "corrections": { limit: 5, windowMs: 60 * 60_000 },
  "upload": { limit: 30, windowMs: 60 * 60_000 },
  "admin_write": { limit: 120, windowMs: 60_000 },
};

export function checkRateLimit(
  clientKey: string,
  limit: RateLimit
): { allowed: boolean; remaining: number; resetAt: number; retryAfterSec?: number } {
  const now = Date.now();
  const k = clientKey;
  let b = buckets.get(k);
  if (!b || b.resetAt <= now) {
    b = { tokens: limit.limit, resetAt: now + limit.windowMs };
    buckets.set(k, b);
  }
  if (b.tokens > 0) {
    b.tokens -= 1;
    return { allowed: true, remaining: b.tokens, resetAt: b.resetAt };
  }
  return {
    allowed: false,
    remaining: 0,
    resetAt: b.resetAt,
    retryAfterSec: Math.ceil((b.resetAt - now) / 1000),
  };
}

export function rateLimitHeaders(remaining: number, limit: number, resetAt: number): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.floor(resetAt / 1000)),
  };
}

export function clientIpFromRequest(request: Request): string {
  const xf = request.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  const xr = request.headers.get("x-real-ip");
  if (xr) return xr.trim();
  return "unknown";
}

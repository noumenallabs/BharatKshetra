import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb, createUuidV7 } from "@/lib/db";
import { SESSION_MAX_AGE } from "@/server/auth/auth-config";
import {
  checkRateLimitPersistent,
  clientIpFromRequest,
} from "@/lib/security/rate-limit";

function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  // Support scrypt ("scrypt:<salt>:<hex>") and sha256 ("sha256:<hex>") formats
  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  if (storedHash.startsWith("sha256:")) {
    const expectedHex = storedHash.slice("sha256:".length);
    const actual = crypto.createHash("sha256").update(password).digest();
    const expected = Buffer.from(expectedHex, "hex");
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  }
  return false;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const callbackUrl = searchParams.get("callbackUrl") || "/admin";
  return NextResponse.json(
    {
      message: "Sign in via POST /api/auth/signin with { email, password }.",
      callbackUrl,
    },
    {
      status: 401,
      headers: { "WWW-Authenticate": 'Bearer realm="bharatkshetra-admin"' },
    },
  );
}

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const rl = await checkRateLimitPersistent(`auth:signin:${ip}`, {
    limit: 10,
    windowMs: 15 * 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many sign-in attempts. Try again later.",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSec ?? 60) },
      },
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Email and password are required.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    const user = await db
      .selectFrom("admin_users")
      .selectAll()
      .where("email", "=", email)
      .where("status", "=", "active")
      .executeTakeFirst();

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Invalid email or password.",
          },
        },
        { status: 401 },
      );
    }

    const sessionId = createUuidV7();
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE).toISOString();

    await db
      .insertInto("admin_sessions")
      .values({
        id: sessionId,
        user_id: user.id,
        expires_at: expiresAt,
      })
      .execute();

    const response = NextResponse.json({
      authenticated: true,
      user: { id: user.id, email: user.email, name: user.name },
      expiresAt,
    });

    response.cookies.set("bharatkshetra.session-token", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_MAX_AGE / 1000),
    });

    return response;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Authentication service unavailable.",
        },
      },
      { status: 500 },
    );
  }
}

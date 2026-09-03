import { NextResponse } from "next/server";
import { getAdminSession, type AdminSession } from "@/server/auth/auth-config";
import { hasPermission, type Permission, type AdminRole } from "@/server/auth/roles";
import { createUuidV7 } from "@/lib/db";
import { createModuleLogger } from "@/lib/logger";

function getRequestId(request?: Request): string {
  return request?.headers.get("x-request-id") || createUuidV7();
}

function getTraceHeaders(request?: Request): Record<string, string> {
  const h: Record<string, string> = {};
  const tp = request?.headers.get("traceparent");
  if (tp) h["traceparent"] = tp;
  const bg = request?.headers.get("baggage");
  if (bg) h["baggage"] = bg;
  return h;
}

function tagSentry(requestId: string): void {
  try {
    const Sentry = eval("require")("@sentry/nextjs") as Record<string, (...a: unknown[]) => unknown>;
    (Sentry.setTag as unknown as (k: string, v: string) => void)?.("requestId", requestId);
    (Sentry.setContext as unknown as (k: string, v: Record<string, unknown>) => void)?.("request", { id: requestId });
  } catch {}
}

export interface GuardSuccess {
  session: AdminSession;
}

export interface GuardFailure {
  response: NextResponse;
}

/**
 * Require authenticated admin session. Returns 401 with section 13.1 envelope when absent.
 */
export async function requireAdminSession(request?: Request): Promise<GuardSuccess | GuardFailure> {
  const session = await getAdminSession(request);
  const requestId = getRequestId(request);
  const traceHeaders = getTraceHeaders(request);
  const log = createModuleLogger("auth:guards", { requestId });
  tagSentry(requestId);

  if (!session) {
    log.warn({ route: "requireAdminSession", statusCode: 401 }, "unauthorized — no session");
    return {
      response: NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication is required to access this resource.",
            requestId,
          },
        },
        {
          status: 401,
          headers: {
            "x-request-id": requestId,
            "WWW-Authenticate": 'Bearer [REDACTED]"dvara-admin"',
            ...traceHeaders,
          },
        }
      ),
    };
  }

  // Additional liveness checks (expiry handled in getAdminSession, but double-check)
  if (new Date(session.expires).getTime() < Date.now()) {
    log.warn({ route: "requireAdminSession", statusCode: 401, userId: session.user.id }, "session expired");
    return {
      response: NextResponse.json(
        {
          error: {
            code: "UNAUTHORIZED",
            message: "Session has expired. Please sign in again.",
            requestId,
          },
        },
        { status: 401, headers: { "x-request-id": requestId, ...traceHeaders } }
      ),
    };
  }

  log.info({ route: "requireAdminSession", statusCode: 200, userId: session.user.id }, "session ok");
  return { session };
}

/**
 * Require permission for the current actor. Returns 403 when missing.
 * Must be called after requireAdminSession.
 */
export function requirePermission(
  session: AdminSession,
  permission: Permission,
  request?: Request
): GuardFailure | null {
  const role = session.user.role as AdminRole;
  // Check primary role and also expanded permissions if present
  const perms = session.user.permissions ?? [];
  const has =
    perms.includes(permission) || hasPermission(role, permission);

  if (!has) {
    const requestId = getRequestId(request);
    const traceHeaders = getTraceHeaders(request);
    const log = createModuleLogger("auth:guards", { requestId });
    tagSentry(requestId);
    log.warn({ route: "requirePermission", statusCode: 403, permission, role, userId: session.user.id }, "forbidden");
    return {
      response: NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: `Role '${role}' is not authorized for '${permission}'.`,
            requestId,
          },
        },
        { status: 403, headers: { "x-request-id": requestId, ...traceHeaders } }
      ),
    };
  }
  return null;
}

/**
 * Require recent authentication (<10 min) for sensitive actions (publish/unpublish/archive).
 * Returns 403 with specific code when stale.
 */
export function requireRecentAuth(
  session: AdminSession,
  request?: Request,
  windowMs = 10 * 60 * 1000
): GuardFailure | null {
  const lastActive = session.lastActiveAt ? new Date(session.lastActiveAt).getTime() : 0;
  const age = Date.now() - lastActive;
  if (age > windowMs) {
    const requestId = getRequestId(request);
    const traceHeaders = getTraceHeaders(request);
    const log = createModuleLogger("auth:guards", { requestId });
    tagSentry(requestId);
    log.warn({ route: "requireRecentAuth", statusCode: 403, userId: session.user.id, ageMs: age }, "reauth required");
    return {
      response: NextResponse.json(
        {
          error: {
            code: "REAUTH_REQUIRED",
            message: "Recent authentication is required for this action. Please re-authenticate.",
            requestId,
          },
        },
        { status: 403, headers: { "x-request-id": requestId, ...traceHeaders } }
      ),
    };
  }
  return null;
}

/**
 * Prevent self-escalation: non-administrator may not grant administrator, and no one
 * may grant a role to themselves that they do not already hold at administrator level.
 */
export function canGrantRole(
  actor: AdminSession,
  targetUserId: string,
  roleToGrant: AdminRole
): boolean {
  if (actor.user.id === targetUserId && roleToGrant === "administrator" && actor.user.role !== "administrator") {
    return false;
  }
  // Only administrators can manage users
  if (!hasPermission(actor.user.role, "users:manage")) return false;
  return true;
}

export function getRequestIdForGuard(request?: Request): string {
  return getRequestId(request);
}

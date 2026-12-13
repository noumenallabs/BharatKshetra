import { cookies } from "next/headers";
import { getToken } from "@auth/core/jwt";
import { sessionName, touchSession } from "./identity";
import type { AdminRole } from "./roles";
import { ROLE_PERMISSIONS } from "./roles";

// ---------------------------------------------------------------------------
// Session types
// ---------------------------------------------------------------------------

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  roles?: AdminRole[];
  permissions?: string[];
}

export interface AdminSession {
  user: SessionUser;
  expires: string;
  authenticatedAt?: string;
  lastActiveAt?: string;
  sessionToken?: string;
}

// ---------------------------------------------------------------------------
// Constants — spec 6.x: 8h max session, 30 min idle, secure cookies
// ---------------------------------------------------------------------------

const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const DEV_ADMIN_ID = "0199e0d2-0000-7000-8000-000000000999";
const DEV_BYPASS_FLAG = "ALLOW_DEV_BYPASS";

function devAdminSession(): AdminSession {
  return {
    user: {
      id: DEV_ADMIN_ID,
      email: "admin@dvara.org",
      name: "Lead Editorial Administrator",
      role: "administrator",
      roles: ["administrator"],
      permissions: ROLE_PERMISSIONS.administrator,
    },
    expires: new Date(Date.now() + SESSION_MAX_AGE_MS).toISOString(),
    lastActiveAt: new Date().toISOString(),
    authenticatedAt: new Date().toISOString(),
    sessionToken: "dev-bypass-token",
  };
}

// ---------------------------------------------------------------------------
// The encrypted cookie contains only a session ID. The database controls liveness and roles.
export async function getAdminSession(
  request?: Request,
): Promise<AdminSession | null> {
  if (process.env[DEV_BYPASS_FLAG] === "true") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ALLOW_DEV_BYPASS must never be enabled in production.");
    }
    if (
      process.env.NODE_ENV === "development" ||
      process.env.NODE_ENV === "test"
    )
      return devAdminSession();
  }
  if (!process.env.AUTH_SECRET || !process.env.OIDC_ISSUER) return null;
  try {
    const cookie = request
      ? request.headers.get("cookie")
      : (await cookies()).toString();
    if (!cookie) return null;
    const token = await getToken({
      req: { headers: new Headers({ cookie }) },
      secret: process.env.AUTH_SECRET,
      cookieName: sessionName,
      salt: sessionName,
    });
    if (typeof token?.sid !== "string") return null;
    const row = await touchSession(token.sid);
    if (!row) return null;
    const priority: AdminRole[] = [
      "administrator",
      "publisher",
      "fact_checker",
      "editor",
      "researcher",
      "translator",
    ];
    const role = priority.find((candidate) => row.roles.includes(candidate));
    if (!role) return null;
    return {
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        role,
        roles: row.roles,
        permissions: Array.from(
          new Set(row.roles.flatMap((r) => ROLE_PERMISSIONS[r])),
        ),
      },
      expires: row.expires_at.toISOString(),
      authenticatedAt: row.created_at.toISOString(),
      lastActiveAt: row.last_active_at.toISOString(),
    };
  } catch {
    return null;
  }
}

// Helpers for guards
// ---------------------------------------------------------------------------

export function isSessionExpired(session: AdminSession): boolean {
  return new Date(session.expires).getTime() < Date.now();
}

export function isIdleTimedOut(session: AdminSession): boolean {
  if (!session.lastActiveAt) return false;
  return (
    Date.now() - new Date(session.lastActiveAt).getTime() >
    SESSION_IDLE_TIMEOUT_MS
  );
}

export const SESSION_MAX_AGE = SESSION_MAX_AGE_MS;
export const SESSION_IDLE_TIMEOUT = SESSION_IDLE_TIMEOUT_MS;

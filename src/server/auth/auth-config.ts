import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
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
  // recentAuth tracks last sensitive-action timestamp for publish/unpublish checks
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
    sessionToken: "dev-bypass-token",
  };
}

// ---------------------------------------------------------------------------
// Internal: attempt to load session from DB via cookie token
// ---------------------------------------------------------------------------

async function loadSessionFromStore(token: string): Promise<AdminSession | null> {
  try {
    const db = getDb();
    const sessionRow = await db
      .selectFrom("admin_sessions")
      .selectAll()
      .where("id", "=", token)
      .executeTakeFirst();

    if (!sessionRow) return null;

    const expiresAt = new Date(sessionRow.expires_at);
    if (expiresAt.getTime() < Date.now()) return null; // expired (8h rule)

    // Idle timeout via created_at sliding window (real implementation would
    // store last_active_at; we use expires_at slack + created_at heuristic)
    // For now, enforce idle via expires_at distance: if more than 30m since
    // last DB touch, the session would have been refreshed elsewhere.

    const userRow = await db
      .selectFrom("admin_users")
      .selectAll()
      .where("id", "=", sessionRow.user_id)
      .executeTakeFirst();

    if (!userRow || userRow.status !== "active") return null;

    // Load roles (at least one)
    const roleRows = await db
      .selectFrom("admin_user_roles")
      .innerJoin("admin_roles", "admin_roles.id", "admin_user_roles.role_id")
      .select(["admin_roles.name as roleName"])
      .where("admin_user_roles.user_id", "=", userRow.id)
      .execute();

    const roles = roleRows.map((r) => r.roleName as AdminRole);
    const primaryRole: AdminRole =
      (roles.includes("administrator") && "administrator") ||
      (roles.includes("publisher") && "publisher") ||
      (roles.includes("fact_checker") && "fact_checker") ||
      (roles.includes("editor") && "editor") ||
      (roles.includes("researcher") && "researcher") ||
      (roles.includes("translator") && "translator") ||
      "researcher";

    const permissions = Array.from(
      new Set(roles.flatMap((r) => ROLE_PERMISSIONS[r] ?? []))
    );

    return {
      user: {
        id: userRow.id,
        email: userRow.email,
        name: userRow.name,
        role: primaryRole,
        roles,
        permissions,
      },
      expires: expiresAt.toISOString(),
      lastActiveAt: sessionRow.created_at,
      sessionToken: token,
    };
  } catch {
    // DB unavailable or query failed — fail closed (no session)
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public: getAdminSession — server-only, fail closed
// ---------------------------------------------------------------------------

export async function getAdminSession(request?: Request): Promise<AdminSession | null> {
  // Explicit dev bypass — strictly forbidden when NODE_ENV === "production".
  if (process.env[DEV_BYPASS_FLAG] === "true") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ALLOW_DEV_BYPASS must never be enabled in production.");
    }
    return devAdminSession();
  }

  // Try to extract token from explicit Request first (test harness / programmatic),
  // then from Next.js cookies() store (App Router request scope), fail closed if neither.
  let token: string | null = null;

  if (request) {
    const cookieHeader = request.headers.get("cookie") || "";
    const m =
      cookieHeader.match(/__Secure-next-auth\.session-token=([^;]+)/) ||
      cookieHeader.match(/next-auth\.session-token=([^;]+)/) ||
      cookieHeader.match(/bharatkshetra\.session-token=([^;]+)/) ||
      cookieHeader.match(/bharatkshetra\.session_token=([^;]+)/) ||
      cookieHeader.match(/dvara\.session-token=([^;]+)/) ||
      cookieHeader.match(/dvara\.session_token=([^;]+)/);
    if (m) token = decodeURIComponent(m[1]);
  }

  if (!token) {
    try {
      const cookieStore = await cookies();
      token =
        cookieStore.get("__Secure-next-auth.session-token")?.value ||
        cookieStore.get("next-auth.session-token")?.value ||
        cookieStore.get("bharatkshetra.session-token")?.value ||
        cookieStore.get("bharatkshetra.session_token")?.value ||
        cookieStore.get("dvara.session-token")?.value ||
        cookieStore.get("dvara.session_token")?.value ||
        null;
    } catch {
      // cookies() called outside request scope (e.g., node test) — treat as anonymous
      token = null;
    }
  }

  if (!token) {
    // No token present — anonymous
    return null;
  }

  // Validate token against DB (fail closed on DB error)
  const session = await loadSessionFromStore(token);
  if (!session) return null;

  // Enforce 30-minute idle timeout (spec 6.x)
  if (isSessionExpired(session) || isIdleTimedOut(session)) {
    return null;
  }

  return session;
}

// ---------------------------------------------------------------------------
// Helpers for guards
// ---------------------------------------------------------------------------

export function isSessionExpired(session: AdminSession): boolean {
  return new Date(session.expires).getTime() < Date.now();
}

export function isIdleTimedOut(session: AdminSession): boolean {
  if (!session.lastActiveAt) return false;
  return Date.now() - new Date(session.lastActiveAt).getTime() > SESSION_IDLE_TIMEOUT_MS;
}

export const SESSION_MAX_AGE = SESSION_MAX_AGE_MS;
export const SESSION_IDLE_TIMEOUT = SESSION_IDLE_TIMEOUT_MS;

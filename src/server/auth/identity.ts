import { sql } from "kysely";
import { getDb } from "@/lib/db";
import { ROLE_PERMISSIONS, type AdminRole } from "./roles";

export const sessionName =
  process.env.NODE_ENV === "production" ? "__Host-bk.session" : "bk.session";

export async function issueSession(issuer: string, subject: string) {
  const result = await sql<{ id: string }>`
    INSERT INTO admin_sessions (id, user_id, issuer, subject, last_active_at, expires_at)
    SELECT gen_random_uuid(), u.id, i.issuer, i.subject, now(), now() + interval '8 hours'
    FROM admin_identities i JOIN admin_users u ON u.id = i.user_id
    WHERE i.issuer = ${issuer} AND i.subject = ${subject} AND u.active
      AND EXISTS (SELECT 1 FROM admin_user_roles ur JOIN admin_roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id AND r.name = ANY(${Object.keys(ROLE_PERMISSIONS)}::text[]))
    RETURNING id
  `.execute(getDb());
  return result.rows[0]?.id;
}

export async function revokeSession(id: string) {
  await sql`DELETE FROM admin_sessions WHERE id = ${id}::uuid`.execute(getDb());
}

export async function touchSession(id: string) {
  const result = await sql<{
    id: string;
    email: string;
    name: string;
    roles: AdminRole[];
    expires_at: Date;
    created_at: Date;
    last_active_at: Date;
  }>`
    WITH current_session AS (
      UPDATE admin_sessions SET last_active_at = now()
      WHERE id = ${id}::uuid AND expires_at > now() AND issuer = ${process.env.OIDC_ISSUER}
        AND subject IS NOT NULL AND last_active_at > now() - interval '30 minutes'
      RETURNING user_id, created_at, expires_at, last_active_at
    )
    SELECT u.id, u.email, u.name, s.expires_at, s.created_at, s.last_active_at,
      array_agg(r.name) AS roles
    FROM current_session s JOIN admin_users u ON u.id = s.user_id
    JOIN admin_user_roles ur ON ur.user_id = u.id JOIN admin_roles r ON r.id = ur.role_id
    WHERE u.active AND r.name = ANY(${Object.keys(ROLE_PERMISSIONS)}::text[])
    GROUP BY u.id, s.expires_at, s.created_at, s.last_active_at
  `.execute(getDb());
  return result.rows[0];
}

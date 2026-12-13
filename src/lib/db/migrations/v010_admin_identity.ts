import { sql, type Kysely } from "kysely";
import type { DB } from "../index";

export async function up(db: Kysely<DB>) {
  await sql`
    INSERT INTO admin_roles (id, name, description, permissions)
      SELECT gen_random_uuid(), role_name, initcap(replace(role_name, '_', ' ')), '{}'::text[]
      FROM unnest(ARRAY['researcher','translator','editor','fact_checker','publisher','administrator']) AS role_name
      ON CONFLICT (name) DO NOTHING;
    CREATE TABLE admin_identities (
      issuer text NOT NULL, subject text NOT NULL,
      user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      PRIMARY KEY (issuer, subject),
      UNIQUE (issuer, subject, user_id)
    );
    ALTER TABLE admin_sessions
      ADD COLUMN last_active_at timestamptz,
      ADD COLUMN issuer text,
      ADD COLUMN subject text,
      ADD FOREIGN KEY (issuer, subject, user_id)
        REFERENCES admin_identities (issuer, subject, user_id) ON DELETE CASCADE;
    CREATE INDEX admin_sessions_expiry ON admin_sessions(expires_at);
    GRANT SELECT ON admin_users, admin_roles, admin_user_roles, admin_identities TO bk_admin;
    GRANT SELECT, INSERT, DELETE, UPDATE ON admin_sessions TO bk_admin;
  `.execute(db);
}

import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { encode } from "@auth/core/jwt";
import { getDb, closeDb, sql } from "../../src/lib/db";
import { getAdminSession } from "../../src/server/auth/auth-config";
import {
  issueSession,
  revokeSession,
  sessionName,
} from "../../src/server/auth/identity";
import { POST } from "../../src/app/api/v1/admin/dossiers/[id]/route";

test(
  "staff sessions enforce role grants, idle expiry and draft revision checks",
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname.endsWith("_test"),
    );
    const db = getDb();
    const id = randomUUID();
    const placeId = randomUUID();
    const issuer = "https://login.example.org";
    const secret = randomUUID();
    const before = { ...process.env };
    Object.assign(process.env, {
      ALLOW_DEV_BYPASS: "false",
      AUTH_SECRET: secret,
      OIDC_ISSUER: issuer,
    });
    t.after(async () => {
      process.env = before;
      await sql`DELETE FROM admin_identities WHERE user_id=${id}`.execute(db);
      await sql`DELETE FROM admin_users WHERE id=${id}`.execute(db);
      await sql`DELETE FROM dossiers WHERE place_id=${placeId}`.execute(db);
      await sql`UPDATE places SET status='withdrawn' WHERE id=${placeId}`.execute(
        db,
      );
      await sql`DELETE FROM places WHERE id=${placeId}`.execute(db);
      await closeDb();
    });
    await sql`INSERT INTO admin_users(id,email,name) VALUES(${id},${id + "@example.org"},'Test reviewer')`.execute(
      db,
    );
    await sql`INSERT INTO admin_identities(issuer,subject,user_id) VALUES(${issuer},${id},${id})`.execute(
      db,
    );
    assert.equal(await issueSession(issuer, id), undefined);
    await sql`INSERT INTO admin_roles(id,name,description,permissions) VALUES(gen_random_uuid(),'editor','Editor','{}') ON CONFLICT(name) DO NOTHING`.execute(
      db,
    );
    await sql`INSERT INTO admin_user_roles(user_id,role_id,granted_by) SELECT ${id},id,${id} FROM admin_roles WHERE name='editor'`.execute(
      db,
    );
    const sid = await issueSession(issuer, id);
    assert.ok(sid);
    const cookie =
      sessionName +
      "=" +
      (await encode({ token: { sid }, secret, salt: sessionName }));
    const req = (action: string) =>
      new Request("http://localhost/api/v1/admin/dossiers/" + placeId, {
        method: "POST",
        headers: {
          cookie,
          "Content-Type": "application/json",
          "If-Match": '"0"',
        },
        body: JSON.stringify({ action, draft: { claims: [] } }),
      });
    assert.equal((await getAdminSession(req("save")))?.user.role, "editor");
    await sql`INSERT INTO places(id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
    VALUES(${placeId},${placeId},'Admin test',ST_SetSRID(ST_Point(78,15),4326),'andhra-pradesh','Test','https://example.org','CC0')`.execute(
      db,
    );
    const context = { params: Promise.resolve({ id: placeId }) };
    assert.equal((await POST(req("save"), context)).status, 200);
    assert.equal((await POST(req("save"), context)).status, 412);
    assert.equal((await POST(req("publish"), context)).status, 403);
    await sql`UPDATE admin_sessions SET last_active_at=now()-interval '31 minutes' WHERE id=${sid}`.execute(
      db,
    );
    assert.equal(await getAdminSession(req("save")), null);
    await revokeSession(sid);
    assert.equal(await getAdminSession(req("save")), null);
  },
);

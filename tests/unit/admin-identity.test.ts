import assert from "node:assert/strict";
import test from "node:test";
import { connectionOptions } from "../../src/lib/db/connection";
import { getAdminSession } from "../../src/server/auth/auth-config";
import { requireRecentAuth } from "../../src/lib/auth/guards";

test("production refuses development sessions and verifies the remote certificate", async () => {
  const before = { ...process.env };
  try {
    Object.assign(process.env, {
      NODE_ENV: "production",
      ALLOW_DEV_BYPASS: "true",
      DATABASE_SSL: "false",
    });
    await assert.rejects(getAdminSession(), /ALLOW_DEV_BYPASS/);
    const options = connectionOptions(
      "postgres://db.example.org/catalog?sslmode=require",
    );
    assert.equal(
      typeof options.ssl === "object" && options.ssl.rejectUnauthorized,
      true,
    );
    assert.equal(
      new URL(options.connectionString!).searchParams.has("sslmode"),
      false,
    );
  } finally {
    process.env = before;
  }
});

test("routine activity does not refresh the sensitive-action sign-in window", () => {
  const result = requireRecentAuth({
    user: {
      id: "editor",
      name: "Editor",
      email: "test@example.org",
      role: "publisher",
    },
    expires: new Date(Date.now() + 3600000).toISOString(),
    lastActiveAt: new Date().toISOString(),
    authenticatedAt: new Date(Date.now() - 700000).toISOString(),
  });
  assert.equal(result?.response.status, 403);
});

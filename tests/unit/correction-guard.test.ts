import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkChallenge } from "../../src/lib/security/turnstile";

// Adapted from the place-dossier branch.

test("web startup never seeds the database", () => {
  assert.doesNotMatch(readFileSync("instrumentation.ts", "utf8"), /\/db\/seed/);
});

function withKeys(
  secret: string | undefined,
  siteKey: string | undefined,
  run: () => Promise<void>,
) {
  const before = [
    process.env.TURNSTILE_SECRET_KEY,
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  ];
  const set = (k: string, v: string | undefined) =>
    v === undefined ? delete process.env[k] : (process.env[k] = v);
  set("TURNSTILE_SECRET_KEY", secret);
  set("NEXT_PUBLIC_TURNSTILE_SITE_KEY", siteKey);
  return run().finally(() => {
    set("TURNSTILE_SECRET_KEY", before[0]);
    set("NEXT_PUBLIC_TURNSTILE_SITE_KEY", before[1]);
  });
}

test("without Turnstile keys the check passes, so corrections keep working behind the rate limit", () =>
  withKeys(undefined, undefined, async () => {
    assert.equal(await checkChallenge(undefined, "unknown"), "passed");
  }));

test("a half-configured key pair fails closed", async () => {
  await withKeys(undefined, "site", async () =>
    assert.equal(await checkChallenge("t", "unknown"), "unavailable"),
  );
  await withKeys("secret", undefined, async () =>
    assert.equal(await checkChallenge("t", "unknown"), "unavailable"),
  );
});

test("with keys, a submission needs a successful correction challenge", (t) =>
  withKeys("test-only", "site", async () => {
    const verify = t.mock.method(globalThis, "fetch", async () =>
      Response.json({ success: true, action: "correction" }),
    );
    assert.equal(await checkChallenge(null, "unknown"), "invalid");
    assert.equal(await checkChallenge("ok", "unknown"), "passed");
    verify.mock.mockImplementation(async () =>
      Response.json({ success: true, action: "login" }),
    );
    assert.equal(await checkChallenge("ok", "unknown"), "invalid");
    verify.mock.mockImplementation(
      async () => new Response("down", { status: 502 }),
    );
    assert.equal(await checkChallenge("ok", "unknown"), "unavailable");
  }));

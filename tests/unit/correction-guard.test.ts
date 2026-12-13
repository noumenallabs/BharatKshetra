import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clientIpFromRequest } from "../../src/lib/security/rate-limit";
import { checkChallenge } from "../../src/lib/security/turnstile";

test("web startup has no seed dependency", () => {
  assert.doesNotMatch(readFileSync("instrumentation.ts", "utf8"), /\/db\/seed/);
});

test("only the explicitly configured ingress supplies a rate limit identity", () => {
  const before = process.env.TRUSTED_CLIENT_IP_HEADER;
  try {
    const request = new Request("http://localhost", {
      headers: { "x-edge-client": "192.0.2.1" },
    });
    delete process.env.TRUSTED_CLIENT_IP_HEADER;
    assert.equal(clientIpFromRequest(request), "unknown");
    process.env.TRUSTED_CLIENT_IP_HEADER = "x-edge-client";
    assert.equal(clientIpFromRequest(request), "192.0.2.1");
  } finally {
    if (before === undefined) delete process.env.TRUSTED_CLIENT_IP_HEADER;
    else process.env.TRUSTED_CLIENT_IP_HEADER = before;
  }
});

test("verification requires a successful correction challenge", async (t) => {
  const before = process.env.TURNSTILE_SECRET_KEY;
  process.env.TURNSTILE_SECRET_KEY = "test-only";
  const verify = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ success: true, action: "correction" }),
  );
  try {
    assert.equal(await checkChallenge(null, "unknown"), "invalid");
    assert.equal(await checkChallenge("local-test", "unknown"), "passed");
    assert.equal(verify.mock.callCount(), 1);
  } finally {
    if (before === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = before;
  }
});

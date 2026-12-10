import { test, expect } from "@playwright/test";

/**
 * Runs first in the report: if the target has no working database, every
 * data-driven regression below fails for that one reason. Say it plainly here.
 */
test.describe("deployment health", () => {
  test("the target is connected to its database (/api/ready)", async ({ request }) => {
    const res = await request.get("/api/ready");
    const body = await res.json().catch(() => ({}));
    const db = body?.checks?.database;
    expect(
      db?.status,
      `database check failed: ${db?.error ?? `HTTP ${res.status()}`} — set DATABASE_URL on the deployment and redeploy`
    ).toBe("ok");
    expect(res.status()).toBe(200);
  });

  test("the public temples API answers with published temples", async ({ request }) => {
    const res = await request.get("/api/v1/temples?limit=1");
    expect(res.status(), "GET /api/v1/temples").toBe(200);
    const { items } = await res.json();
    expect(items.length, "at least one published temple").toBeGreaterThan(0);
  });
});
